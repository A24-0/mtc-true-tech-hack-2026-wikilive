import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

const LS_RECENT = 'wikilive:recent-table-ids'

function getRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(LS_RECENT) ?? '[]') as string[]
  } catch {
    return []
  }
}

export function saveRecentTableId(id: string) {
  const current = getRecent().filter((x) => x !== id)
  localStorage.setItem(LS_RECENT, JSON.stringify([id, ...current].slice(0, 6)))
}

type Props = {
  open: boolean
  onClose: () => void
  onInsert: (tableId: string) => void
}

export function InsertMwsTableModal({ open, onClose, onInsert }: Props) {
  const [value, setValue] = useState('')
  const [recent, setRecent] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setValue('')
      setRecent(getRecent())
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  if (!open) return null

  const extractId = (raw: string): string => {
    const trimmed = raw.trim()
    // Вытащить dst... из полной ссылки tables.mws.ru/workbench/dstXXX/...
    const m = trimmed.match(/\/(dst[A-Za-z0-9]+)/)
    return m ? m[1] : trimmed
  }

  const submit = () => {
    const id = extractId(value)
    if (!id) return
    saveRecentTableId(id)
    onInsert(id)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/30 backdrop-blur-[2px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-[min(480px,calc(100%-32px))] rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
        <div className="flex items-center justify-between border-b border-[#f0f0f0] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">Вставить таблицу MWS</h2>
            <p className="mt-0.5 text-[12px] text-[#6b7280]">Введите ID датасета из MWS Tables</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6b7280] hover:bg-[#f3f4f6]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
              placeholder="dst10i9m4zEpiRm0kc"
              className="flex-1 rounded-lg border border-[#d1d5db] bg-[#fafafa] px-3 py-2 font-mono text-[13px] text-[#111827] outline-none focus:border-[#7b61ff] focus:ring-2 focus:ring-[#7b61ff]/20"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!value.trim()}
              className="rounded-lg bg-[#7b61ff] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#6d52f0] disabled:opacity-40"
            >
              Вставить
            </button>
          </div>

          {recent.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#9ca3af]">
                Недавние
              </p>
              <div className="flex flex-col gap-1">
                {recent.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { saveRecentTableId(id); onInsert(id); onClose() }}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-[#f5f3ff]"
                  >
                    <span className="flex-1 truncate font-mono text-[12px] text-[#374151]">{id}</span>
                    <span className="shrink-0 text-[11px] text-[#7b61ff]">Вставить</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
