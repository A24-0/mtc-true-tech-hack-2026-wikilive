import { useWikiWorkspace } from './hooks/useWikiWorkspace'
import { DocumentEditor } from './components/DocumentEditor'
import { LoadingPage } from './components/LoadingPage'

export default function App() {
  const { boot, retry } = useWikiWorkspace()

  if (boot.phase === 'loading') {
    return <LoadingPage />
  }

  if (boot.phase === 'error') {
    const isConnRefused =
      boot.message.includes('ECONNREFUSED') || boot.message.includes('Failed to fetch')
    return (
      <div
        className="flex w-full flex-col items-center justify-center gap-4 bg-[#f5f5f5] px-6 py-10 text-center"
        style={{ minHeight: '100dvh' }}
      >
        <p className="max-w-lg text-[15px] leading-relaxed text-[#374151]">
          {isConnRefused ? (
            <>
              Бэкенд на порту <strong className="font-semibold">8080</strong> не отвечает. Запустите из{' '}
              <strong className="font-semibold">корня</strong> монорепо команду{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[13px]">npm run dev</code>
              — она поднимает Docker (API) и ждёт порт, затем Vite. Первый запуск Docker может занять
              несколько минут (скачивание образов).
            </>
          ) : (
            <>Запрос к API завершился ошибкой. Проверьте логи контейнера API и настройки.</>
          )}
        </p>
        <p className="max-w-lg text-[13px] text-[#6b7280]">
          Если вы запускали только фронт (<code className="rounded bg-white px-1 py-0.5 font-mono text-[12px]">npm run dev</code> в{' '}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-[12px]">apps/web</code>), откройте второй терминал и выполните из корня:{' '}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px]">npm run dev:api</code>.
        </p>
        <pre className="max-h-40 max-w-full overflow-auto rounded-lg bg-white p-3 text-left text-xs text-red-700 shadow">
          {boot.message}
        </pre>
        <button
          type="button"
          onClick={retry}
          className="rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
        >
          Повторить
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full bg-[var(--color-page-bg)]">
      <DocumentEditor
        token={boot.token}
        initialPage={boot.page}
        initialDoc={boot.initialDoc}
        initialBodyBlockId={boot.bodyBlockId}
      />
    </div>
  )
}
