import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getTableRecords, refreshTableRecords } from '../lib/wikiApi'

export type MwsTableEmbedOptions = {
  getAuthToken: () => string
}

function asPlainFieldMap(raw: unknown): Record<string, unknown> {
  if (raw != null && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>
  }
  return {}
}

function extractRecords(payload: unknown): { id: string; fields: Record<string, unknown> }[] {
  if (!payload || typeof payload !== 'object') return []
  const root = payload as Record<string, unknown>
  const data = root.data
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    const recs = d.records
    if (Array.isArray(recs)) {
      return recs
        .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
        .map((r) => ({
          id: String(r.recordId ?? r.id ?? ''),
          fields: asPlainFieldMap(r.fields ?? r),
        }))
    }
  }
  if (Array.isArray(root.records)) {
    return root.records
      .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
      .map((r) => ({
        id: String(r.recordId ?? r.id ?? ''),
        fields: asPlainFieldMap(r.fields ?? r),
      }))
  }
  return []
}

function MwsTableEmbedView({ node, extension }: NodeViewProps) {
  const tableId = String(node.attrs.tableId ?? '')
  const getToken = (extension.options as MwsTableEmbedOptions).getAuthToken
  const [rows, setRows] = useState<{ id: string; fields: Record<string, unknown> }[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(
    async (live: boolean) => {
      if (!tableId) return
      setLoading(true)
      setError(null)
      try {
        const json = await getTableRecords(tableId, live)
        setRows(extractRecords(json))
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
        setRows([])
      } finally {
        setLoading(false)
      }
    },
    [tableId],
  )

  const hardRefresh = useCallback(async () => {
    if (!tableId) return
    setLoading(true)
    setError(null)
    try {
      const json = await refreshTableRecords(getToken(), tableId)
      setRows(extractRecords(json))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [getToken, tableId])

  useEffect(() => {
    void load(false)
  }, [load])

  useEffect(() => {
    if (!tableId) return undefined
    const t = window.setInterval(() => void load(true), 28_000)
    return () => window.clearInterval(t)
  }, [load, tableId])

  const columns = useMemo(() => {
    const keys = new Set<string>()
    for (const r of rows) {
      try {
        Object.keys(r.fields ?? {}).forEach((k) => keys.add(k))
      } catch {
        /* ignore malformed row */
      }
    }
    return [...keys].slice(0, 12)
  }, [rows])

  return (
    <NodeViewWrapper
      className="my-4 rounded-lg border border-[#e5e7eb] bg-white shadow-sm"
      data-drag-handle=""
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#f0f0f0] px-3 py-2">
        <div className="min-w-0">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-[#6b7280]">
            Таблица MWS
          </div>
          <div className="truncate font-mono text-[12px] text-[#374151]">{tableId || '—'}</div>
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => void load(true)}
            className="rounded-md border border-[#e5e7eb] bg-[#fafafa] px-2 py-1 text-[12px] font-medium text-[#374151] hover:bg-[#f3f4f6]"
          >
            Обновить
          </button>
          <button
            type="button"
            onClick={() => void hardRefresh()}
            className="rounded-md border border-[#e5e7eb] bg-[#fafafa] px-2 py-1 text-[12px] font-medium text-[#374151] hover:bg-[#f3f4f6]"
          >
            С сервера
          </button>
        </div>
      </div>
      <div className="overflow-x-auto px-1 pb-2 pt-1">
        {loading && rows.length === 0 ? (
          <p className="px-3 py-4 text-[13px] text-[#6b7280]">Загрузка…</p>
        ) : null}
        {error ? (
          <p className="px-3 py-2 text-[13px] text-red-600">{error}</p>
        ) : null}
        {!loading && rows.length === 0 && !error ? (
          <p className="px-3 py-3 text-[13px] text-[#6b7280]">Нет строк (проверьте ID и токен MWS на бэке).</p>
        ) : null}
        {rows.length > 0 ? (
          <table className="w-full min-w-[320px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#ececee]">
                {columns.map((c) => (
                  <th key={c} className="whitespace-nowrap px-2 py-1.5 font-semibold text-[#374151]">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, rowIdx) => (
                <tr
                  key={r.id ? `mws-${tableId}-${r.id}` : `mws-${tableId}-row-${rowIdx}`}
                  className="border-b border-[#f3f4f6]"
                >
                  {columns.map((c) => (
                    <td key={c} className="max-w-[220px] truncate px-2 py-1.5 text-[#111827]">
                      {formatCell(r.fields?.[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
      <div className="border-t border-[#f0f0f0] px-3 py-1.5 text-[11px] text-[#9ca3af]">
        Автообновление ~28 с (кэш + live). Кнопка «С сервера» — POST /refresh с JWT.
      </div>
    </NodeViewWrapper>
  )
}

function formatCell(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v)
  try {
    return JSON.stringify(v)
  } catch {
    return ''
  }
}

export const MwsTableEmbed = Node.create<MwsTableEmbedOptions>({
  name: 'mwsTableEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addOptions() {
    return {
      getAuthToken: () => '',
    }
  },

  addAttributes() {
    return {
      tableId: {
        default: '',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-table-id') ?? '',
        renderHTML: (attrs) => ({ 'data-table-id': attrs.tableId as string }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-mws-table-embed]' }]
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-mws-table-embed': 'true',
        'data-table-id': node.attrs.tableId as string,
        class: 'mws-table-embed',
      }),
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(MwsTableEmbedView)
  },
})
