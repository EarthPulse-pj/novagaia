# Operation Blacklist deployment and operation

Latest validation: zero lint errors/warnings, 74 tests passed, TypeScript and production build passed. No deployment performed. No dependency, paid key or subscription added for the graph or audit references.

Price history and token-info audit requests share the eight/minute/process GeckoTerminal budget with market fallback. Limit exhaustion produces unavailable data, not a retry loop or paid fallback. Pump/PumpSwap and DEX audit comparisons are outbound source links; unsupported percentage feeds are not scraped or mirrored.

## Follow-up operations (11 December 2026)

`node scripts/probe-community.mjs` performs read-only connectivity/schema checks using the website's existing server environment without printing credentials or private submission contents. `node scripts/live-audit.mjs` verifies new audit fields through the localhost scanner and writes public snapshots. Both require network access and neither creates/updates database rows. A real positive token-case match was unavailable in the approved-case sample; do not manufacture a production record just to demonstrate one.

Community timeout is now **eight seconds**, replacing the earlier three-second value below. New launch research is capped at **twenty mint signatures and three parsed transactions**; creator-wallet token-account results remain streaming-size limited. Current audit enrichment shares a **45-second overall provider budget** with the existing scan. No indexing service, new dependency or paid API is required. Historical creation evidence can legitimately be old; it must not be used as a fresh security/market observation.

Repository lint now passes with zero errors (eighteen existing unused-code warnings). Admin reset/lifecycle lint fixes preserve the review/scoring fields; before any future launch, still exercise authenticated editor save/review flows with the site's real admin account. No login, database mutation, purchase or deployment was performed for this follow-up.

## Local development

Use the existing repository and installed dependencies. Supported runtime: a Node version supported by the installed Next.js 16 release (validation used Node 24.19.0).

```powershell
npm test
npx tsc --noEmit
npm run lint
npm run build
npm run dev -- --hostname 127.0.0.1 --port 3100
```

Open `http://127.0.0.1:3100/scanner`. Known inherited lint failures are recorded separately; do not remove rules to hide them. Production uses the existing `npm run build` and `npm start` workflow. In a restricted Windows sandbox, Turbopack may need permission to create CSS worker processes.

With the preview running, `node scripts/local-scanner-smoke.mjs` runs local route/anonymous-auth checks. After `npm test` compiles modules, `npm run test:scanner:live` performs bounded real public network requests and rewrites historical smoke evidence. It does not load `.env` files or import the bot. Network tests are optional for development; deterministic tests do not contact providers.

## Configuration

| Variable | Requirement |
| --- | --- |
| `SOLANA_RPC_URL` | Optional server-only HTTPS endpoint. Defaults to public Solana mainnet. An already available free mainnet RPC can improve reliability/holder coverage; verify provider quota and supported methods first. Never put credentials in a `NEXT_PUBLIC_` variable. |
| `TOKEN_SCANNER_ENABLED` | Optional. Set to literal `false` to pause collection and return 503 without upstream work. |
| `NEXT_PUBLIC_SUPABASE_URL` | Existing site database URL; scanner community lookup is optional if missing. |
| `SUPABASE_SECRET_KEY` | Existing server-only service credential. Never expose it to client code or report downloads. Not required for core token scanning. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Existing site's public auth/browser key; continue using established setup. |
| `ADMIN_EMAIL` | Existing administrator identity check; now also protects project/promoter assessment routes. |

No provider key is mandatory for the scanner. No new credentials were created. Do not copy any bot environment file, signer setting or wallet key. Do not enable trading execution, wallet connection or paid automatic fallback. The project retains its existing environment arrangement; no secret contents were read or rewritten during development.

## Resource and traffic controls

Each process permits two concurrent distinct scans, with at most three upstream requests per scan concurrently. New uncached scans are capped at six/minute/process. A client bucket allows thirty requests/minute including cache reads; at most 1,000 active buckets exist. Up to 64 reports are cached for 120 seconds; same-mint work is deduplicated. Provider responses have a streaming 1.5 MB cap, redirect rejection and 5.5-second request timeout. There is no unbounded history walk or program-wide holder enumeration. The API duration hint is 60 seconds; the browser cancels after 58 seconds.

The creator history query requests ten signatures. Holder analysis requests at most twenty token accounts. Raydium fallback requests ten pools. Community lookup is limited to fifty matching report IDs and twenty public-status cases, with a three-second abort signal. Local notebook keeps twelve summaries/watchlist entries.

On Vercel, client bucketing uses its platform-provided forwarded header; elsewhere the default is one shared public-client bucket rather than trusting arbitrary visitor IP headers. Verify header overwrite behavior on the chosen host. These limits are **in-memory, per process**, not distributed denial-of-service protection. Multiple serverless instances multiply upstream budgets, caches reset on cold starts, and public sources may share an egress quota.

For a strict $0 launch, use existing free resources with a hard hosting/spending cap, or a single already-owned host process with controlled exposure. Do not assume unlimited serverless traffic is free. If quota cannot be enforced, leave scanning paused or local rather than automatically buying capacity. Existing host plans may impose use restrictions; confirm terms before choosing a public launch environment. A deployment-wide limiter is a future enhancement, not a claimed current capability.

## Data and privacy

The new scanner does not write reports to Supabase. It reads only enough existing report IDs to find publication-approved cases, then emits case number, subject and public status. Private case details, contact data, attachments and raw submissions are omitted. Existing threat submissions retain their original route and review workflow. Community service failure never means no prior concerns exist.

Watchlists/history are browser-local, not accounts, shared community collections or scheduled monitoring. Downloaded JSON is a local snapshot. A report URL identifies a mint and loads the form; it does not retrieve a permanent signed archive. Use the saved timestamped JSON when sharing a particular observation.

## Pre-launch verification

Resolve inherited lint errors; rerun tests, types and build. Verify an administrator can still save/retrieve assessments and a signed-in non-admin cannot. Check publication-approved exact-mint community cases against the deployed schema, including unavailable-database behavior. Recheck RPC method support and provider terms/rate limits. Exercise slow providers, 429 responses and operator pause in the chosen host. Ensure server-only RPC credentials are absent from responses and client bundles. Confirm free hosting quotas and spending controls, and keep existing production rollback procedures.

No production deployment or account change is part of this implementation. The source branch and existing main branch provide the review boundary; review only the intended changed/new files and do not accidentally include the user's untracked recovery backups.

## Costs and remaining work

New dependencies: $0. Provider subscriptions: $0. AI services: $0. Extra hosted database tables/storage: none. Additional hosting: $0 only while existing free capacity and terms permit; API access may change or become unavailable. No guaranteed service level or unlimited-volume claim is made.

Free alternatives for unavailable advanced intelligence are explicit unknowns, linked source/explorer review, human evidence submissions and local research history. Future work can add a free RPC with compatible holder queries, a deployment-wide quota, reviewed protocol-specific fee/custody verifiers and opt-in public historical storage within an existing free quota. Confirm affordability and privacy before enabling any new service.
