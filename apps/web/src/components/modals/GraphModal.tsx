import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { fetchBacklinks, listPages, LS_ACTIVE_PAGE } from '../../lib/wikiApi'
import type { BacklinkEntry } from '../../lib/wikiApi'

// ── Extract outgoing wikilive links from TipTap JSON ─────────

function extractOutgoingIds(doc: object): string[] {
  const ids: string[] = []
  function walk(node: unknown) {
    if (!node || typeof node !== 'object') return
    const n = node as Record<string, unknown>
    for (const mark of Array.isArray(n.marks) ? (n.marks as Array<Record<string, unknown>>) : []) {
      if (mark.type === 'link') {
        const href = ((mark.attrs ?? {}) as Record<string, string>).href ?? ''
        if (href.startsWith('wikilive://page/')) {
          const id = href.slice('wikilive://page/'.length)
          if (id && !ids.includes(id)) ids.push(id)
        }
      }
    }
    for (const child of Array.isArray(n.content) ? n.content : []) walk(child)
  }
  walk(doc)
  return ids
}

// ── Types ────────────────────────────────────────────────────

type NodeType = 'current' | 'incoming' | 'outgoing' | 'both'

type GNode = { id: string; title: string; type: NodeType; x: number; y: number }
type GEdge = { fromId: string; toId: string; direction: 'incoming' | 'outgoing' }

// ── Layout ───────────────────────────────────────────────────

const W = 840
const H = 500
const CX = W / 2
const CY = H / 2

function buildGraph(
  pageId: string,
  pageTitle: string,
  backlinks: BacklinkEntry[],
  outIds: string[],
  pagesMap: Map<string, string>,
): { nodes: GNode[]; edges: GEdge[] } {
  const nodeMap = new Map<string, NodeType>()
  for (const b of backlinks) {
    if (b.sourcePageId !== pageId)
      nodeMap.set(b.sourcePageId, outIds.includes(b.sourcePageId) ? 'both' : 'incoming')
  }
  for (const id of outIds) {
    if (id !== pageId && !nodeMap.has(id)) nodeMap.set(id, 'outgoing')
  }

  const others = Array.from(nodeMap.entries())
  const count = others.length
  const radius = count <= 4 ? 190 : count <= 8 ? 175 : 155

  const nodes: GNode[] = [{ id: pageId, title: pageTitle, type: 'current', x: CX, y: CY }]
  const edges: GEdge[] = []

  others.forEach(([id, type], i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2
    nodes.push({
      id,
      title: pagesMap.get(id) ?? id.slice(0, 8) + '…',
      type,
      x: CX + radius * Math.cos(angle),
      y: CY + radius * Math.sin(angle),
    })
    if (type === 'incoming' || type === 'both') edges.push({ fromId: id, toId: pageId, direction: 'incoming' })
    if (type === 'outgoing' || type === 'both') edges.push({ fromId: pageId, toId: id, direction: 'outgoing' })
  })

  return { nodes, edges }
}

// ── Visual config ─────────────────────────────────────────────

const NODE_FILL: Record<NodeType, string> = {
  current:  '#7b61ff',
  incoming: '#3b82f6',
  outgoing: '#10b981',
  both:     '#f59e0b',
}

const LEGEND: Array<{ type: NodeType; label: string }> = [
  { type: 'incoming', label: 'Ссылается на эту' },
  { type: 'outgoing', label: 'Эта ссылается' },
  { type: 'both',     label: 'Взаимная связь' },
]

// ── Component ────────────────────────────────────────────────

type Props = {
  pageId: string
  pageTitle: string
  doc: object
  onClose: () => void
}

