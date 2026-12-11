# Plan: Implement Faro frontend monitoring

## Context

Two Faro implementations coexisted in this repo:

1. **Active** — `FaroClient` + `initFaro` (`src/features/(shared)/_components/providers/grafana/`), mounted in the
   root layout. Initialized `@grafana/faro-web-sdk` `^2.7.1` with a hardcoded collector URL and app name only.
2. **Dormant** — `FaroFrontendMonitoring` + `/api/faro` route + `models.faro`/`parsers.faro`
   (`src/features/(grafana)/`, `src/app/(grafana)/`). Env-driven (`FARO_URL`, `NODE_ENV`, package.json
   name/version); commented out in the layout with a "TODO uncomment when Faro is ready for react 19".

The reference implementation `Gisat/app-tacrCizpOnlineDashboard` settled on this intended form: `FARO_URL` is a
**required** environment variable (validated at start-up, missing/invalid is fatal), read on the **server** by a
dedicated server component and passed to the client initialiser as a prop (the browser bundle never reads
`process.env`), the SDK initialises idempotently through its singleton guard, and real client-side failures are
reported with `faro.api?.pushError` (throttled page-wide for high-frequency sources such as map tiles).

This plan adopts that form here.

## Changes

1. **Bump the Faro SDK** in `package.json` (and lockfile) from `^2.7.1` to `^2.14.0` for both
   `@grafana/faro-web-sdk` and `@grafana/faro-web-tracing` (React 19-compatible line used by the reference app).
2. **Require and validate `FARO_URL`**
   - `src/config/faro.ts` — `requireFaroUrl(value)`: trims the value, rejects missing/blank values and anything
     that is not an absolute `http:`/`https:` URL.
   - `src/instrumentation.ts` — validates `FARO_URL` in the Next.js `register` hook (nodejs runtime only); a
     missing or malformed value exits the process before the server starts. Does not run during `next build`.
3. **Pass the collector URL from the server to the client**
   - `FaroClient.server.tsx` (new) — server component: `await connection()`, reads `process.env.FARO_URL`,
     validates it with `requireFaroUrl` and renders `<FaroClient url={...} />`. `connection()` keeps the read at
     request time and opts routes out of static prerendering, so `next build` never needs the runtime environment.
   - `FaroClient.client.tsx` — accepts the validated `url` prop and calls `initFaro(url)`; mounted once from the
     root layout via `FaroClientServer`.
   - `initFaro(url)` — no hardcoded URL; guards with `isInternalFaroOnGlobalObject()` so a React strict-mode effect
     replay does not re-initialise the SDK; returns the singleton.
4. **Remove the dormant env-driven alternative**
   - delete `src/features/(grafana)/` (`FaroFrontendMonitoring`, `models.faro`, `parsers.faro`) and
     `src/app/(grafana)/api/faro/route.ts`; remove the commented-out import/usage and TODO from the root layout.
   - remove `FARO_URL` from the unused `AppEnvironments`/`ssrUseEnvironments` plumbing and drop the stale
     `/api/faro` row from `plans/make-app-dynamic-for-runtime-envs.md`.
5. **Add targeted error reporting** with `faro.api?.pushError(...)` (reference-app idiom, no UI changes):
   - `RenderingMap.tsx` — deck.gl `TileLayer.onTileError` (basemap tile failures) behind a module-level 30 s
     throttle so a tile outage cannot flood the collector.
   - `Header/index.tsx` — SWR `/api/auth/user-info` error (network/parse failure; a 401 is a JSON response and does
     not surface as a SWR error, so logged-out users do not produce noise).
   - `MapBBox/index.tsx` — bbox initial-view computation failure (existing `catch`, falls back to default view).
   - `ProcessesTable/Record/index.tsx` — job start/delete SWR errors (previously ignored silently).
6. **Documentation** — `docs/sample-env.txt` records `FARO_URL` as required (collector URL included).

## Files Modified

| File                                                                        | Change                                                      |
| --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `package.json`, `package-lock.json`                                         | Faro SDK `^2.7.1` → `^2.14.0`                               |
| `src/config/faro.ts`                                                        | new — `requireFaroUrl` validator                            |
| `src/instrumentation.ts`                                                    | new — fail-fast `FARO_URL` validation at start-up           |
| `src/features/(shared)/_components/providers/grafana/FaroClient.server.tsx` | new — server component, `connection()` + validated URL prop |
| `src/features/(shared)/_components/providers/grafana/FaroClient.client.tsx` | renamed from `FaroClient.tsx`; `url` prop, named export     |
| `src/features/(shared)/_components/providers/grafana/initFaro.tsx`          | `initFaro(url)`, singleton guard, no hardcoded URL          |
| `src/app/layout.tsx`                                                        | mount `FaroClientServer`                                    |
| `tsconfig.json`, `jest.config.js`                                           | `@config/*` alias                                           |
| `src/test/unit/faro.test.ts`                                                | new — valid/invalid `requireFaroUrl` cases                  |
| `src/features/(map)/_components/mapComponent/RenderingMap.tsx`              | throttled `onTileError` → `pushError`                       |
| `src/features/(shared)/_layout/_components/Header/index.tsx`                | report user-info fetch error                                |
| `src/features/(shared)/_components/map/MapBBox/index.tsx`                   | report bbox view computation failure                        |
| `src/features/(processes)/_components/ProcessesTable/Record/index.tsx`      | report job start/delete failures                            |
| `docs/sample-env.txt`                                                       | `FARO_URL` documented as required                           |
| `src/features/(grafana)/**`, `src/app/(grafana)/**`                         | deleted                                                     |

## Verification

1. No references remain: `rg -n "FaroFrontendMonitoring|api/faro" src docs` → no matches.
2. `npm run lint`, `npm run format:check`, `npx tsc --noEmit` (ignore pre-existing `src/test/` jest-dom errors).
3. `npm test` (Jest) — includes the new `requireFaroUrl` cases.
4. `npm run build` — production build must succeed without runtime env; `/api/faro` absent from the route table;
   routes render at request time because `FaroClientServer` calls `connection()`.
5. Startup fail-fast: starting the server without `FARO_URL` exits with the required-value message.
6. Runtime smoke test with `FARO_URL` set: pages render, no console errors, Faro collector request issued.
