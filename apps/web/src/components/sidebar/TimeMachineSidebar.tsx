import { X } from 'lucide-react'
import type { VersionEntry } from '../../types/comment'

type Props = {
  entries: VersionEntry[]
  loading?: boolean
  onClose: () => void
  onSelect: (entry: VersionEntry) => void
  selectedId?: string | null
}

function avatarLetter(entry: VersionEntry): string {
  if (entry.authorInitial) return entry.authorInitial
  const parts = entry.author.trim().split(/\s+/)
  const last = parts[parts.length - 1]
  return (last?.[0] ?? '?').toUpperCase()
}

export function TimeMachineSidebar({ entries, loading, onClose, onSelect, selectedId }: Props) {
  return (
    <aside className="flex w-[min(320px,100%)] shrink-0 flex-col px-3 pb-3 pt-3">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#e8e8ec] bg-[#f3f3f5] shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
        <div className="flex shrink-0 items-center justify-between px-4 py-3.5">
          <h2 className="text-[16px] font-semibold tracking-tight text-[#111827]">Машина времени</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-white/80 hover:text-[#111827]"
            aria-label="Закрыть"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {loading ? (
            <p className="px-3 py-4 text-[13px] text-[#6b7280]">Загрузка…</p>
          ) : !loading && entries.length === 0 ? (
            <p className="px-3 py-4 text-[13px] text-[#6b7280]">Нет сохранённых версий.</p>
          ) : null}
          {entries.map((e) => {
            const active = e.id === selectedId
            const bg = e.avatarBg ?? '#2563eb'
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => onSelect(e)}
                className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                  active
                    ? 'bg-white shadow-[0_2px_12px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.04]'
                    : 'hover:bg-white/70'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-[14px] font-semibold leading-snug text-[#111827]">{e.label}</div>
                  <div className="text-[12px] font-medium tabular-nums text-[#6b7280]">{e.timestamp}</div>
                  <div className="truncate text-[13px] text-[#374151]">{e.author}</div>
                </div>
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white"
                  style={{ backgroundColor: bg }}
                >
                  {avatarLetter(e)}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </aside>
  )
}

type BarProps = {
  versionLabel: string
  onRestore: () => void
  onDismiss: () => void
}

export function VersionPreviewBar({ versionLabel, onRestore, onDismiss }: BarProps) {
  return (
    <div className="fixed bottom-6 left-1/2 z-[120] flex w-[min(720px,calc(100%-32px))] -translate-x-1/2 items-center justify-between gap-4 rounded-xl border border-[#e5e7eb] bg-white px-5 py-3.5 text-[#111827] shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      <div className="min-w-0">
        <div className="text-[14px] font-semibold">Предварительный просмотр</div>
        <div className="truncate text-[12px] text-[#6b7280]">Версия от {versionLabel}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
        >
          Закрыть
        </button>
        <button
          type="button"
          onClick={onRestore}
          className="rounded-lg bg-[#7b61ff] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#6d52f0]"
        >
          Восстановить версию
        </button>
      </div>
    </div>
  )
}
