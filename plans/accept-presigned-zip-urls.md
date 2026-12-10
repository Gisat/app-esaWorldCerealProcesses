# Plan: Accept pre-signed `.zip` model URLs (issue #255)

## Context

### Problem

The Create Custom Products flow validates custom model / prediction-head URLs with a
regex that anchors `.zip` to the **end of the whole string**:

`src/features/(processes)/_constants/validation.ts:56-58`

```ts
const zipUrl = z.string().regex(/^https?:\/\/.+\.zip$/i, 'URL not valid (must end with .zip)');
```

Pre-signed object-storage URLs (openEO/CDSE S3 artifacts) carry signature parameters
_after_ the object key, so a URL whose path ends in `.zip` fails the regex:

```
https://s3.waw3-1.openeo.v1.dataspace.copernicus.eu/openeo-artifacts-waw3-1/0366620f…/2026/09/16/PrestoDownstreamTorchHead_linear_croptype_march.zip?AWSAccessKeyId=…&Signature=…&x-amz-security-token=…&Expires=…
```

Verified against the real URL from the source issue: `pathname` ends with `.zip`, the raw
string does not.

### Why this is worse than a cosmetic message

`zipUrl` is a single shared schema used in two places:

| Consumer                                                            | Line                        | Effect of a false negative                                                                     |
| ------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------- |
| `generateStep1Schema` (client, Step 1)                              | `validation.ts:110,112,113` | `nextStepDisabled` at `CreateProductsStep1Client.tsx:48` → **Next-step button stays disabled** |
| `fromProcessParamsSchema` (server, `/api/jobs/create/from-process`) | `validation.ts:166-168`     | route throws `400` at `route.ts:31-35` — job can never be created                              |

Additionally the three `handle*ZipChange` handlers only write the value into the URL
params when the schema succeeds (`CreateProductsStep1Client.tsx:91,104,117`), so a
pre-signed URL is silently dropped on every keystroke and never survives the Step 1 → Step 2
`<Link>` navigation.

### Verified current behaviour

