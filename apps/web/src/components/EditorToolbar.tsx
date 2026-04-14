import type { Editor } from '@tiptap/react'
import { useEditorState } from '@tiptap/react'
import type { RefObject } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bot,
  ChevronDown,
  Download,
  History,
  Image as ImageIcon,
  List,
  ListChecks,
  ListOrdered,
  MessageCircle,
  Network,
  Quote,
  Redo2,
  Undo2,
} from 'lucide-react'
import { commentsToolbarTooltip } from '../lib/commentUi'
import { ToolbarTooltip } from './ToolbarTooltip'
import type { PresenceUser } from '../hooks/useWikiPresence'

function TbBtn({
  active,
  onClick,
  children,
  disabled,
}: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-8 min-w-8 items-center justify-center rounded-md text-[var(--color-icon-muted)] disabled:opacity-40 ${
        active ? 'bg-[var(--color-toolbar-border)]' : 'hover:bg-[var(--color-toolbar-2)]'
      }`}
    >
      {children}
    </button>
  )
}

function Group({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-0.5 rounded-[10px] border border-[var(--color-toolbar-border)] bg-[var(--color-toolbar-2)]/95 p-0.5">
      {children}
    </span>
  )
}

function VDivider() {
  return (
    <div className="mx-1 hidden h-6 w-px shrink-0 self-center bg-[var(--color-border)] sm:block" aria-hidden />
  )
}

function Gap() {
  return <div className="w-2 shrink-0" aria-hidden />
}

const AVATAR_COLORS = ['#3b82f6', '#7b61ff', '#10b981', '#f59e0b', '#ec4899', '#6366f1']

function presenceColor(userId: string): string {
  let h = 0
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

type Props = {
  editor: Editor | null
  onImage?: () => void
  commentsAnchorRef?: RefObject<HTMLDivElement | null>
  commentsActive?: boolean
  timeMachineActive?: boolean
  aiActive?: boolean
  commentCount?: number
  presenceUsers?: PresenceUser[]
  onToggleComments?: () => void
  onOpenCommentsMenu?: () => void
  onToggleTimeMachine?: () => void
  onToggleAi?: () => void
  onOpenGraph?: () => void
  onExportMd?: () => void
}

export function EditorToolbar({
  editor,
  onImage,
  commentsAnchorRef,
  commentsActive,
  timeMachineActive,
  aiActive,
  commentCount = 0,
  presenceUsers = [],
  onToggleComments,
  onOpenCommentsMenu,
  onToggleTimeMachine,
  onToggleAi,
  onOpenGraph,
  onExportMd,
}: Props) {
  const textColor =
    useEditorState({
      editor,
      selector: ({ editor: ed }) => {
        if (!ed) return '#111827'
        const c = ed.getAttributes('textStyle')?.color as string | undefined
        return typeof c === 'string' && /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(c) ? c : '#111827'
      },
    }) ?? '#111827'

  if (!editor) return null

  const chain = () => editor.chain().focus()

  return (
    <div className="flex w-full min-h-[44px] min-w-0 shrink-0 items-stretch border-b border-[var(--color-toolbar-border)] bg-[var(--color-toolbar)] px-2 py-1.5 sm:px-4 md:px-5">
      <div className="flex shrink-0 items-center gap-0.5 pr-2 sm:pr-4">
        <Group>
          <ToolbarTooltip label="Отменить">
            <TbBtn onClick={() => chain().undo().run()} disabled={!editor.can().undo()}>
              <Undo2 size={17} strokeWidth={1.75} />
            </TbBtn>
          </ToolbarTooltip>
          <ToolbarTooltip label="Повторить">
            <TbBtn onClick={() => chain().redo().run()} disabled={!editor.can().redo()}>
              <Redo2 size={17} strokeWidth={1.75} />
            </TbBtn>
          </ToolbarTooltip>
        </Group>
        <VDivider />
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-start overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--color-border)]">
        <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-y-1 px-1">
          <Group>
            <ToolbarTooltip label="Жирный">
              <TbBtn onClick={() => chain().toggleBold().run()} active={editor.isActive('bold')}>
                <span className="text-[15px] font-bold">B</span>
              </TbBtn>
            </ToolbarTooltip>
            <ToolbarTooltip label="Курсив">
              <TbBtn
                onClick={() => chain().toggleItalic().run()}
                active={editor.isActive('italic')}
              >
                <span className="text-[15px] font-semibold italic tracking-tight">T</span>
              </TbBtn>
            </ToolbarTooltip>
            <ToolbarTooltip label="Зачёркнутый">
              <TbBtn
                onClick={() => chain().toggleStrike().run()}
                active={editor.isActive('strike')}
              >
                <span className="relative text-[14px] font-semibold leading-none">
                  T
                  <span
                    className="pointer-events-none absolute left-0 right-0 top-[52%] h-[2px] -translate-y-1/2 bg-current"
                    aria-hidden
                  />
                </span>
              </TbBtn>
            </ToolbarTooltip>
            <ToolbarTooltip label="Подчёркнутый">
              <TbBtn
                onClick={() => chain().toggleUnderline().run()}
                active={editor.isActive('underline')}
              >
                <span className="text-[15px] font-semibold underline decoration-2 underline-offset-2">
                  U
                </span>
              </TbBtn>
            </ToolbarTooltip>
            <ToolbarTooltip label="Цвет текста">
              <span className="relative inline-flex h-8 min-w-8 items-center justify-center rounded-md text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]">
                <span className="pointer-events-none text-[14px] font-bold text-[var(--color-red)]">T</span>
                <input
                  type="color"
                  aria-label="Цвет текста"
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  value={textColor}
                  onChange={(e) => chain().setColor(e.target.value).run()}
                  onMouseDown={(e) => e.preventDefault()}
                />
              </span>
            </ToolbarTooltip>
          </Group>

          <Gap />

          <Group>
            <ToolbarTooltip label="Обычный текст">
              <TbBtn
                onClick={() => chain().setParagraph().run()}
                active={editor.isActive('paragraph')}
              >
                <span className="text-[14px] font-semibold">T</span>
              </TbBtn>
            </ToolbarTooltip>
          </Group>

          <Gap />

          <Group>
            <TbBtn
              onClick={() => chain().toggleHeading({ level: 1 }).run()}
              active={editor.isActive('heading', { level: 1 })}
            >
              <span className="text-[13px] font-bold tracking-tight">
                H<span className="text-[10px] font-bold align-sub">1</span>
              </span>
            </TbBtn>
            <TbBtn
              onClick={() => chain().toggleHeading({ level: 2 }).run()}
              active={editor.isActive('heading', { level: 2 })}
            >
              <span className="text-[13px] font-bold tracking-tight">
                H<span className="text-[10px] font-bold align-sub">2</span>
              </span>
            </TbBtn>
            <TbBtn
              onClick={() => chain().toggleHeading({ level: 3 }).run()}
              active={editor.isActive('heading', { level: 3 })}
            >
              <span className="text-[13px] font-bold tracking-tight">
                H<span className="text-[10px] font-bold align-sub">3</span>
              </span>
            </TbBtn>
          </Group>

          <Gap />

          <Group>
            <TbBtn
              onClick={() => chain().setTextAlign('left').run()}
              active={editor.isActive({ textAlign: 'left' })}
            >
              <AlignLeft size={17} strokeWidth={1.75} />
            </TbBtn>
            <TbBtn
              onClick={() => chain().setTextAlign('center').run()}
              active={editor.isActive({ textAlign: 'center' })}
            >
              <AlignCenter size={17} strokeWidth={1.75} />
            </TbBtn>
            <TbBtn
              onClick={() => chain().setTextAlign('right').run()}
              active={editor.isActive({ textAlign: 'right' })}
            >
              <AlignRight size={17} strokeWidth={1.75} />
            </TbBtn>
          </Group>

          <Gap />

          <Group>
            <TbBtn
              onClick={() => chain().toggleOrderedList().run()}
              active={editor.isActive('orderedList')}
            >
              <ListOrdered size={17} strokeWidth={1.75} />
            </TbBtn>
            <TbBtn
              onClick={() => chain().toggleBulletList().run()}
              active={editor.isActive('bulletList')}
            >
              <List size={17} strokeWidth={1.75} />
            </TbBtn>
            <TbBtn onClick={() => chain().toggleTaskList().run()} active={editor.isActive('taskList')}>
              <ListChecks size={17} strokeWidth={1.75} />
            </TbBtn>
          </Group>

          <Gap />

          <Group>
            <ToolbarTooltip label="Упоминание">
              <TbBtn onClick={() => chain().insertContent('@').run()}>
                <span className="text-[15px] font-semibold">@</span>
              </TbBtn>
            </ToolbarTooltip>
            <ToolbarTooltip label="Блок кода">
              <TbBtn
                onClick={() => chain().toggleCodeBlock().run()}
                active={editor.isActive('codeBlock')}
              >
                <span className="font-mono text-[12px] font-semibold text-[var(--color-icon-muted)]">&lt;/&gt;</span>
              </TbBtn>
            </ToolbarTooltip>
            <ToolbarTooltip label="Цитата">
              <TbBtn
                onClick={() => chain().toggleBlockquote().run()}
                active={editor.isActive('blockquote')}
              >
                <Quote size={17} strokeWidth={1.75} />
              </TbBtn>
            </ToolbarTooltip>
            <ToolbarTooltip label="Изображение">
              <TbBtn onClick={() => onImage?.()}>
                <ImageIcon size={17} strokeWidth={1.75} />
              </TbBtn>
            </ToolbarTooltip>
          </Group>
        </div>
      </div>

      <div
        ref={commentsAnchorRef}
        className="flex shrink-0 items-center gap-1 border-l border-[var(--color-toolbar-border)] pl-2 sm:gap-2 sm:pl-4"
      >
        <ToolbarTooltip side="top" label={commentsToolbarTooltip(commentCount)}>
          <button
            type="button"
            onClick={onToggleComments}
            className={`group/comm inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium transition-colors sm:px-2.5 ${
              commentCount > 0
                ? commentsActive
                  ? 'bg-[var(--color-purple)] text-white shadow-sm ring-2 ring-[var(--color-purple)]/30'
                  : 'bg-[var(--color-purple)] text-white shadow-sm hover:bg-[var(--color-purple-hover-bg)] hover:text-[#5b21b6]'
                : commentsActive
                  ? 'bg-[var(--color-toolbar-border)] text-[var(--color-text)]'
                  : 'text-[var(--color-icon-muted)] hover:bg-[var(--color-purple-soft)] hover:text-[var(--color-purple)]'
            }`}
          >
            <MessageCircle
              size={17}
              strokeWidth={commentCount > 0 ? 2 : 1.75}
              className={`shrink-0 ${
                commentCount > 0
                  ? 'text-white group-hover/comm:text-[#5b21b6]'
                  : 'group-hover/comm:text-[var(--color-purple)]'
              }`}
            />
            <span
              className={`hidden whitespace-nowrap sm:inline ${
                commentCount > 0 ? 'text-white group-hover/comm:text-[#5b21b6]' : ''
              }`}
            >
              Комментарии
            </span>
            {commentCount > 0 ? (
              <span className="min-w-[1.25rem] rounded-md px-1 py-0.5 text-center text-[11px] font-semibold tabular-nums text-white group-hover/comm:text-[#5b21b6]">
                {commentCount}
              </span>
            ) : null}
          </button>
        </ToolbarTooltip>
        <button
          type="button"
          onClick={onOpenCommentsMenu}
          className="flex h-9 w-8 items-center justify-center rounded-md text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]"
          aria-label="Меню комментариев"
        >
          <ChevronDown size={18} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onToggleTimeMachine}
          className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-[13px] font-semibold text-[var(--color-purple)] sm:px-2.5 ${
            timeMachineActive ? 'bg-[var(--color-purple-hover-bg)]' : 'hover:bg-[var(--color-purple-hover-bg)]/60'
          }`}
        >
          <History size={17} strokeWidth={1.75} className="shrink-0" />
          <span className="whitespace-nowrap">История</span>
        </button>

        <ToolbarTooltip side="top" label="Граф связей">
          <button
            type="button"
            onClick={onOpenGraph}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-[13px] font-semibold text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] sm:px-2.5"
          >
            <Network size={17} strokeWidth={1.75} className="shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">Граф</span>
          </button>
        </ToolbarTooltip>

        <ToolbarTooltip side="top" label="Скачать как Markdown">
          <button
            type="button"
            onClick={onExportMd}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-[13px] font-semibold text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] sm:px-2.5"
          >
            <Download size={17} strokeWidth={1.75} className="shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">.md</span>
          </button>
        </ToolbarTooltip>

        <ToolbarTooltip side="top" label="ИИ-ассистент">
          <button
            type="button"
            onClick={onToggleAi}
            className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-[13px] font-semibold sm:px-2.5 ${
              aiActive
                ? 'bg-[#7b61ff] text-white'
                : 'text-[#7b61ff] hover:bg-[var(--color-purple-hover-bg)]/60'
            }`}
          >
            <Bot size={17} strokeWidth={1.75} className="shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">ИИ</span>
          </button>
        </ToolbarTooltip>

        {presenceUsers.length > 0 && (
          <ToolbarTooltip
            side="top"
            label={`Онлайн: ${presenceUsers.map((u) => u.label).join(', ')}`}
          >
            <div className="flex items-center">
              {presenceUsers.slice(0, 4).map((u, i) => (
                <div
                  key={u.userId}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold text-white"
                  style={{
                    backgroundColor: presenceColor(u.userId),
                    marginLeft: i === 0 ? 0 : -8,
                    zIndex: 10 - i,
                  }}
                >
                  {(u.label[0] ?? '?').toUpperCase()}
                </div>
              ))}
              {presenceUsers.length > 4 && (
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#e5e7eb] text-[10px] font-bold text-[#374151]"
                  style={{ marginLeft: -8 }}
                >
                  +{presenceUsers.length - 4}
                </div>
              )}
            </div>
          </ToolbarTooltip>
        )}
      </div>
    </div>
  )
}
