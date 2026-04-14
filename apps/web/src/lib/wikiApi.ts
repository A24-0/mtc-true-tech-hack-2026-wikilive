/** API клиент: относительные пути `/api` (прокси Vite → Spring). */

import type { SidebarComment } from '../types/comment'

export const LS_ACTIVE_PAGE = 'wikilive:activePageId'
export const LS_AUTH_TOKEN = 'wikilive:authToken'
export const LS_AUTH_USER = 'wikilive:authUser'

export type AuthUser = {
  userId: string
  email: string
  displayName: string
  expiresAt: string
}

/** Удаляет все ключи `wikilive:*` (черновики, активная страница, id блока). */
export function clearWikiClientStorage(): void {
  const toRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k?.startsWith('wikilive:')) toRemove.push(k)
  }
  toRemove.forEach((k) => localStorage.removeItem(k))
}

export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001'

/** Внутренние ссылки между страницами (индексируются на бэке → backlinks). */
export function wikiPageHref(pageId: string) {
  return `wikilive://page/${pageId}`
}

export type BacklinkEntry = {
  sourcePageId: string
  sourceTitle: string
  linkedAt: string
}

export type PageResponse = {
  id: string
  title: string
  description?: string | null
  currentRevision: number
  lastAutosavedAt?: string | null
  blocks?: BlockResponse[] | null
}

export type BlockResponse = {
  id: string
  blockType: string
  content: Record<string, unknown>
  position: string
}

export type DemoTokenResponse = {
  tokenType: string
  accessToken: string
  userId: string
  expiresAt: string
}

/** Ответ `GET /api/pages/{id}/comments` (дерево с replies). */
export type CommentApi = {
  id: string
  pageId: string
  blockId: string | null
  parentCommentId: string | null
  authorUserId: string
  authorDisplayName: string
  body: string
  resolved: boolean
  replies: CommentApi[]
  createdAt: string
  updatedAt?: string
}

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text()
  if (!res.ok) {
    throw new Error(text || res.statusText || String(res.status))
  }
  return text ? (JSON.parse(text) as T) : ({} as T)
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return parseJson<AuthResponse>(res)
}

export async function register(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthResponse> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, displayName }),
  })
  return parseJson<AuthResponse>(res)
}

export type AuthResponse = {
  tokenType: string
  token: string
  userId: string
  email: string
  displayName: string
  expiresAt: string
}

export async function listPages(): Promise<PageResponse[]> {
  const res = await fetch('/api/pages')
  return parseJson<PageResponse[]>(res)
}

export async function deletePage(token: string, pageId: string): Promise<void> {
  const res = await fetch(`/api/pages/${pageId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || res.statusText || String(res.status))
  }
}

export async function fetchDemoToken(userId: string = DEMO_USER_ID): Promise<DemoTokenResponse> {
  const res = await fetch('/api/auth/demo-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  })
  return parseJson<DemoTokenResponse>(res)
}

export async function createPage(token: string, title: string): Promise<PageResponse> {
  const res = await fetch('/api/pages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ title }),
  })
  return parseJson<PageResponse>(res)
}

export async function getPage(pageId: string): Promise<PageResponse> {
  const res = await fetch(`/api/pages/${pageId}`)
  return parseJson<PageResponse>(res)
}

export type AutosaveBlockPayload = {
  id: string | null
  parentBlockId: string | null
  blockType: string
  content: Record<string, unknown>
  position: number
  fileAssetId: string | null
}

export async function autosavePage(
  token: string,
  pageId: string,
  body: {
    title: string
    description?: string | null
    currentRevision: number
    blocks: AutosaveBlockPayload[]
    lastAutosavedAt?: string
  },
): Promise<PageResponse> {
  const res = await fetch(`/api/pages/${pageId}/autosave`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...body,
      lastAutosavedAt: body.lastAutosavedAt ?? new Date().toISOString(),
    }),
  })
  return parseJson<PageResponse>(res)
}

export const TIPTAP_BLOCK_TYPE = 'wikilive_tiptap_v1'

export function extractTiptapDocFromBlocks(blocks: BlockResponse[] | null | undefined): object | null {
  if (!blocks?.length) return null
  const b = blocks.find((x) => x.blockType === TIPTAP_BLOCK_TYPE)
  const doc = b?.content?.doc
  return doc && typeof doc === 'object' ? (doc as object) : null
}

export function findBodyBlockId(blocks: BlockResponse[] | null | undefined): string | null {
  if (!blocks?.length) return null
  const b = blocks.find((x) => x.blockType === TIPTAP_BLOCK_TYPE)
  return b?.id ?? null
}

export async function fetchBacklinks(pageId: string): Promise<BacklinkEntry[]> {
  const res = await fetch(`/api/pages/${encodeURIComponent(pageId)}/backlinks`)
  return parseJson<BacklinkEntry[]>(res)
}

export async function listPageComments(pageId: string): Promise<CommentApi[]> {
  const res = await fetch(`/api/pages/${encodeURIComponent(pageId)}/comments`)
  const text = await res.text()
  if (!res.ok) {
    throw new Error(text || res.statusText || String(res.status))
  }
  if (!text.trim()) return []
  const data = JSON.parse(text) as unknown
  return Array.isArray(data) ? (data as CommentApi[]) : []
}

export type CreateCommentPayload = {
  body: string
  blockId?: string | null
  parentCommentId?: string | null
}

export async function createPageComment(
  token: string,
  pageId: string,
  payload: CreateCommentPayload,
): Promise<CommentApi> {
  const res = await fetch(`/api/pages/${encodeURIComponent(pageId)}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      body: payload.body,
      blockId: payload.blockId ?? null,
      parentCommentId: payload.parentCommentId ?? null,
    }),
  })
  return parseJson<CommentApi>(res)
}

