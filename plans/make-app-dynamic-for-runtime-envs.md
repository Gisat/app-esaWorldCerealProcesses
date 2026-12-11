# Plan: Render env-derived UI at request time (make the app dynamic)

## Context

The application is deployed as a single built image (`output: 'standalone'`) whose configuration
is supplied at **runtime** through environment variables. Any env var read while a route is being
**rendered** is evaluated when Next.js prerenders that route at **build time**, so the build
machine's value gets frozen into the shipped HTML/RSC payload.

An audit of `process.env` usage in `src/` shows only four variables are read in the render path,
and all four sit in the **root layout** (or its subtree):

| Env var                                                    | Read at                                                                                |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `INSTANCE_WARNING_HIDDEN`                                  | `src/app/layout.tsx:44`                                                                |
| `INSTANCE_WARNING_COLOR/TEXT/LINK/LINK_TEXT/CONTINUE_TEXT` | `src/features/(shared)/_components/InstanceWarning/InstanceWarning.server.tsx:44-51`   |
| `CARTO_API_KEY`                                            | `src/features/(map)/_components/mapBackgroundLayers/CartoApiKeyProvider.server.tsx:22` |
| `FARO_URL`                                                 | `src/features/(shared)/_components/providers/grafana/FaroClient.server.tsx`            |

`FaroClientServer` already calls `await connection()` before reading `FARO_URL`, so the routes currently
render at request time; this plan still owns removing the per-route `force-dynamic` flags and pinning
`connection()` in the layout as the single mechanism.

Everything else already reads env at request time and is unaffected:

- `OID_CLIENT_ID`, `OID_IAM_ISSUER_URL`, `OID_SELF_REDIRECT_URL`, `PID_URL` — `/api/auth/*` route handlers
- `OEO_URL` — `/api/jobs/*`, `/api/seasons/get`
- `PID_URL` — `src/middleware.ts`
- `OIDC_MODE` — `requireSessionId`, used only by middleware and route handlers

Because the render-path consumers live in the root layout, **every page** is affected, not just the
map. PR #256 handled this ad hoc with per-route `export const dynamic = 'force-dynamic'` on the three
Carto map routes; the instance warning is still baked on the remaining statically prerendered routes.
This plan replaces that per-route approach with the current Next.js standard.

Current static page routes (`next build` on `carto-apiKey`):

```
○ /_not-found
○ /account/login
○ /download-official-products
○ /download-official-products/steps/1
```

## Decision

Opt the whole app out of static prerendering **at the root layout** using **`await connection()`**
from `next/server`.

`connection()` is the current (Next.js 16) standard for this. The route-segment `dynamic` export is
still supported but no longer preferred — the docs state it plainly:

> "To force dynamic rendering, it is now preferred to use `connection()` instead of setting
> `export const dynamic = 'force-dynamic'` on the page, as `connection()` semantically ties dynamic
> rendering to the incoming request."
> — Next.js v16.2.9, `use-search-params` / `connection` reference

Rationale for choosing `connection()` over `export const dynamic`:

- **Semantically correct** — it expresses "this output depends on the request", which is exactly the
  env-at-runtime requirement, rather than a blunt route-level mode switch.
- **Forward-compatible** — `connection()` is the API the modern caching model expects. If
  `cacheComponents`/PPR is enabled later, `connection()` keeps working and defines the request-time
  hole; the `dynamic` route-segment export becomes a hard build error
  (_"Route segment config dynamic is not compatible with nextConfig.cacheComponents. Please remove it."_).
- **Composable with caching** — unlike `force-dynamic`, it does not implicitly zero out `fetch`
  revalidation, so explicit caching (`cache: 'force-cache'`, `next: { revalidate }`, `use cache`)
  remains usable per call.

Because the root layout wraps every page, calling `connection()` there makes **all page routes** render
at request time, so all three render-path env reads resolve from the runtime environment.

> Pitfall to avoid: do **not** call `connection()` inside `InstanceWarningServer`. That component is
> conditionally rendered (`layout.tsx:56` renders it only when `INSTANCE_WARNING_HIDDEN !== 'true'`),
> so on instances with the warning disabled it would never run and the route would fall back to
> static. The call belongs in the layout, which always runs.

## Changes

1. **Root layout opts into request-time rendering**
   - `src/app/layout.tsx`:
     - import `connection` from `next/server`
     - make `RootLayout` `async`
     - `await connection()` before rendering, next to the existing env read

   ```tsx
   import { connection } from 'next/server';

   export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
   	await connection(); // request-time rendering; env is read per request, not baked at build

   	const showInstanceWarning = process.env.INSTANCE_WARNING_HIDDEN !== 'true';
   	// ...
   }
   ```

2. **Remove the per-route `force-dynamic` flags added in PR #256** (now superseded, single source of
   truth at the layout):
   - `src/app/(processes)/download-official-products/steps/2/page.tsx`
   - `src/app/(processes)/download-official-products/steps/3/page.tsx`
   - `src/app/(processes)/processes-list/page.tsx`

