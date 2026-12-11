# Plan: Remove `@gisatcz/ptr-fe-core`

## Context

`@gisatcz/ptr-fe-core` is stale and its exact peer pins (`@gisatcz/deckgl-geolib@2.3.0`, `@gisatcz/ptr-be-core@58.0.0`) block dependency updates (for example PR #276). The application uses only four error-handling symbols and one CSS import from the package.

## Changes

- Add `src/features/(shared)/_utils/httpErrors.ts` with `BaseHttpError`, `ErrorBehavior`, `HttpStatusCode`, and `handleRouteError`, ported from `@gisatcz/ptr-fe-core/globals`.
- Rewrite the 13 `globals` imports to the local module.
- Remove `import '@gisatcz/ptr-fe-core/client/styles'` from `src/app/layout.tsx`: CSS variables are already defined locally, Mantine styles are imported separately, and the used `ptr-*` class rules are duplicated in local CSS.
- Drop `@gisatcz/ptr-fe-core` and the unused `@gisatcz/deckgl-geolib` from `package.json`, then regenerate the lockfile.

## Files Modified

- `src/features/(shared)/_utils/httpErrors.ts` (new)
- `src/app/layout.tsx`
- 13 route/SSR/middleware files importing `@gisatcz/ptr-fe-core/globals`
- `package.json`, `package-lock.json`

## Verification

- `npm install` resolves without `ERESOLVE`
- `npm run lint`, `npm run format:check`, `npm test`, `npm run build`
- Dev server returns 200 for `/`, `/home`, `/download-official-products/steps/2`, `/generate-custom-products/steps/1`, `/processes-list`
- Manual visual check of the login page and map bbox controls
