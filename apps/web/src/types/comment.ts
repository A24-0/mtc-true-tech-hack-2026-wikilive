export type CommentAttachment = {
  fileName: string
  size: string
  url: string
  thumbUrl?: string
}

export type CommentUser = {
  name: string
  id: string
  avatarColor: string
  initial?: string
}

export type Comment = {
  id: string
  user: CommentUser
  timestamp: string
  text: string
  attachments?: CommentAttachment[]
  replies?: Comment[]
}

export type VersionEntry = {
  id: string
  /** Короткий тип события в списке (например «Действие»). */
  label: string
  timestamp: string
  author: string
  /** Одна буква в аватаре, по умолчанию — первая буква фамилии. */
  authorInitial?: string
  avatarBg?: string
}

export type SidebarComment = {
  id: string
  author: string
  initials: string
  avatarBg: string
  timeLabel: string
  body: string
  /** ISO для отображения даты в сайдбаре (если есть). */
  createdAt?: string
  replies?: SidebarComment[]
}
