# Deploy: Hetzner

Status: **live since 2026-11-29.** `https://ikuisuus.typeir.dev` is the site. Typeir ruled that day: the address is permanent, `ikuisuus.vercel.app` dies with no redirect, and deploys stay tag-only. The Vercel project, the Vercel-managed Neon organization and the old database are deleted. The job has run three times on a GitHub runner (one failure at the first migration, two successes). The design below was written by Claude and has not been reviewed line by line by Typeir.

The scripts also pass a 36-check sandbox run on the host with stubbed `ssh`, `systemctl` and `loginctl` and a Python server standing in for Next.

## Shape

Build in GitHub Actions. Ship the build output over SSH. The host only runs `next start`.

| Step | Where | Does |
| ---- | ----- | ---- |
| `.github/workflows/deploy.yml` | runner | Settings check, checkout, LFS, `npm ci`, SSH setup, `cards.sh pull`, `npm run build:deploy`, `ship.sh` |
| `npm run build:deploy` | runner | `fetch-content`, `db:migrate`, `pre-init`, `next build` |
| `scripts/deploy/ship.sh` | runner | Checks card count, makes links relative, copies dependencies once per lockfile, copies the release, calls `activate.sh`, then `cards.sh push` |
| `scripts/deploy/cards.sh` | runner | Copies OG cards from `shared/og-cards` before the build and back after the release is live |
| `scripts/deploy/activate.sh` | host | Checks the host, installs Node if missing, switches `current`, restarts, probes, restores on any failure, prints the applied memory limits, prunes |
| `scripts/deploy/ikuisuus.service` | host | systemd user unit: `next start -H 127.0.0.1` from `current` |
| `scripts/deploy/release.rsync-filter` | runner | What a release holds |

## Triggers

The tag chooses whether tests run first. One commit can carry several tags; each pushed tag starts its own run.

| Trigger | Tests | Path |
| ------- | ----- | ---- |
| Tag `v*` | Yes | `ci.yml` runs the test matrix, lint and the health gate, then calls `deploy.yml` when all three pass |
| Tag `deploy-*` | No | `deploy.yml` runs directly |
| Manual run on `main` | No | `workflow_dispatch` |

Every deploy job waits for Typeir's approval on the run's page on GitHub (**Review deployments**) before it starts and before it can read a secret. No approval within 30 days fails the run.

Pushing a `v*` and a `deploy-*` tag for the same commit deploys it twice, one after the other. Use one.

## Why Actions And Not The Host

Measured 2026-11-28. PC is a Ryzen 7 5800X; the host is 2 shared Skylake vCPU, 3.7 GB.

| Fact | Value |
| ---- | ----- |
| Host speed per core against the PC | About 3x slower (card render 1,111 ms against 343 ms) |
| `next build`, PC, 2 cores and 1 worker, cards cold | 346 s |
| Same, cards from cache | 214 s |
| `next build`, PC, 4 cores and 3 workers, cards cold | 215 s |
| Same, cards from cache | 113 s |
| `next start` memory | 116 MB at start, about 230 MB after 200 concurrent requests |
| Page from the running server | 10-16 ms; a prerendered card 3-4 ms |

Scaled by 3, a build on the host is roughly 10 to 17 minutes with both cores busy. No build has been timed on a runner or on the host. `pre-init`, `npm ci`, LFS and a clean compile are not in these figures.

## Layout On The Host

All under the app user's home. No root, no sudo.

```
~/apps/ikuisuus/
  releases/<sha>-<run>-<attempt>/   .next, public, src/content, .meta, package.json, next.config.ts, scripts/deploy
    node_modules -> ../../shared/deps/<id>/node_modules
  current -> releases/<sha>-<run>-<attempt>
  shared/env                        secrets and settings, mode 600, written by Typeir
  shared/og-cards/                  card cache, shared by the running server and the next build
  shared/deps/<id>/node_modules/    one copy per lockfile and Node version
  node/v<version>/                  Node, downloaded and checksum-checked by activate.sh
  node/current -> v<version>
~/.config/systemd/user/ikuisuus.service
```

A release holds no application source, no `.env*`, no `public/full-size`, no `.next/cache`. It does hold `src/content` and `.meta`: the raw-content API and reusable regions read them at runtime, as they did from Vercel's traced files.

## Size And Transfer

