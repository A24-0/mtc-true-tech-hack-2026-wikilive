# Backend Summary

## Implemented Backend Features

- PostgreSQL schema managed by Flyway
- JWT-based authentication for mutating endpoints
- Page CRUD
- Block CRUD
- Block reorder within a page
- Page autosave
- Page version snapshots and restore
- Audit logging for mutating HTTP flows
- Page template CRUD
- Page creation from template snapshots
- Docker Compose startup with app, PostgreSQL, and Redis
- Integration test suite for core business flows

## Main Entities / Tables

- `users`
- `file_assets`
- `page_templates`
- `pages`
- `blocks`
- `page_versions`
- `comments`
- `audit_logs`
- `page_links`
- `table_embeds`

## Exposed API Groups

- `Auth`
  `/api/auth/demo-token`
- `Pages`
  `/api/pages`
- `Blocks`
  `/api/pages/{pageId}/blocks`, `/api/blocks/{id}`
- `Versions`
  `/api/pages/{pageId}/versions`
- `Templates`
  `/api/templates`

## Security / Auth Approach

- Mutating endpoints use bearer JWT authentication
- JWT is validated with an HMAC secret from environment/config
- The authenticated user ID is placed into Spring SecurityContext
- Actor resolution for writes, audit logs, and version authorship comes from SecurityContext
- `GET` endpoints stay public for MVP/demo simplicity

## Versioning / Audit Approach

- Page versions are stored as JSONB snapshots in `page_versions`
- Snapshot content includes page metadata and page blocks
- Restore recreates page state from a stored snapshot and writes a new restore version
- Audit logging is implemented through an AOP aspect around controller mutations
- Audit entries include action, reference type/id, payload, and authenticated user

## Docker Startup Summary

Start:

```bash
docker compose up --build
```

Stop:

```bash
docker compose down
```

Stack:
- Spring Boot app on `8080`
- PostgreSQL on `5432`
- Redis on `6379`

Flyway migrations run automatically when the backend starts.
