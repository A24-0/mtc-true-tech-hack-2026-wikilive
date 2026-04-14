import { useEffect, useRef, useState } from 'react'
import { Link2, Search, X } from 'lucide-react'
import { listPages, type PageResponse } from '../../lib/wikiApi'

type Props = {
  open: boolean
  onClose: () => void
  onInsert: (page: PageResponse) => void
}

export function InsertWikiLinkModal({ open, onClose, onInsert }: Props) {
  const [pages, setPages] = useState<PageResponse[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setLoading(true)
    listPages()
      .then(setPages)
      .catch(() => setPages([]))
      .finally(() => setLoading(false))
    setTimeout(() => inputRef.current?.focus(), 50)
  }, [open])

  if (!open) return null

  const filtered = pages.filter((p) =>
    p.title.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/30 backdrop-blur-[2px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-[min(480px,calc(100%-32px))] rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
        <div className="flex items-center justify-between border-b border-[#f0f0f0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f5f3ff] text-[#7b61ff]">
              <Link2 size={16} strokeWidth={2} />
            </span>
            <h2 className="text-[15px] font-semibold text-[#111827]">Ссылка на страницу</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#f3f4f6]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-4 pt-3 pb-1">
          <div className="flex items-center gap-2 rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3 py-2 focus-within:border-[#7b61ff] focus-within:ring-2 focus-within:ring-[#7b61ff]/20">
            <Search size={15} className="shrink-0 text-[#9ca3af]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по названию…"
              className="flex-1 bg-transparent text-[13px] text-[#111827] outline-none placeholder:text-[#9ca3af]"
            />
          </div>
        </div>

        <div className="max-h-[300px] overflow-y-auto px-2 pb-3 pt-1">
          {loading ? (
            <p className="px-3 py-4 text-center text-[13px] text-[#6b7280]">Загрузка…</p>
          ) : filtered.length === 0 ? (
            <p className="px-3 py-4 text-center text-[13px] text-[#6b7280]">Страницы не найдены</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {filtered.map((page) => (
                <li key={page.id}>
                  <button
                    type="button"
                    onClick={() => { onInsert(page); onClose() }}
                    className="w-full rounded-xl px-3 py-2.5 text-left hover:bg-[#f5f3ff]"
                  >
                    <div className="text-[13px] font-medium text-[#111827]">{page.title}</div>
                    {page.description && (
                      <div className="mt-0.5 truncate text-[11px] text-[#9ca3af]">{page.description}</div>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
