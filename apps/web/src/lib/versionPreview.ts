import type { JSONContent } from '@tiptap/core'

/** Clone document and prefix first text run so preview visibly differs per revision. */
export function withVersionWatermark(doc: JSONContent, versionLabel: string): JSONContent {
  const d = structuredClone(doc) as JSONContent
  const mark = `«${versionLabel}» `
  if (!d.content?.length) {
    return {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: `${mark}(пустая страница)` }] },
      ],
    }
  }
  const para = d.content.find((n) => n.type === 'paragraph') ?? d.content[0]
  if (para?.type === 'paragraph' && para.content?.length) {
    const first = para.content[0]
    if (first.type === 'text' && typeof first.text === 'string' && !first.text.startsWith('«')) {
      first.text = mark + first.text
    }
  }
  return d
}
