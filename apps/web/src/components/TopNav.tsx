import {
  Clock,
  MessageCircle,
  MoreHorizontal,
  PanelLeft,
  Search,
  Share2,
} from 'lucide-react'

type Props = {
  breadcrumb: string
  timeMachineActive?: boolean
  onToggleTimeMachine?: () => void
}

export function TopNav({ breadcrumb, timeMachineActive, onToggleTimeMachine }: Props) {
  return (
    <nav className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-3">
      <div className="flex items-center gap-2 justify-self-start">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]"
          aria-label="Поиск"
        >
          <Search size={18} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]"
          aria-label="Боковая панель"
        >
          <PanelLeft size={18} strokeWidth={1.75} />
        </button>
      </div>
      <div className="max-w-[50vw] truncate text-center text-[14px] font-medium text-[var(--color-text)]">
        {breadcrumb}
      </div>
      <div className="flex items-center gap-1 justify-self-end">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]"
          aria-label="Поделиться"
        >
          <Share2 size={18} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]"
          aria-label="Комментарии"
        >
          <MessageCircle size={18} strokeWidth={1.75} />
        </button>
        {onToggleTimeMachine ? (
          <button
            type="button"
            onClick={onToggleTimeMachine}
            className={`flex h-9 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium ${
              timeMachineActive
                ? 'text-[var(--color-blue)]'
                : 'text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]'
            }`}
          >
            <Clock size={18} strokeWidth={1.75} />
            <span className="hidden sm:inline">Машина времени</span>
          </button>
        ) : null}
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--color-icon-muted)] hover:bg-[var(--color-toolbar-2)]"
          aria-label="Ещё"
        >
          <MoreHorizontal size={18} strokeWidth={1.75} />
        </button>
      </div>
    </nav>
  )
}
