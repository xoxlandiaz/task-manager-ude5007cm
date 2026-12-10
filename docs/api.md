# REST API

Base URL: `/api`. Requests and responses are JSON (`Content-Type: application/json`).

## Conventions

**Authentication.** Every endpoint except `GET /health`, `POST /auth/register` and `POST /auth/login` needs a JWT:

```
Authorization: Bearer <token>
```

The token comes from register or login and is valid for `JWT_EXPIRES_IN` (default `1d`).

**Errors.** Every error has the same shape:

```json
{
  "error": "Validation failed",
  "details": [{ "field": "email", "message": "Enter a valid email address." }]
}
```

`details` lists the invalid fields for validation errors and is `[]` otherwise.

| Status | Meaning |
|---|---|
| `400` | Invalid input: a field failed validation, the JSON is malformed, an id in the URL is not a positive integer, or a text contains the NUL character |
| `401` | Missing, invalid or expired token, or a token ended by a password change; wrong email or password on login |
| `403` | Signed in, but not allowed: not a member of the project, or the action is for the owner only |
| `404` | The project, task, comment or user does not exist |
| `409` | Already exists: the email is registered, or the user is already a member |
| `413` | Request body larger than 64 KB |
| `429` | Too many failed logins or sign-ups from one IP; try again in 15 minutes |
| `500` | Unexpected server error. The message is always `Internal server error` |
| `503` | Only from `GET /health`: the database is not reachable |

**Access rules.** A user sees a project, its tasks and its comments only as a member of that project. Any member can create and edit tasks and write comments. A task or a comment can be deleted by its author or by the project owner. Only the owner can rename or delete the project and add or remove members; a member can leave a project on their own.

**Formats.** Timestamps are ISO 8601 in UTC (`2026-11-12T05:13:35.319Z`). `due_date` is a plain date, `YYYY-MM-DD`. Text fields are trimmed; an empty optional text is stored as `null`.

## Endpoints

| Method | Path | Purpose | Who |
|---|---|---|---|
| GET | `/health` | Health check | anyone |
| POST | `/auth/register` | Create an account | anyone |
| POST | `/auth/login` | Sign in | anyone |
| GET | `/auth/me` | Current user | signed in |
| GET | `/users/me` | Current user (same as `/auth/me`) | signed in |
| PUT | `/users/me` | Change my name | signed in |
| PUT | `/users/me/password` | Change my password | signed in |
| GET | `/users/me/tasks` | Tasks assigned to me in all my projects | signed in |
| GET | `/projects` | My projects | signed in |
| POST | `/projects` | Create a project | signed in |
| GET | `/projects/:id` | One project | member |
| PUT | `/projects/:id` | Rename a project, change its description | owner |
| DELETE | `/projects/:id` | Delete a project with its tasks and comments | owner |
| GET | `/projects/:id/members` | Project members | member |
| POST | `/projects/:id/members` | Add a member by email | owner |
| DELETE | `/projects/:id/members/:userId` | Remove a member, or leave the project | owner, or the member themselves |
| GET | `/projects/:id/tasks` | Tasks of a project | member |
| POST | `/projects/:id/tasks` | Create a task | member |
| GET | `/tasks/:id` | One task | member |
| PUT | `/tasks/:id` | Update a task (any subset of fields) | member |
| DELETE | `/tasks/:id` | Delete a task with its comments | member who created it, or the project owner |
| GET | `/tasks/:id/comments` | Comments of a task | member |
| POST | `/tasks/:id/comments` | Add a comment | member |
| DELETE | `/comments/:id` | Delete a comment | member who is the author, or the project owner |

`GET /comments/:taskId` and `POST /comments/:taskId` are aliases of the two `/tasks/:id/comments` endpoints.

## Health

### GET /health

Also checks that the database answers. `200`:

```json
{ "status": "ok" }
```

`503` when the database is not reachable:

```json
{ "status": "error", "error": "Database is not reachable", "details": [] }
```

## Auth

### POST /auth/register

| Field | Rules |
|---|---|
| `name` | required, up to 100 characters |
| `email` | required, valid email, up to 255 characters; stored in lower case |
| `password` | required, at least 8 characters and at most 72 bytes (72 Latin characters, fewer for other alphabets); stored only as a bcrypt hash |

`201`:

```json
{
  "token": "eyJhbGciOi...",
  "user": { "id": 1, "name": "Aki Demo", "email": "aki@example.com" }
}
```

Errors: `400` validation, `409` email already registered, `429` after `REGISTER_LIMIT` accounts (default 20) were created from one IP in 15 minutes. Failed attempts (`400`, `409`) do not count.

### POST /auth/login

Body: `email`, `password`. `200` returns the same `{ token, user }` as register.

Errors: `400` validation, `401` `Invalid email or password` (the same message for an unknown email and a wrong password), `429` after `LOGIN_FAILURE_LIMIT` wrong passwords (default 10) from one IP in 15 minutes. Only `401` answers count towards the limit: successful logins and server errors do not.

### GET /auth/me

`200`:

```json
{ "user": { "id": 1, "name": "Aki Demo", "email": "aki@example.com", "created_at": "2026-11-12T05:13:35.058Z" } }
```

## Users

A user object is `{ id, name, email, created_at }`. The password hash is never returned.

There is no endpoint that lists users or looks one up by id, so one account cannot collect the emails of the others. To add someone to a project the owner types their exact email (`POST /projects/:id/members`).

### GET /users/me

Same response as `GET /auth/me`.

### PUT /users/me

Changes the current user's name. The email cannot be changed.

```json
{ "name": "Maria Petrova" }
```

`200` `{ token, user: { id, name, email } }`. The name is stored inside the JWT, so the client should store the new token. Errors: `400` (name empty or over 100 characters), `401`.

