import { Image } from '@tiptap/extension-image'

/** Изображение в документе + выравнивание (`data-align` на `img`). */
export const WikiImage = Image.extend({
  name: 'image',

  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-align'),
        renderHTML: (attrs) => {
          const v = attrs.align as string | null | undefined
          if (!v) return {}
          return { 'data-align': v }
        },
      },
    }
  },
})
