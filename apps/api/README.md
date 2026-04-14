# MTShack Backend

Spring Boot backend for a Notion-like collaborative wiki editor. The backend includes PostgreSQL persistence with Flyway migrations, JWT-based actor resolution, page version snapshots, audit logging, page templates, and Docker-based local startup.

## Quick Start

1. Optionally copy [.env.example](.env.example) to `.env` and adjust values.
2. Start the full stack:

```bash
docker compose up --build
```

The stack includes:
- Spring Boot backend on `http://localhost:8080`
- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379`

Flyway runs automatically on backend startup, so the schema is created and updated without extra commands.

Stop the stack with:

```bash
docker compose down
```

Remove persisted local volumes as well:

```bash
docker compose down -v
```

## Environment Variables

Docker Compose reads these values from `.env` when present.

- `POSTGRES_DB`
  Default: `mtshack`
- `POSTGRES_USER`
  Default: `postgres`
- `POSTGRES_PASSWORD`
  Default: `postgres`
- `POSTGRES_PORT`
  Default: `5432`
- `REDIS_PORT`
  Default: `6379`
- `APP_PORT`
  Default: `8080`
- `APP_JWT_SECRET`
  HMAC signing secret for JWT validation and demo token generation
- `APP_JWT_ISSUER`
  Default: `mtshack-local`
- `APP_JWT_EXPIRATION`
  Default: `PT12H`

The application also supports these Spring environment variables directly:
- `SPRING_DATASOURCE_URL`
- `SPRING_DATASOURCE_USERNAME`
- `SPRING_DATASOURCE_PASSWORD`
- `SPRING_REDIS_HOST`
- `SPRING_REDIS_PORT`

## Authentication

Mutating API endpoints require `Authorization: Bearer <token>`. `GET` endpoints remain public for MVP/demo use.

HTTP requests no longer use the old `X-User-Id` flow. Actor resolution now comes from the JWT-authenticated `SecurityContext`, and the same actor is reused by page mutations, page version authorship, and audit logging.

### Get a Demo JWT

Create a demo user once:

```bash
docker compose exec postgres psql -U postgres -d mtshack -c "insert into users (id, email, password_hash, display_name) values ('11111111-1111-1111-1111-111111111111', 'demo@mtshack.local', 'demo', 'Demo User') on conflict (email) do nothing;"
```

Request a demo token:

```bash
curl -X POST http://localhost:8080/api/auth/demo-token \
  -H "Content-Type: application/json" \
  -d '{"userId":"11111111-1111-1111-1111-111111111111"}'
```

Use it on protected endpoints:

```bash
curl -X POST http://localhost:8080/api/pages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"My first page","parentPageId":null,"createdFromTemplateId":null}'
```

## Main API Groups

- `POST /api/auth/demo-token`
  Demo JWT generation for an existing active user
- `GET /api/pages/{id}`
  Read a page with its blocks
- `POST /api/pages`
- `PUT /api/pages/{id}`
- `DELETE /api/pages/{id}`
- `PATCH /api/pages/{id}/autosave`
- `POST /api/pages/{pageId}/blocks`
- `PUT /api/blocks/{id}`
- `DELETE /api/blocks/{id}`
- `PATCH /api/pages/{pageId}/blocks/reorder`
- `GET /api/pages/{pageId}/versions`
- `POST /api/pages/{pageId}/versions/{versionId}/restore`
- `POST /api/templates`
- `GET /api/templates`
- `GET /api/templates/{id}`
- `PUT /api/templates/{id}`
- `DELETE /api/templates/{id}`
- `POST /api/templates/{id}/instantiate`

Example template instantiation:

```bash
curl -X POST http://localhost:8080/api/templates/<template-id>/instantiate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"Project Kickoff","parentPageId":null}'
```

## Backend Architecture

- **API layer**
  REST controllers under `api/controller` expose page, block, version, auth, and template endpoints.
- **Service layer**
  Application logic lives under `service` and `service/impl`, including autosave, block reordering, template instantiation, versioning, and actor resolution.
- **Persistence**
  PostgreSQL is the source of truth. Flyway migrations in `src/main/resources/db/migration` create and evolve the schema.
- **Security**
  A lightweight JWT filter parses bearer tokens, resolves the authenticated user ID, and places it into Spring SecurityContext.
- **Versioning**
  Page snapshots are stored in `page_versions` as JSONB and can be restored to recreate a prior page state.
- **Audit logging**
  Mutating controller requests are captured by an AOP aspect and written to `audit_logs` with the JWT-derived actor.
- **Redis**
  Included in the local stack for hackathon/demo completeness and future CRDT/presence use.

## Reviewer Notes

- Local startup is Docker-first.
- Flyway migrations run on startup.
- JWT auth is intentionally lightweight and local-friendly.
- Template instantiation, page versioning, and audit logging are all wired through the same authenticated actor flow.

For a compact backend overview, see [docs/backend-summary.md](docs/backend-summary.md).
