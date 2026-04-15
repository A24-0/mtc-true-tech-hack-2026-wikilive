import { X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { BacklinkEntry } from '../../lib/wikiApi'
import { LS_ACTIVE_PAGE, fetchBacklinks } from '../../lib/wikiApi'

type Props = {
  pageId: string
  onClose: () => void
}

export function BacklinksSidebar({ pageId, onClose }: Props) {
  const [items, setItems] = useState<BacklinkEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchBacklinks(pageId)
      setItems(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [pageId])

  useEffect(() => {
    void load()
  }, [load])

  const openPage = (id: string) => {
    localStorage.setItem(LS_ACTIVE_PAGE, id)
    window.location.reload()
  }

  return (
    <aside className="flex w-[min(100%,360px)] shrink-0 flex-col border-l border-[#e5e7eb] bg-white shadow-[inset_1px_0_0_rgba(0,0,0,0.02)]">
      <div className="flex items-center justify-between border-b border-[#ececee] px-4 py-3">
        <h2 className="text-[14px] font-semibold text-[#111827]">Обратные ссылки</h2>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6]"
          aria-label="Закрыть"
        >
          <X size={18} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-2">
        {loading ? (
          <p className="px-1 py-2 text-[13px] text-[#6b7280]">Загрузка…</p>
        ) : null}
        {error ? <p className="px-1 py-2 text-[13px] text-red-600">{error}</p> : null}
        {!loading && !error && items.length === 0 ? (
          <p className="px-1 py-2 text-[13px] leading-relaxed text-[#6b7280]">
            Пока никто не ссылается на эту страницу. Добавьте ссылку{' '}
            <span className="font-mono text-[12px]">wikilive://page/&lt;uuid&gt;</span> с другой страницы.
          </p>
        ) : null}
        <ul className="flex flex-col gap-1">
          {items.map((b) => (
            <li key={`${b.sourcePageId}-${b.linkedAt}`}>
              <button
                type="button"
                onClick={() => openPage(b.sourcePageId)}
                className="w-full rounded-lg border border-transparent px-2 py-2 text-left hover:border-[#e5e7eb] hover:bg-[#fafafa]"
              >
                <div className="text-[13px] font-medium text-[#111827]">{b.sourceTitle}</div>
                <div className="mt-0.5 font-mono text-[11px] text-[#9ca3af]">{b.sourcePageId}</div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
