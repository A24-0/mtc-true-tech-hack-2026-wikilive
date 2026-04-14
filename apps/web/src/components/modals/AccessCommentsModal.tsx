import { X } from 'lucide-react'
import { useState } from 'react'

type Props = {
  open: boolean
  onClose: () => void
}

export function AccessCommentsModal({ open, onClose }: Props) {
  const [who, setWho] = useState<'all' | 'creator'>('all')
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/35 p-4"
      role="dialog"
      aria-modal
    >
      <div className="w-full max-w-[400px] rounded-[10px] bg-white p-6 shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-bold text-[#111827]">Доступ к комментариям</h2>
            <p className="mt-1 text-[14px] text-[#6b7280]">Укажите, кто может комментировать</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6]"
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        </div>
        <label className="mb-3 flex cursor-pointer items-center gap-3 rounded-lg border border-transparent px-1 py-2 hover:bg-[#fafafa]">
          <input
            type="radio"
            name="access"
            checked={who === 'all'}
            onChange={() => setWho('all')}
            className="h-4 w-4 border-[#d1d5db] text-[#007aff]"
          />
          <span className="text-[15px] text-[#111827]">Все пользователи</span>
        </label>
        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-transparent px-1 py-2 hover:bg-[#fafafa]">
          <input
            type="radio"
            name="access"
            checked={who === 'creator'}
            onChange={() => setWho('creator')}
            className="h-4 w-4 border-[#d1d5db] text-[#007aff]"
          />
          <span className="text-[15px] text-[#111827]">Только создатель страницы</span>
        </label>
      </div>
    </div>
  )
}