Empirically probed with the repo's own Zod (v4.4.3) and the real pre-signed URL from
[worldcereal-vdm#51](https://github.com/WorldCereal/worldcereal-vdm/issues/51):

| Input                                                         | current regex | proposed check                     |
| ------------------------------------------------------------- | ------------- | ---------------------------------- |
| `https://example.com/model.zip`                               | PASS          | PASS                               |
| pre-signed `…/model.zip?AWSAccessKeyId=…&Expires=…`           | **FAIL**      | **PASS**                           |
| `https://example.com/MODEL.ZIP`                               | PASS          | PASS                               |
| `https://example.com/model.tar.gz`                            | FAIL          | FAIL                               |
| `ftp://example.com/model.zip`                                 | FAIL          | FAIL                               |
| `javascript:alert(1)//model.zip`                              | FAIL          | FAIL                               |
| `model.zip` (not a URL)                                       | FAIL          | FAIL                               |
| `  https://example.com/model.zip  ` (padded)                  | FAIL          | PASS (bonus: `URL` trims C0/space) |
| `https://example.com/model.zip#frag`                          | FAIL          | PASS (bonus)                       |
| `https://example.com/download?file=a.zip`                     | PASS          | PASS                               |
| `https://example.com/download?file=a.zip&response=attachment` | FAIL          | PASS (bonus)                       |
| Azure Blob SAS `…/model.zip?sv=…&sig=…`                       | FAIL          | PASS                               |
| GCS signed `…/model.zip?X-Goog-Signature=…`                   | FAIL          | PASS                               |
| `s3://bucket/model.zip`                                       | FAIL          | FAIL (not fetchable over HTTP)     |
| `https://example.com/model%2Ezip`                             | FAIL          | FAIL (exotic; ignore)              |
| `https://drive.google.com/file/d/ID/view`                     | FAIL          | FAIL (not a direct file URL)       |

The `?file=a.zip` row is a **deliberate non-tightening**. A pathname-only check looks
sufficient but regresses a shape the old regex accepts and that CDSE/EODA users plausibly
have — download endpoints naming the artifact in a query parameter. The rule therefore
accepts `.zip` in the path **or** in any query-parameter value, which also keeps the
behaviour of the original regex for every input (verified: zero PASS→FAIL regressions
across a 32-case battery).

### Related issues (out of scope here)

- The processing hub performs the same extension check and must be relaxed in
  [worldcereal-vdm#51](https://github.com/WorldCereal/worldcereal-vdm/issues/51). The fix
  here is frontend-only; the hub fix is tracked there.
- `jdegerickx` suggested a narrower `.zip?AWSAccessKeyId` special case on the hub side. A
  `URL`-based pathname check is strictly more general and vendor-neutral, and is what this
  issue proposes, so it is preferred.

## Changes

### 1. Replace the regex with a `URL`-based refine — `src/features/(processes)/_constants/validation.ts:56-58`

```ts
const isZipUrl = (value: string): boolean => {
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
	if (url.pathname.toLowerCase().endsWith('.zip')) return true;
	return Array.from(url.searchParams.values()).some((param) => param.toLowerCase().endsWith('.zip'));
};

const zipUrl = z
	.string()
	.refine(
		isZipUrl,
		'URL not valid (must be a valid http(s) URL whose path or a query parameter points to a .zip file)'
	);
```

Rationale for each guard:

- `new URL(...)` in a `try/catch` — throws on non-URL input such as `model.zip`.
- explicit `http:`/`https:` protocol check — `z.url()` in Zod v4 accepts `ftp:`, and the
  old regex only allowed `http(s)`. Keeps the original security posture (`javascript:`
  and `data:` schemes are rejected).
- `url.pathname` — ignores `?query` and `#fragment`, which is the actual fix.
- query-parameter fallback — preserves the old regex's acceptance of download endpoints
  that name the artifact as `?file=model.zip` (see the table above).
- `.toLowerCase()` — the old regex used the `i` flag, so `.ZIP` stayed valid.
- The schema is applied via `z.union([z.literal(''), zipUrl])` in all six call sites, so
  the empty-string "use the default model" semantics are preserved untouched.
- The message states _both_ accepted shapes, so a user who pastes a `?file=` URL is not
  told "query parameters allowed" while being rejected for exactly that reason.

**No changes are needed** at the six existing call sites
(`validation.ts:110,112,113,166,167,168`), nor in
`CreateProductsStep1Client.tsx:48,81-118`, nor in
`src/app/(processes)/api/jobs/create/from-process/route.ts` — they all consume `zipUrl`
through the union, so the single change propagates to both the client gate and the
server-side 400.

### 2. Update the field copy — `CreateProductsStep1Client.tsx:185, 189, 201, 205, 236, 240, 254, 258`

The descriptions and placeholders imply the URL must literally end in `.zip`. Adjust the
three descriptions (lines 185, 201/236, 254) and the four `placeholder="https://example.zip"`
values to make it explicit that query parameters are allowed, e.g.:

- description → `"… model package (.zip). Pre-signed URLs with query parameters are supported."`
- placeholder → `"https://example.com/model.zip?token=…"`

### 3. Tests — `src/test/unit/validation.zipUrl.test.ts` (new)

Follows the existing convention (`src/test/unit/outputFormat.test.ts` exercises these
schemas directly with `safeParse`, using the `@features/...` path alias configured in
`jest.config.js:7`). Cover:

- `generateStep1Schema` accepts a plain `.zip`
- `generateStep1Schema` accepts a pre-signed `.zip?...` URL (all three fields: `seasonalModelZip`,
  `landcoverHeadZip`, `croptypeHeadZip`)
- `generateStep1Schema` accepts an uppercase `.ZIP` path
- `generateStep1Schema` rejects a non-zip path, a non-http(s) scheme, and a bare non-URL string,
  with the expected message in `error.flatten().fieldErrors`
- `generateStep1Schema` still accepts `''` (default-model semantics preserved by the union)
- `generateStep1Schema` accepts a `?file=model.zip` download endpoint, and one where the
  `.zip` query parameter is not the last segment
- `fromProcessParamsSchema` accepts a pre-signed URL — guards the server-side 400 path
- `fromProcessParamsSchema` accepts a `?file=model.zip` download endpoint
- `fromProcessParamsSchema` rejects a non-zip URL
- rejection case: a signed URL that names no `.zip` in path or query
  (`https://example.com/artifacts/abc123?token=sig`)

Use the real pre-signed URL shape from the source issue as the fixture.

## Files Modified

| File                                                                                        | Change                                                                       |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/features/(processes)/_constants/validation.ts`                                         | Replace `zipUrl` regex with a `new URL()` pathname `.refine` (lines 56-58)   |
| `src/features/pages/processes/create-custom-products/steps/1/CreateProductsStep1Client.tsx` | Update 3 field descriptions + 4 placeholders to mention query parameters     |
| `src/test/unit/validation.zipUrl.test.ts`                                                   | **New** — unit tests for `generateStep1Schema` and `fromProcessParamsSchema` |

## Design Decisions

- **Single shared schema, no call-site changes.** `zipUrl` feeds both the client gate and
  the server route through `z.union([z.literal(''), zipUrl])`. One edit fixes both;
  keeping the union preserves the "empty means use the default model" behaviour.
- **`URL` parsing over a looser regex.** A regex like `^https?:\/\/.+\.zip(\?.*)?$` would
  work for the reported case but is fragile against fragments, unusual parameter encodings,
  and would still accept `.zip` appearing only in the query. `URL` is the standard parser,
  already used elsewhere in the repo (`utils.ts:34`, `Details/index.tsx:115`), and makes
  the intent ("the _path_ is a .zip") explicit.
- **Keep the http(s) restriction.** Relaxing the extension check must not relax the scheme
  check; `z.url()` alone would newly admit `ftp:`, so the protocol is asserted explicitly.
- **Do not tighten the query-only `.zip` case.** `…/download?file=a.zip` stays accepted.
  A pathname-only check is stricter but breaks real CDSE/EODA download endpoints, and the
  original regex already accepted it — so this would be a regression, not a correction.
- **Keep the chain consistent.** The same dual rule is required in
  `Gisat/be-interface-openeo#109`, otherwise the frontend accepts a URL the backend
  rejects. The hub-side check is `WorldCereal/worldcereal-vdm#51`.
- **No change to display logic.** `truncateUrl` (`src/features/(shared)/_logic/utils.ts:31-47`)
  already falls back to mid-string truncation for long URLs, so pre-signed URLs render as a
  short link in `ProcessAttributes`. No token is leaked into the visible label (the hostname
  prefix is too long for the `filename` branch, so the fallback path renders `https://s3.waw...res=1790066566`).

## Known Risks

- **URL length.** A real pre-signed URL is ~1.3 kB, and the CDSE example includes a
  ~900-character `x-amz-security-token`. Since these values round-trip through the URL query
  string via `nuqs`, a Step 1 → Step 2 href carrying three pre-signed fields measures
  **~5.1 kB**. That is within browser limits for client-side `<Link>` navigation, but it
  approaches the 8 kB ceiling enforced by some proxies and ingress controllers. Not
  introduced by this change (any long model URL hits it), but the relax makes long URLs
  _reachable_ for the first time. Worth a follow-up issue if pre-signed URLs are the
  intended production path — the durable fix is moving these values out of the query string
  (e.g. server-side session storage) rather than widening limits.
- **Token in the URL.** Pre-signed URLs are credentials with an expiry; putting them in the
  address bar means they persist in browser history and can leak via the `Referer` header.
  This is inherent to the hub's pre-signed-URL design (worldcereal-vdm#51) and not something
  this frontend change can solve, but it should be noted when that issue is addressed.
- **Hub-side parity.** The frontend will now accept URLs the hub may still reject. If a
  user reaches Step 3 and the job fails, that is the hub check in
  [worldcereal-vdm#51](https://github.com/WorldCereal/worldcereal-vdm/issues/51), not this fix.

## Verification

```bash
npm test -- src/test/unit/validation.zipUrl.test.ts   # new tests
npm test                                               # full suite (baseline: 6 suites / 59 tests)
npm run lint
npm run build
```

Manual smoke test (dev server per `AGENTS.md`):

1. `npm run dev` via `background_process`, open `http://localhost:3000/generate-custom-products/steps/1`.
2. Select product → step 1.2 "Custom".
3. Paste the real pre-signed URL from worldcereal-vdm#51 into "1.3. Base model" → **no error**, value appears in the address bar.
4. Click **Continue to set parameters & create process** → button is enabled, Step 2 loads, the base model link is shown.
5. Negative check: paste `https://example.com/artifacts/abc123?token=sig` → error appears, button disabled.
6. Regression check: paste `https://eodata.dataspace.copernicus.eu/artifacts/download?file=model.zip` → **accepted**.
7. Create the process → no `400` from `/api/jobs/create/from-process`.

## Related issues in the wider chain

| Repo                          | Issue                                                           | Status                                                                           |
| ----------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `Gisat/be-interface-openeo`   | [#109](https://github.com/Gisat/be-interface-openeo/issues/109) | same bug in `validate_model_url`; open, needs the same dual rule (keeps `.onnx`) |
| `WorldCereal/worldcereal-vdm` | [#51](https://github.com/WorldCereal/worldcereal-vdm/issues/51) | hub-side check, source of this work; already being investigated there            |
