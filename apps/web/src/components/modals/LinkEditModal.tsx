import { Link2, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'

const purple = '#7b61ff'

type Props = {
  open: boolean
  onClose: () => void
  initialUrl?: string
  initialText?: string
  onSave: (payload: { url: string; text: string; newTab: boolean }) => void
  primaryDisabled?: boolean
}

export function LinkEditModal({
  open,
  onClose,
  initialUrl = '',
  initialText = 'Текст ссылки',
  onSave,
  primaryDisabled,
}: Props) {
  const id = useId()
  const [text, setText] = useState(initialText)
  const [href, setHref] = useState(initialUrl)
  const [newTab, setNewTab] = useState(true)

  useEffect(() => {
    if (!open) return
    setText(initialText || 'Текст ссылки')
    setHref(initialUrl || '')
  }, [open, initialText, initialUrl])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[250] flex items-center justify-center bg-black/25 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal
      aria-labelledby={`${id}-title`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#e8e8ec] bg-[#f3f3f5] shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-black/[0.04] text-[#7b61ff]">
              <Link2 size={20} strokeWidth={1.75} />
            </span>
            <h2 id={`${id}-title`} className="text-[17px] font-semibold tracking-tight text-[#111827]">
              Ссылка
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-white/90 hover:text-[#111827]"
            aria-label="Закрыть"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        <div className="mx-3 mb-3 space-y-4 rounded-xl border border-[#e8e8ec] bg-white px-4 py-5 shadow-sm">
          <div>
            <label htmlFor={`${id}-text`} className="mb-1.5 block text-[12px] font-semibold text-[#6b7280]">
              Текст
            </label>
            <input
              id={`${id}-text`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3 py-2.5 text-[14px] outline-none focus:border-[#d4d4d8] focus:ring-2 focus:ring-[#7b61ff]/25"
            />
          </div>
          <div>
            <label htmlFor={`${id}-href`} className="mb-1.5 block text-[12px] font-semibold text-[#6b7280]">
              URL
            </label>
            <input
              id={`${id}-href`}
              value={href}
              onChange={(e) => setHref(e.target.value)}
              className="w-full rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3 py-2.5 text-[14px] outline-none focus:border-[#d4d4d8] focus:ring-2 focus:ring-[#7b61ff]/25"
              placeholder="https://…"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#374151]">
            <input
              type="checkbox"
              checked={newTab}
              onChange={(e) => setNewTab(e.target.checked)}
              className="h-4 w-4 rounded border-[#d1d5db]"
              style={{ accentColor: purple }}
            />
            Открывать в новой вкладке
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#e8e8ec] bg-[#f3f3f5] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-[14px] font-semibold text-[#374151] transition-colors hover:bg-white"
          >
            Отмена
          </button>
          <button
            type="button"
            disabled={primaryDisabled}
            onClick={() => onSave({ url: href, text, newTab })}
            style={{ backgroundColor: primaryDisabled ? '#d1d5db' : purple }}
            className={`rounded-xl px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm transition-opacity ${
              primaryDisabled ? 'cursor-not-allowed' : 'hover:opacity-95'
            }`}
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  )
}