| Part | Size | Sent |
| ---- | ---- | ---- |
| `.next/server` | 902 MB (1,968 html, 9,838 rsc) | Every deploy; 235 MB as gzip level 1 |
| `.next/static` | 14 MB | Every deploy |
| `public` without `full-size` | 18 MB | Every deploy |
| `node_modules` | 1,131 MB | Once per lockfile or Node version |

The `.next/server` figure predates 2026-11-29, when the embed route stopped being prerendered: each embed page is now rendered and cached on its first request. Measured on the PC before the change went in: build 124 s to 68 s, output 902 MB to 559 MB, first open of an embed page about 637 ms. Not yet measured on a runner or on the host.

`node_modules` cannot be pruned with `--omit=dev`: `next.config.ts` imports `@next/bundle-analyzer`, and `sharp` is listed as a dev dependency.

## Needed Before A First Run

Done on 2026-11-28, on Typeir's instruction: the working tree and content are pushed; lingering is on (through `black-cradle`'s `provision.sh`); the deploy key is in the app user's `authorized_keys` with `restrict` (through `APP_DEPLOY_KEYS` in `host.env`), refused for root; the `hetzner` environment holds the five secrets, `SITE_URL`, and a policy of `main`, `v*` and `deploy-*`; `shared/env` is on the host, mode 600, with the ten names `.env.local` has. From the host the database, GitHub and nodejs.org are reachable, and the public address answers 502 through the tunnel because nothing listens yet. Typeir is the environment's required reviewer since 2026-12-06. `DATABASE_SSL` needs no value: only `false` changes anything, and it turns TLS off. The table below is the checklist a new host would need; every row is done for this one.

First deploy: tag `deploy-first`, 2026-11-28. Attempt 1 failed at `db:migrate` with a 10 s connection timeout; attempt 2, started right after a connection from another machine, passed, which points at the database waking from idle (not proven). The job now retries `db:migrate` up to three times before the build. Attempt 2 on the runner: install 17 s, migrate, generate and build 219 s with a cold card cache, ship and activate 74 s for a first release. On the host afterwards: service active and enabled, 129 MB, bound to `127.0.0.1:3000` only, releases 959 MB, dependencies 1.4 GB, Node 205 MB, 30 GB free. Through the tunnel: pages, cards, placeholders, real art, the embed route and a database-backed route all answer 200.

| Item | Who | Note |
| ---- | --- | ---- |
| `loginctl enable-linger <app user>` | Typeir, via `black-cradle` | Root. Without it the user service stops when the last session ends. `activate.sh` refuses to run while it is off |
| `~/apps/ikuisuus/shared/env` on the host | Typeir | See the list below. Plain values, no `kc://`, no inline comments |
| Deploy key pair | Typeir | Public half in the app user's `authorized_keys`, prefixed with `restrict` |
| GitHub environment `hetzner` | Typeir | Secrets `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_HOST`, `DEPLOY_USER`, `DATABASE_URL`; variable `SITE_URL`. Policy: branch `main`, tags `v*` and `deploy-*`; Typeir as required reviewer, self-review allowed |
| `DEPLOY_KNOWN_HOSTS` | Typeir | `ssh-keyscan -t ed25519` of the exact string stored in `DEPLOY_HOST` |
| Port 22 reachable from GitHub runners | Typeir | The Hetzner Cloud Firewall rule is Typeir's; unknown whether it limits source addresses |
| Database reachable from runners and from the host | Typeir | Build and `db:migrate` connect from the runner |

### `shared/env`

Names the running app reads: `PORT`, `SITE_URL`, `METADATA_BACKEND`, `DATABASE_URL`, `DATABASE_SSL`, `CONTENT_REPO_OWNER`, `CONTENT_REPO_NAME`, `GITHUB_PAT`, `CORRECTIONS_SECRET`, `REVALIDATION_SECRET`, `CONTENT_WEBHOOK_SECRET`. Without the two content-repo names, runtime content fetches go to a URL containing `undefined`.

systemd reads this file literally: `PORT=3000 # main` gives a port of `3000 # main`.

## Database

