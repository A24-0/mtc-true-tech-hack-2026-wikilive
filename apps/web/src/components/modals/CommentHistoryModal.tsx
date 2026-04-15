import { Clock, Link2, Lock, Paperclip, Send, Smile, X } from 'lucide-react'
import { useState } from 'react'
import type { Comment } from '../../types/comment'

function Avatar({
  color,
  initial,
}: {
  color: string
  initial?: string
}) {
  return (
    <div
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white"
      style={{ backgroundColor: color }}
    >
      {initial ? initial : <span className="text-lg leading-none">👤</span>}
    </div>
  )
}

function CommentBlock({
  c,
  depth = 0,
}: {
  c: Comment
  depth?: number
}) {
  return (
    <div className={depth ? 'ml-6 border-l border-[#e5e5e5] pl-4' : ''}>
      <div className="flex gap-3 py-3">
        <Avatar color={c.user.avatarColor} initial={c.user.initial} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-[15px] font-bold text-black">{c.user.name}</span>
              <span className="ml-2 text-[13px] text-[#8e8e93]">ID: {c.user.id}</span>
            </div>
            <time className="text-[12px] text-[#8e8e93]">{c.timestamp}</time>
          </div>
          <p className="mt-1.5 text-[14px] leading-relaxed text-black">{c.text}</p>
          {c.attachments?.length ? (
            <div className="mt-3">
              {c.attachments.map((a) => (
                <div key={a.fileName} className="inline-block">
                  <div className="overflow-hidden rounded-lg border border-[#e5e5e5]">
                    {a.thumbUrl ? (
                      <img src={a.thumbUrl} alt="" className="h-20 w-28 object-cover" />
                    ) : null}
                  </div>
                  <a
                    href={a.url}
                    className="mt-1 inline-flex text-[13px] font-medium text-[#007aff] hover:underline"
                  >
                    {a.fileName} · {a.size}
                  </a>
                </div>
              ))}
            </div>
          ) : null}
          <div className="mt-2 flex gap-4 text-[13px] font-medium text-[#007aff]">
            <button type="button" className="hover:underline">
              Ответить
            </button>
            <button type="button" className="hover:underline">
              Показать еще
            </button>
          </div>
        </div>
      </div>
      {c.replies?.map((r) => (
        <CommentBlock key={r.id} c={r} depth={depth + 1} />
      ))}
    </div>
  )
}

type ViewMode = 'list' | 'compose' | 'empty'

type Props = {
  open: boolean
  onClose: () => void
  comments: Comment[]
  mode?: ViewMode
}

export function CommentHistoryModal({
  open,
  onClose,
  comments,
  mode = 'list',
}: Props) {
  const [draft, setDraft] = useState('')
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[#2b2b2b]/80 p-4"
      role="dialog"
      aria-modal
    >
      <div className="flex max-h-[min(640px,90vh)] w-full max-w-[520px] flex-col rounded-[10px] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.25)]">
        <div className="flex shrink-0 items-center justify-between border-b border-[#e5e5e5] px-5 py-4">
          <h2 className="text-[17px] font-bold text-black">История комментариев</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6]"
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        </div>

        {mode === 'empty' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 py-16">
            <p className="text-center text-[15px] text-[#6b7280]">Результатов не найдено</p>
            <button
              type="button"
              className="rounded-lg bg-[#7b61ff] px-8 py-3 text-[15px] font-semibold text-white shadow-sm hover:opacity-95"
            >
              Написать сообщение
            </button>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-5">
              {mode === 'list' || mode === 'compose'
                ? comments.map((c) => <CommentBlock key={c.id} c={c} />)
                : null}
            </div>
            {mode === 'compose' ? (
              <div className="shrink-0 border-t border-[#e5e5e5] p-4">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-lg border border-[#e5e7eb] px-3 py-2.5 text-[14px] outline-none ring-[#007aff] focus:ring-2"
                  placeholder="Написать комментарий…"
                />
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6]"
                    >
                      <Paperclip size={18} />
                    </button>
                    <button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6]"
                    >
                      <Smile size={18} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#007aff] text-white hover:opacity-95"
                    aria-label="Отправить"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

export function CommentMenuDropdown({
  open,
  position,
  onHistory,
  onAccess,
  onBacklinks,
  onClose,
}: {
  open: boolean
  position: { top: number; right: number } | null
  onHistory: () => void
  onAccess: () => void
  onBacklinks?: () => void
  onClose: () => void
}) {
  if (!open || !position) return null
  return (
    <>
      <button
        type="button"
        aria-label="Закрыть меню"
        className="fixed inset-0 z-[150]"
        onClick={onClose}
      />
      <div
        className="fixed z-[160] min-w-[240px] overflow-hidden rounded-lg border border-[#e5e5e5] bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
        style={{
          top: position.top,
          right: position.right,
        }}
      >
        <button
          type="button"
          onClick={() => {
            onHistory()
            onClose()
          }}
          className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[14px] text-[#111827] hover:bg-[#f5f5f7]"
        >
          <Clock size={18} className="text-[#6b7280]" />
          История комментариев
        </button>
        <button
          type="button"
          onClick={() => {
            onAccess()
            onClose()
          }}
          className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[14px] text-[#111827] hover:bg-[#f5f5f7]"
        >
          <Lock size={18} className="text-[#6b7280]" />
          Доступ к комментариям
        </button>
        {onBacklinks ? (
          <button
            type="button"
            onClick={() => {
              onBacklinks()
              onClose()
            }}
            className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[14px] text-[#111827] hover:bg-[#f5f5f7]"
          >
            <Link2 size={18} className="text-[#6b7280]" />
            Обратные ссылки
          </button>
        ) : null}
      </div>
    </>
  )
}
