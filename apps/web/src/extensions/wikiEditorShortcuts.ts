import { Extension } from '@tiptap/core'
import { runInsertMwsTable, runInsertWikiPageLink } from '../lib/wikiSlashActions'

export type WikiEditorShortcutsOptions = {
  requestInsertMwsTable?: () => void
}

/** Горячие клавиши поверх slash-menu: таблица MWS, ссылка на страницу, вызов «/». */
export const WikiEditorShortcuts = Extension.create<WikiEditorShortcutsOptions>({
  name: 'wikiEditorShortcuts',

  addOptions() {
    return {
      requestInsertMwsTable: undefined,
    }
  },

  addKeyboardShortcuts() {
    const requestInsertMwsTable = this.options.requestInsertMwsTable
    return {
      'Mod-Shift-t': () => {
        if (requestInsertMwsTable) {
          requestInsertMwsTable()
          return true
        }
        return runInsertMwsTable(this.editor, undefined)
      },
      'Mod-Shift-p': () => runInsertWikiPageLink(this.editor, undefined),
      'Mod-/': () => {
        this.editor.chain().focus().insertContent('/').run()
        return true
      },
    }
  },
})
