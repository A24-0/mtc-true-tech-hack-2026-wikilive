import { Image } from '@tiptap/extension-image'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { useCallback, useRef } from 'react'

const MIN_WIDTH = 60

type HandlePos = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

const HANDLE_STYLE: Record<HandlePos, React.CSSProperties> = {
  'top-left':     { position: 'absolute', top: 0, left: 0 },
  'top-right':    { position: 'absolute', top: 0, right: 0 },
  'bottom-left':  { position: 'absolute', bottom: 0, left: 0 },
  'bottom-right': { position: 'absolute', bottom: 0, right: 0 },
}

function alignToJustify(align: string | null): string {
  if (align === 'center') return 'center'
  if (align === 'right') return 'flex-end'
  return 'flex-start'
}

function parseWidth(value: string | null): number | null {
  if (!value) return null
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function WikiImageView({ node, updateAttributes }: NodeViewProps) {
  const src = String(node.attrs.src ?? '')
  const alt = String(node.attrs.alt ?? '')
  const align = node.attrs.align as string | null
  const storedWidth = node.attrs.width as number | null | undefined
  const imgRef = useRef<HTMLImageElement>(null)

  const startResize = useCallback(
    (e: React.MouseEvent, handle: HandlePos) => {
      e.preventDefault()
      e.stopPropagation()

      const img = imgRef.current
      if (!img) return

      const startX = e.clientX
      const startWidth = img.offsetWidth
      const xSign = handle.endsWith('right') ? 1 : -1

      const container = img.closest('[data-resize-container]') as HTMLElement | null

      function onMove(mv: MouseEvent) {
        const delta = (mv.clientX - startX) * xSign
        const newW = Math.max(MIN_WIDTH, Math.round(startWidth + delta))
        img!.style.width = `${newW}px`
        img!.style.maxWidth = 'none'
        if (container) container.dataset.resizeState = 'true'
      }

      function onUp() {
        const finalW = img ? img.offsetWidth : startWidth
        if (container) delete container.dataset.resizeState
        updateAttributes({ width: finalW, height: null })
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
      }

      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [updateAttributes],
  )

  const imgStyle: React.CSSProperties = storedWidth
    ? { width: storedWidth, maxWidth: '100%' }
    : { maxWidth: '100%' }

  return (
    <NodeViewWrapper
      data-resize-container=""
      data-node="image"
      style={{ display: 'flex', justifyContent: alignToJustify(align) }}
    >
      <div data-resize-wrapper="" style={{ position: 'relative', display: 'inline-block' }}>
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          data-align={align ?? undefined}
          className="editor-image"
          style={imgStyle}
          draggable={false}
        />
        {(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as HandlePos[]).map((h) => (
          <div
            key={h}
            data-resize-handle={h}
            style={HANDLE_STYLE[h]}
            onMouseDown={(e) => startResize(e, h)}
          />
        ))}
      </div>
    </NodeViewWrapper>
  )
}

/** Изображение в документе + выравнивание + resize handles. */
export const WikiImage = Image.extend({
  name: 'image',

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => parseWidth((el as HTMLElement).getAttribute('width')),
        renderHTML: (attrs) => {
          const width = attrs.width as number | null | undefined
          if (!width) return {}
          return { width: String(width) }
        },
      },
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

  addNodeView() {
    return ReactNodeViewRenderer(WikiImageView)
  },
})
