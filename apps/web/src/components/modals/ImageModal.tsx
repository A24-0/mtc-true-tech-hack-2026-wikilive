import { Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

const purple = '#7b61ff'
const linkBlue = '#2563eb'

function formatSize(n: number): string {
  if (n < 1024) return `${n} Б`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} Кб`
  return `${(n / (1024 * 1024)).toFixed(1)} Мб`
}

const MAX_BYTES = 5 * 1024 * 1024

type StagedItem = {
  id: string
  dataUrl: string
  name: string
  size: number
  readFailed?: boolean
}

function validateFile(f: File): string | null {
  if (!f.type.startsWith('image/')) return 'неверный тип файла'
  if (f.size > MAX_BYTES) return 'больше 5 Мб'
  return null
}

function readOne(f: File, done: (item: StagedItem) => void) {
  const id = crypto.randomUUID()
  const r = new FileReader()
  r.onerror = () => {
    done({
      id,
      dataUrl: '',
      name: f.name,
      size: f.size,
      readFailed: true,
    })
  }
  r.onload = () => {
    done({
      id,
      dataUrl: String(r.result || ''),
      name: f.name,
      size: f.size,
    })
  }
  r.readAsDataURL(f)
}

type Props = {
  open: boolean
  mode: 'add' | 'edit'
  initialUrl?: string
  onClose: () => void
  onSave: (sources: string[]) => void
  showError?: boolean
}

export function ImageModal({
  open,
  mode,
  initialUrl = '',
  onClose,
  onSave,
  showError,
}: Props) {
  const idBase = useId()
  const fileRef = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [staged, setStaged] = useState<StagedItem[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [showUrl, setShowUrl] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const u = initialUrl?.trim() ?? ''
    setPickError(null)
    setUrl(u.startsWith('data:') ? '' : u)
    setShowUrl(Boolean(u && !u.startsWith('data:')))
    if (mode === 'edit' && u) {
      if (u.startsWith('data:')) {
        const approx = Math.min((u.length * 3) / 4, MAX_BYTES)
        setStaged([
          {
            id: crypto.randomUUID(),
            dataUrl: u,
            name: 'Изображение',
            size: Math.round(approx),
          },
        ])
      } else {
        setStaged([])
      }
    } else {
      setStaged([])
    }
  }, [open, initialUrl, mode])

  const clearAll = useCallback(() => {
    setStaged([])
    setUrl('')
    setPickError(null)
    if (fileRef.current) fileRef.current.value = ''
  }, [])

  const removeStaged = useCallback((id: string) => {
    setStaged((prev) => prev.filter((x) => x.id !== id))
    setPickError(null)
  }, [])

  const ingestFileList = useCallback(
    (list: FileList | null) => {
      if (!list?.length) return
      setPickError(null)

      const files = Array.from(list).filter((f) => f.size > 0)
      if (!files.length) return

      if (mode === 'edit') {
        const f = files[0]
        if (files.length > 1) {
          setPickError(
            'В режиме замены выберите один файл. Форматы: JPG, PNG, GIF, WebP. Не более 5 Мб.',
          )
          return
        }
        const bad = validateFile(f)
        if (bad) {
          setPickError(`${bad} Форматы: JPG, PNG, GIF, WebP. Не более 5 Мб.`)
          return
        }
        readOne(f, (item) => setStaged([item]))
        return
      }

      const badParts: string[] = []
      for (const f of files) {
        const b = validateFile(f)
        if (b) badParts.push(`${f.name}: ${b}`)
      }
      if (badParts.length) {
        setPickError(
          `Не все файлы подходят:\n${badParts.join('\n')}\n\nДопустимы JPG, PNG, GIF, WebP, не более 5 Мб каждый.`,
        )
        return
      }

      setUrl('')
      setShowUrl(false)
      for (const f of files) {
        readOne(f, (item) => setStaged((prev) => [...prev, item]))
      }
    },
    [mode],
  )

  if (!open) return null

  const trimmed = url.trim()
  const validHttp =
    trimmed.length > 0 &&
    !trimmed.startsWith('data:') &&
    (trimmed.startsWith('http://') || trimmed.startsWith('https://'))

  const stagedOk = staged.filter((s) => !s.readFailed && s.dataUrl)
  const hasReadFailure = staged.some((s) => s.readFailed)
  const canConfirm =
    !pickError &&
    !hasReadFailure &&
    ((validHttp && staged.length === 0) || stagedOk.length > 0)

  const alertText =
    pickError ||
    (showError && !validHttp && !stagedOk.length
      ? 'Добавьте файлы или укажите ссылку. Допустимы JPG, PNG, GIF, WebP, не более 5 Мб каждый файл.'
      : null)

  const title = mode === 'add' ? 'Вставить изображение' : 'Изменить изображение'

  const handleConfirm = () => {
    if (validHttp && !stagedOk.length) {
      onSave([trimmed])
      return
    }
    if (stagedOk.length) {
      onSave(stagedOk.map((s) => s.dataUrl))
    }
  }

  return (
    <div
      className="fixed inset-0 z-[250] flex items-center justify-center bg-black/35 p-4"
      role="dialog"
      aria-modal
      aria-labelledby={`${idBase}-title`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-2xl bg-white shadow-[0_16px_48px_rgba(0,0,0,0.14)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#f0f0f0] px-5 py-4">
          <h2 id={`${idBase}-title`} className="text-[17px] font-semibold tracking-tight text-[#111827]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f3f4f6] text-[#6b7280] transition-colors hover:bg-[#e8e8ec] hover:text-[#111827]"
            aria-label="Закрыть"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="px-5 pb-2 pt-4">
          {alertText ? (
            <div className="mb-4 whitespace-pre-line rounded-xl border border-[#fed7aa] bg-[#fff7ed] px-3 py-3 text-[13px] leading-snug text-[#9a3412]">
              {alertText}
            </div>
          ) : null}

          <label className="mb-2 block text-[13px] font-medium text-[#6b7280]">Файлы изображений</label>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple={mode === 'add'}
            className="sr-only"
            onChange={(e) => {
              ingestFileList(e.target.files)
              e.target.value = ''
            }}
          />

          <div
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                fileRef.current?.click()
              }
            }}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              ingestFileList(e.dataTransfer.files)
            }}
            className={`flex min-h-[120px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] ${
              dragOver ? 'border-[#60a5fa] bg-[#eff6ff]' : 'border-[#cbd5e1] bg-[#fafafa]'
            }`}
          >
            <p className="text-[14px] leading-relaxed text-[#6b7280]">
              <span style={{ color: linkBlue }} className="font-semibold underline decoration-1 underline-offset-2">
                {mode === 'add' ? 'Выберите файлы' : 'Выберите файл'}
              </span>{' '}
              {mode === 'add' ? 'или переместите их сюда' : 'или переместите его сюда'}
            </p>
            {mode === 'add' ? (
              <p className="mt-2 text-[12px] text-[#9ca3af]">Можно выбрать несколько изображений за раз</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setShowUrl((v) => !v)}
            className="mt-3 text-left text-[13px] font-medium hover:underline"
            style={{ color: linkBlue }}
          >
            {showUrl ? 'Скрыть ввод по ссылке' : 'Вставить по ссылке'}
          </button>

          {showUrl ? (
            <div className="mt-2">
              <input
                id={`${idBase}-url`}
                value={url}
                onChange={(e) => {
                  const v = e.target.value
                  setUrl(v)
                  setStaged([])
                  setPickError(null)
                }}
                className="w-full rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3 py-2.5 text-[14px] outline-none focus:border-[#93c5fd] focus:ring-2 focus:ring-[#93c5fd]/30"
                placeholder="https://…"
                autoComplete="off"
              />
            </div>
          ) : null}
        </div>

        {staged.length > 0 ? (
          <div className="border-t border-[#f0f0f0] px-5 py-4">
            <p className="mb-2 text-[12px] font-medium text-[#6b7280]">Предпросмотр</p>
            <div className="flex max-w-full gap-3 overflow-x-auto pb-1">
              {staged.map((s) => (
                <div key={s.id} className="relative w-[140px] shrink-0">
                  <div
                    className={`relative overflow-hidden rounded-xl border border-[#e8e8ec] bg-[#f4f4f5] ${
                      s.readFailed ? 'opacity-75' : ''
                    }`}
                  >
                    {!s.readFailed ? (
                      <img src={s.dataUrl} alt="" className="h-[100px] w-full object-cover" />
                    ) : (
                      <div className="flex h-[100px] flex-col items-center justify-center gap-1 px-2 text-center">
                        <span className="text-[11px] font-medium text-[#374151]">Ошибка чтения</span>
                        <button
                          type="button"
                          className="text-[11px] font-semibold underline"
                          style={{ color: linkBlue }}
                          onClick={() => fileRef.current?.click()}
                        >
                          Повторить
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStaged(s.id)}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-md bg-white/95 text-[#dc2626] shadow ring-1 ring-[#fecaca] hover:bg-[#fef2f2]"
                    aria-label="Убрать"
                  >
                    <Trash2 size={14} strokeWidth={2} />
                  </button>
                  <div className="mt-1.5 flex justify-between gap-1 text-[11px] text-[#6b7280]">
                    <span className="truncate font-medium text-[#374151]" title={s.name}>
                      {s.name}
                    </span>
                    <span className="shrink-0 tabular-nums">{formatSize(s.size)}</span>
                  </div>
                </div>
              ))}
            </div>
            {mode === 'add' && staged.length > 1 ? (
              <button
                type="button"
                onClick={clearAll}
                className="mt-3 text-[12px] font-medium text-[#6b7280] underline hover:text-[#374151]"
              >
                Очистить список
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 border-t border-[#f0f0f0] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#f0f2f5] py-3 text-[14px] font-semibold text-[#111827] transition-colors hover:bg-[#e4e6ea]"
          >
            Отменить
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            style={{ backgroundColor: canConfirm ? purple : undefined }}
            className={`rounded-xl py-3 text-[14px] font-semibold transition-opacity ${
              canConfirm
                ? 'text-white shadow-sm hover:opacity-95'
                : 'cursor-not-allowed bg-[#f3f4f6] text-[#cbd5e1]'
            }`}
          >
            Подтвердить
          </button>
        </div>
      </div>
    </div>
  )
}
