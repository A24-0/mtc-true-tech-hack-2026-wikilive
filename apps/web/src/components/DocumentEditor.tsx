import { Color } from '@tiptap/extension-color'
import { Highlight } from '@tiptap/extension-highlight'
import { Link } from '@tiptap/extension-link'
import { Placeholder } from '@tiptap/extension-placeholder'
import { TaskItem } from '@tiptap/extension-task-item'
import { TaskList } from '@tiptap/extension-task-list'
import { TextAlign } from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import { Underline } from '@tiptap/extension-underline'
import type { Editor, JSONContent } from '@tiptap/core'
import { NodeSelection, PluginKey } from '@tiptap/pm/state'
import { BubbleMenu } from '@tiptap/react/menus'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Expand,
  GripVertical,
  Image as ImageLucide,
  MessageCircle,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { persistLocalDraft, pushAutosave } from '../hooks/useWikiWorkspace'
import { useWikiPresence } from '../hooks/useWikiPresence'
import {
  LS_ACTIVE_PAGE,
  createPageComment,
  extractTiptapDocFromBlocks,
  findBodyBlockId,
  listPageComments,
  listPageVersions,
  mapCommentApiToSidebar,
  restorePageVersion,
  type PageResponse,
  type PageVersionApi,
} from '../lib/wikiApi'
import { historyModalComments } from '../data/mockComments'
import { commentsToolbarTooltip } from '../lib/commentUi'
import { withVersionWatermark } from '../lib/versionPreview'
import { MwsTableEmbed } from '../extensions/mwsTableEmbed'
import { WikiImage } from '../extensions/wikiImage'
import { SlashCommands } from '../extensions/slashCommands'
import { WikiEditorShortcuts } from '../extensions/wikiEditorShortcuts'
import { DocumentHeader } from './DocumentHeader'
import { EditorToolbar } from './EditorToolbar'
import { AccessCommentsModal } from './modals/AccessCommentsModal'
import {
  CommentHistoryModal,
  CommentMenuDropdown,
} from './modals/CommentHistoryModal'
import { ImageModal } from './modals/ImageModal'
import { GraphModal } from './modals/GraphModal'
import { docToMarkdown, downloadMarkdown } from '../lib/docToMarkdown'
import { LinkEditModal } from './modals/LinkEditModal'
import { BacklinksSidebar } from './sidebar/BacklinksSidebar'
import { CommentsSidebar, type CommentsSidebarState } from './sidebar/CommentsSidebar'
import { TimeMachineSidebar, VersionPreviewBar } from './sidebar/TimeMachineSidebar'
import { AiSidebar } from './sidebar/AiSidebar'
import { InsertMwsTableModal, saveRecentTableId } from './modals/InsertMwsTableModal'
import { InsertWikiLinkModal } from './modals/InsertWikiLinkModal'
import { ToolbarTooltip } from './ToolbarTooltip'
import type { SidebarComment, VersionEntry } from '../types/comment'

const VERSION_AVATAR_PALETTE = ['#3b82f6', '#7b61ff', '#10b981', '#f59e0b', '#ec4899', '#6366f1']

function mapVersionApiToEntry(v: PageVersionApi): VersionEntry {
  let h = 0
  for (let i = 0; i < v.createdById.length; i++) h = (h * 31 + v.createdById.charCodeAt(i)) >>> 0
  const avatarBg = VERSION_AVATAR_PALETTE[h % VERSION_AVATAR_PALETTE.length]
  const label = v.restoredFromVersionId ? 'Восстановление' : 'Автосохранение'
  const d = new Date(v.createdAt)
  const timestamp = Number.isNaN(d.getTime())
    ? v.createdAt
    : new Intl.DateTimeFormat('ru-RU', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }).format(d)
  return {
    id: v.id,
    label: `${label} #${v.versionNo}`,
    timestamp,
    author: v.createdById.slice(0, 8) + '…',
    avatarBg,
  }
}

function countCommentTree(nodes: readonly SidebarComment[]): number {
  let n = 0
  for (const c of nodes) {
    n += 1
    if (c.replies?.length) n += countCommentTree(c.replies)
  }
  return n
}

export type DocumentEditorProps = {
  token: string
  initialPage: PageResponse
  initialDoc: object
  initialBodyBlockId: string | null
  onBack?: () => void
}

