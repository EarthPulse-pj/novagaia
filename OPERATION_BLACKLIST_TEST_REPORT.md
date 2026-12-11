# Operation Blacklist validation report

Review: 11 December 2026, Pacific/Port_Moresby. Public smoke observations were collected 10 December 2026 UTC and are preserved as timestamped historical evidence.

## Latest result

**74 tests passed. TypeScript, production build and repository lint passed with zero errors and zero warnings.** Removed unused code/state without disabling lint rules. Added tests for price-history identity, invalid candles, gaps, public-host requests, shared quotas, raw audit percentages, timestamps, stale data and wrong-mint responses. The scanner now has 33 checks.

The free public history endpoint returned genuine NVGAI candles. Browser validation showed a real candle for the selected Pump token, working range/keyboard controls, no console errors and no mobile horizontal overflow. Live public token-info responses supplied original developer/Top 10 fields; NOVAPX1's old distribution timestamp stayed visibly stale rather than passing as fresh evidence. Pump/PumpSwap and DEX percentages unavailable through documented permitted feeds were not fabricated. `verification.json`, `production-build.json`, `audit-live.json` and `price-history-provider.json` hold evidence. Historical results below are superseded by this result.

## Follow-up validation: 17 lint errors and audit/community additions

All **66** deterministic tests pass, including fourteen additional cases for creation records/initialization binding, developer account aggregation and zero-vs-missing balances, conflicting holder counts, early acquisition exclusions, non-guarantee rug explanations and publication-safe community projections. TypeScript and repository ESLint pass with **zero errors**; eighteen pre-existing unused-code warnings remain. No lint rules were disabled. The final verification runner now fails on any nonzero lint exit, including repository-wide lint.

Read-only real Supabase probes returned HTTP 200 for `threat_reports` and `blacklist_cases`. All three genuine follow-up scanner requests returned community `available` with successful exact-mint empty matches. One publication-approved case exists in the bounded sample, but it has no usable token mint, so a live positive mint-case match cannot be demonstrated without changing production data. Instead, deterministic fixtures verify all four approvals/public statuses and ensure contacts, private notes and internal IDs are omitted. No live fixture was inserted.

`docs/evidence/community-connectivity.json` and `audit-live.json` record those results. Genuine new fields were verified on the user's current token, NOVAPX1 and a fresh public Pump candidate. The current token returned a protocol-record creation timestamp and 0% in its attributed launch wallet; NOVAPX1 returned 1.24% wallet holdings and conflicting indexed counts. Missing bundle/sniper coverage and unavailable NOVAPX1 creation evidence remained Unknown. These snapshots are not a statement of current safety.

The browser displayed the new audit cards and rug explanation using a genuine request. At 390×844, document width did not exceed viewport width and the new panels were readable. Captured browser error logs were empty. Existing tests and the production build were rerun; final command outcomes are in `verification.json` and `production-build.json`. The initial-result table below remains as historical context and is superseded by this follow-up where different.

## Automated and build checks

| Check | Result |
| --- | --- |
| Existing automated tests | No pre-existing test script/suite found in tracked website project; no bot tests executed. |
| `npm test` | 52 deterministic tests, no network needed. Successful final results are captured under `docs/evidence/verification.json`. |
| TypeScript | `npx tsc --noEmit` passed for final code. |
| Scanner / changed-code ESLint | Passed for scanner modules, page, route, scripts, tests and touched site components. One unchanged unused-variable warning remains in the promoter route. |
| Repository-wide lint | Fails on 17 inherited errors and 18 warnings. `app/admin/blacklist/page.tsx`: 15 errors; `components/Learn.tsx`: 2 errors. Baseline HEAD lint confirms these errors predate the scanner. No rule suppression added. |
| Production build | Final Next.js 16.2.10 production build passed after the last code changes, including TypeScript and all 25 generated pages. Initial sandbox build failed because Turbopack could not launch its CSS worker; approved execution outside the sandbox resolved that environment failure. See `production-build.json`. |
| Local API / auth smoke | Nine checks: page 200; invalid input/unsupported chain 400; HEAD 200; scanner POST 405; assessment GET/POST without authentication 401. |

Tests use Node's built-in runner and the existing TypeScript compiler. No new dependencies or fake fixtures are used as live reports. The deterministic fixture tests are clearly separated from genuine network snapshots.

## Deterministic coverage

