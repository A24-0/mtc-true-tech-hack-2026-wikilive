import {
  Check,
  ChevronLeft,
  Loader2,
  MoreHorizontal,
  Reply,
  Send,
  ThumbsUp,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { SidebarComment } from '../../types/comment'

export type CommentsSidebarState = 'empty' | 'loading' | 'error' | 'list' | 'thread'

const accent = '#7b61ff'

type Props = {
  state: CommentsSidebarState
  comments: SidebarComment[]
  selectedId: string | null
  thread: SidebarComment | null
  loadError?: string | null
  onClose?: () => void
  onSelect: (id: string) => void
  onBack: () => void
  onRetry?: () => void
  onAddTopLevelComment?: (body: string) => void
  onAddReply?: (parentId: string, body: string) => void
}

function snippet(text: string, max = 80): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1)}…`
}

function formatSidebarDate(iso?: string): string {
  if (!iso) return ''
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(new Date(t))
    .replace(',', ' в')
}

function CommentBody({ text }: { text: string }) {
  const parts = text.split(/(@[\wа-яА-ЯёЁ.-]+)/g)
  return (
    <p className="mt-1 text-[14px] leading-snug text-[#374151]">
      {parts.map((part, i) =>
        part.startsWith('@') ? (
          <span key={i} className="font-medium text-[#2563eb]">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  )
}

function Avatar({ bg, letter }: { bg: string; letter: string }) {
  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold text-white"
      style={{ backgroundColor: bg }}
    >
      {letter}
    </div>
  )
}

function CommentRow({
  c,
  dense,
  onRowClick,
  onReply,
  showThreadCue,
}: {
  c: SidebarComment
  dense?: boolean
  onRowClick?: () => void
  /** Отдельно от клика по строке (для треда). */
  onReply?: () => void
  showThreadCue?: boolean
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [menuOpen])

  const time = c.createdAt ? formatSidebarDate(c.createdAt) : c.timeLabel

  return (
    <div
      role={onRowClick ? 'button' : undefined}
      tabIndex={onRowClick ? 0 : undefined}
      onClick={onRowClick}
      onKeyDown={
        onRowClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onRowClick()
              }
            }
          : undefined
      }
      className={`group/row relative border-b border-[#f0f0f2] px-4 py-3.5 transition-colors last:border-b-0 ${
        onRowClick ? 'cursor-pointer hover:bg-[#fafafa]' : ''
      } ${dense ? 'pl-6' : ''}`}
    >
      {showThreadCue ? (
        <div
          className="absolute left-2 top-4 bottom-4 w-0.5 rounded-full bg-[#ddd6fe]"
          aria-hidden
        />
      ) : null}
      <div className="flex gap-3">
        <Avatar bg={c.avatarBg} letter={c.initials} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[14px] font-semibold text-[#111827]">{c.author}</span>
            <span className="text-[12px] tabular-nums text-[#9ca3af]">{time}</span>
          </div>
          <CommentBody text={c.body} />
          <div className="mt-2 flex items-center gap-1">
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#7b61ff] opacity-80">
              <ThumbsUp size={14} strokeWidth={2} className="text-[#9ca3af]" aria-hidden />
            </span>
          </div>
        </div>
      </div>

      <div
        className="absolute right-3 top-3 flex items-center gap-0.5 rounded-lg bg-white/95 p-0.5 opacity-0 shadow-sm ring-1 ring-black/[0.06] transition-opacity group-hover/row:opacity-100"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <span title="Лайк" className="flex">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
            aria-label="Лайк"
          >
            <ThumbsUp size={16} strokeWidth={2} />
          </button>
        </span>
        <span title="Ответить" className="flex">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
            aria-label="Ответить"
            onClick={() => {
              onReply?.()
              onRowClick?.()
            }}
          >
            <Reply size={16} strokeWidth={2} />
          </button>
        </span>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6]"
            aria-label="Ещё"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <MoreHorizontal size={18} strokeWidth={2} />
          </button>
          {menuOpen ? (
            <div className="absolute right-0 top-full z-30 mt-1 min-w-[140px] rounded-lg border border-[#e8e8ec] bg-white py-1 shadow-lg">
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-[13px] text-[#374151] hover:bg-[#f9fafb]"
                onClick={() => setMenuOpen(false)}
              >
                Редактировать
              </button>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-[13px] text-red-600 hover:bg-[#fef2f2]"
                onClick={() => setMenuOpen(false)}
              >
                Удалить
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function CommentComposer({
  placeholder,
  onSubmit,
}: {
  placeholder: string
  onSubmit: (text: string) => void
}) {
  const [text, setText] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)

  const submit = useCallback(() => {
    const t = text.trim()
    if (!t) return
    onSubmit(t)
    setText('')
  }, [onSubmit, text])

  useEffect(() => {
    const el = taRef.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [text])

  return (
    <div className="border-t border-[#ececee] bg-white px-3 py-3">
      <div className="relative rounded-xl border border-[#e5e7eb] bg-[#fafafa] focus-within:border-[#d1d5db] focus-within:bg-white">
        <textarea
          ref={taRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={1}
          placeholder={placeholder}
          className="max-h-40 min-h-[44px] w-full resize-none bg-transparent px-3 py-2.5 pr-11 text-[14px] text-[#111827] outline-none placeholder:text-[#9ca3af]"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
        />
        <button
          type="button"
          onClick={submit}
          disabled={!text.trim()}
          className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg text-[#7b61ff] transition-opacity hover:bg-[#f3f0ff] disabled:pointer-events-none disabled:opacity-35"
          aria-label="Отправить"
        >
          <Send size={18} strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}

export function CommentsSidebar({
  state,
  comments,
  selectedId: _selectedId,
  thread,
  loadError,
  onClose,
  onSelect,
  onBack,
  onRetry,
  onAddTopLevelComment,
  onAddReply,
}: Props) {
  const headerSubtitle =
    state === 'thread' && thread ? snippet(thread.body, 72) : null

  const showComposer =
    (state === 'list' || state === 'thread') &&
    (onAddTopLevelComment || (state === 'thread' && thread && onAddReply))

  return (
    <aside className="flex w-[min(360px,100%)] shrink-0 flex-col px-3 pb-3 pt-3">
      <div className="flex min-h-[280px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#e8e8ec] bg-[#f3f3f5] shadow-[0_2px_12px_rgba(0,0,0,0.06)]">
        <header className="shrink-0 border-b border-[#ececee] bg-white px-3 py-3 sm:px-4">
          <div className="flex items-start gap-2">
            {state === 'thread' && thread ? (
              <button
                type="button"
                onClick={onBack}
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-[#f3f4f6] hover:text-[#111827]"
                aria-label="Назад к списку"
              >
                <ChevronLeft size={20} strokeWidth={2} />
              </button>
            ) : null}
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-semibold tracking-tight text-[#111827]">Комментарии</h2>
              {headerSubtitle ? (
                <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[#9ca3af]">
                  {headerSubtitle}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              {state === 'thread' && thread ? (
                <span className="relative inline-flex" title="Отметить ветку как решенную">
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b61ff] hover:bg-[#f3f0ff]"
                    aria-label="Отметить ветку как решенную"
                  >
                    <Check size={18} strokeWidth={2.25} />
                  </button>
                </span>
              ) : null}
              {onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
                  aria-label="Закрыть"
                >
                  <X size={18} strokeWidth={2} />
                </button>
              ) : null}
            </div>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col bg-white">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {state === 'loading' ? (
              <div className="flex h-52 flex-col items-center justify-center gap-3">
                <Loader2 className="h-9 w-9 animate-spin text-[#7b61ff]" strokeWidth={2} />
              </div>
            ) : null}

            {state === 'error' ? (
              <div className="flex flex-col items-center justify-center gap-4 px-6 py-14 text-center">
                <p className="text-[14px] font-medium leading-snug text-[#374151]">
                  Не удалось загрузить комментарии. Попробуйте еще раз
                </p>
                {loadError ? (
                  <p className="max-w-full break-words text-[12px] leading-snug text-[#b45309]">{loadError}</p>
                ) : null}
                <button
                  type="button"
                  onClick={onRetry}
                  className="rounded-xl px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                  style={{ backgroundColor: accent }}
                >
                  Загрузить повторно
                </button>
              </div>
            ) : null}

            {state === 'empty' ? (
              <div className="flex h-40 items-center justify-center px-4">
                <p className="text-center text-[14px] text-[#9ca3af]">Нет комментариев</p>
              </div>
            ) : null}

            {state === 'list' ? (
              <>
                {comments.length === 0 ? (
                  <div className="flex min-h-[120px] items-center justify-center px-4 py-8">
                    <p className="text-center text-[14px] text-[#9ca3af]">Нет комментариев</p>
                  </div>
                ) : (
                  comments.map((c) => (
                    <CommentRow
                      key={c.id}
                      c={c}
                      onRowClick={() => onSelect(c.id)}
                    />
                  ))
                )}
              </>
            ) : null}

            {state === 'thread' && thread ? (
              <div>
                <CommentRow c={thread} />
                {thread.replies?.map((r) => (
                  <CommentRow key={r.id} c={r} dense showThreadCue />
                ))}
              </div>
            ) : null}
          </div>

          {showComposer && state === 'list' && onAddTopLevelComment ? (
            <CommentComposer placeholder="Новый комментарий" onSubmit={onAddTopLevelComment} />
          ) : null}
          {showComposer && state === 'thread' && thread && onAddReply ? (
            <CommentComposer
              placeholder="Новый комментарий"
              onSubmit={(body) => onAddReply(thread.id, body)}
            />
          ) : null}
        </div>
      </div>
    </aside>
  )
}
