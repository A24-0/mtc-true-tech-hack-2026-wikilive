import { Bot, Send, X } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { aiComplete } from '../../lib/wikiApi'

type Message = {
  id: string
  role: 'user' | 'assistant'
  text: string
}

type Props = {
  token: string
  pageTitle: string
  pageText: string
  onClose: () => void
}

export function AiSidebar({ token, pageTitle, pageText, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const send = useCallback(async () => {
    const text = input.trim()
    if (!text || loading) return
    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)
    setError(null)
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    try {
      const systemPrompt =
        `Ты ИИ-ассистент в WikiLive — корпоративной wiki. ` +
        `Страница: "${pageTitle}". ` +
        (pageText
          ? `Краткое содержание страницы:\n${pageText.slice(0, 1200)}\n\n`
          : '') +
        `Отвечай кратко и по делу. Если вопрос не связан со страницей — скажи об этом.`
      const resp = await aiComplete(token, text, systemPrompt)
      const assistantMsg: Message = { id: crypto.randomUUID(), role: 'assistant', text: resp.content }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    }
  }, [input, loading, token, pageTitle, pageText])

  return (
    <aside className="flex w-[min(360px,100%)] shrink-0 flex-col border-l border-[#e5e7eb] bg-white">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#ececee] px-4 py-3">
        <div className="flex items-center gap-2">
          <Bot size={18} className="text-[#7b61ff]" />
          <h2 className="text-[14px] font-semibold text-[#111827]">ИИ-ассистент</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6]"
          aria-label="Закрыть"
        >
          <X size={18} />
        </button>
      </div>

      {/* Disclaimer */}
      <div className="border-b border-[#f3f4f6] bg-[#fafafa] px-4 py-2.5 text-[11px] text-[#6b7280] space-y-0.5">
        <p><span className="font-semibold text-[#374151]">Зависимости:</span> OpenAI-совместимый gateway (env: <span className="font-mono">AI_GATEWAY_BASE_URL</span>, <span className="font-mono">AI_GATEWAY_API_KEY</span>)</p>
        <p><span className="font-semibold text-[#374151]">Ограничения:</span> только текстовые запросы, без памяти между сессиями, max 1024 токена на ответ</p>
        <p><span className="font-semibold text-[#374151]">Сценарии:</span> суммаризация страницы, вопросы по контенту, генерация черновика раздела</p>
      </div>

      {/* Messages */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-3 gap-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <Bot size={32} className="text-[#d1d5db]" />
            <p className="text-[13px] text-[#9ca3af]">Задайте вопрос по содержимому страницы</p>
            <div className="flex flex-wrap justify-center gap-1.5 mt-1">
              {['Кратко изложи страницу', 'Что главное?', 'Напиши введение'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => { setInput(s); textareaRef.current?.focus() }}
                  className="rounded-full border border-[#e5e7eb] px-2.5 py-1 text-[11px] text-[#374151] hover:border-[#7b61ff] hover:text-[#7b61ff]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[90%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[#7b61ff] text-white'
                  : 'bg-[#f3f4f6] text-[#111827]'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-[#f3f4f6] px-3 py-2 text-[13px] text-[#6b7280]">
              Думаю…
            </div>
          </div>
        )}
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-600">{error}</div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-[#ececee] px-3 py-3">
        <div className="flex items-end gap-2 rounded-xl border border-[#d1d5db] bg-[#fafafa] px-3 py-2 focus-within:border-[#7b61ff] focus-within:ring-2 focus-within:ring-[#7b61ff]/20">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void send()
              }
            }}
            placeholder="Спросите что-нибудь…"
            className="flex-1 resize-none bg-transparent text-[13px] text-[#111827] outline-none placeholder:text-[#9ca3af]"
            style={{ maxHeight: 120 }}
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={!input.trim() || loading}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#7b61ff] text-white hover:bg-[#6d52f0] disabled:opacity-40"
          >
            <Send size={14} />
          </button>
        </div>
        <p className="mt-1.5 text-[10px] text-[#9ca3af]">Enter — отправить · Shift+Enter — перенос строки</p>
      </div>
    </aside>
  )
}