type RightPanel = 'none' | 'comments' | 'timeMachine' | 'backlinks' | 'ai'

const wikiBubbleTextKey = new PluginKey('wikiBubbleText')
const wikiBubbleImageKey = new PluginKey('wikiBubbleImage')

/** Команды `updateAttributes`/`deleteNode` не срабатывают на NodeSelection — правим атрибуты/удаление явно. */
function applyImageAttrs(editor: Editor, attrs: Record<string, unknown>) {
  const { selection } = editor.state
  if (selection instanceof NodeSelection && selection.node.type.name === 'image') {
    return editor
      .chain()
      .focus()
      .command(({ tr }) => {
        tr.setNodeMarkup(selection.from, undefined, {
          ...selection.node.attrs,
          ...attrs,
        })
        return true
      })
      .run()
  }
  return editor.chain().focus().updateAttributes('image', attrs).run()
}

function deleteSelectedImage(editor: Editor) {
  const { selection } = editor.state
  if (selection instanceof NodeSelection && selection.node.type.name === 'image') {
    return editor.chain().focus().deleteRange({ from: selection.from, to: selection.to }).run()
  }
  return editor.chain().focus().deleteNode('image').run()
}

export function DocumentEditor({
  token,
  initialPage,
  initialDoc,
  initialBodyBlockId,
  onBack,
}: DocumentEditorProps) {
  const [page, setPage] = useState(initialPage)
  const [pageTitle, setPageTitle] = useState(initialPage.title)
  const [pageDescription, setPageDescription] = useState(
    () => initialPage.description ?? '',
  )
  const [liveComments, setLiveComments] = useState<SidebarComment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsError, setCommentsError] = useState<string | null>(null)
  const [rightPanel, setRightPanel] = useState<RightPanel>('none')
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkDraft, setLinkDraft] = useState({ url: '', text: 'Filled text' })
  const [imageOpen, setImageOpen] = useState(false)
  const [imageMode, setImageMode] = useState<'add' | 'edit'>('add')
  const [imageModalInitialSrc, setImageModalInitialSrc] = useState('')
  const [imageError, setImageError] = useState(false)
  const [accessOpen, setAccessOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyMode, setHistoryMode] = useState<'list' | 'compose' | 'empty'>('list')
  const [commentsMenuOpen, setCommentsMenuOpen] = useState(false)
  const [commentsMenuPos, setCommentsMenuPos] = useState<{
    top: number
    right: number
  } | null>(null)
  const commentsMenuAnchorRef = useRef<HTMLDivElement>(null)
  const [versions, setVersions] = useState<VersionEntry[]>([])
  const [versionsLoading, setVersionsLoading] = useState(false)
  const [mwsTableModalOpen, setMwsTableModalOpen] = useState(false)
  const mwsTableInsertRef = useRef<((tableId: string) => void) | null>(null)
  const [graphOpen, setGraphOpen] = useState(false)
  const [wikiLinkModalOpen, setWikiLinkModalOpen] = useState(false)
  const wikiLinkInsertRef = useRef<((page: import('../lib/wikiApi').PageResponse) => void) | null>(null)

  const pageRef = useRef(page)
  const tokenRef = useRef(token)
  const pageTitleRef = useRef(pageTitle)
  const pageDescriptionRef = useRef(pageDescription)
  const bodyBlockIdRef = useRef<string | null>(initialBodyBlockId)
  const editorRef = useRef<Editor | null>(null)
  const docBeforePreviewRef = useRef<JSONContent | null>(null)
  const timeMachinePreviewActiveRef = useRef(false)
  const autosaveTimerRef = useRef(0)

  useEffect(() => {
    pageRef.current = page
  }, [page])
  useEffect(() => {
    tokenRef.current = token
  }, [token])
  useEffect(() => {
    pageTitleRef.current = pageTitle
  }, [pageTitle])
  useEffect(() => {
    pageDescriptionRef.current = pageDescription
  }, [pageDescription])

  useEffect(() => {
    setPageDescription(page.description ?? '')
    setSelectedCommentId(null)
    setLiveComments([])
  }, [page.id])

  const loadCommentsFromApi = useCallback(async () => {
    setCommentsLoading(true)
    setCommentsError(null)
    try {
      const list = await listPageComments(page.id)
      setLiveComments(list.map(mapCommentApiToSidebar))
    } catch (e) {
      setCommentsError(e instanceof Error ? e.message : String(e))
    } finally {
      setCommentsLoading(false)
    }
  }, [page.id])

  useEffect(() => {
    if (rightPanel === 'comments') {
      void loadCommentsFromApi()
    }
  }, [rightPanel, loadCommentsFromApi])

  const loadVersions = useCallback(async () => {
    setVersionsLoading(true)
    try {
      const raw = await listPageVersions(page.id)
      setVersions(raw.map(mapVersionApiToEntry))
    } catch {
      setVersions([])
    } finally {
      setVersionsLoading(false)
    }
  }, [page.id])

  useEffect(() => {
    if (rightPanel === 'timeMachine') {
      void loadVersions()
    }
  }, [rightPanel, loadVersions])

  const handleAddTopLevelComment = useCallback(
    async (body: string) => {
      try {
        const created = await createPageComment(token, page.id, { body })
        setLiveComments((prev) => [mapCommentApiToSidebar(created), ...prev])
      } catch (e) {
        setCommentsError(e instanceof Error ? e.message : String(e))
      }
    },
    [page.id, token],
  )

  const handleAddReply = useCallback(
    async (parentId: string, body: string) => {
      try {
        await createPageComment(token, page.id, { body, parentCommentId: parentId })
        await loadCommentsFromApi()
      } catch (e) {
        setCommentsError(e instanceof Error ? e.message : String(e))
      }
    },
    [loadCommentsFromApi, page.id, token],
  )

  const runAutosaveNow = useCallback(async () => {
    const ed = editorRef.current
    if (!ed) return
    const json = ed.getJSON() as object
    persistLocalDraft(pageRef.current.id, json)
    window.clearTimeout(autosaveTimerRef.current)
    try {
      const { page: next, bodyBlockId } = await pushAutosave(
        tokenRef.current,
        pageRef.current,
        pageTitleRef.current,
        pageDescriptionRef.current,
        json,
        bodyBlockIdRef.current,
      )
      setPage(next)
      pageRef.current = next
      setPageDescription(next.description ?? '')
      if (bodyBlockId) bodyBlockIdRef.current = bodyBlockId
    } catch (err) {
      console.warn('autosave failed', err)
    }
  }, [])

  const queueAutosave = useCallback(() => {
    const ed = editorRef.current
    if (!ed) return
    const json = ed.getJSON() as object
    persistLocalDraft(pageRef.current.id, json)
    window.clearTimeout(autosaveTimerRef.current)
    autosaveTimerRef.current = window.setTimeout(() => {
      void runAutosaveNow()
    }, 850)
  }, [runAutosaveNow])

  useEffect(
    () => () => {
      window.clearTimeout(autosaveTimerRef.current)
    },
    [],
  )

  const toggleCommentsMenu = () => {
    if (commentsMenuOpen) {
      setCommentsMenuOpen(false)
      setCommentsMenuPos(null)
      return
    }
    const el = commentsMenuAnchorRef.current
    if (el) {
      const r = el.getBoundingClientRect()
      setCommentsMenuPos({
        top: r.bottom + 6,
        right: Math.max(12, window.innerWidth - r.right),
      })
    }
    setCommentsMenuOpen(true)
  }

  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null)
  const thread = useMemo(
    () => liveComments.find((c) => c.id === selectedCommentId) ?? null,
    [liveComments, selectedCommentId],
  )

  const commentsPanelState: CommentsSidebarState = commentsLoading
    ? 'loading'
    : commentsError
      ? 'error'
      : selectedCommentId && thread
        ? 'thread'
        : 'list'

  const [previewVersion, setPreviewVersion] = useState<VersionEntry | null>(null)

  const dismissVersionPreview = useCallback(() => {
    const ed = editorRef.current
    const baseline = docBeforePreviewRef.current
    if (ed && baseline) {
      ed.commands.setContent(baseline)
    }
    docBeforePreviewRef.current = null
    timeMachinePreviewActiveRef.current = false
    setPreviewVersion(null)
  }, [])

  const selectVersionEntry = useCallback((e: VersionEntry) => {
    const ed = editorRef.current
    if (!ed) return
    if (!timeMachinePreviewActiveRef.current) {
      docBeforePreviewRef.current = ed.getJSON() as JSONContent
      timeMachinePreviewActiveRef.current = true
    }
    const base = docBeforePreviewRef.current
    if (!base) return
    ed.commands.setContent(withVersionWatermark(base, e.timestamp))
    setPreviewVersion(e)
  }, [])

  const restoreVersionPreview = useCallback(async () => {
    if (!previewVersion) return
    try {
      const result = await restorePageVersion(tokenRef.current, pageRef.current.id, previewVersion.id)
      const restoredDoc = extractTiptapDocFromBlocks(result.page.blocks ?? undefined)
      const newBodyId = findBodyBlockId(result.page.blocks ?? undefined)
      docBeforePreviewRef.current = null
      timeMachinePreviewActiveRef.current = false
      setPreviewVersion(null)
      setPage(result.page)
      pageRef.current = result.page
      if (newBodyId) {
        bodyBlockIdRef.current = newBodyId
        localStorage.setItem(`wikilive:bodyBlockId:${result.page.id}`, newBodyId)
      }
      localStorage.removeItem(`wikilive:draft:${result.page.id}`)
      if (editorRef.current && restoredDoc) {
        editorRef.current.commands.setContent(restoredDoc as JSONContent)
      }
      void loadVersions()
    } catch (err) {
      console.warn('restore failed', err)
    }
  }, [previewVersion, loadVersions])

  useEffect(() => {
    if (previewVersion && rightPanel !== 'timeMachine') {
      dismissVersionPreview()
    }
  }, [rightPanel, previewVersion, dismissVersionPreview])

  const totalCommentCount = useMemo(() => countCommentTree(liveComments), [liveComments])

  const requestInsertImage = useCallback(() => {
    setImageMode('add')
    setImageModalInitialSrc('')
    setImageError(false)
    setImageOpen(true)
  }, [])

  const openImageReplace = useCallback(() => {
    const ed = editorRef.current
    const src = (ed?.getAttributes('image').src as string | undefined) ?? ''
    setImageMode('edit')
    setImageModalInitialSrc(src)
    setImageError(false)
    setImageOpen(true)
  }, [])

  const { users: presenceUsers } = useWikiPresence(page.id, token)

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
      }),
      Placeholder.configure({
        placeholder:
          'Начните вводить содержимое или нажмите / чтобы использовать команды',
        emptyEditorClass: 'is-editor-empty',
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-[#007aff] underline' },
        protocols: ['wikilive'],
        validate: () => true,
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TextAlign.configure({
        types: ['heading', 'paragraph', 'blockquote'],
        defaultAlignment: 'left',
      }),
      WikiImage.configure({
        allowBase64: true,
        HTMLAttributes: { class: 'editor-image' },
        resize: {
          enabled: true,
          directions: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
          minWidth: 64,
          minHeight: 40,
          alwaysPreserveAspectRatio: true,
        },
      }),
      MwsTableEmbed.configure({
        getAuthToken: () => tokenRef.current,
      }),
      SlashCommands.configure({
        requestInsertImage,
        requestInsertMwsTable: () => setMwsTableModalOpen(true),
        requestInsertWikiLink: () => setWikiLinkModalOpen(true),
      }),
      WikiEditorShortcuts.configure({
        requestInsertMwsTable: () => setMwsTableModalOpen(true),
        requestInsertWikiLink: () => setWikiLinkModalOpen(true),
      }),
    ],
    [requestInsertImage],
  )

  const editor = useEditor({
    extensions,
    content: initialDoc as JSONContent,
    editorProps: {
      attributes: {
        class:
          'prose-editor w-full min-w-0 max-w-none text-left [text-align:start] px-2 pb-24 pt-2 sm:px-3',
      },
      handleDOMEvents: {
        click: (_view, event) => {
          const el = (event.target as HTMLElement | null)?.closest?.('a')
          const href = el?.getAttribute?.('href')
          if (!href) return false
          event.preventDefault()
          if (href.startsWith('wikilive://page/')) {
            const id = href.slice('wikilive://page/'.length).trim()
            if (!id) return false
            localStorage.setItem(LS_ACTIVE_PAGE, id)
            window.location.reload()
          } else {
            window.open(href, el?.getAttribute('target') ?? '_blank', 'noopener,noreferrer')
          }
          return true
        },
      },
    },
    onUpdate: () => {
      queueAutosave()
    },
  })

  useEffect(() => {
    if (editor) {
      editorRef.current = editor
      return () => {
        editorRef.current = null
      }
    }
    return undefined
  }, [editor])

  useEffect(() => {
    editor?.setEditable(!previewVersion)
  }, [previewVersion, editor])

  const openLinkModal = () => {
    const href = (editor?.getAttributes('link').href as string | undefined) || ''
    const sel = editor?.state.selection
    const selectedText =
      sel && !sel.empty
        ? editor.state.doc.textBetween(sel.from, sel.to, '')
        : ''
    setLinkDraft({ url: href, text: selectedText })
    setLinkOpen(true)
  }

  const saveLink = (payload: { url: string; text: string; newTab: boolean }) => {
    if (!editor) return
    const attrs = {
      href: payload.url,
      target: payload.newTab ? '_blank' : undefined,
      rel: payload.newTab ? 'noopener noreferrer' : undefined,
    }
    if (editor.state.selection.empty) {
      editor.chain().focus().insertContent(`<a href="${payload.url}">${payload.text}</a>`).run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink(attrs).run()
    }
    setLinkOpen(false)
    void runAutosaveNow()
  }

  const saveImage = useCallback(
    (sources: string[]) => {
      const cleaned = sources.map((s) => s.trim()).filter(Boolean)
      if (!cleaned.length) {
        setImageError(true)
        return
      }
      setImageError(false)
      const ed = editorRef.current
      if (ed) {
        if (imageMode === 'edit' && ed.isActive('image')) {
          ed.chain()
            .focus()
            .updateAttributes('image', {
              src: cleaned[0],
              alt: '',
              width: null,
              height: null,
              align: null,
            })
            .run()
        } else if (cleaned.length === 1) {
          ed.chain().focus().setImage({ src: cleaned[0], alt: '' }).run()
        } else {
          ed.chain()
            .focus()
            .insertContent(
              cleaned.map((src) => ({
                type: 'image',
                attrs: { src, alt: '' },
              })),
            )
            .run()
        }
        queueAutosave()
      }
      setImageOpen(false)
    },
    [imageMode, queueAutosave],
  )

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--color-page-bg)]">
      <div className="relative flex min-h-0 min-w-0 flex-1 bg-[var(--color-page-bg)]">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--color-page-bg)]">
          <div className="w-full shrink-0 bg-[var(--color-canvas)]">
            {onBack && (
              <div className="flex items-center gap-2 border-b border-[var(--color-toolbar-border)] px-3 py-2 sm:px-5 md:px-6 lg:px-8">
                <button
                  type="button"
                  onClick={onBack}
                  className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] text-[var(--color-text-muted)] hover:bg-[var(--color-toolbar-2)] hover:text-[var(--color-text)]"
                >
                  <ArrowLeft size={14} strokeWidth={2} />
                  Все страницы
                </button>
              </div>
            )}
            <DocumentHeader
              title={pageTitle}
              description={pageDescription}
              onTitleChange={(t) => {
                setPageTitle(t)
                pageTitleRef.current = t
                queueAutosave()
              }}
              onDescriptionChange={(d) => {
                setPageDescription(d)
                pageDescriptionRef.current = d
                queueAutosave()
              }}
              className="border-b border-[var(--color-toolbar-border)] bg-[var(--color-canvas)] px-3 pb-4 pt-4 text-left sm:px-5 sm:pt-6 md:px-6 lg:px-8"
            />
            <EditorToolbar
              editor={editor}
              commentsAnchorRef={commentsMenuAnchorRef}
              commentsActive={rightPanel === 'comments'}
              timeMachineActive={rightPanel === 'timeMachine'}
              aiActive={rightPanel === 'ai'}
              commentCount={totalCommentCount}
              presenceUsers={presenceUsers}
              onToggleComments={() =>
                setRightPanel((p) => (p === 'comments' ? 'none' : 'comments'))
              }
              onOpenCommentsMenu={toggleCommentsMenu}
              onToggleTimeMachine={() =>
                setRightPanel((p) => (p === 'timeMachine' ? 'none' : 'timeMachine'))
              }
              onToggleAi={() =>
                setRightPanel((p) => (p === 'ai' ? 'none' : 'ai'))
              }
              onOpenGraph={() => setGraphOpen(true)}
              onExportMd={() => {
                const ed = editorRef.current
                if (!ed) return
                const md = docToMarkdown(ed.getJSON() as object)
                downloadMarkdown(pageTitle || 'page', md)
              }}
              onImage={() => {
                setImageMode('add')
                setImageModalInitialSrc('')
                setImageError(false)
                setImageOpen(true)
              }}
            />
          </div>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--color-page-bg)] px-3 pb-0 pt-0 sm:px-5 md:px-8">
            <div className="relative mx-auto w-full max-w-4xl min-h-full min-w-0 bg-[var(--color-canvas)]">
              <div className="min-h-0 flex-1 px-3 pb-8 pt-5 text-left sm:px-5 sm:pb-10 sm:pt-6 md:px-6 lg:px-8">
                <div className="flex w-full min-w-0 gap-2 lg:gap-3">
                <div className="group/block relative min-w-0 flex-1">
                  <button
                    type="button"
                    className="absolute -left-8 top-1 hidden h-7 w-7 items-center justify-center rounded text-[#9ca3af] hover:bg-[#f3f4f6] group-hover/block:flex"
                    aria-label="Перетаскивание блока"
                  >
                    <GripVertical size={16} />
                  </button>
                  <div className="relative min-w-0 break-words [overflow-wrap:anywhere]">
                    <EditorContent editor={editor} />
                    {editor ? (
                      <BubbleMenu
                        editor={editor}
                        pluginKey={wikiBubbleTextKey}
                        appendTo={() => document.body}
                        options={{
                          placement: 'top',
                        }}
                        shouldShow={({ editor: ed, from, to }) =>
                          from !== to && !ed.isActive('codeBlock') && !ed.isActive('image')
                        }
                      >
                        <div className="pointer-events-auto z-[90] flex items-center gap-0.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1.5 py-1 shadow-[var(--shadow-sheet)]">
                          <BubbleBtn
                            label="Жирный"
                            onClick={() => editor.chain().focus().toggleBold().run()}
                            active={editor.isActive('bold')}
                          >
                            <span className="text-[13px] font-bold">B</span>
                          </BubbleBtn>
                          <BubbleBtn
                            label="Курсив"
                            onClick={() => editor.chain().focus().toggleItalic().run()}
                            active={editor.isActive('italic')}
                          >
                            <span className="text-[13px] font-semibold italic tracking-tight">T</span>
                          </BubbleBtn>
                          <BubbleBtn
                            label="Подчёркивание"
                            onClick={() => editor.chain().focus().toggleUnderline().run()}
                            active={editor.isActive('underline')}
                          >
                            <span className="text-[12px] underline">U</span>
                          </BubbleBtn>
                          <BubbleBtn
                            label="Зачёркнутый"
                            onClick={() => editor.chain().focus().toggleStrike().run()}
                            active={editor.isActive('strike')}
                          >
                            <span className="text-[12px] line-through">S</span>
                          </BubbleBtn>
                          <span className="relative inline-flex h-7 w-7 items-center justify-center rounded hover:bg-[#f3f4f6]">
                            <span className="pointer-events-none text-[12px] font-bold text-[var(--color-red)]">
                              T
                            </span>
                            <input
                              type="color"
                              aria-label="Цвет текста"
                              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                              onChange={(e) =>
                                editor.chain().focus().setColor(e.target.value).run()
                              }
                              onMouseDown={(e) => e.preventDefault()}
                            />
                          </span>
                          <BubbleBtn label="Ссылка" onClick={openLinkModal}>
                            <span className="text-[11px] font-semibold">🔗</span>
                          </BubbleBtn>
                        </div>
                      </BubbleMenu>
                    ) : null}
                    {editor ? (
                      <BubbleMenu
                        editor={editor}
                        pluginKey={wikiBubbleImageKey}
                        appendTo={() => document.body}
                        options={{ placement: 'top' }}
                        shouldShow={({ editor: ed }) => ed.isActive('image')}
                      >
                        <div
                          className="z-[100] flex flex-wrap items-center gap-1 rounded-xl border border-[var(--color-toolbar-border)] bg-[var(--color-toolbar)] px-2 py-1.5 shadow-[var(--shadow-sheet)]"
                          onMouseDown={(e) => e.preventDefault()}
                        >
                          <BubbleBtn
                            label="Маленький (sm)"
                            onClick={() => applyImageAttrs(editor, { width: 280, height: null })}
                          >
                            <span className="px-0.5 text-[12px] font-semibold text-[#374151]">sm</span>
                          </BubbleBtn>
                          <BubbleBtn
                            label="Средний (md)"
                            onClick={() => applyImageAttrs(editor, { width: 480, height: null })}
                          >
                            <span className="px-0.5 text-[12px] font-semibold text-[#374151]">md</span>
                          </BubbleBtn>
                          <BubbleBtn
                            label="На всю ширину"
                            onClick={() => applyImageAttrs(editor, { width: null, height: null })}
                          >
                            <Expand size={16} strokeWidth={2} className="text-[#374151]" />
                          </BubbleBtn>
                          <span className="mx-0.5 h-5 w-px bg-[#d1d5db]" aria-hidden />
                          <BubbleBtn
                            label="Выровнять влево"
                            onClick={() => applyImageAttrs(editor, { align: 'left' })}
                          >
                            <AlignLeft size={16} strokeWidth={2} className="text-[#374151]" />
                          </BubbleBtn>
                          <BubbleBtn
                            label="По центру"
                            onClick={() => applyImageAttrs(editor, { align: 'center' })}
                          >
                            <AlignCenter size={16} strokeWidth={2} className="text-[#374151]" />
                          </BubbleBtn>
                          <BubbleBtn
                            label="Вправо"
                            onClick={() => applyImageAttrs(editor, { align: 'right' })}
                          >
                            <AlignRight size={16} strokeWidth={2} className="text-[#374151]" />
                          </BubbleBtn>
                          <span className="mx-0.5 h-5 w-px bg-[#d1d5db]" aria-hidden />
                          <BubbleBtn label="Заменить изображение" onClick={openImageReplace}>
                            <ImageLucide size={16} strokeWidth={2} className="text-[#374151]" />
                          </BubbleBtn>
                          <BubbleBtn label="Удалить" onClick={() => deleteSelectedImage(editor)}>
                            <Trash2 size={16} strokeWidth={2} className="text-[#dc2626]" />
                          </BubbleBtn>
                        </div>
                      </BubbleMenu>
                    ) : null}
                  </div>
                </div>

                <aside
                  className="hidden w-[48px] shrink-0 border-l border-[var(--color-border-light)] pl-2 lg:flex lg:w-[52px] lg:flex-col lg:items-center lg:pl-3"
                  aria-label="Комментарии в поле"
                >
                  <div className="sticky top-28 flex flex-col items-center gap-10 py-2">
                    {totalCommentCount > 0 ? (
                      <>
                        <div className="flex flex-col items-center gap-1">
                          <ToolbarTooltip side="top" label={commentsToolbarTooltip(totalCommentCount)}>
                            <button
                              type="button"
                              onClick={() => setRightPanel('comments')}
                              className="group/rail flex items-center gap-1.5 rounded-lg bg-[var(--color-purple)] px-2.5 py-1.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-purple-hover-bg)] hover:text-[#5b21b6]"
                              aria-label="Комментарии"
                            >
                              <MessageCircle
                                size={15}
                                strokeWidth={2}
                                className="text-white group-hover/rail:text-[#5b21b6]"
                              />
                              <span className="tabular-nums text-white group-hover/rail:text-[#5b21b6]">
                                {totalCommentCount}
                              </span>
                            </button>
                          </ToolbarTooltip>
                          <div className="h-14 w-px rounded-full bg-[#ddd6fe]" aria-hidden />
                        </div>
                        <ToolbarTooltip side="top" label="Начать обсуждение">
                          <button
                            type="button"
                            onClick={() => setRightPanel('comments')}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-page-bg)] text-[var(--color-text-placeholder)] shadow-sm transition-colors hover:border-[var(--color-purple)] hover:text-[var(--color-purple)]"
                            aria-label="Начать обсуждение"
                          >
                            <MessageCircle size={18} strokeWidth={1.75} />
                          </button>
                        </ToolbarTooltip>
                      </>
                    ) : (
                      <ToolbarTooltip side="top" label="Начать обсуждение">
                        <button
                          type="button"
                          onClick={() => setRightPanel('comments')}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-page-bg)] text-[var(--color-text-placeholder)] shadow-sm transition-colors hover:border-[var(--color-purple)] hover:text-[var(--color-purple)]"
                          aria-label="Начать обсуждение"
                        >
                          <MessageCircle size={18} strokeWidth={1.75} />
                        </button>
                      </ToolbarTooltip>
                    )}
                  </div>
                </aside>
                </div>
              </div>
            </div>
          </div>
        </div>

          {rightPanel === 'timeMachine' ? (
            <TimeMachineSidebar
              entries={versions}
              loading={versionsLoading}
              onClose={() => {
                dismissVersionPreview()
                setRightPanel('none')
              }}
              onSelect={selectVersionEntry}
              selectedId={previewVersion?.id}
            />
          ) : null}

          {rightPanel === 'comments' ? (
            <CommentsSidebar
              state={commentsPanelState}
              comments={liveComments}
              selectedId={selectedCommentId}
              thread={thread}
              loadError={commentsError}
              onClose={() => setRightPanel('none')}
              onSelect={(id) => {
                setSelectedCommentId(id)
              }}
              onBack={() => {
                setSelectedCommentId(null)
              }}
              onRetry={() => void loadCommentsFromApi()}
              onAddTopLevelComment={handleAddTopLevelComment}
              onAddReply={handleAddReply}
            />
          ) : null}

          {rightPanel === 'backlinks' ? (
            <BacklinksSidebar pageId={page.id} onClose={() => setRightPanel('none')} />
          ) : null}

          {rightPanel === 'ai' ? (
            <AiSidebar
              token={token}
              pageTitle={pageTitle}
              pageText={editorRef.current?.getText() ?? ''}
              onClose={() => setRightPanel('none')}
            />
          ) : null}
      </div>

      <InsertMwsTableModal
        open={mwsTableModalOpen}
        onClose={() => setMwsTableModalOpen(false)}
        onInsert={(tableId) => {
          saveRecentTableId(tableId)
          if (mwsTableInsertRef.current) {
            mwsTableInsertRef.current(tableId)
          } else {
            editorRef.current
              ?.chain()
              .focus()
              .insertContent({ type: 'mwsTableEmbed', attrs: { tableId } })
              .run()
          }
        }}
      />

      <InsertWikiLinkModal
        open={wikiLinkModalOpen}
        onClose={() => setWikiLinkModalOpen(false)}
        onInsert={(page) => {
          const href = `wikilive://page/${page.id}`
          editorRef.current
            ?.chain()
            .focus()
            .insertContent(`<a href="${href}">${page.title}</a>`)
            .run()
          void runAutosaveNow()
        }}
      />

      <CommentMenuDropdown
        open={commentsMenuOpen}
        position={commentsMenuPos}
        onClose={() => setCommentsMenuOpen(false)}
        onHistory={() => {
          setHistoryMode('list')
          setHistoryOpen(true)
        }}
        onAccess={() => setAccessOpen(true)}
        onBacklinks={() => {
          setCommentsMenuOpen(false)
          setRightPanel('backlinks')
        }}
      />

      <LinkEditModal
        key={linkOpen ? `${linkDraft.url}-${linkDraft.text}` : 'closed'}
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        onSave={saveLink}
        initialUrl={linkDraft.url}
        initialText={linkDraft.text}
      />

      <ImageModal
        key={imageOpen ? `img-${imageMode}` : 'img-closed'}
        open={imageOpen}
        mode={imageMode}
        initialUrl={imageModalInitialSrc}
        showError={imageError}
        onClose={() => {
          setImageOpen(false)
          setImageError(false)
        }}
        onSave={saveImage}
      />

      {graphOpen && (
        <GraphModal
          pageId={page.id}
          pageTitle={pageTitle}
          doc={editorRef.current ? (editorRef.current.getJSON() as object) : {}}
          onClose={() => setGraphOpen(false)}
        />
      )}

      <AccessCommentsModal open={accessOpen} onClose={() => setAccessOpen(false)} />

      <CommentHistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        comments={historyModalComments}
        mode={historyMode}
      />

      {previewVersion ? (
        <VersionPreviewBar
          versionLabel={previewVersion.timestamp}
          onDismiss={dismissVersionPreview}
          onRestore={restoreVersionPreview}
        />
      ) : null}
    </div>
  )
}

function BubbleBtn({
  children,
  onClick,
  active,
  label,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  label: string
}) {
  return (
    <button
      type="button"
      title={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-7 min-w-7 items-center justify-center rounded px-1 text-[#374151] ${
        active ? 'bg-[#e5e7eb]' : 'hover:bg-[#f3f4f6]'
      }`}
    >
      {children}
    </button>
  )
}
