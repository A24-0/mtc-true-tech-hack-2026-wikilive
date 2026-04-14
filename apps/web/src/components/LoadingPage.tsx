import { FileText } from 'lucide-react'

/** Ширины полос скелетона как на макете (относительно контейнера). */
const barWidths = ['26%', '76%', '86%', '70%', '42%'] as const

/**
 * Загрузка по макету: белый фон на весь экран, шапка как у страницы,
 * тонкий разделитель, по центру скелетон текста.
 */
export function LoadingPage() {
  return (
    <div
      className="fixed inset-0 z-[100] flex w-full flex-col bg-white"
      style={{ minHeight: '100dvh', height: '100dvh' }}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <header className="shrink-0 border-b border-[#ececee] bg-white px-5 py-5 sm:px-8 lg:px-12">
        <div className="flex items-start gap-3">
          <FileText
            className="mt-1 shrink-0 text-[#5b4fc9]"
            size={22}
            strokeWidth={2}
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <div className="text-[17px] font-bold leading-snug tracking-tight text-[#111827] sm:text-[18px]">
              Новая страница
            </div>
            <div className="mt-1.5 h-[18px] w-[min(220px,55%)] rounded bg-[#f3f4f6]" aria-hidden />
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-10 sm:px-10">
        <div className="flex w-full max-w-[520px] flex-col items-stretch gap-2.5">
          {barWidths.map((w) => (
            <div
              key={w}
              className="h-[13px] shrink-0 self-start rounded-full bg-[#eeeeee]"
              style={{ width: w }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
