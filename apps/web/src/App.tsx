import { useCallback, useEffect, useState } from 'react'
import { DocumentEditor } from './components/DocumentEditor'
import { LoadingPage } from './components/LoadingPage'
import { AuthPage } from './components/AuthPage'
import { PagesListPage } from './components/PagesListPage'
import {
  LS_AUTH_TOKEN,
  LS_AUTH_USER,
  LS_ACTIVE_PAGE,
  extractTiptapDocFromBlocks,
  findBodyBlockId,
  getPage,
  type AuthResponse,
  type AuthUser,
  type PageResponse,
} from './lib/wikiApi'

type AppScreen =
  | { phase: 'loading' }
  | { phase: 'auth' }
  | { phase: 'pages'; token: string; user: AuthUser }
  | {
      phase: 'editor'
      token: string
      user: AuthUser
      page: PageResponse
      initialDoc: object
      bodyBlockId: string | null
    }

const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] }
const LS_DRAFT = (pageId: string) => `wikilive:draft:${pageId}`
const LS_BLOCK = (pageId: string) => `wikilive:bodyBlockId:${pageId}`

function loadStoredAuth(): { token: string; user: AuthUser } | null {
  try {
    const token = localStorage.getItem(LS_AUTH_TOKEN)
    const userRaw = localStorage.getItem(LS_AUTH_USER)
    if (!token || !userRaw) return null
    const user = JSON.parse(userRaw) as AuthUser
    // Проверяем не истёк ли токен
    if (user.expiresAt && new Date(user.expiresAt) < new Date()) {
      localStorage.removeItem(LS_AUTH_TOKEN)
      localStorage.removeItem(LS_AUTH_USER)
      return null
    }
    return { token, user }
  } catch {
    return null
  }
}

function saveAuth(res: AuthResponse) {
  const user: AuthUser = {
    userId: res.userId,
    email: res.email,
    displayName: res.displayName,
    expiresAt: res.expiresAt,
  }
  localStorage.setItem(LS_AUTH_TOKEN, res.token)
  localStorage.setItem(LS_AUTH_USER, JSON.stringify(user))
  return user
}

function clearAuth() {
  localStorage.removeItem(LS_AUTH_TOKEN)
  localStorage.removeItem(LS_AUTH_USER)
}

async function loadPageForEditor(
  token: string,
  pageId: string,
): Promise<{
  page: PageResponse
  initialDoc: object
  bodyBlockId: string | null
}> {
  const page = await getPage(pageId)
  const serverDoc = extractTiptapDocFromBlocks(page.blocks ?? undefined)
  let bodyBlockId = findBodyBlockId(page.blocks ?? undefined)
  if (bodyBlockId) localStorage.setItem(LS_BLOCK(page.id), bodyBlockId)
  else bodyBlockId = localStorage.getItem(LS_BLOCK(page.id))

  let initialDoc: object = serverDoc ?? EMPTY_DOC
  const rawDraft = localStorage.getItem(LS_DRAFT(page.id))
  if (rawDraft) {
    try {
      const draft = JSON.parse(rawDraft) as { doc?: object }
      if (draft.doc && typeof draft.doc === 'object') initialDoc = draft.doc
    } catch {
      /* ignore */
    }
  }

  return { page, initialDoc, bodyBlockId }
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>({ phase: 'loading' })

  useEffect(() => {
    const auth = loadStoredAuth()
    if (!auth) {
      setScreen({ phase: 'auth' })
      return
    }

    // Если есть сохранённая страница — сразу открыть редактор
    const pageId = localStorage.getItem(LS_ACTIVE_PAGE)
    if (pageId) {
      loadPageForEditor(auth.token, pageId)
        .then(({ page, initialDoc, bodyBlockId }) => {
          setScreen({
            phase: 'editor',
            token: auth.token,
            user: auth.user,
            page,
            initialDoc,
            bodyBlockId,
          })
        })
        .catch(() => {
          // Страница недоступна — показать список
          localStorage.removeItem(LS_ACTIVE_PAGE)
          setScreen({ phase: 'pages', token: auth.token, user: auth.user })
        })
    } else {
      setScreen({ phase: 'pages', token: auth.token, user: auth.user })
    }
  }, [])

  const handleAuth = useCallback((res: AuthResponse) => {
    const user = saveAuth(res)
    setScreen({ phase: 'pages', token: res.token, user })
  }, [])

  const handleLogout = useCallback(() => {
    clearAuth()
    localStorage.removeItem(LS_ACTIVE_PAGE)
    setScreen({ phase: 'auth' })
  }, [])

  const handleSelectPage = useCallback(
    async (page: PageResponse, token: string, user: AuthUser) => {
      setScreen({ phase: 'loading' })
      try {
        const { page: fullPage, initialDoc, bodyBlockId } = await loadPageForEditor(token, page.id)
        setScreen({ phase: 'editor', token, user, page: fullPage, initialDoc, bodyBlockId })
      } catch {
        setScreen({ phase: 'pages', token, user })
      }
    },
    [],
  )

  const handleBackToPages = useCallback((token: string, user: AuthUser) => {
    localStorage.removeItem(LS_ACTIVE_PAGE)
    setScreen({ phase: 'pages', token, user })
  }, [])

  if (screen.phase === 'loading') return <LoadingPage />

  if (screen.phase === 'auth') return <AuthPage onAuth={handleAuth} />

  if (screen.phase === 'pages') {
    const { token, user } = screen
    return (
      <PagesListPage
        token={token}
        user={user}
        onSelectPage={(page) => void handleSelectPage(page, token, user)}
        onLogout={handleLogout}
      />
    )
  }

  const { token, user, page, initialDoc, bodyBlockId } = screen
  return (
    <div className="min-h-screen w-full bg-[var(--color-page-bg)]">
      <DocumentEditor
        token={token}
        initialPage={page}
        initialDoc={initialDoc}
        initialBodyBlockId={bodyBlockId}
        onBack={() => handleBackToPages(token, user)}
      />
    </div>
  )
}
