# Architecture context

What the deployed site stores and serves. For the target microservices design, see
[ARCHITECTURE.md](../ARCHITECTURE.md).

## Database (Neon Postgres)

| Table | Columns | Used by |
| --- | --- | --- |
| `learn_ticks` | `id text primary key` | One row per completed step on `/learn` and `/learn-fde`, which share the table. `id` is the step's URL, `build-<n>` for a `/learn` build, or `fde-<name>` for a `/learn-fde` task. Created by the endpoint on first use, not by a Drizzle migration. |
| `learn_guesses` | `id int primary key`, `n int`, `since timestamptz` | One shared row counting passcode guesses, at most 10 an hour. Cleared by a correct one. |

## Pages and endpoints (`apps/web`)

`vercel.json` sends `/api/*` to the gateway service, so endpoints owned by the web app live outside `/api`.

| Route | Access | What it does |
| --- | --- | --- |
| `GET /learn` | Anyone with the link; unlisted and `noindex` | Serves `apps/web/public/learn.html` through a rewrite in `next.config.ts` |
| `GET /learn-fde` | Anyone with the link; unlisted and `noindex` | Serves `apps/web/public/learn-fde.html` the same way. Both pages use `learn.js` and `learn.css`, and the same ticks endpoint and passcode |
| `GET /learn/ticks` | Anyone with the link | Returns `{ ticks, canEdit }` |
| `POST /learn/ticks` | `LEARN_PASSCODE` in the body | Unlocks editing with an HttpOnly cookie that lasts a year |
| `PATCH /learn/ticks` | Unlock cookie | Applies `{ add, remove }` and returns the new list |

The unlock cookie is derived from `LEARN_PASSCODE` and `DATABASE_URL`, so changing either one locks out
every unlocked device. They only need the passcode again.
