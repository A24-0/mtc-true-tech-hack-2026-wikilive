import { useEffect, useState } from 'react'

export type PresenceUser = { userId: string; label: string }

export function useWikiPresence(pageId: string | undefined, token: string | undefined) {
  const [users, setUsers] = useState<PresenceUser[]>([])
  const [sessionCount, setSessionCount] = useState(0)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!pageId || !token) return undefined

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const url = `${proto}://${window.location.host}/ws/wiki/presence?pageId=${encodeURIComponent(pageId)}&token=${encodeURIComponent(token)}`
    const ws = new WebSocket(url)

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as {
          type?: string
          users?: PresenceUser[]
          sessionCount?: number
        }
        if (msg.type === 'presence') {
          setUsers(Array.isArray(msg.users) ? msg.users : [])
          setSessionCount(typeof msg.sessionCount === 'number' ? msg.sessionCount : 0)
        }
      } catch {
        /* ignore */
      }
    }

    ws.onopen = () => setConnected(true)
    ws.onclose = () => {
      setConnected(false)
      setUsers([])
      setSessionCount(0)
    }

    const ping = window.setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }))
      }
    }, 25_000)

    return () => {
      window.clearInterval(ping)
      ws.close()
    }
  }, [pageId, token])

  return { users, sessionCount, connected }
}
