import { Extension } from '@tiptap/core'
import { runInsertMwsTable, runInsertWikiPageLink } from '../lib/wikiSlashActions'

/** Горячие клавиши поверх slash-menu: таблица MWS, ссылка на страницу, вызов «/». */
export const WikiEditorShortcuts = Extension.create({
  name: 'wikiEditorShortcuts',

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-t': () => runInsertMwsTable(this.editor, undefined),
      'Mod-Shift-p': () => runInsertWikiPageLink(this.editor, undefined),
      'Mod-/': () => {
        this.editor.chain().focus().insertContent('/').run()
        return true
      },
    }
  },
})