Moved on 2026-11-29 from the Vercel-managed Neon organization to a project in Typeir's own Neon organization (Launch plan, chosen because the free plan had suspended the database before). PostgreSQL 18.7, AWS Frankfurt; from the host a connection takes 28 ms against 113 ms to the old one in US East. Copied with `pg_dump` and `pg_restore` 18.7 (custom format, no owner, no privileges; 14 s and 8 s), then compared read-only: 24 tables, 4,347 rows, every row checksum, sequence value and column list identical, 101 indexes and 253 constraints on both sides. The host's `shared/env` and the `hetzner` secret `DATABASE_URL` point at the new project's pooled address; `.env.local` points there too. The old organization and its database were deleted on 2026-11-29; no backup of the previous settings remains on the host or the PC.

The app's ORM connection verifies the server certificate (`src/lib/db/orm/databaseSsl.ts`). Until 2026-12-06 it used TLS without verification. Neon's certificate passes Node's default authorities, checked from the PC. Not yet deployed.

`db:init` creates the full schema in an empty database, in one transaction, from the entities in `ormConfig.ts`, and records every migration file as applied. Migrations 001 to 031 were applied on the live database and deleted on 2026-12-06; number the next one 032. It refuses a database that holds tables. Checked on 2026-12-06 against an in-process PostgreSQL: 24 tables, `db:migrate` finds nothing pending, and the `en` seed runs. Every index the migrations created is there. Column defaults such as `'{}'` on `tags` are not: the ORM writes those columns itself, a raw `INSERT` must too. Not compared with the live database: metadata V2 is not finished, so the two differ (Typeir, 2026-12-06).

## Failure Behaviour

| Failure | Result |
| ------- | ------ |
| A required secret or `SITE_URL` is empty | Job stops at its first step |
| Ref is not `main`, a `v*` tag or a `deploy-*` tag | Job is skipped |
| Tests, lint or the health gate fail on a `v*` tag | Deploy job is skipped |
| Build has no cards, or card count differs from library page count | `ship.sh` stops before copying |
| A page has neither picture nor placeholder | Build fails |
| A suffixed file of a card type has no record | Build fails |
| `shared/env` missing, lingering off, no dependencies, dangling link | `activate.sh` stops before switching |
| Node download checksum mismatch | `activate.sh` stops before switching |
| New release fails the probe within 30 tries | Previous release, Node link and unit are restored, the failed release is deleted, job fails |
| Any other error after the switch, including a cancelled job reaching the script's exit | Same restore |
| Cards cannot be copied from or to the host | Warning; the build, or the next one, renders them |
| Same commit deployed twice | Second run gets its own release folder; the first stays as the fallback |

The probe needs `/robots.txt` to answer and `/api/vocations` to return a non-empty list. The second matters: with an unreachable database that route still answers 200 with `[]`.

## Known Gaps

- **Migrations run before the build.** A failed build or ship leaves the database migrated with the old code live. Migrations must stay backward compatible.
- **The reviewer does not stop Typeir's own credentials.** A token or agent that acts as Typeir with enough rights can approve the run through the API, and administrators can bypass the rule.
- **The deploy key is code execution as the app user.** It uploads code and runs it. That user reads `shared/env`.
- **LFS cache misses on every tag.** HEAD holds about 56 MB of LFS objects; the job pulls only `public/full-size/**` and caches `.git/lfs`. GitHub lets a run read caches of its own ref and of `main` only, so a cache saved by one tag is invisible to the next. One manual run on `main` saves a copy every tag can read.
- **Card reuse is not proven.** Cards were in the same kind of cache until 2026-12-06, and no deploy ever reused one. They now go through the host. A reused card also needs identical webp bytes, because `compress-assets` re-encodes on every run. `cards.sh` prints `<n> rendered, <n> kept from the host`: from the second deploy on, a count near the page total means the bytes differ, or that card source or content changed.
- **No Node signature check.** The tarball is checked against `SHASUMS256.txt` from the same host over TLS.
- **Restart refuses new requests.** One process, no socket handover. `next start` finishes open requests on `SIGTERM` (read in the Next 16.3.1 source, not tested on the host); requests that arrive before the new process listens fail.
- **Memory limits are a guess.** `MemoryHigh=1G`, `MemoryMax=1500M`. `activate.sh` prints the values the kernel applies and warns when it cannot confirm them; no deploy has run it yet.
- **Pages regenerated on the host block its single process.** One shard correction invalidates every consumer page.
- **Links in `.next/node_modules`.** Absolute on a Windows build; their form on a Linux build is not verified. `ship.sh` rewrites both forms as relative and `activate.sh` refuses dangling ones.