const AVATAR_PALETTE = ['#3b82f6', '#7b61ff', '#10b981', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6']

function colorFromUserId(userId: string): string {
  let h = 0
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length]
}

function initialsFromDisplayName(name: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return parts[0]?.[0]?.toUpperCase() ?? '?'
}

function formatCommentTime(iso: string): string {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  const diffSec = Math.max(0, (Date.now() - t) / 1000)
  if (diffSec < 45) return 'только что'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} мин. назад`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} ч. назад`
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(new Date(t))
}

export function mapCommentApiToSidebar(c: CommentApi): SidebarComment {
  const author = c.authorDisplayName?.trim() || 'Пользователь'
  const userId = c.authorUserId ?? 'unknown'
  const body = typeof c.body === 'string' ? c.body : ''
  const createdAt = c.createdAt ?? ''
  const repliesRaw = Array.isArray(c.replies) ? c.replies : []
  return {
    id: String(c.id ?? ''),
    author,
    initials: initialsFromDisplayName(author),
    avatarBg: colorFromUserId(userId),
    timeLabel: formatCommentTime(createdAt),
    createdAt: createdAt || undefined,
    body,
    replies: repliesRaw.map(mapCommentApiToSidebar),
  }
}

export type PageVersionApi = {
  id: string
  pageId: string
  versionNo: number
  createdById: string
  restoredFromVersionId: string | null
  createdAt: string
}

export type PageRestoreApi = {
  page: PageResponse
  restoredFromVersionId: string
  newVersionId: string
  newVersionNo: number
}

export type AiCompleteResponse = {
  content: string
  model: string
  totalTokens: number
}

export async function aiComplete(
  token: string,
  prompt: string,
  systemPrompt?: string,
): Promise<AiCompleteResponse> {
  const res = await fetch('/api/ai/complete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ prompt, systemPrompt: systemPrompt ?? null, maxTokens: 1024 }),
  })
  return parseJson<AiCompleteResponse>(res)
}

export async function listPageVersions(pageId: string): Promise<PageVersionApi[]> {
  const res = await fetch(`/api/pages/${encodeURIComponent(pageId)}/versions`)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || res.statusText || String(res.status))
  }
  const text = await res.text()
  if (!text.trim()) return []
  const data = JSON.parse(text) as unknown
  return Array.isArray(data) ? (data as PageVersionApi[]) : []
}

export async function restorePageVersion(
  token: string,
  pageId: string,
  versionId: string,
): Promise<PageRestoreApi> {
  const res = await fetch(
    `/api/pages/${encodeURIComponent(pageId)}/versions/${encodeURIComponent(versionId)}/restore`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  return parseJson<PageRestoreApi>(res)
}

/** `live=true` — обход кэша Redis и запрос к MWS (как в TablesProxyController). */
export async function getTableRecords(tableId: string, live: boolean): Promise<unknown> {
  const res = await fetch(
    `/api/proxy/tables/${encodeURIComponent(tableId)}?live=${live ? 'true' : 'false'}`,
  )
  return parseJson<unknown>(res)
}

export async function refreshTableRecords(token: string, tableId: string): Promise<unknown> {
  const res = await fetch(`/api/proxy/tables/${encodeURIComponent(tableId)}/refresh`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  return parseJson<unknown>(res)
}
