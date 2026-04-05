# Finance backend

Express + MongoDB (Atlas). Users with roles, finance records, dashboard totals, JWT auth.

## Run

1. Atlas: cluster + db user + network access. Copy the Node connection string.
2. `cp .env.example .env` — set `MONGODB_URI` and `JWT_SECRET`.
3. `npm install`
4. `npm run seed` (optional demo users + data)
5. `npm run dev` or `npm start`

Seed logins: `admin@example.com` / `Admin1234!`, `analyst@example.com` / `Analyst1234!`, `viewer@example.com` / `Viewer1234!`

If there are no users yet, `POST /api/auth/bootstrap` with `{ "email", "password", "name" }` creates the first admin (once only).

## Roles

- **viewer** — dashboard routes only  
- **analyst** — dashboard + read records  
- **admin** — records CRUD + user management  

## Main routes

`POST /api/auth/login` — `{ "email", "password" }` → `token`

Header for protected routes: `Authorization: Bearer <token>`

| Method | Path | Who |
|--------|------|-----|
| GET/POST/PATCH | `/api/users`, `/api/users/:id` | admin |
| GET | `/api/records`, `/api/records/:id` | analyst, admin |
| POST/PATCH/DELETE | `/api/records`, `/api/records/:id` | admin |
| GET | `/api/dashboard/summary`, `by-category`, `trends`, `recent` | any logged-in |

Records query: `type`, `category`, `from`, `to`, `page`, `limit`. Delete defaults to soft delete; `?hard=true` removes the document.

Errors: JSON `{ "error": { "code", "message" } }`.
