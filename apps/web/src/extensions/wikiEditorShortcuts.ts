import { Extension } from '@tiptap/core'

export type WikiEditorShortcutsOptions = {
  requestInsertMwsTable?: () => void
  requestInsertWikiLink?: () => void
}

/** Горячие клавиши поверх slash-menu: таблица MWS, ссылка на страницу, вызов «/». */
export const WikiEditorShortcuts = Extension.create<WikiEditorShortcutsOptions>({
  name: 'wikiEditorShortcuts',

  addOptions() {
    return {
      requestInsertMwsTable: undefined,
      requestInsertWikiLink: undefined,
    }
  },

  addKeyboardShortcuts() {
    const { requestInsertMwsTable, requestInsertWikiLink } = this.options

    const applyLineShortcut = (): boolean => {
      const { state } = this.editor
      const { selection } = state
      if (!selection.empty) return false

      const { $from } = selection
      if ($from.parent.type.name !== 'paragraph') return false

      const marker = $from.parent.textBetween(0, $from.parentOffset, '\0', '\0')
      const from = $from.start()
      const to = $from.pos

      if (marker === '#') {
        return this.editor.chain().focus().deleteRange({ from, to }).setHeading({ level: 1 }).run()
      }
      if (marker === '-') {
        return this.editor.chain().focus().deleteRange({ from, to }).toggleBulletList().run()
      }
      if (marker === '>') {
        return this.editor.chain().focus().deleteRange({ from, to }).toggleBlockquote().run()
      }
      if (marker === '[]' || marker === '()' || marker === '[ ]') {
        return this.editor.chain().focus().deleteRange({ from, to }).toggleTaskList().run()
      }

      return false
    }

    return {
      // Ctrl+Shift+T — вставить таблицу MWS (по спецификации демо)
      'Mod-Shift-t': () => {
        requestInsertMwsTable?.()
        return true
      },
      // Ctrl+Shift+M — резервный вариант, если Ctrl+Shift+T перехватывается браузером
      'Mod-Shift-m': () => {
        requestInsertMwsTable?.()
        return true
      },
      // Ctrl+Shift+L — ссылка на страницу
      'Mod-Shift-l': () => {
        requestInsertWikiLink?.()
        return true
      },
      // Ctrl+/ — открыть slash-меню
      'Mod-/': () => {
        this.editor.chain().focus().insertContent('/').run()
        return true
      },
      // Markdown-подобные автозамены на пробел в начале строки.
      Space: () => applyLineShortcut(),
    }
  },
})
