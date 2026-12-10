# Деплой

Варианты ниже используют один и тот же код. Все настройки приложение берёт из переменных окружения (см. `.env.example`).

| | Render (основной) | Render + Vercel | Свой сервер (VPS) |
|---|---|---|---|
| Файлы | `render.yaml` | `render.yaml`, `vercel.json` | `Dockerfile`, `docker-compose.yml`, `nginx/nginx.conf` |
| Прокси и HTTPS | даёт Render | дают Render и Vercel | nginx + Let's Encrypt |
| Статика `public/` | отдаёт Express | отдаёт Vercel (Render тоже) | отдаёт nginx |
| API | Express на Render | Express на Render, браузер ходит туда напрямую (CORS) | Express за nginx |
| БД | Render PostgreSQL | Render PostgreSQL | контейнер `db`, порт наружу не открыт |

## Что должно быть в приложении

- `server/server.js` слушает `process.env.PORT`.
- Подключение к БД через `process.env.DATABASE_URL`; при `DATABASE_SSL=true` передавать в `pg` `ssl: { rejectUnauthorized: false }`.
- `GET /api/health` отвечает `200`, если база доступна, и `503`, если нет (Render проверяет его при каждом деплое).
- `app.set('trust proxy', 1)` — приложение работает за прокси (Render или nginx).
- `app.use(express.static('public'))` — нужно для Render, где nginx нет.

## Вариант 1. Render

1. Render → **New → Blueprint** → подключить репозиторий `task-manager-ude5007cm`.
2. Render прочитает `render.yaml` и создаст:
   - PostgreSQL `crewdo-db` (план free);
   - веб-сервис `crewdo`: `npm ci` → `npm run migrate && npm start`.
   `DATABASE_URL` подставляется из базы автоматически, `JWT_SECRET` генерируется. Render спросит `CORS_ORIGIN`: если фронтенда на Vercel пока нет, оставить пустым (см. вариант 1б).
3. Таблицы создаются сами: `npm run migrate` (`db/migrate.js`) при каждом старте применяет все миграции из `db/migrations/`. Все они безопасны для повторного запуска. Демо-данные по желанию, один раз: в базе открыть **Connect → External Connection**, скопировать External Database URL и выполнить
   ```
   psql "<External Database URL>" -v ON_ERROR_STOP=1 -f db/seeds/001_demo.sql
   ```
   У демо-пользователей общий известный пароль `Password123!`: на публичном сайте любой сможет под ними войти.
4. Открыть `https://crewdo.onrender.com` (или `crewdo-XXXX.onrender.com`, если имя занято). HTTPS включён сам.

Каждый push в `main` запускает автодеплой. Деплой стоит делать только при зелёном CI.

Ограничения бесплатного плана: веб-сервис засыпает после ~15 минут простоя (первый запрос ~30–60 с — перед демо открыть сайт заранее); бесплатная PostgreSQL удаляется через 30 дней после создания — создавать её ближе к сдаче или перейти на платный план.

## Вариант 1б. Фронтенд на Vercel, API и база на Render

Vercel отдаёт статические страницы из `public/`, а браузер вызывает API на Render напрямую через CORS. Прокси Vercel → Render не используется намеренно: через прокси Render видел бы IP Vercel вместо IP посетителя, и лимиты на вход и регистрацию стали бы общими для всех пользователей.

1. Сначала развернуть Render (вариант 1) и запомнить URL сервиса, например `https://crewdo.onrender.com`.
2. Vercel → **Add New → Project** → импортировать репозиторий. Настройки сборки берутся из `vercel.json` (фреймворк не нужен, сборка `node scripts/vercel-build.js`, папка `public`).
3. В **Environment Variables** проекта добавить `CREWDO_API_URL` = URL сервиса Render. Скрипт сборки запишет его в `public/js/config.js`. Без этой переменной или с адресом не на `onrender.com` сборка остановится с ошибкой: CSP в `vercel.json` разрешает запросы только к `https://*.onrender.com`.
4. Deploy. Скопировать production-адрес проекта, например `https://crewdo.vercel.app`.
5. На Render: сервис `crewdo` → **Environment** → `CORS_ORIGIN` = этот адрес (без `/` в конце; несколько адресов через запятую) → сохранить, сервис перезапустится.
6. Открыть сайт на Vercel, войти и проверить, что проекты загружаются. Если в консоли браузера ошибка CORS, значит `CORS_ORIGIN` не совпадает с адресом сайта.

