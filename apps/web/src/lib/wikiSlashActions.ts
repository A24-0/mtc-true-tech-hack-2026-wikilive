import type { Editor, Range } from '@tiptap/core'
import { wikiPageHref } from './wikiApi'

export function runInsertMwsTable(editor: Editor, range?: Range | null): boolean {
  const id = window.prompt('ID таблицы MWS (datasheet)')
  if (!id?.trim()) return false
  const c = editor.chain().focus()
  if (range) c.deleteRange(range)
  return c.insertContent({ type: 'mwsTableEmbed', attrs: { tableId: id.trim() } }).run()
}

export function runInsertWikiPageLink(editor: Editor, range?: Range | null): boolean {
  const id = window.prompt('UUID страницы (для обратных ссылок)')
  if (!id?.trim()) return false
  const uuid = id.trim()
  const href = wikiPageHref(uuid)
  const c = editor.chain().focus()
  if (range) c.deleteRange(range)
  return c.insertContent(`<p><a href="${href}">Связанная страница</a></p>`).run()
}
