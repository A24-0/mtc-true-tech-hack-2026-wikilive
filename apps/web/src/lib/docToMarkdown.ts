type TNode = {
  type: string
  text?: string
  content?: TNode[]
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>
  attrs?: Record<string, unknown>
}

export function docToMarkdown(doc: object): string {
  const root = doc as TNode
  if (!root.content) return ''
  return root.content
    .map((n) => blockToMd(n))
    .filter((s) => s !== null)
    .join('\n\n')
    .trimEnd()
}

function blockToMd(node: TNode): string {
  switch (node.type) {
    case 'heading': {
      const level = (node.attrs?.level as number) ?? 1
      return '#'.repeat(level) + ' ' + inlinesToMd(node.content ?? [])
    }
    case 'paragraph': {
      const text = inlinesToMd(node.content ?? [])
      return text || ''
    }
    case 'bulletList':
      return (node.content ?? []).map((li) => '- ' + liToMd(li)).join('\n')
    case 'orderedList':
      return (node.content ?? []).map((li, i) => `${i + 1}. ` + liToMd(li)).join('\n')
    case 'taskList':
      return (node.content ?? [])
        .map((li) => `- [${li.attrs?.checked ? 'x' : ' '}] ` + liToMd(li))
        .join('\n')
    case 'blockquote':
      return (node.content ?? [])
        .map((n) => '> ' + blockToMd(n))
        .join('\n')
    case 'codeBlock': {
      const lang = (node.attrs?.language as string) ?? ''
      const code = (node.content ?? []).map((n) => n.text ?? '').join('')
      return '```' + lang + '\n' + code + '\n```'
    }
    case 'horizontalRule':
      return '---'
    case 'hardBreak':
      return '  \n'
    case 'image': {
      const src = (node.attrs?.src as string) ?? ''
      const alt = (node.attrs?.alt as string) ?? ''
      const safeSrc = src.startsWith('data:') ? '[embedded image]' : src
      return `![${alt}](${safeSrc})`
    }
    default:
      return inlinesToMd(node.content ?? [])
  }
}

function liToMd(li: TNode): string {
  return (li.content ?? []).map(blockToMd).join('\n  ')
}

function inlinesToMd(nodes: TNode[]): string {
  return nodes.map(inlineToMd).join('')
}

function inlineToMd(node: TNode): string {
  if (node.type === 'hardBreak') return '  \n'
  if (node.type !== 'text') return inlinesToMd(node.content ?? [])

  let text = node.text ?? ''
  for (const mark of node.marks ?? []) {
    switch (mark.type) {
      case 'bold':      text = `**${text}**`; break
      case 'italic':    text = `*${text}*`;   break
      case 'strike':    text = `~~${text}~~`; break
      case 'code':      text = `\`${text}\``; break
      case 'link': {
        const href = (mark.attrs?.href as string) ?? '#'
        text = `[${text}](${href})`
        break
      }
    }
  }
  return text
}

export function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.replace(/[<>:"/\\|?*]/g, '_') + '.md'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
