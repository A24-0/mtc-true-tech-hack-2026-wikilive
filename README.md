# WikiLive (монорепозиторий)

Объединённый проект: фронтенд (Vite + React + Tiptap) и бэкенд из [mtc-true-tech-hack-2026-wikilive](https://github.com/A24-0/mtc-true-tech-hack-2026-wikilive).

## Структура

| Путь | Описание |
|------|----------|
| `apps/web` | SPA-редактор, прокси `/api` → `localhost:8080` |
| `apps/api` | Spring Boot 3.5 + Postgres + Redis + MinIO; Elasticsearch в compose только с профилем `search` (ветка `feature/backend-infrastructure`) |

Ветки `wiki-backend-core` и `feature/notifications-service` по смыслу входят в актуальный код `feature/backend-infrastructure` (там же `NotificationService`, расширенный `docker-compose`).

## Одна команда запуска

Требуются **Docker Desktop** (или Docker Engine) и **Node 20+**.

```bash
cd /Users/hryshutsinamail.ru/Desktop/mts-hack-mvp
npm install
npm run dev
```

Это поднимает **Vite** (http://localhost:5173) и **стек API** через `docker compose` в `apps/api` (порт приложения по умолчанию **8080**). Сначала `wait-on` ждёт **HTTP 200** от `http://127.0.0.1:8080/` (корневой статус Spring), затем стартует Vite — так меньше гонок, чем при ожидании только открытого TCP-порта.

**Почему второй запуск мог быть долгим раньше:** в скрипте был флаг **`--build`** — Docker каждый раз заново собирал образ Spring (Maven внутри контейнера). Сейчас по умолчанию **`npm run dev:api`** делает только `up` (быстрый повторный старт). Пересобрать образ после смены Java-кода: **`npm run dev:api:build`**.

Elasticsearch в compose вынесен в профиль **`search`** (при обычном `up` не стартует — экономит время и память). При необходимости: `docker compose --project-directory apps/api --profile search up`.

Эквивалент:

```bash
npm start
```

## Отдельно только фронт или только Docker

```bash
npm run dev:web   # только Vite
npm run dev:api   # только docker compose (блокирует терминал)
```

Фоновый стек без логов приложения в foreground:

```bash
npm run stack:up
npm run stack:down
```

## Переменные API

Скопируйте `apps/api/.env.example` → `apps/api/.env` и при необходимости поправьте секреты (не коммитьте `.env`).

## Сборка фронта

```bash
npm run build
```
