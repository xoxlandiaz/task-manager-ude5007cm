# Installation guide

## Requirements

- Node.js 20 or newer, npm
- PostgreSQL 16 (or Docker Desktop instead of both)
- Git

## Option A. Run with Docker (recommended)

```
git clone https://github.com/xoxlandiaz/task-manager-ude5007cm.git
cd task-manager-ude5007cm
cp .env.example .env
```

Open `.env` and replace `JWT_SECRET=change-me` with a long random string. Docker runs the app with `NODE_ENV=production`, and in production the server refuses to start with the placeholder secret. Generate one with:

```
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Without Node installed, `openssl rand -hex 48` gives an equally good value.

Then start everything:

```
docker compose up --build
```

Open http://localhost (if port 80 is busy, set `HTTP_PORT=8080` in `.env` and open http://localhost:8080). All migrations from `db/migrations/` are applied on the first start. Demo data: `docker compose exec -T db psql -U postgres -d crewdo < db/seeds/001_demo.sql`.
Stop: `Ctrl+C`, then `docker compose down` (add `-v` to delete the database).

## Option B. Run with local Node.js and PostgreSQL

1. Create a database:
   ```
   createdb crewdo
   ```
2. Install dependencies and configure environment:
   ```
   npm ci
   cp .env.example .env
   ```
   Edit `DATABASE_URL` and `JWT_SECRET` in `.env`.
3. Apply all migrations from `db/migrations/*.sql` in order (001, 002, ...), then the optional demo data. `npm run migrate` applies the migrations without psql (it reads `DATABASE_URL` from `.env`); the commands below do the same with psql:
   ```
   # macOS / Linux / Git Bash
   for f in db/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
   psql "$DATABASE_URL" -f db/seeds/001_demo.sql
   ```
   ```
   # Windows PowerShell
   Get-ChildItem db/migrations/*.sql | Sort-Object Name | ForEach-Object { psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f $_.FullName }
   psql $env:DATABASE_URL -f db/seeds/001_demo.sql
   ```
4. Start the server:
   ```
   npm run dev      # development, restarts on changes
   npm start        # production mode
   ```
   Open http://localhost:3000.

## Running tests

```
npm test
```

Most tests replace the database with an in-memory mock and need nothing else.

`tests/integration.test.js` runs the API against a real PostgreSQL. It clears every table, so it only runs when `DATABASE_URL` points to a database whose name ends with `_test` and the migrations are applied; otherwise it is skipped:

```
createdb crewdo_test
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/crewdo_test
for f in db/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
npm test
```

CI runs it this way on every push.

## Environment variables

| Variable | Description | Example |
|---|---|---|
| `PORT` | HTTP port of the server | `3000` |
| `NODE_ENV` | `development`, `test` or `production` | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://postgres:postgres@localhost:5432/crewdo` |
| `DATABASE_SSL` | `true` for SSL connections to a cloud database | `false` |
| `JWT_SECRET` | secret used to sign JWT tokens | long random string |
| `JWT_EXPIRES_IN` | token lifetime | `1d` |
| `LOGIN_FAILURE_LIMIT` | wrong passwords allowed per IP in 15 minutes; `0` turns the limit off (default `10`). `npm test` always runs with both limits off | `10` |
| `REGISTER_LIMIT` | accounts that can be created per IP in 15 minutes; `0` turns the limit off (default `20`) | `20` |
| `CORS_ORIGIN` | origins of a frontend served elsewhere (e.g. Vercel) that may call the API, comma-separated; empty = same origin only | `https://crewdo.vercel.app` |

Deployment: see [DEPLOY.md](../DEPLOY.md).
