import { useCallback, useEffect, useState } from 'react'
import {
  LS_ACTIVE_PAGE,
  TIPTAP_BLOCK_TYPE,
  autosavePage,
  clearWikiClientStorage,
  createPage,
  extractTiptapDocFromBlocks,
  fetchDemoToken,
  findBodyBlockId,
  getPage,
  type PageResponse,
} from '../lib/wikiApi'
const LS_DRAFT = (pageId: string) => `wikilive:draft:${pageId}`
const LS_BLOCK = (pageId: string) => `wikilive:bodyBlockId:${pageId}`

export type WikiBoot =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | {
      phase: 'ready'
      token: string
      page: PageResponse
      initialDoc: object
      bodyBlockId: string | null
    }

const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] }

export function useWikiWorkspace() {
  const [boot, setBoot] = useState<WikiBoot>({ phase: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      setBoot({ phase: 'loading' })
      try {
        const params = new URLSearchParams(window.location.search)
        if (params.get('clean') === '1') {
          clearWikiClientStorage()
          params.delete('clean')
          const q = params.toString()
          window.history.replaceState(
            null,
            '',
            `${window.location.pathname}${q ? `?${q}` : ''}${window.location.hash}`,
          )
        }

        const { accessToken } = await fetchDemoToken()
        let pageId = localStorage.getItem(LS_ACTIVE_PAGE)
        let page: PageResponse

        if (pageId) {
          try {
            page = await getPage(pageId)
          } catch {
            pageId = null
          }
        }

        if (!pageId) {
          page = await createPage(accessToken, 'Новая страница')
          localStorage.setItem(LS_ACTIVE_PAGE, page.id)
        } else {
          page = await getPage(pageId)
        }

        if (cancelled) return

        const serverDoc = extractTiptapDocFromBlocks(page.blocks ?? undefined)
        let bodyBlockId = findBodyBlockId(page.blocks ?? undefined)
        if (bodyBlockId) localStorage.setItem(LS_BLOCK(page.id), bodyBlockId)
        else bodyBlockId = localStorage.getItem(LS_BLOCK(page.id))

        let initialDoc: object | null = serverDoc
        const rawDraft = localStorage.getItem(LS_DRAFT(page.id))
        if (rawDraft) {
          try {
            const draft = JSON.parse(rawDraft) as { doc?: object }
            if (draft.doc && typeof draft.doc === 'object') initialDoc = draft.doc
          } catch {
            /* ignore */
          }
        }

        if (!initialDoc) initialDoc = EMPTY_DOC

        setBoot({
          phase: 'ready',
          token: accessToken,
          page,
          initialDoc,
          bodyBlockId,
        })
      } catch (e) {
        if (!cancelled) {
          setBoot({
            phase: 'error',
            message: e instanceof Error ? e.message : String(e),
          })
        }
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return { boot, retry }
}

export function persistLocalDraft(pageId: string, doc: object) {
  localStorage.setItem(
    LS_DRAFT(pageId),
    JSON.stringify({ doc, savedAt: Date.now() }),
  )
}

export async function pushAutosave(
  token: string,
  page: PageResponse,
  title: string,
  description: string,
  doc: object,
  bodyBlockId: string | null,
): Promise<{ page: PageResponse; bodyBlockId: string | null }> {
  const nextRevision = page.currentRevision + 1
  const blockId = bodyBlockId
  const blocks = [
    {
      id: blockId,
      parentBlockId: null,
      blockType: TIPTAP_BLOCK_TYPE,
      content: { doc },
      position: 0,
      fileAssetId: null,
    },
  ]

  const updated = await autosavePage(token, page.id, {
    title,
    description,
    currentRevision: nextRevision,
    blocks,
  })

  const newBodyId = findBodyBlockId(updated.blocks ?? undefined)
  if (newBodyId) localStorage.setItem(LS_BLOCK(updated.id), newBodyId)

  return { page: updated, bodyBlockId: newBodyId ?? blockId }
}
