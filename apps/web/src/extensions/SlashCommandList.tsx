import type { SuggestionProps } from '@tiptap/suggestion'
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { SlashCommandItem } from './slashItems'

export type SlashListProps = SuggestionProps<SlashCommandItem>

export type SlashListHandle = {
  onKeyDown: (event: KeyboardEvent) => boolean
}

export const SlashCommandList = forwardRef<SlashListHandle, SlashListProps>(
  function SlashCommandList(props, ref) {
    const { command } = props
    const [index, setIndex] = useState(0)
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
    const items = props.items
    const itemsKey = items.map((i) => i.title).join('|')

    useLayoutEffect(() => {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIndex(0)
    }, [itemsKey])

    const selectItem = (i: number) => {
      const item = items[i]
      if (!item) return
      command(item)
    }

    useImperativeHandle(
      ref,
      () => ({
        onKeyDown: (event) => {
          if (event.key === 'ArrowUp') {
            setIndex((x) => (x + items.length - 1) % items.length)
            return true
          }
          if (event.key === 'ArrowDown') {
            setIndex((x) => (x + 1) % items.length)
            return true
          }
          if (event.key === 'Enter') {
            const i = Math.min(index, Math.max(0, items.length - 1))
            const item = items[i]
            if (item) command(item)
            return true
          }
          return false
        },
      }),
      [index, items, command],
    )

    useLayoutEffect(() => {
      itemRefs.current[index]?.scrollIntoView({ block: 'nearest' })
    }, [index, items])

    if (!items.length) {
      return (
        <div className="min-w-[280px] rounded-2xl border border-[#e8e8ec] bg-[#fafafa] py-3 px-3 text-sm text-[#6b7280] shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
          Ничего не найдено
        </div>
      )
    }

    const safeIndex = Math.min(index, items.length - 1)

    return (
      <div className="min-w-[280px] overflow-hidden rounded-2xl border border-[#e8e8ec] bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.1)]">
        {items.map((item, i) => {
          const Icon = item.icon
          const active = i === safeIndex
          return (
            <button
              key={item.title}
              type="button"
              ref={(el) => {
                itemRefs.current[i] = el
              }}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-[15px] transition-colors ${
                active ? 'bg-[#f5f3ff]' : 'bg-white hover:bg-[#f9fafb]'
              }`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectItem(i)}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3f3f5] text-[#374151] ring-1 ring-[#ececee]">
                <Icon size={18} strokeWidth={1.75} />
              </span>
              <span className="font-medium text-[#111827]">{item.title}</span>
            </button>
          )
        })}
      </div>
    )
  },
)