Ограничения: preview-деплои Vercel получают другие адреса, и API их не пускает, пока адрес не добавлен в `CORS_ORIGIN`. Сайт на Render (`crewdo.onrender.com`) продолжает работать сам по себе.

## Обновление уже работающей базы

На Render ничего делать не нужно: `npm run migrate` при каждом старте применяет и новые миграции. Docker compose выполняет `db/migrations/` только при первом создании тома, поэтому там новую миграцию нужно применить **до** выкатки нового кода. Старый код новую колонку просто не замечает, а новый код без неё падает с ошибкой 500 на каждом запросе.

Миграция `006_add_users_token_version.sql` (отзыв сессий при смене пароля) идемпотентна (`IF NOT EXISTS`) и выполняется мгновенно:

```
# docker compose: база уже запущена
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' < db/migrations/006_add_users_token_version.sql
```

Затем деплой нового кода (`docker compose up -d --build`). Токены, выданные до миграции, продолжают работать, так что пользователей не выкидывает.

## Вариант 2. Свой сервер (docker compose + nginx)

Схема: `интернет → nginx:80/443 → app:3000 → db:5432`. Наружу открыт только nginx; `app` и `db` видны лишь во внутренней сети compose.

### Локальная проверка

```
cp .env.example .env        # заполнить JWT_SECRET и POSTGRES_PASSWORD
docker compose up --build
```
Открыть http://localhost. Проверка: `curl http://localhost/api/health`.

`.sql`-файлы из `db/migrations/` выполняются автоматически **только при первом создании тома**. Чтобы пересоздать БД с нуля: `docker compose down -v`.

### На сервере (Ubuntu)

1. Установить Docker: `curl -fsSL https://get.docker.com | sh`.
2. Склонировать репозиторий, создать `.env` с надёжными `JWT_SECRET` и `POSTGRES_PASSWORD`.
3. `docker compose up -d --build`.
4. Направить DNS-запись `A` домена на IP сервера.
5. HTTPS через Let's Encrypt:
   ```
   docker compose stop nginx
   sudo apt install certbot
   sudo certbot certonly --standalone -d example.com
   ```
   В `docker-compose.yml` у `nginx` добавить порт `"443:443"` и том `/etc/letsencrypt:/etc/letsencrypt:ro`, а в `nginx/nginx.conf` — второй `server`:
   ```
   server {
       listen 443 ssl;
       server_name example.com;
       ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
       # ...всё содержимое блока listen 80, кроме listen и server_name:
       # root, gzip, ЧЕТЫРЕ строки add_header (CSP и др.) и все location
   }
   ```
   В блоке `listen 80` оставить только `return 301 https://$host$request_uri;`.
   Строки `add_header` обязательно перенести в блок 443: иначе страницы останутся без CSP, а в location
   стоят `proxy_hide_header`, так что пропадут и заголовки самого Express. Проверка:
   `curl -sI https://example.com/ | grep -i content-security-policy`.
6. `docker compose up -d`. Продление сертификата: `sudo certbot renew` (раз в 60–90 дней, можно cron).

## CI

`.github/workflows/ci.yml` на каждый push и PR:
- **test**: Node 20 и 22, сервисная PostgreSQL 16, применение `db/migrations/*.sql`, `npm test`;
- **docker**: проверка `docker-compose.yml`, сборка образа, `nginx -t`.
