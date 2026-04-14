import { useCallback, useEffect, useState } from 'react'
import { FileText, LogOut, Plus, Trash2 } from 'lucide-react'
import {
  createPage,
  deletePage,
  listPages,
  LS_ACTIVE_PAGE,
  type AuthUser,
  type PageResponse,
} from '../lib/wikiApi'

type Props = {
  token: string
  user: AuthUser
  onSelectPage: (page: PageResponse) => void
  onLogout: () => void
}

export function PagesListPage({ token, user, onSelectPage, onLogout }: Props) {
  const [pages, setPages] = useState<PageResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [showNewForm, setShowNewForm] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await listPages()
      setPages(list)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const title = newTitle.trim() || 'Новая страница'
    setCreating(true)
    try {
      const page = await createPage(token, title)
      setPages((prev) => [...prev, page])
      setShowNewForm(false)
      setNewTitle('')
      localStorage.setItem(LS_ACTIVE_PAGE, page.id)
      onSelectPage(page)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (page: PageResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm(`Удалить страницу «${page.title}»?`)) return
    setDeletingId(page.id)
    try {
      await deletePage(token, page.id)
      setPages((prev) => prev.filter((p) => p.id !== page.id))
      if (localStorage.getItem(LS_ACTIVE_PAGE) === page.id) {
        localStorage.removeItem(LS_ACTIVE_PAGE)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setDeletingId(null)
    }
  }

  const handleSelect = (page: PageResponse) => {
    localStorage.setItem(LS_ACTIVE_PAGE, page.id)
    onSelectPage(page)
  }

  const formatDate = (iso: string | null | undefined) => {
    if (!iso) return null
    const d = new Date(iso)
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d)
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--color-page-bg)]">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-5">
        <span className="text-[16px] font-bold text-[var(--color-text)]">WikiLive</span>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-[13px] font-medium text-[var(--color-text)]">
              {user.displayName}
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)]">{user.email}</span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Выйти"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-toolbar-2)] hover:text-[var(--color-text)]"
          >
            <LogOut size={16} strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-[20px] font-bold text-[var(--color-text)]">Страницы</h2>
          <button
            type="button"
            onClick={() => setShowNewForm(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--color-purple)] px-4 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus size={15} strokeWidth={2.5} />
            Создать
          </button>
        </div>

        {showNewForm && (
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="mb-4 flex gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 shadow-[var(--shadow-sheet)]"
          >
            <input
              type="text"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Название страницы"
              className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-page-bg)] px-3 py-2 text-[14px] text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-placeholder)] focus:border-[var(--color-purple)]"
            />
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-[var(--color-purple)] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {creating ? '…' : 'Создать'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewForm(false)
                setNewTitle('')
              }}
              className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-[13px] text-[var(--color-text-muted)] hover:bg-[var(--color-toolbar-2)]"
            >
              Отмена
            </button>
          </form>
        )}

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-purple)]" />
          </div>
        ) : pages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
            <FileText size={40} strokeWidth={1} className="text-[var(--color-text-placeholder)]" />
            <p className="text-[14px] text-[var(--color-text-muted)]">Страниц пока нет</p>
            <button
              type="button"
              onClick={() => setShowNewForm(true)}
              className="rounded-lg bg-[var(--color-purple)] px-5 py-2 text-[13px] font-semibold text-white hover:opacity-90"
            >
              Создать первую страницу
            </button>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {pages.map((page) => (
              <li key={page.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(page)}
                  disabled={deletingId === page.id}
                  className="group flex w-full items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-3 text-left shadow-[var(--shadow-sheet)] transition-colors hover:border-[var(--color-purple)]/40 hover:bg-[var(--color-purple-soft)] disabled:opacity-50"
                >
                  <FileText
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-purple)]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-[var(--color-text)]">
                      {page.title || 'Без названия'}
                    </p>
                    {page.lastAutosavedAt && (
                      <p className="text-[12px] text-[var(--color-text-muted)]">
                        Изменено {formatDate(page.lastAutosavedAt)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    title="Удалить"
                    onClick={(e) => void handleDelete(page, e)}
                    disabled={deletingId === page.id}
                    className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg opacity-0 transition-opacity hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 disabled:opacity-40"
                  >
                    {deletingId === page.id ? (
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border border-[var(--color-border)] border-t-red-400" />
                    ) : (
                      <Trash2 size={14} strokeWidth={1.75} />
                    )}
                  </button>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
