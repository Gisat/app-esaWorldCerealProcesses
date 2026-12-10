# Plan: Apply Gisat shared GitHub workflows

## Context

`Gisat/env-github-workflows` is the single source of truth for GitHub Actions workflows shared
across Gisat repositories. Its workflows are reusable (`on: workflow_call`) and are never copied
into consuming repositories; each consumer adds thin **caller** workflows that own the trigger,
the `GITHUB_TOKEN` permissions, and the secrets mapping, and reference the shared workflow with
`uses: Gisat/env-github-workflows/.github/workflows/<file>.yml@main`.

This repository currently carries three monolithic local workflows (`issues-sync.yml`,
`pr-checks.yml`, `release.yaml`) that duplicate shared logic. They are replaced with callers.
Per user decision, the PR Agent caller uses the full auto-approval pattern (wait-for-checks +
`auto_approve: true`). Sibling repos (`app-backoffice`, `app-SLIM`, `be-metadata`,
`app-damStabilityInspector`, `app-tacrCizpOnlineDashboard`) already follow this pattern.

Prerequisites verified before the change:

- Default branch is `main`; no `master`/`dev`/`rc` branches exist remotely.
- `.releaserc.json` exists with the `@semantic-release/exec` plugin writing `.release-version`
  (the contract the shared `release.yml` reads).
- `Dockerfile`, `package-lock.json` present; `package.json` has `lint`, `test`, `build` scripts
  and `"private": true`.
- No `format:check` npm script existed initially; a Prettier formatting pass (`prettier --write .`,
  143 files) landed and the `format:check` script was added, so the shared PR Checks `format-check`
  job runs enabled.
- No `.github/dependabot.yml` exists; Renovate is added per the onboarding guide.

## Changes

### 1. `.github/workflows/pr-checks.yml` — replace body with caller

- Trigger: `pull_request` on `branches: [main]` only (shared design: PR Checks runs for PRs to
  the default branch; workflow triggers cannot use expressions).
- Permissions: `contents: read`, `actions: write` (required by the `type=gha` Docker cache).
- No caller-level `concurrency`: the shared workflow serializes runs instead of cancelling, and
  `cancel-in-progress: true` would leave cancelled check runs on the PR head that break
  PR-Agent's auto-approval CI gate.
- Inputs: `docker-image-tag: app-esaworldcereal:test` (preserves the existing local tag). The
  `format-check` job runs with its default `true` after the `format:check` script and Prettier
  formatting pass landed.

### 2. `.github/workflows/pr-agent.yml` — new caller, auto-approval pattern

Canonical pattern from the onboarding guide (§2.2):

- Trigger: `pull_request` with `types: [opened, synchronize, reopened, ready_for_review]`.
- Permissions: `contents: read`, `issues: write`, `pull-requests: write`, `checks: read`,
  `statuses: write` (write covers the read the CI gate needs and publishes
  `pr-agent/ci-deferred` when `require_ci: false`).
- `wait-for-checks` job: gated on `github.base_ref == github.event.repository.default_branch`,
  `actions: read`, waits for `pr-checks.yml` (a separate file, so no self-wait).
- `review` job: `needs: wait-for-checks`, `if: ${{ !cancelled() }}`,
  `auto_approve: true`, `require_ci: ${{ github.base_ref == github.event.repository.default_branch }}`,
  secret `REQUESTY_API_KEY`.
- No caller-level concurrency group (see above).

### 3. `.github/workflows/release.yaml` — replace body with caller

- Keeps the existing `.yaml` filename (`app-backoffice` precedent).
- Trigger: `push` to `main` + `workflow_dispatch` (the dispatch path reuses the latest `v*` tag
  and only rebuilds the GHCR image if the tag is missing — the shared workflow supports it).
- Permissions: `contents`, `issues`, `pull-requests`, `packages`, `actions` — all `write`.
- Secret: `DEPLOY_KEY`.
- The shared workflow runs `npm ci` + `npm run build` before semantic-release; all prerequisites
  above are met.

### 4. `.github/workflows/issues-sync.yml` — replace body with caller

- Trigger preserved: `schedule` cron `7 */8 * * *` + `workflow_dispatch`.
- All six `NOTION_*` secrets passed explicitly (org-level secrets are not automatically visible
  to a called workflow).

### 5. `renovate.json` — new

- Minimal config from the onboarding guide (`config:recommended`). Installing the Mend Renovate
  app is a separate manual step.

## Design Decisions

- **`@main` ref**: reusable workflows resolve from the default branch of the shared repo; `@main`
  is the supported ref until release tags exist there.
- **Format check enabled**: `prettier --write .` reformatted 143 files to the repo's `.prettierrc`
  (`useTabs`, 120 print width, single quotes); `package.json` gained `"format:check": "prettier
--check ."` so the shared `format-check` job passes. Formatting is semantics-neutral; lint and
  tests re-run to confirm.
- **`branches: [main]` for PR Checks**: the shared design limits PR Checks to the default branch;
  `master`/`dev`/`rc` do not exist remotely, so no real coverage is lost.
- **`require_ci` expression**: PRs to the default branch wait for CI and require it; PRs to any
  other base skip the wait and publish `pr-agent/ci-deferred`, leaving CI enforcement to branch
  protection. This repo currently has no stacked branches, so the expression is future-proofing.
- **Release trigger gains `workflow_dispatch`**: part of the canonical caller; enables manual
  image-only rebuilds.

## Files Modified

- `.github/workflows/pr-checks.yml` — rewritten as caller
- `.github/workflows/pr-agent.yml` — new caller (auto-approval)
- `.github/workflows/release.yaml` — rewritten as caller
- `.github/workflows/issues-sync.yml` — rewritten as caller
- `renovate.json` — new
- `package.json` — added `format:check` script
- `AGENTS.md` — scripts table lists `format:check`
- 143 source files — Prettier formatting pass (`prettier --write .`)
- `plans/apply-shared-github-workflows.md` — this plan

## Manual steps outside this change

- Verify repository/organization secrets exist: `REQUESTY_API_KEY`, `DEPLOY_KEY`,
  `NOTION_SYNC_APP_ID`, `NOTION_SYNC_APP_KEY`, `NOTION_TOKEN`, `NOTION_TASK_DS`,
  `NOTION_PROJECT_DS`, `NOTION_USERS_DS`.
- Enable **Allow GitHub Actions to create and approve pull requests** (Settings → Actions →
  General → Workflow permissions) — required for PR-Agent auto-approval.
- Branch protection on `main` should require the PR Checks status check (auto-approval relies on
  CI being enforced; `require_ci: false` paths additionally require it).
- Confirm `Gisat/env-github-workflows` → Settings → Actions → General → Access is
  **Accessible from repositories in the Gisat organization** (one-time; siblings already use it).
- Install the Mend Renovate app if dependency-update PRs are wanted.

## Verification

1. YAML parses for all workflow files (`python3 -c "import yaml,glob; ..."`).
2. No job bodies remain in callers: each file is `uses:`-only.
3. `gitleaks` scan of changed files (no secret values; only `${{ secrets.X }}` references).
4. After push: open a PR → PR Checks runs `lint`/`test`/`docker-build`; PR Agent reviews after
   `wait-for-checks` and auto-approves when all gates pass.
