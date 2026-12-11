# Operation Blacklist V2.0 implementation report

Review date: 11 December 2026 (Pacific/Port_Moresby). Branch: `codex/operation-blacklist-v2`.

## Latest: clean lint, price graph and audit references

Lint now has **zero errors and zero warnings**. Removed only unused helpers, duplicate data and unread state updates; active workflows remain intact. All **74 tests**, TypeScript and the production build pass. No deployment ran.

Added a real USD price-history graph with 24-hour/7-day views, keyboard controls, source times and visible gaps. Data comes from the free public GeckoTerminal OHLCV endpoint, not a paid CoinGecko endpoint. Mint binding and candle validation reject wrong-token, future, old and malformed data. The shared GeckoTerminal request budget is eight/minute/process, including market fallback, audit info and history. Missing data stays unavailable.

Added Top 10 holdings and separate public-audit references. Fresh RPC or GeckoTerminal data can support the main Top 10 card; account/custody definitions are stated. GeckoTerminal's original developer and Top 10 percentages are reflected in a separate table, including stale values clearly marked with timestamps. They do not replace on-chain measurements or change risk scores. Latest inventory: 33 checks.

Pump.fun/PumpSwap and DEX Screener have direct, mint/pool-bound comparison links. Exact automatic mirroring of their bundler/sniper percentages is **not implemented**: no permitted documented public feed was established. Pump's page required terms/age acceptance; its terms limit automated access to expressly permitted methods. DEX Screener's documented public API lacks these audit fields. No gate was accepted, private endpoint scraped, key created or paid service enabled. Missing source percentages remain Unavailable, never an assumed zero.

Live evidence is in `audit-live.json` and `price-history-provider.json`; checks are in `verification.json` and `production-build.json`. Browser checks verified a genuine hourly candle, range selection, keyboard interaction and mobile layout without horizontal overflow. The older sections below are historical implementation records; this latest status supersedes earlier test/warning counts.

## Follow-up completed: audit fields, lint and community verification

All 17 previously reported lint errors are resolved without weakening ESLint rules. Case-specific review/checklist resets now occur on selection changes before rendering; external database request batches are queued with cleanup for rapid selection/unmount. Load functions are declared before lifecycle use, exported assessment data uses `unknown` with string checks, and JSX apostrophes are escaped. Existing workflow, scoring, exports and recovery files are preserved. Eighteen existing unused-code warnings remain; they do not fail lint.

The scanner now has 32 checks and dedicated cards for creation date, attributed developer holdings, holder count, bundle candidates and sniper/early-acquisition candidates, plus an evidence-based rug-pull explanation. Current official 206-byte Pump creation-slot records are bound to the mint-derived curve and resolved with `getBlockTime`; other supported creation dates require a successful mint initialization transaction. Pool/discovery dates are never substituted. Developer holdings sum exact raw amounts from mint/owner/program-validated accounts at a coherent confirmed slot. Holder count is provider-reported; conflicting counts remain conflicting.

Launch research examines at most twenty mint signatures and three verified transactions. Multi-wallet token gains and early recipient wallets in the first ten slots are explicitly labeled heuristics, not proven Jito bundles or sniper bots. Missing launch coverage remains Unknown, not 0%. No complete bundled/sniper supply percentage is asserted. A wallet with zero current holdings does not establish zero developer/insider control or no past sales. The rug explanation separates observed concerns, limited mitigating observations and unresolved history/custody evidence, and never guarantees a non-rug outcome.

Read-only Supabase probes succeeded for both existing tables (HTTP 200). The initial cold connection took about two seconds for one query alone; the old three-second combined budget was too tight. Community lookup now has an eight-second bounded timeout, timestamps and sanitized configuration/timeout/database diagnostics. Real exact-mint lookups succeeded for all three follow-up live scans. The sampled approved case did not have a usable token mint, so no positive live token-case match is claimed; deterministic tests verify approval gates, public statuses, exact mint filtering and omission of private report fields. No database records were created or modified.

Follow-up evidence: `docs/evidence/community-connectivity.json`, `docs/evidence/audit-live.json`, and final `verification.json` / `production-build.json`. All 66 deterministic tests passed. The token under review (`6Q2…Cgbg`) returned creation `2026-12-10T23:01:28Z`, 0% in the attributed launch wallet and 18 indexed holders in that snapshot. NOVAPX1 returned 1.24% in its protocol-attributed wallet; GoPlus and RugCheck disagreed (14 vs 27 holders), which was displayed as a conflict. These are historical observations, not endorsements. Browser verification confirmed the new cards and rug explanation and no horizontal overflow at 390×844. No deployment was performed.

The sections below describe the initial implementation; where they refer to 29 checks, 52 tests or unresolved lint/community connectivity, this follow-up supersedes those earlier results.

## Delivered

The existing NovaGaia site now has a working public Solana scanner at `/scanner`, linked from navigation and Operation Blacklist. `/api/token-intelligence` collects genuine public provider responses on demand. No registration, wallet connection, paid API, AI subscription, trading execution, database migration or production deployment was added.

