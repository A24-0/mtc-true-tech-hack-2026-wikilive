import { FileText } from 'lucide-react'

type Props = {
  title: string
  description: string
  descriptionPlaceholder?: string
  onTitleChange?: (v: string) => void
  onDescriptionChange?: (v: string) => void
  className?: string
}

export function DocumentHeader({
  title,
  description,
  descriptionPlaceholder = 'Добавить описание',
  onTitleChange,
  onDescriptionChange,
  className = '',
}: Props) {
  return (
    <header
      className={`w-full bg-[var(--color-canvas)] px-5 py-4 text-left sm:px-8 sm:py-5 lg:px-12 ${className}`}
    >
      <div className="flex items-start gap-3 text-left">
        <FileText
          className="mt-1 shrink-0 text-[var(--color-purple)]"
          size={22}
          strokeWidth={2}
          aria-hidden
        />
        <div className="min-w-0 flex-1 text-left">
          {onTitleChange ? (
            <input
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              className="w-full border-0 bg-transparent p-0 text-left text-[17px] font-bold leading-snug text-[var(--color-text)] outline-none ring-0 placeholder:text-[var(--color-text-placeholder)] sm:text-[18px]"
              placeholder="Новая страница"
            />
          ) : (
            <h1 className="text-[17px] font-bold leading-snug text-[var(--color-text)] sm:text-[18px]">{title}</h1>
          )}
          {onDescriptionChange ? (
            <input
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder={descriptionPlaceholder}
              className="mt-1.5 w-full border-0 bg-transparent p-0 text-left text-[14px] leading-normal text-[var(--color-text-muted)] outline-none ring-0 placeholder:text-[var(--color-text-placeholder)]"
            />
          ) : (
            <p className="mt-1.5 text-[14px] leading-normal text-[var(--color-text-placeholder)]">
              {description || descriptionPlaceholder}
            </p>
          )}
        </div>
      </div>
    </header>
  )
}
