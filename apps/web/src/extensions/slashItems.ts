import type { Editor, Range } from '@tiptap/core'
import {
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Pilcrow,
  Quote,
  Table2,
  type LucideIcon,
} from 'lucide-react'
import { runInsertMwsTable, runInsertWikiPageLink } from '../lib/wikiSlashActions'

export type SlashCommandItem = {
  title: string
  keywords: string[]
  icon: LucideIcon
  run: (editor: Editor, range: Range) => void
}

function buildSlashItems(
  requestInsertImage?: () => void,
  requestInsertMwsTable?: () => void,
  requestInsertWikiLink?: () => void,
): SlashCommandItem[] {
  return [
    {
      title: 'Таблица MWS',
      keywords: ['таблица', 'mws', 'tables', 'datasheet', 'grid'],
      icon: Table2,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).run()
        if (requestInsertMwsTable) {
          requestInsertMwsTable()
        } else {
          runInsertMwsTable(editor, undefined)
        }
      },
    },
    {
      title: 'Ссылка на страницу',
      keywords: ['страница', 'page', 'wiki', 'вики'],
      icon: Link2,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).run()
        if (requestInsertWikiLink) {
          requestInsertWikiLink()
        } else {
          runInsertWikiPageLink(editor, range)
        }
      },
    },
    {
      title: 'Текст',
      keywords: ['текст', 'paragraph', 'абзац'],
      icon: Pilcrow,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).setParagraph().run()
      },
    },
    {
      title: 'Заголовок 1',
      keywords: ['h1', 'заголовок', 'heading'],
      icon: Heading1,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run()
      },
    },
    {
      title: 'Заголовок 2',
      keywords: ['h2', 'заголовок'],
      icon: Heading2,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run()
      },
    },
    {
      title: 'Заголовок 3',
      keywords: ['h3', 'заголовок'],
      icon: Heading3,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run()
      },
    },
    {
      title: 'Маркированный список',
      keywords: ['список', 'bullet', 'ul'],
      icon: List,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).toggleBulletList().run()
      },
    },
    {
      title: 'Нумерованный список',
      keywords: ['нумерация', 'ol', 'ordered'],
      icon: ListOrdered,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).toggleOrderedList().run()
      },
    },
    {
      title: 'Список задач',
      keywords: ['todo', 'task', 'чеклист'],
      icon: ListTodo,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).toggleTaskList().run()
      },
    },
    {
      title: 'Код',
      keywords: ['код', 'code'],
      icon: Code2,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).toggleCodeBlock().run()
      },
    },
    {
      title: 'Цитата',
      keywords: ['цитата', 'quote'],
      icon: Quote,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).toggleBlockquote().run()
      },
    },
    {
      title: 'Изображение',
      keywords: ['изображение', 'image', 'картинка', 'фото'],
      icon: ImageIcon,
      run: (editor, range) => {
        editor.chain().focus().deleteRange(range).run()
        requestInsertImage?.()
      },
    },
  ]
}

export function filterSlashItems(
  query: string,
  requestInsertImage?: () => void,
  requestInsertMwsTable?: () => void,
  requestInsertWikiLink?: () => void,
): SlashCommandItem[] {
  const items = buildSlashItems(requestInsertImage, requestInsertMwsTable, requestInsertWikiLink)
  const q = query.trim().toLowerCase()
  if (!q) return items
  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.includes(q) || q.includes(k)),
  )
}