The scanner presents separate observed risk, market potential, evidence coverage and confidence; source availability and retrieval timestamps; warnings, limited positive observations and 29 expandable investigation checks. Users can download a timestamped JSON snapshot, copy an address-based report link, compare two session reports, and maintain a browser-local watchlist and recent score history. A shared link requires the recipient to run a fresh scan; it is not an immutable hosted snapshot.

We don't blacklist people or tokens. We document evidence.

## Repository audit and preservation

- Existing stack: Next.js 16.2.10 App Router, React 19.2.4, TypeScript, Tailwind 4, Supabase authentication/database/storage, Framer Motion and jsPDF. There was no existing test script or automated test suite in the tracked website project.
- Read the installed Next.js route-handler, page, server/client-component and testing documentation before implementing routes and UI. `searchParams` is awaited, API handlers use Web Request/Response, and provider collection stays in Node server code.
- The initial branch was `main`. Existing changes consisted of many untracked recovery files, backups and supporting component documents. They were left intact. A new feature branch was created; no reset, cleanup, stash, merge, commit, push or deployment was performed.
- Audited site composition, navigation, education, tokens, Operation Blacklist, admin case workflow, publication checks, assessment fields, public case projection, reporting/storage routes, Supabase helpers, proxy and package configuration. No schema or RLS definitions were present to verify deployed database policy independently.
- Preserved existing learning content, community, branding, tokenomics, threat reports, attachments, investigations, promoter assessments, PDF export, clearance, response and publication workflow. The locked V1.0 human scoring categories and checklist weights remain in the admin UI.
- Fixed an existing address-copy defect: the NVGAI copy button copied NOVAPX1. It now uses `NVGAI_TOKEN_ADDRESS` and a separate copy state.
- Closed an existing authorization gap: risk-assessment and promoter-assessment GET/POST endpoints now also require the established `isAdmin()` check. Previously these routes checked only that a user was authenticated before using the service-role client. Anonymous GET/POST rejection was verified; an authenticated non-admin session was not available for an end-to-end test.
- Repository-wide lint still finds 17 inherited errors and 18 warnings. Read-only lint of committed `HEAD` confirms the 15 admin-page errors and two Learn-page errors predate this work. Rules were not weakened. See the test report and machine-readable evidence.

## Implemented investigation scope

| Area | Actual behavior and boundary |
| --- | --- |
| Mint identity | Base58 decodes to exactly 32 bytes; confirmed RPC slot, approved SPL program, parsed initialized mint and bounded u64 supply required. Wallets and token accounts do not verify as mints. |
| Mint/freeze control | Explicit RPC null means revoked; explicit authority means capability warning; missing fields remain unknown. Active freeze control triggers a precautionary critical floor. |
| Token-2022 | Identifies the program and parsed extension names. Detects supplied active permanent delegates, transfer hooks, non-transferability and frozen default state. Missing/unparsed extensions, fees and upgrade details remain unknown. Disabled hooks do not become active-control findings. |
| Rug warnings | Mint-bound RugCheck report, named provider warnings and severity. No provider score is copied into NovaGaia risk. A provider `danger` warning triggers a clearly precautionary critical floor, not a fraud verdict. |
| Cross-source evidence | RPC authorities compared only with supplied RugCheck / GoPlus authority fields. Disagreement remains a conflict; reassuring provider data never clears RPC warnings. |
| Creator activity | Pump curve / pool creator field and at most ten recent address signatures. This is not developer identity, original launch-signer proof, creator token sales or a complete track record. |
| Holders | Optional largest-20 RPC token-account sample, integer arithmetic and supply/slot coherence; bound GoPlus holder sample separately described. Pools/custody are not called insiders or distinct whales. |
| Insiders / bundles | Explicitly unknown without attributed ownership/funding and complete bundle evidence. No invented cluster or bundle percentages. |
| Liquidity | Reported pool depth, thin-depth warning and bounded Raydium pool-existence fallback. LP custody, burns, locks and expiry remain unverified. |
| Markets | Mint/chain-bound DEX Screener base-token pools; GeckoTerminal base-token pool fallback. Price, volume, estimated cap/FDV, changes and buy/sell counts are provider reports, not executable quotes. |
| Manipulation | Volume/liquidity >50× is a zero-point heuristic warning. Aggregates cannot prove wash trading, common ownership or organic demand. |
| Pump.fun | Derives curve PDA from mint; verifies account program, discriminator, base layout, supply and reserves; exposes completion and real raw reserve units. Virtual reserves are not cash liquidity. |
| PumpSwap | Discovers up to one candidate market, checks pool program/discriminator and requested mint in base/quote fields. Completed curve plus bound pool supports migration; pool existence alone does not prove graduation. |
| Transparency | Provider names/symbols and listed link count; no authenticity endorsement. Full mint remains identity anchor. No project URL is fetched. |
| Age / impersonation | Pair creation time is distinguished from mint creation. Brand identity, a duplicate-name census and token/developer launch history remain unknown. |
| Community | Exact-address lookup of existing reports, then only publication-approved cases in public statuses. Raw submissions, private notes, contacts and attachments are never returned by this scanner. Existing evidence submission and case overview are linked. |

## Research-bot inspection

