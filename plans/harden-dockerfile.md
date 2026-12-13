# Plan: Harden the Dockerfile

## Context

The current Dockerfile has three stages (`deps`, `builder`, `runner`) and uses the floating
`node:lts-alpine` tag, so every build may silently pick up a different Node.js runtime. It also
defines no `HEALTHCHECK`, so orchestrators cannot distinguish a running container from a healthy
one. The app is a Next.js 16 standalone build served by `node server.js`.

## Changes

1. Collapse the build into exactly two stages: `build` and `runner`.
2. Pin the base image to `node:26.14.0-slim@sha256:<index digest>` (tag + digest, multi-arch
   index digest so both `linux/amd64` and `linux/arm64` keep working).
3. Keep dependency installation in the `build` stage (`npm ci` including dev dependencies,
   required by `next build`) with an npm cache mount.
4. Harden the `runner` stage:
   - `NODE_ENV=production`, `NEXT_TELEMETRY_DISABLED=1`.
   - `HOSTNAME=0.0.0.0` so the standalone server binds all interfaces (Docker injects
     `HOSTNAME=<container id>`, which Next.js standalone uses as its bind address).
   - Non-root `node` user, `COPY --chown=node:node`, writable `/home/node/app` and
     `/mnt/app-data`.
   - `HEALTHCHECK` using Node's built-in `fetch` (no `curl`/`wget` in `node:*-slim`) against a
     dedicated liveness endpoint.
5. Add `GET /api/health` (`src/app/api/health/route.ts`) returning `{ "status": "ok" }`. It is
   dynamic, does not touch auth, DB, or downstream services, and the proxy matcher already
   excludes `api`, so it is reachable unauthenticated.

## Files Modified

- `Dockerfile` — rewritten with two pinned stages and a healthcheck.
- `src/app/api/health/route.ts` — new liveness endpoint used by the healthcheck.
- `docs/sample-env.txt` — unquoted values and notes on env-file quote handling.
- `plans/harden-dockerfile.md` — this plan.

## Verification

- `npm run lint`
- `npm run format:check`
- `npm test`
- `docker build -t app-esaworldcereal:test .`
- `docker run -d -p 3000:3000 --name ewc-test app-esaworldcereal:test`, then wait for the
  container to report `healthy` via `docker inspect` and check `GET /api/health` returns 200.

## Notes

Environment files are not shell. `docker run --env-file` and Compose `env_file` keep double quotes
as part of the value, while Next.js strips them when loading `.env`; quoted values therefore work
in dev but break container runtime configuration such as CSS colors, text, and URLs.
`docs/sample-env.txt` keeps values unquoted and uses an `rgb(...)` color because a leading `#` is
treated as a comment by Next.js' `.env` loader and would be read as an empty value.
