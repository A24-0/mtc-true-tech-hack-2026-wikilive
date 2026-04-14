import { Extension } from '@tiptap/core'
import { ReactRenderer } from '@tiptap/react'
import Suggestion from '@tiptap/suggestion'
import { PluginKey } from '@tiptap/pm/state'
import type { RefObject } from 'react'
import tippy, { type Instance } from 'tippy.js'
import { SlashCommandList, type SlashListHandle, type SlashListProps } from './SlashCommandList'
import { filterSlashItems, type SlashCommandItem } from './slashItems'

export const slashCommandsPluginKey = new PluginKey('slashCommands')

export { filterSlashItems, type SlashCommandItem } from './slashItems'

export type SlashCommandsOptions = {
  /** После «/ Изображение» — открыть модалку вставки (URL или файл). */
  requestInsertImage?: () => void
  /** После «/ Таблица MWS» — открыть модалку выбора таблицы. */
  requestInsertMwsTable?: () => void
}

export const SlashCommands = Extension.create<SlashCommandsOptions>({
  name: 'slashCommands',

  addOptions() {
    return {
      requestInsertImage: undefined,
      requestInsertMwsTable: undefined,
    }
  },

  addProseMirrorPlugins() {
    const editor = this.editor
    const requestInsertImage = this.options.requestInsertImage
    const requestInsertMwsTable = this.options.requestInsertMwsTable
    let popup: Instance | null = null
    let component: ReactRenderer<SlashListHandle, SlashListProps> | null = null
    const ref: RefObject<SlashListHandle | null> = { current: null }

    return [
      Suggestion<SlashCommandItem>({
        editor,
        pluginKey: slashCommandsPluginKey,
        char: '/',
        allowSpaces: true,
        allowToIncludeChar: true,
        command: ({ editor: ed, range, props: item }) => {
          item.run(ed, range)
        },
        items: ({ query }) => filterSlashItems(query, requestInsertImage, requestInsertMwsTable),
        render: () => ({
          onStart: (props) => {
            component = new ReactRenderer(SlashCommandList, {
              props,
              editor: props.editor,
            })
            ref.current = component.ref
            popup = tippy(document.body, {
              getReferenceClientRect: props.clientRect as () => DOMRect,
              appendTo: () => document.body,
              content: component.element,
              showOnCreate: true,
              interactive: true,
              trigger: 'manual',
              placement: 'bottom-start',
              theme: 'slash',
              maxWidth: 'none',
            })
          },
          onUpdate(props) {
            component?.updateProps(props)
            popup?.setProps({ getReferenceClientRect: props.clientRect as () => DOMRect })
          },
          onKeyDown(props) {
            if (props.event.key === 'Escape') {
              popup?.hide()
              return true
            }
            return ref.current?.onKeyDown(props.event) ?? false
          },
          onExit() {
            popup?.destroy()
            popup = null
            component?.destroy()
            component = null
            ref.current = null
          },
        }),
      }),
    ]
  },
})
