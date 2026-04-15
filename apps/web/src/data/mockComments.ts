import type { Comment, SidebarComment, VersionEntry } from '../types/comment'

export const historyModalComments: Comment[] = [
  {
    id: '1',
    user: {
      name: 'Иван Иванов',
      id: '12345678',
      avatarColor: '#007AFF',
    },
    timestamp: '12 мая 2023, 14:30',
    text: 'Предлагаю уточнить формулировку во втором абзаце, чтобы избежать двусмысленности.',
    attachments: [
      {
        fileName: 'image_name.png',
        size: '128 КБ',
        url: '#',
        thumbUrl:
          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&h=80&fit=crop',
      },
    ],
  },
  {
    id: '2',
    user: {
      name: 'Мария Петрова',
      id: '87654321',
      avatarColor: '#7B61FF',
      initial: 'C',
    },
    timestamp: '12 мая 2023, 15:02',
    text: 'Согласна. Можем вынести это на синк завтра.',
    replies: [
      {
        id: '2a',
        user: {
          name: 'Иван Иванов',
          id: '12345678',
          avatarColor: '#007AFF',
        },
        timestamp: '12 мая 2023, 15:10',
        text: 'Отлично, подготовлю правки.',
      },
      {
        id: '2b',
        user: {
          name: 'Мария Петрова',
          id: '87654321',
          avatarColor: '#7B61FF',
          initial: 'C',
        },
        timestamp: '12 мая 2023, 15:12',
        text: 'Спасибо!',
      },
    ],
  },
]

export const sidebarComments: SidebarComment[] = [
  {
    id: 's1',
    author: 'Анна Смирнова',
    initials: 'АС',
    avatarBg: '#3b82f6',
    timeLabel: '2 часа назад',
    body: 'Нужно добавить ссылку на источник в этом блоке.',
    replies: [
      {
        id: 's1r1',
        author: 'Константин Иванов',
        initials: 'КИ',
        avatarBg: '#10b981',
        timeLabel: '1 час назад',
        body: 'Добавил в сносках.',
      },
    ],
  },
  {
    id: 's2',
    author: 'Елена Козлова',
    initials: 'ЕК',
    avatarBg: '#eab308',
    timeLabel: 'Вчера',
    body: 'Формулировка ок, но проверьте числа в таблице.',
  },
  {
    id: 's3',
    author: 'Дмитрий Волков',
    initials: 'ДВ',
    avatarBg: '#7b61ff',
    timeLabel: '3 дня назад',
    body: 'Можно сократить вступление на два предложения.',
  },
]

/** Демо-история версий (бэкенд ревизий пока нет). */
export const versionHistory: VersionEntry[] = [
  {
    id: 'v1',
    label: 'Действие',
    timestamp: '2025-11-14 15:53:57',
    author: 'Константин Иванов',
    authorInitial: 'И',
    avatarBg: '#2563eb',
  },
  {
    id: 'v2',
    label: 'Действие',
    timestamp: '2025-11-14 14:12:03',
    author: 'Константин Иванов',
    authorInitial: 'И',
    avatarBg: '#2563eb',
  },
  {
    id: 'v3',
    label: 'Действие',
    timestamp: '2025-11-13 18:40:11',
    author: 'Анна Смирнова',
    authorInitial: 'А',
    avatarBg: '#7c3aed',
  },
  {
    id: 'v4',
    label: 'Действие',
    timestamp: '2025-11-13 11:05:42',
    author: 'Константин Иванов',
    authorInitial: 'И',
    avatarBg: '#2563eb',
  },
  {
    id: 'v5',
    label: 'Действие',
    timestamp: '2025-11-12 09:18:00',
    author: 'Елена Козлова',
    authorInitial: 'К',
    avatarBg: '#ca8a04',
  },
]
