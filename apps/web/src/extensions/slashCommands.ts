import { Extension } from '@tiptap/core'
import { ReactRenderer } from '@tiptap/react'
import Suggestion from '@tiptap/suggestion'
import { PluginKey } from '@tiptap/pm/state'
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
  /** После «/ Ссылка на страницу» — открыть модалку выбора wiki-страницы. */
  requestInsertWikiLink?: () => void
}

export const SlashCommands = Extension.create<SlashCommandsOptions>({
  name: 'slashCommands',

  addOptions() {
    return {
      requestInsertImage: undefined,
      requestInsertMwsTable: undefined,
      requestInsertWikiLink: undefined,
    }
  },

  addProseMirrorPlugins() {
    const editor = this.editor
    const requestInsertImage = this.options.requestInsertImage
    const requestInsertMwsTable = this.options.requestInsertMwsTable
    const requestInsertWikiLink = this.options.requestInsertWikiLink
    let popup: Instance | null = null
    let component: ReactRenderer<SlashListHandle, SlashListProps> | null = null

    return [
      Suggestion<SlashCommandItem>({
        editor,
        pluginKey: slashCommandsPluginKey,
        char: '/',
        allowSpaces: true,
        allowedPrefixes: null,
        command: ({ editor: ed, range, props: item }) => {
          item.run(ed, range)
        },
        items: ({ query }) => filterSlashItems(query, requestInsertImage, requestInsertMwsTable, requestInsertWikiLink),
        render: () => ({
          onStart: (props) => {
            component = new ReactRenderer(SlashCommandList, {
              props,
              editor: props.editor,
            })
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
            const handle = component?.ref as SlashListHandle | null
            return handle?.onKeyDown(props.event) ?? false
          },
          onExit() {
            popup?.destroy()
            popup = null
            component?.destroy()
            component = null
          },
        }),
      }),
    ]
  },
})
