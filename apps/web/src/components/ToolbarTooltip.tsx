import { useId, useState, type ReactNode } from 'react'

type Side = 'top' | 'bottom'

export function ToolbarTooltip({
  label,
  children,
  side = 'bottom',
}: {
  label: string
  children: ReactNode
  /** Подсказка над элементом (как в макете комментариев) или снизу. */
  side?: Side
}) {
  const id = useId()
  const [open, setOpen] = useState(false)

  const pos =
    side === 'top'
      ? 'bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2'
      : 'left-1/2 top-[calc(100%+6px)] z-50 -translate-x-1/2'

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
      {open ? (
        <span
          id={id}
          role="tooltip"
          className={`pointer-events-none absolute whitespace-nowrap rounded-md bg-[#111827] px-2.5 py-1.5 text-[11px] font-medium leading-tight text-white shadow-lg ${pos}`}
        >
          {label}
          {side === 'top' ? (
            <span
              className="absolute left-1/2 top-full -mt-px h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[5px] border-x-transparent border-t-[#111827]"
              aria-hidden
            />
          ) : (
            <span
              className="absolute bottom-full left-1/2 mb-px h-0 w-0 -translate-x-1/2 border-x-[5px] border-b-[5px] border-x-transparent border-b-[#111827]"
              aria-hidden
            />
          )}
        </span>
      ) : null}
    </span>
  )
}