- Base58 round trips, zero address representation, incorrect decoded length, invalid characters, URLs and injection-shaped inputs.
- Initialized standard mint, token-account rejection, absent RPC context, nonexistent account and missing authority properties.
- Independent momentum and critical risk; category caps, 0–100 bounds and Severe Risk without automated fraud classification.
- Token-2022 unknown extensions, active delegate controls, disabled hooks and initialized default-account state.
- Exact mint/chain/base-pool identity binding, mismatched RugCheck/GoPlus reports, omitted warning arrays and incomplete authority comparison.
- Conflicting RPC/provider authorities, provider danger severity, negative market quantities and stale timestamped evidence.
- GeckoTerminal market fallback and Raydium existence-only fallback; no inferred USD price from a native ratio.
- Pump PDA derivation; curve owner/discriminator/state; completed curve versus proven pool; PumpSwap owner/discriminator/mint binding.
- Holder integer precision, coherent slots, sampled concentration distinct from insider ownership; anomalies distinct from wash-trading proof.
- Equal treatment of NVGAI and NOVAPX1 under identical evidence.
- HTTP 429 without retry storms, malformed JSON, RPC errors, oversized responses, HTTPS/host restrictions, bounded provider concurrency.
- In-flight request coalescing, cache expiry, distinct-work admission and per-client/global process request ceilings.

## Genuine network observations

See `docs/evidence/token-intelligence-live.json` for exact mint, source status, checks, scores and timestamps. These are snapshots, not current recommendations.

| Case | Observation |
| --- | --- |
| Wrapped SOL | Initialized standard SPL mint, revoked authorities, genuine markets. Zero supply semantics did not create fake holder percentages. A bound PumpSwap pool containing SOL does not imply that SOL graduated from Pump.fun. |
| NVGAI | Exact configured mint verified; thin reported liquidity and a RugCheck danger warning produced a precautionary 60 observed-risk floor under the same rules as other tokens. No fraud finding. |
| NOVAPX1 | Exact configured mint verified as Token-2022; genuine mint-derived active Pump.fun curve and real reserve units; thin reported liquidity; largest-holder RPC unavailable. No fabricated graduation. |
| USDC | Active authority capabilities produced the critical floor even with positive market activity. Legitimate central control is a capability warning, not evidence of fraud. |
| Nonexistent address | RPC returned no account; zero coverage / Insufficient confidence; no safety assessment. |
| Recent Pump candidate | `J4tXTusMTRYpfSphJtJcXez4BCRxMEMXv3ryCVUTpump`: initialized Token-2022 mint with verified active curve in the snapshot. |
| Graduated / PumpSwap candidate | `HnXDnwTa68tRhLRZdJkVRLAeYrUkCYgFgDavtwD1pump`: completed mint-derived curve plus program/discriminator/mint-bound pool supported migration. This candidate was discovered by market search; its brand name is not endorsed. |
| PYUSD name-search candidate | Search returned `9SuoKpshLWiuDj1rgnLvMJGtPi1TrD4CYgRQgCpTuxF5`, a standard SPL mint, not a verified PYUSD brand/Token-2022 example. It was never promoted as the official token. |

Real public RPC holder queries returned HTTP 429. GoPlus sometimes returned no usable mint result; GeckoTerminal sometimes returned no indexed pool/404. The scanner retained these as unavailable/unknown. Raydium and GeckoTerminal live endpoint probes returned HTTP success and the documented envelope shapes, recorded in `provider-probes.json`.

## Browser validation

The local Next.js preview was exercised with genuine NOVAPX1 and NVGAI requests. Verified completed identity/score/source views, warning explanations, unknown modules, local watchlist, comparison and invalid input feedback. Viewports tested: 390×844 and 1440×1000. Mobile document width did not exceed viewport width. No browser console errors were captured during those checks. Progress was an honest pending state, not fabricated per-provider completion percentages.

Browser validation is a focused manual smoke test, not a complete device/accessibility matrix. Download/share handlers and browser-storage denial have implementation handling but were not exhaustively tested across operating systems and permission settings. No production endpoint was tested or deployed.

## Evidence files and limitations

- `docs/evidence/verification.json`: final command exit codes and bounded logs.
- `docs/evidence/production-build.json`: final production build outcome.
- `docs/evidence/token-intelligence-live.json`: genuine network reports; historical snapshots may predate the final wording/state-validation refinements.
- `docs/evidence/provider-probes.json`: genuine Raydium/GeckoTerminal envelopes.
- `docs/evidence/local-api-smoke.json`: local route and anonymous authorization outcomes.
- `docs/evidence/lint-results.json`: repository lint diagnostics.
- `docs/evidence/baseline-lint.json`: lint of committed HEAD content without replacing working files.

Successful approved community-case retrieval and authenticated admin/non-admin flows were not verified with real sessions. Deployed RLS/schema definitions were unavailable. No complete transaction indexer, bundle membership service, beneficial-owner census, website authentication or LP custody proof was available; those modules remain unresolved. Live network tests and deterministic simulations are explicitly distinct.