The requested sibling project was accessible. Only architecture/research source and protocol provenance were read: `ARCHITECTURE.md`, `EVIDENCE_PROVENANCE_CONTRACT.md`, `momentum_gate.py`, `onchain_forensics.py`, `pump_protocol.py`, and the two public-IDL provenance files. No bot module was imported or executed; no bot file was modified. No environment files, signer directory, wallet secrets, portfolio records or execution records were opened.

Reused principles rather than importing the bot: mint/source/slot binding, unknown evidence as unresolved, account samples distinct from beneficial ownership, independent momentum/security, protocol owner/discriminator checks and virtual reserves distinct from real reserves. Discovery and Momentum inform public market collection; Safety/Forensics informs evidence validation. Strategy/Learning remains deterministic public research here. Portfolio/Execution is excluded. The bot's trading thresholds and private state are not part of this website.

Current official Pump IDLs were checked independently. Recent appended fee/quote fields exist, so this scanner decodes only the reviewed stable base prefixes and explicitly leaves quote conversion, fee upgrades and advanced state unresolved. It does not reuse the bot's older full-layout assumptions.

## Validation and evidence

- 52 deterministic tests cover validation, standard and Token-2022 controls, source binding, contradictions, absent data, stale timestamped evidence, provider outages/429s, transport bounds, caches, concurrency and request budgets.
- Genuine read-only scans include SOL, NVGAI, NOVAPX1, USDC, a nonexistent-address observation, an active Pump.fun candidate and a completed curve with verified PumpSwap pool. NOVAPX1 and the Pump candidates were genuinely identified as Token-2022 mints.
- A PYUSD name-search result was a standard SPL token, not a verified PYUSD brand or Token-2022 example. This is retained as evidence of why symbol matching cannot verify identity.
- Browser checks at 390×844 and 1440×1000 verified real scans, warning/unknown explanations, invalid input, watchlist and comparison. Mobile document width did not exceed the viewport; browser error logs were empty during the check.
- Production build and TypeScript checks succeeded during implementation. Final command outcomes and inherited lint failures are recorded in `OPERATION_BLACKLIST_TEST_REPORT.md` and `docs/evidence/`.

Live snapshots were collected 10 December 2026 UTC. They are historical observations, not present-day endorsements, and do not imply current safety. See [public scan snapshots](docs/evidence/token-intelligence-live.json), [fallback provider probes](docs/evidence/provider-probes.json), and [baseline lint](docs/evidence/baseline-lint.json).

## Security, resources and cost

The API accepts only a supported chain and a valid mint-shaped address; it does not accept RPC endpoints, website URLs, arbitrary fetch targets or transaction instructions. HTTPS provider requests reject redirects, have 5.5-second timeouts and a 1.5 MB streaming response cap. Authority credentials and optional RPC URL stay on the server and are not emitted in reports. Provider text is rendered as React text.

Per process: three provider requests per scan concurrently, at most two distinct scans, six new scans/minute, thirty requests/client/minute, 1,000 active client buckets and 64 reports cached for two minutes. Identical in-flight scans coalesce. Failed evidence is cached as unknown rather than retried in a loop. `TOKEN_SCANNER_ENABLED=false` pauses scans; HEAD does not start a scan. See deployment limitations for serverless multi-instance behavior.

Additional dependencies and subscriptions: none. Additional paid services activated: none. Target incremental cost is $0 within existing hosting/database quotas and provider availability. This is not a promise of unlimited free public traffic. Public RPC has no production SLA and disables the holder method; serverless instances do not share in-memory budgets. No production deployment was attempted.

## Remaining limits and next work

The feature is a bounded public evidence scanner, not a complete forensic indexer or smart-contract audit. It cannot establish beneficial ownership, full launch history, complete Jito bundles, organic volume, lock custody, website ownership or confirmed fraud using the available evidence. Community data was unavailable in the local browser run; the approved-case path is implemented but a successful real approved-case lookup was not established. Global histories/shared watchlists and unattended alerts are not hosted; the free alternative is local history plus reviewed submissions.

Before a public launch: resolve the inherited lint errors, verify real admin/non-admin sessions and approved-case database access, confirm hosting/provider terms and quotas, and choose an enforceable deployment-wide traffic budget. Future chain adapters can extend the separated Solana decoder, provider, scoring and report modules without changing the human-review policy. Do not deploy automatically.

Supporting guides: [API](OPERATION_BLACKLIST_API_GUIDE.md), [scoring](OPERATION_BLACKLIST_SCORING_METHODOLOGY.md), [tests](OPERATION_BLACKLIST_TEST_REPORT.md), [deployment](OPERATION_BLACKLIST_DEPLOYMENT_GUIDE.md).

### Audit availability display correction — 11 December 2026
Comparison-only Pump.fun/PumpSwap and DEX Screener links are separated from fetched audit results. Unsupported bundle/sniper percentages read 'Not supplied'; omitted fields read 'Not reported'; missing responses include the provider diagnostic. Holder update time is visible alongside stale data. No source data or scoring rules were relaxed. This change clarifies availability; it does not add a new audit feed or guarantee current percentages.

