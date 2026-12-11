# Auth

Username and password login with server-side sessions. One stack serves the labs gate and the MDX editor.

## Layout

| Path | Holds |
| ---- | ----- |
| `src/lib/db/auth` | Users, sessions, login attempts, hashing, throttle, `authService.ts` |
| `src/lib/auth` | Cookies, CSRF, `requireLabsAdmin`, response helpers |
| `src/lib/auth/client` | Browser helpers and the logout control |
| `src/app/api/auth` | Routes |
| `src/app/[locale]/login` | Login page |
| `scripts/auth`, `scripts/db/migrations/032_user_auth.ts` | Master-user seed and the tables |

## Tables

| Table | Columns |
| ----- | ------- |
| `user` | `user` (key), `password_hash`, `role`, `created_at`, `updated_at` |
| `session` | `id` (SHA-256 of the token), `user`, `created_at`, `last_seen_at`, `expires_at` |
| `login_attempt` | `key` (hashed), `failures`, `window_started_at`, `locked_until` |

`role` is an integer: 1 admin, 2 guy. Labs requires 1. `METADATA_BACKEND=fs` keeps the same three stores as JSON under `.meta/runtime`.

## Routes

| Route | Use |
| ----- | --- |
| `GET /api/auth/csrf` | Sets the CSRF cookie, returns the token |
| `POST /api/auth/session` | Browser login; sets the session cookie, never returns the token |
| `GET /api/auth/session` | Current user |
| `DELETE /api/auth/session` | Browser logout |
| `POST /api/auth/login` | Bearer login for the MDX editor |
| `POST /api/auth/logout` | Bearer logout |
| `GET /api/auth/validate` | Bearer check |
| `/api/auth/users` | Admin-only user management |

## Controls

| Control | Value |
| ------- | ----- |
| Hash | Argon2id, 19456 KiB, 2 passes, 1 lane |
| Session token | 32 random bytes; only its SHA-256 is stored |
| Session life | 8 h absolute, 30 min idle |
| Rotation | Login revokes the presented session and issues a new one |
| Revocation | `deleteUser`, `changePassword` and `createUser` in `userAccounts.ts` end every session of the name |
| Cookies | `__Host-ik_session` (httpOnly, Secure, SameSite=Lax), `__Host-ik_csrf` (httpOnly, Secure, SameSite=Strict); each is cleared with the SameSite it was set with |
| CSRF | Same-origin check, `Sec-Fetch-Site`, double-submit token in `x-csrf-token` |
| Lockout | Per 15 min: 5 per user and address, 20 per address, 50 per user; lock 15 min |
| Counting | Every attempt counts against all three keys before the password check, successes too. A success clears only the user-and-address key. An attempt over a limit is refused without a password check |
| Client address | `cf-connecting-ip`, else the last `x-forwarded-for` hop, else `x-real-ip`. Never the first hop, which the client writes |
| Counter purge | Each login deletes `login_attempt` rows whose window and lock have both ended |
| Bodies | Login and user creation accept only `application/json` up to 4096 bytes: `415` and `413` otherwise, before any store call |
| Filesystem stores | One queue per file serialises every read-change-write; writes go to a temporary file, then a rename. A corrupt file throws instead of reading as empty |
| Unknown user | A decoy hash is verified, so timing matches |
| Errors | One message for every refusal; `429` with `Retry-After` when locked; `409` for a taken name; `503` when a store fails |
| Logging | Success at info, refusal, lock and throttle at warn, with the client address only |
| Labs guard | `requireLabsAdmin` answers not found for a locale outside `src/i18n/routing` before it builds a redirect |

## Guarding A Page

Call `requireLabsAdmin(locale, path)` in the page itself, not only in the layout: a layout does not run again on client navigation. `labsGuard.test.ts` fails when a labs `page.tsx`, `layout.tsx` or `route.ts` omits the call. The middleware redirect is a shortcut for requests without a cookie and proves nothing.

Never put `dynamic = 'force-static'` on a layout above a guarded route: it empties `cookies()` and `searchParams` for every route below it, and a `force-dynamic` lower down does not undo it. Put it on the page or on a segment layout beside the guarded segment, as `utils/layout.tsx` and `search/layout.tsx` do; a new static route under `[locale]` needs its own. Only `npm run test:e2e:labs` sees this failure.

The layout cannot know the page path, so the middleware passes it in the `x-ik-labs-path` request header and overwrites any value the client sent. `requireLabsAdmin(locale)` without a path reads it for the `next` of the login redirect.

Admin-only data and prose render in server components. A client component ships in a public chunk.

## Master User

Migration 032 creates the tables and upserts the master user as role 1. It reads `ADMIN_NAME` and `ADMIN_PASSWORD` from the environment only and fails when either is missing. Neither the password nor the hash is logged.

`db:init` records 032 as applied without running it. On a fresh database run `ik run seed-admin` after it. The same command resets the master password. On the development machine the two values are keychain entries of the same names under `ikuisuus/`; pass each to the command with `kc run -k`.

The deploy job passes the two names from the `hetzner` environment secrets to `db:migrate`.
