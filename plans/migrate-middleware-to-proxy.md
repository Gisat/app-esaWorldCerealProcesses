# Plan: Migrate deprecated `middleware` to `proxy`

## Context

Next.js 16 deprecates the `middleware.ts` file convention and renames it to `proxy.ts`.
The installed Next.js (16.5.1) reports at dev/build startup:

```
⚠ The "middleware" file convention is deprecated. Please use "proxy" instead.
  To migrate automatically, run:
  npx @next/codemod@canary middleware-to-proxy .
  Learn more: https://nextjs.org/docs/messages/middleware-to-proxy
```

Current implementation: `src/middleware.ts` (89 lines) validates/refreshes the backend session
cookie for every non-API request, redirects authenticated users from `/` to `/home`, and rewrites
unauthenticated requests to `/`.

The generated `.next/server/middleware-manifest.json` shows the current file runs on the **Edge**
runtime (`server/edge/chunks/...`). `proxy.ts` always runs on the **Node.js** runtime and cannot be
configured otherwise. The current code uses only web APIs (`NextRequest`, `NextResponse`, `fetch`,
`URL`, cookies) and `process.env`, so it is runtime-agnostic. Moving to Node.js is safe and makes
`PID_URL` / `OIDC_MODE` resolve from the runtime environment instead of being inlined at build
time, which matches the app's runtime-env deployment model (`plans/make-app-dynamic-for-runtime-envs.md`).

## Changes

1. **Rename the file** (preserve history):
   `git mv src/middleware.ts src/proxy.ts`

2. **Rename the exported handler**:
   `export async function middleware(request: NextRequest)` → `export async function proxy(request: NextRequest)`

3. **Remove inert route-segment exports**:
   - `export const dynamic = 'force-dynamic'`
   - `export const fetchCache = 'force-no-store'`

   These are page route-segment config, not middleware/proxy config. Next.js parses only
   `config.matcher`, `config.unstable_allowDynamic`, and `config.regions` for middleware/proxy,
   and middleware/proxy `fetch` calls are not patched into the Next.js data cache. The exports were
   no-ops; proxy docs explicitly state that `fetch` cache options do not cache responses.

4. **Keep `config.matcher` unchanged**:
   `'/((?!api|_next|static|favicon.ico).*)'`

5. **Update comments/log text** from "middleware" to "proxy" so the file is self-consistent.

6. **Do not add `export const runtime`** — `proxy` is always Node.js; setting `runtime` makes
   `next build` fail.

## Files Modified

| File                                   | Change                                                           |
| -------------------------------------- | ---------------------------------------------------------------- |
| `src/middleware.ts` → `src/proxy.ts`   | Rename file, rename handler, drop inert exports, update comments |
| `plans/migrate-middleware-to-proxy.md` | This plan                                                        |

## Verification

1. **Deprecation warning gone** — `npm run dev` logs only `✓ Ready` (no `middleware` warning).
2. **Build succeeds** — `npm run build` completes and reports the proxy without the warning.
3. **Manifest runtime** — `.next/server/middleware-manifest.json` (or the build output) no longer
   references `server/edge/chunks` for this entry; proxy runs on Node.js.
4. **Static checks** — `npm run lint` and `npm run format:check`.
5. **Tests** — `npm test`.
6. **Manual auth flow** (operator):
   - Unauthenticated request to a protected path rewrites to `/`.
   - `/` with no session stays on `/`; `/` with a valid session redirects to `/home`.
   - Valid session cookie is refreshed (`x-session-id` replaced) on each request.
   - Failed refresh rewrites to `/api/auth/logout` and clears the cookie.
   - API routes, `_next` assets, and `favicon.ico` are still excluded by the matcher.

## Verification Results

- `npm run dev` — starts with `✓ Ready`; no `middleware` deprecation warning.
- `npm run build` — succeeds; route summary ends with `ƒ Proxy (Middleware)` and no warning.
- `.next/server/functions-config-manifest.json` — proxy entry reports `"runtime": "nodejs"`.
- `npm run lint` — clean.
- `npm run format:check` — clean (plan file formatted with Prettier).
- `npm test -- --runInBand` — 9 suites, 85 tests passed.
- Dev smoke test:
  - `GET /home` without a session → `200` (rewritten to `/`).
  - `GET /` without a session → `200`.
  - `GET /home` with `x-session-id=fake-session` → `307` to `/`, `x-middleware-rewrite:
/api/auth/logout`, expired `x-session-id` cookie (failed refresh path).
  - `GET /api/auth/user-info` → `401` from the route handler (matcher exclusion works).

The valid-session refresh and `/` → `/home` redirect still need an operator check against a real
`PID_URL`, because the dev smoke test has no valid backend session.

## Risks / Considerations

- **Runtime change: Edge → Node.js.** No Edge-only APIs are used; the proxy runs in the same
  standalone Node server in this deployment. This also improves runtime env resolution.
- **Proxy cannot use the Edge runtime.** If edge execution is ever required, the deprecated
  `middleware.ts` would have to stay; not the case here.
- **Proxy is not a full auth boundary.** The docs recommend not relying on Proxy for full session
  management; this migration does not change the existing auth design.

## Rejected Alternatives

- **Keep `middleware.ts`.** Silences nothing; the file convention is deprecated and will be removed.
- **Keep `middleware.ts` with `runtime: 'nodejs'`.** Still triggers the deprecation warning.
- **Run the codemod.** `npx @next/codemod@canary middleware-to-proxy .` is unnecessary for a single
  file and would add an unvetted canary tool to the loop; the manual rename is exact and reviewable.
- **Move auth out of Proxy.** Larger refactor; out of scope for this deprecation fix.