3. **Remove the pre-existing `force-dynamic` flags** in
   `src/app/(processes)/generate-custom-products/steps/{1,2,3}/page.tsx`, so the whole app uses one
   mechanism. Leaving them would create a confusing mix of `dynamic` and `connection()`.

4. **Deployment/ops prerequisite (outside this repo, if manifests are separate)**
   - Ensure `INSTANCE_WARNING_*` and `CARTO_API_KEY` are injected into the **runtime** container
     environment, not only as build args. Without this, making the app dynamic has no effect.
   - `docs/sample-env.txt` already lists both groups, so no in-repo doc change is needed.

## Files Modified

| File                                                                  | Change                                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `src/app/layout.tsx`                                                  | Import `connection`, make `RootLayout` async, `await connection()` |
| `src/app/(processes)/download-official-products/steps/2/page.tsx`     | Remove `force-dynamic` from #256                                   |
| `src/app/(processes)/download-official-products/steps/3/page.tsx`     | Remove `force-dynamic` from #256                                   |
| `src/app/(processes)/processes-list/page.tsx`                         | Remove `force-dynamic` from #256                                   |
| `src/app/(processes)/generate-custom-products/steps/{1,2,3}/page.tsx` | Remove pre-existing `force-dynamic`                                |

No changes to `next.config.mjs`, route handlers, middleware, or the provider components. No
`export const dynamic` export should remain anywhere in `src/`.

## Verification

1. **No route-segment config left:**

   ```bash
   rg -n "force-dynamic|export const dynamic" src
   ```

   Expected: no matches.

2. **Build classification** — every page route must be dynamic, no `○` pages remain:

   ```bash
   npm run build 2>&1 | sed -n '/Route (app)/,/Proxy/p'
   ```

   Expected: `/`, `/_not-found`, `/account/login`, `/download-official-products`,
   `/download-official-products/steps/1..3`, `/generate-custom-products*`, `/home`, `/processes-list`
   all show `ƒ`. API routes stay `ƒ` (they are route handlers and do not render the layout).

3. **Runtime env swap (the real test)** — build once, then run with _different_ env values than the
   build and confirm the output changes. Build without the markers, then:

   ```bash
   INSTANCE_WARNING_TEXT="runtime-warning-marker" \
   CARTO_API_KEY=runtime-carto-marker \
   npm run start
   ```

   Assert the runtime values are present on routes that used to be static:

   ```bash
   curl -s http://localhost:3000/account/login | grep -o "runtime-warning-marker"
   curl -s http://localhost:3000/download-official-products/steps/1 | grep -o "runtime-warning-marker"
   curl -s http://localhost:3000/download-official-products/steps/2 | grep -o "runtime-carto-marker"
   ```

   All three must hit. A build-time value (or no match) means the route is still static.

4. **Regression** — `npm run lint`, `npx tsc --noEmit` (ignore the pre-existing `src/test/` jest-dom
   errors), and a manual pass over `/home`, `/processes-list`, and both processes' step 3 to confirm
   the maps and instance banner still render.

## Risks / Considerations

- **No static optimization remains.** Every page is server-rendered per request. Acceptable here: the
  app is auth-gated and already partially dynamic, but it does remove any CDN/static caching of pages.
- **`/_not-found` becomes dynamic.** Expected and fine; it uses the root layout.
- **Fetch caching is not forced off.** Unlike `force-dynamic`, `connection()` does not implicitly set
  `revalidate = 0`. In Next 16 `fetch` is uncached by default anyway, and any explicit caching
  (`cache: 'force-cache'`, `next: { revalidate }`, `use cache`) keeps working.
- **`cacheComponents`/PPR compatible.** `connection()` is the right building block if the team later
  adopts `cacheComponents` (it marks the request-time boundary/hole). This plan is the migration path,
  not a blocker.
- **Route handlers are unaffected** — they do not render the layout, so their behaviour is unchanged.

## Rejected alternatives

- **`export const dynamic = 'force-dynamic'` (route/layout segment config).** Supported but no longer
  the preferred API; the docs steer to `connection()`, and it becomes a hard build error under
  `cacheComponents`. This is what PR #256 used and what this plan replaces.
- **Per-page flags everywhere.** Verbose and error-prone; that approach already produced the current
  inconsistency.
- **Client-side env fetch (e.g. `/api/envs`).** Reintroduces a request round-trip and a flash of
  default content; the repo deliberately removed this in favour of server-side reads.
- **`NEXT_PUBLIC_*` variables.** Inlined by the bundler at build time — bakes config even harder.
- **Full `cacheComponents`/PPR rollout now.** The right long-term model if keeping static shells
  matters, but a much larger change than needed for a config banner and a map key. `connection()`
  keeps this option open.