export function GraphModal({ pageId, pageTitle, doc, onClose }: Props) {
  const [loading, setLoading] = useState(true)
  const [nodes, setNodes] = useState<GNode[]>([])
  const [edges, setEdges] = useState<GEdge[]>([])
  const [hovered, setHovered] = useState<string | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        const [backlinks, allPages] = await Promise.all([fetchBacklinks(pageId), listPages()])
        if (cancelled) return
        const outIds = extractOutgoingIds(doc)
        const pagesMap = new Map(allPages.map((p) => [p.id, p.title]))
        const { nodes: n, edges: e } = buildGraph(pageId, pageTitle, backlinks, outIds, pagesMap)
        setNodes(n)
        setEdges(e)
      } catch (err) {
        console.error('graph load error', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [pageId, pageTitle, doc])

  const navigate = useCallback((id: string) => {
    if (id === pageId) return
    localStorage.setItem(LS_ACTIVE_PAGE, id)
    window.location.reload()
  }, [pageId])

  const byId = (id: string) => nodes.find((n) => n.id === id)

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.18)]"
        style={{ maxWidth: 900, height: 'min(85vh, 620px)' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#f0f0f0] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="text-[18px]">🕸</span>
            <h2 className="text-[15px] font-semibold text-[#111827]">
              Граф связей
              <span className="ml-1.5 font-normal text-[#6b7280]">· {pageTitle}</span>
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-3 sm:flex">
              {LEGEND.map(({ type, label }) => (
                <span key={type} className="flex items-center gap-1.5 text-[11px] text-[#6b7280]">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: NODE_FILL[type] }} />
                  {label}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f3f4f6] text-[#6b7280] hover:bg-[#e8e8ec] hover:text-[#111827]"
              aria-label="Закрыть"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Graph */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#fafbfc]">
          {loading ? (
            <p className="text-[13px] text-[#9ca3af]">Строим граф…</p>
          ) : nodes.length <= 1 ? (
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-5xl">🕸</span>
              <p className="mt-2 text-[14px] font-medium text-[#374151]">Пока нет связей</p>
              <p className="max-w-[300px] text-[12px] leading-relaxed text-[#9ca3af]">
                Добавьте ссылку{' '}
                <code className="rounded bg-[#f3f4f6] px-1 font-mono text-[11px]">wikilive://page/…</code>{' '}
                на другую страницу, чтобы появились узлы
              </p>
            </div>
          ) : (
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="h-full w-full"
              style={{ fontFamily: 'inherit' }}
            >
              {/* Dot grid background */}
              <defs>
                <pattern id="g-dots" width="22" height="22" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="0.9" fill="#e5e7eb" />
                </pattern>
                {/* Arrow markers */}
                <marker id="arr-out" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                  <polygon points="0 0, 7 3.5, 0 7" fill="#10b981" fillOpacity="0.7" />
                </marker>
                <marker id="arr-in" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                  <polygon points="0 0, 7 3.5, 0 7" fill="#3b82f6" fillOpacity="0.7" />
                </marker>
              </defs>
              <rect width={W} height={H} fill="url(#g-dots)" />

              {/* Edges */}
              {edges.map((edge, i) => {
                const a = byId(edge.fromId)
                const b = byId(edge.toId)
                if (!a || !b) return null
                const isHot = hovered === edge.fromId || hovered === edge.toId
                const isOut = edge.direction === 'outgoing'
                const color = isOut ? '#10b981' : '#3b82f6'
                // Quadratic bezier: push midpoint perpendicular
                const mx = (a.x + b.x) / 2
                const my = (a.y + b.y) / 2 - 25
                return (
                  <path
                    key={i}
                    d={`M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`}
                    stroke={color}
                    strokeWidth={isHot ? 2.5 : 1.5}
                    strokeOpacity={isHot ? 0.85 : 0.3}
                    strokeDasharray={isOut ? undefined : '5 3'}
                    fill="none"
                    markerEnd={isOut ? 'url(#arr-out)' : 'url(#arr-in)'}
                    style={{ transition: 'stroke-opacity .15s, stroke-width .15s' }}
                  />
                )
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const isCurrent = node.type === 'current'
                const isHot = hovered === node.id
                const r = isCurrent ? 32 : 20
                const fill = NODE_FILL[node.type]
                const label = node.title.length > 20 ? node.title.slice(0, 19) + '…' : node.title

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x},${node.y})`}
                    style={{ cursor: isCurrent ? 'default' : 'pointer' }}
                    onMouseEnter={() => setHovered(node.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => navigate(node.id)}
                  >
                    {/* Glow on hover */}
                    <circle
                      r={r + 8}
                      fill={fill}
                      fillOpacity={isHot ? 0.12 : 0}
                      style={{ transition: 'fill-opacity .15s' }}
                    />
                    {/* Shadow circle */}
                    <circle r={r} fill={fill} fillOpacity={0.18} transform="translate(1,2)" />
                    {/* Main circle */}
                    <circle
                      r={r}
                      fill={fill}
                      stroke="white"
                      strokeWidth={isCurrent ? 3.5 : 2.5}
                      style={{ filter: isHot ? `drop-shadow(0 2px 8px ${fill}88)` : undefined, transition: 'filter .15s' }}
                    />
                    {/* Inner icon/text for current */}
                    {isCurrent && (
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        fontSize={9}
                        fontWeight={700}
                        fill="white"
                        style={{ userSelect: 'none', pointerEvents: 'none', letterSpacing: 0.5 }}
                      >
                        ВЫ
                      </text>
                    )}
                    {/* Label below */}
                    <text
                      textAnchor="middle"
                      dy={r + 15}
                      fontSize={isCurrent ? 12 : 10.5}
                      fontWeight={isCurrent ? 600 : 400}
                      fill={isHot ? '#111827' : '#374151'}
                      style={{ userSelect: 'none', pointerEvents: 'none', transition: 'fill .1s' }}
                    >
                      {label}
                    </text>
                    {/* Hover tooltip: full title if truncated */}
                    {isHot && node.title.length > 20 && (
                      <g transform={`translate(0,${-r - 14})`}>
                        <rect
                          x={-80} y={-18} width={160} height={22}
                          rx={5} fill="#111827" fillOpacity={0.85}
                        />
                        <text textAnchor="middle" dy="-3" fontSize={10} fill="white" style={{ pointerEvents: 'none' }}>
                          {node.title}
                        </text>
                      </g>
                    )}
                  </g>
                )
              })}
            </svg>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#f0f0f0] px-5 py-2.5">
          <p className="text-[11px] text-[#9ca3af]">
            Нажмите на узел чтобы перейти на страницу
          </p>
          <p className="text-[11px] text-[#9ca3af]">
            {nodes.length > 1 ? `${nodes.length - 1} связанных страниц` : 'Связей нет'}
          </p>
        </div>
      </div>
    </div>
  )
}