### PUT /users/me/password

```json
{ "current_password": "Password123!", "new_password": "NewPassword456!" }
```

`200` `{ token, user: { id, name, email } }`. The change ends every other session: each JWT carries a version (`ver`) that must match `users.token_version`, and a password change raises it, so all tokens issued earlier (a stolen one included) get `401` from then on. The client should store the new token to stay logged in.

A wrong `current_password` is a `400` with `details: [{ field: "current_password", ... }]`, not a `401`, because the session itself is valid. `new_password` follows the sign-up rules (8 characters to 72 bytes). After too many refused attempts from one IP within 15 minutes (the `LOGIN_FAILURE_LIMIT` setting) the answer is `429`; server errors are not counted.

### GET /users/me/tasks

`200` array of the tasks assigned to the current user in projects they are a member of: open tasks first, then by `due_date` (tasks with no date last).

```json
[
  {
    "id": 5,
    "project_id": 1,
    "project_name": "Coursework UDE5007CM",
    "title": "Build the API",
    "status": "todo",
    "priority": "high",
    "due_date": "2026-12-01",
    "created_at": "2026-11-12T05:13:35.345Z",
    "updated_at": "2026-11-12T05:13:35.345Z"
  }
]
```

## Projects

A project object:

```json
{
  "id": 1,
  "name": "Coursework UDE5007CM",
  "description": "Full-stack task manager",
  "owner_id": 1,
  "created_at": "2026-11-12T05:13:35.319Z",
  "updated_at": "2026-11-12T05:13:35.319Z",
  "role": "owner",
  "task_count": 7,
  "done_count": 2,
  "member_count": 3
}
```

`role` is the current user's role in the project: `owner` or `member`.

### GET /projects

`200` array of the projects the current user is a member of, most recently updated first.

### POST /projects

| Field | Rules |
|---|---|
| `name` | required, up to 150 characters |
| `description` | optional text or `null`, up to 5000 characters |

`201` the project object. The creator becomes its owner. Errors: `400`.

### GET /projects/:id

`200` the project object. Errors: `400` invalid id, `403` not a member, `404`.

### PUT /projects/:id

Same body as create. `name` is required; `description` is changed only if it is sent. `200` the updated project. Errors: `400`, `403` not the owner, `404`.

### DELETE /projects/:id

`204`, no body. The project's members, tasks and comments are deleted with it. Errors: `400`, `403` not the owner, `404`.

## Members

A member object:

```json
{
  "project_id": 1,
  "user_id": 2,
  "role": "member",
  "joined_at": "2026-11-12T05:13:35.342Z",
  "name": "Maria Ivanova",
  "email": "maria@example.com"
}
```

### GET /projects/:id/members

`200` array of members, the owner first. Errors: `400`, `403` not a member, `404`.

### POST /projects/:id/members

Body: `email` of an existing account. `201` the new member object with role `member`.

Errors: `400`, `403` not the owner, `404` no project or no account with this email, `409` already a member.

### DELETE /projects/:id/members/:userId

`204`, no body. The removed user's tasks in this project stay, but become unassigned.

The owner can remove any member. A member can remove only themselves, which is how they leave the project.

Errors: `400` invalid id or the user is the owner (the owner cannot be removed or leave), `403` neither the owner nor the member themselves, `404` no project or the user is not a member.

## Tasks

A task object:

```json
{
  "id": 5,
  "project_id": 1,
  "assignee_id": 2,
  "created_by": 1,
  "title": "Build the API",
  "description": "Express + pg",
  "status": "todo",
  "priority": "high",
  "due_date": "2026-12-01",
  "created_at": "2026-11-12T05:13:35.345Z",
  "updated_at": "2026-11-12T05:13:35.345Z",
  "assignee_name": "Maria Ivanova",
  "created_by_name": "Aki Demo"
}
```

| Field | Rules |
|---|---|
| `title` | required on create, up to 200 characters |
| `description` | optional text or `null`, up to 5000 characters |
| `status` | `todo` (default), `in_progress` or `done` |
| `priority` | `low`, `medium` (default) or `high` |
| `assignee_id` | id of a project member, or `null` for unassigned |
| `due_date` | a real calendar date as `YYYY-MM-DD`, or `null` |

### GET /projects/:id/tasks

`200` array of the project's tasks, oldest first. Errors: `400`, `403`, `404`.

### POST /projects/:id/tasks

`201` the task object. `created_by` is the current user. Errors: `400` validation or the assignee is not a project member, `403`, `404`.

### GET /tasks/:id

`200` the task object. Errors: `400`, `403`, `404`.

### PUT /tasks/:id

Partial update: send only the fields to change, at least one. Fields that are not sent keep their value. `assignee_id`, `due_date` and `description` accept `null` to clear them; `status` and `priority` do not.

```json
{ "status": "done" }
```

`200` the updated task object. Errors: `400`, `403`, `404`.

### DELETE /tasks/:id

`204`, no body. Allowed for the member who created the task and for the project owner. Errors: `400`, `403`, `404`.

## Comments

A comment object:

```json
{
  "id": 1,
  "task_id": 5,
  "user_id": 2,
  "body": "Done, please review",
  "created_at": "2026-11-12T05:13:35.404Z",
  "author_name": "Maria Ivanova"
}
```

### GET /tasks/:id/comments

`200` array of the task's comments, oldest first. Errors: `400`, `403`, `404`.

### POST /tasks/:id/comments

Body: `body`, required non-empty text, up to 2000 characters. `201` the comment object. Errors: `400`, `403`, `404`.

### DELETE /comments/:id

`204`, no body. Allowed for the comment's author while they are still a member of the project, and for the project owner. Errors: `400`, `403`, `404`.
