# Crewdo: архитектура проекта — пояснение к диаграмме

Диаграмма: `architecture.png` (исходник `architecture.mmd`, Mermaid).

## Общая картина

Crewdo состоит из трёх частей, которые живут в разных местах:

| Часть | Где работает | Технологии |
|---|---|---|
| Фронтенд (страницы) | Vercel, `task-manager-ude5007cm.vercel.app` | HTML5, CSS, Bootstrap 5.3, чистый JavaScript |
| Бэкенд (REST API) | Render, `crewdo.onrender.com` | Node.js 22, Express 5 |
| База данных | Render, во внутренней сети | PostgreSQL |

Код хранится на GitHub, тесты гоняет GitHub Actions, а Render и Vercel сами разворачивают новую версию после push в `main`.

Запрос пользователя идёт по двум путям (на диаграмме жирные стрелки **1** и **2**):

1. Браузер загружает HTML, CSS и JS с Vercel по HTTPS.
2. JavaScript на странице обращается к API на Render: REST-запросы с JSON по HTTPS. Это другой домен, поэтому работает CORS: браузер сначала шлёт preflight `OPTIONS`, сервер разрешает только адрес Vercel.

## 1. Браузер (фронтенд, папка `public/`)

- **HTML5-страницы:** `index` (лендинг), `login`, `register`, `dashboard` (мои проекты), `project` (доска задач), `task`, `my-tasks`, `profile`.
- **CSS + Bootstrap 5.3:** сетка и брейкпоинты, вёрстка mobile-first: на телефоне три колонки доски складываются в одну. Цвета заданы CSS-переменными, поэтому есть тёмная тема (`theme.js`).
- **Чистый JavaScript** без фреймворка и без сборки: у каждой страницы свой скрипт, общие функции в `ui.js` и `auth.js`. Доска поддерживает drag-and-drop.
- **Защита от XSS:** данные пользователя выводятся через `textContent`, а не `innerHTML`.
- **`api.js`:** единственное место, откуда идут запросы к API. Делает `fetch()` с JSON, добавляет заголовок `Authorization: Bearer <JWT>`, превращает ошибки сервера в сообщения у полей формы. JWT хранится в `localStorage`. При ответе `401` сессия очищается и пользователь попадает на страницу входа.
- **Внешние CDN:** Bootstrap грузится с jsDelivr, шрифт Inter с Google Fonts.

## 2. Vercel (хостинг фронтенда)

- Раздаёт статические файлы из `public/`, HTTPS-сертификат выдаётся автоматически.
- При сборке запускается `scripts/vercel-build.js`: он берёт адрес API из переменной `CREWDO_API_URL` и записывает его в `public/js/config.js`. Если адрес не вида `https://*.onrender.com`, сборка падает.
- `vercel.json` добавляет заголовки безопасности: CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`.
- Новая версия разворачивается автоматически после push в `main` (интеграция с GitHub).

## 3. Render (хостинг бэкенда и базы)

### Вход: `crewdo.onrender.com`
Запрос сначала попадает на Cloudflare и прокси Render. Там завершается TLS (HTTPS), поддерживаются HTTP/2 и HTTP/3, а реальный IP клиента передаётся в заголовке `X-Forwarded-For`. Express настроен на доверие одному прокси (`trust proxy = 1`), поэтому `req.ip` — это настоящий IP пользователя (нужно для rate limit).

### Node.js 22 + Express 5: цепочка middleware
Каждый запрос проходит по порядку:
1. **helmet** — заголовки безопасности: CSP, HSTS, `nosniff`, убирает `X-Powered-By`.
2. **cors.js** — пропускает только адреса из `CORS_ORIGIN` (в продакшене только Vercel), отвечает на preflight `OPTIONS` кодом `204`.
3. **express.json** — разбирает JSON, тело больше 64 KB получает `413`.
4. **rejectNullBytes** — NUL-байт во входных данных даёт `400`, а не ошибку сервера.
5. **express-rate-limit** — не больше 10 неудачных входов и 20 регистраций с одного IP за 15 минут.

### Слои приложения (`server/`)
- **`routes/`** — адреса API: `/api/auth`, `/api/users`, `/api/projects`, `/api/tasks`, `/api/comments`, `/api/health`.
- **`middleware/auth.js`** — проверяет JWT (библиотека `jsonwebtoken`, алгоритм HS256): подпись, срок (1 день) и версию токена `ver` против `users.token_version`. После смены пароля версия растёт, и все старые токены перестают работать.
- **`validators/`** — проверяют тело запроса: типы, длину, реальные даты, допустимые значения.
- **`controllers/`** — логика и SQL-запросы. Сначала проверяют, что пользователь участник или владелец проекта (иначе `403`).
- **`utils/`** — хеширование паролей через bcrypt (cost 10), помощники для JWT.
- **errorHandler** — все ошибки отдаются в одном формате `{"error": "...", "details": [...]}`; неожиданная ошибка даёт `500` без stack trace.

### `db/pool.js`
Пул соединений `node-postgres` (`pg`). Все запросы параметризованные (`$1`, `$2`…), поэтому SQL-инъекция невозможна. Операции, которые меняют несколько строк сразу, идут в транзакции с блокировкой строк.

### PostgreSQL (`crewdo-db`)
Пять таблиц: `users`, `projects`, `project_members`, `tasks`, `comments`. Целостность держит сама база: внешние ключи, `ON DELETE CASCADE` / `SET NULL`, `CHECK`, `UNIQUE`, триггеры для `updated_at`. Подключение идёт по внутреннему адресу Render, база не видна из интернета.

### Deploy & config (`render.yaml`)
- Сборка: `npm ci` (точные версии из `package-lock.json`).
- Старт: `npm run migrate && npm start` — сначала `db/migrate.js` применяет новые SQL-миграции (их 6), потом запускается сервер. Так сделано, потому что на бесплатном плане нет pre-deploy шага.
- Health check: Render регулярно вызывает `GET /api/health`, который проверяет и базу.
- Переменные окружения: `DATABASE_URL` (подставляет Render), `JWT_SECRET` (генерирует Render), `JWT_EXPIRES_IN=1d`, `CORS_ORIGIN`, `NODE_VERSION=22`, `NODE_ENV=production`. Секретов в репозитории нет.
- Минус бесплатного плана: сервис засыпает после 15 минут без запросов, первый запрос может идти около минуты.

## 4. GitHub

- **Репозиторий** `xoxlandiaz/task-manager-ude5007cm`: ветка `main` и feature-ветки, изменения попадают в `main` через pull request с ревью.
- **GitHub Actions** (`.github/workflows/ci.yml`) на каждый pull request:
  - тесты на Node 20 и 22 с настоящим PostgreSQL 16 (`postgres:16-alpine`);
  - Jest + Supertest: 130 unit-тестов и 22 интеграционных;
  - проверка `docker-compose.yml` и сборка Docker-образа.
- После push в `main` Render и Vercel сами разворачивают новую версию.

## 5. Альтернатива: свой сервер (`docker-compose.yml`)

Для локального запуска или своего VPS есть Docker-вариант из трёх контейнеров:
- **nginx 1.27** на порту 80: отдаёт статику из `public/` и проксирует `/api` в приложение;
- **app**: образ из `Dockerfile` на `node:22-slim`;
- **db**: `postgres:16-alpine`.

Наружу открыт только nginx. В продакшене этот вариант не используется: Render и Vercel бесплатно дают HTTPS, деплой из Git и health check, а на VPS всё это пришлось бы настраивать и поддерживать самому.
