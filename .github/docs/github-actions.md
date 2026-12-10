# GitHub Actions

Two workflows. Tests and the health gate cost billed minutes, so they run on a `v*` tag only.

| Workflow | File | Runs on |
| -------- | ---- | ------- |
| CI Pipeline | `.github/workflows/ci.yml` | Push and pull request to `main` or `develop`; tag `v*` |
| Deploy | `.github/workflows/deploy.yml` | Tag `deploy-*`; manual run on `main`; called by CI on a `v*` tag |

## CI Jobs

| Job | When | Does |
| --- | ---- | ---- |
| `projects` | Tag `v*` | Reads the project names from `tests/projects.json` into the test matrix |
| `test` | Tag `v*` | One job per project: `npm ci`, `npm run pre-init:ci`, `npx vitest run --project <name> --coverage`, coverage upload to Codecov |
| `test-suite` | Tag `v*` | Fails unless every `test` job succeeded |
| `lint` | Every push and pull request | `npm ci`, `npm run pre-init:ci`, `npm run lint` |
| `health-check` | Tag `v*`, after `test` and `lint` | `npm run health:check`; uploads the reports |
| `deploy` | Tag `v*`, after `test-suite`, `lint` and `health-check` all pass | Calls `deploy.yml` |

`tests/projects.json` is the one project list. `vitest.config.ts`, `tests/scripts/runTests.ts` and the CI matrix all read it.

## Deploying

Deploys are tag-only by Typeir's ruling of 2026-11-29. Full detail: [Deploy: Hetzner](deploy-hetzner.md).

| Tag | Tests first |
| --- | ----------- |
| `v*` | Yes |
| `deploy-*` | No |

One tag per commit; pushing both deploys it twice.

## Settings

| Name | Kind | Where | Used by |
| ---- | ---- | ----- | ------- |
| `CODECOV_TOKEN` | Secret | Repository | `test` |
| `LABS_DEPLOY_KEY` | Secret | Repository | `test`, `lint`, `health-check`, Deploy. Private half of the read-only deploy key of `Typeir/ikuisuus-labs`; `scripts/deploy/labs.sh` checks out the `src/labs` submodule with it. CI skips the labs tests without it; Deploy fails without it |
| `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_HOST`, `DEPLOY_USER`, `DATABASE_URL` | Secret | Environment `hetzner` | Deploy |
| `SITE_URL` | Variable | Environment `hetzner` | Deploy |

Nothing committed may call a tool that exists only on Typeir's PC. The workflows run the same `npm` scripts a local shell does.

## Troubleshooting

| Symptom | Cause |
| ------- | ----- |
| Tests pass locally, fail in CI | A generated file is missing; `pre-init:ci` must run before the tests |
| A pushed commit ran lint only | Expected; tests need a `v*` tag |
| Deploy job skipped | Ref is not `main`, a `v*` tag or a `deploy-*` tag, or a gate failed on a `v*` tag |
| Deploy fails at `db:migrate` with a timeout | Database waking from idle; the step retries three times |
