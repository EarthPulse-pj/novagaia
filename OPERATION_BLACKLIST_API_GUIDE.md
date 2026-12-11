# Operation Blacklist API guide

## Latest additions

- `history`: validated USD hourly OHLCV, up to seven days / 168 candles, using the public GeckoTerminal pool endpoint. Empty trading intervals are not filled. No paid key is used.
- `audit.topTenHolders`: fresh RPC account concentration or fresh GeckoTerminal Top 10 distribution; definitions include custody/pools where applicable. There are now 33 checks.
- `auditReferences`: original GeckoTerminal developer/Top 10 values, timestamps and stale status; direct Pump/PumpSwap and DEX Screener comparison links. Unavailable bundler/sniper fields stay null. Reference values do not overwrite independent risk evidence.
- Public token info endpoint: `/api/v2/networks/solana/tokens/{mint}/info`. Token ID and address must both match. Holder timestamps older than five minutes cannot satisfy the fresh Top 10 check, but remain visible as stale reference values.
- All GeckoTerminal methods share eight requests/minute/process. This is within the cited public tier, not a distributed limit or SLA.

Schema references: [token info](https://docs.coingecko.com/reference/token-info-contract-address), [OHLCV](https://docs.coingecko.com/demo/reference/pool-ohlcv-contract-address), [public GeckoTerminal API](https://www.geckoterminal.com/dex-api), [Pump terms §6.1](https://pump.fun/docs/terms-and-conditions). CoinGecko's keyed endpoint is documentation only; implementation uses the public GeckoTerminal host. Pump and DEX audit percentages are reference-only until a permitted public feed exists.

## Follow-up schema and request additions (11 December 2026)

Reports now also include `audit` and `rugExplanation`. `audit` carries creation time/basis/slot/signature, creator attribution basis, current wallet-holdings percentage, provider holder count, bundle/sniper candidate metrics and sample-coverage details. Each metric retains its evidence state, explanation and source IDs. `rugExplanation` contains the headline, observed warnings, limited mitigating facts, evidence gaps and a non-guarantee conclusion. The report inventory is now 32 checks.

Additional read-only RPC methods: `getTokenAccountsByOwner` (one attributed owner, requested mint, parsed confirmed accounts), `getSignaturesForAddress` (at most twenty requested-mint signatures), `getTransaction` (at most three, parsed, confirmed, transaction-version bound) and `getBlockTime` (a verified protocol creation slot). Responses remain under the same streaming/timeout constraints; a 45-second overall provider budget bounds all upstream work. Creation evidence is historical by definition and is not confused with freshness of current control/market evidence.

Only the reviewed exact 206-byte current Pump layout exposes the appended creation-slot and launch-creator fields. Legacy/padded/future lengths do not yield guessed dates. Otherwise an actual bound successful `initializeMint` / `initializeMint2` instruction is required. GoPlus `holder_count` and RugCheck `totalHolders` are indexed estimates; missing/zero placeholders do not become a zero-holder claim, and disagreements do not become an exact count. No unrestricted holder enumeration, Jito paid endpoint or third-party frontend scraping was added.

Community responses now include `checkedAt` and sanitized `reason` (`configuration`, `timeout`, `database`, or null). The combined lookup deadline is eight seconds. Real read-only connectivity and empty exact-mint lookup success were established; approved public projection and failures are additionally covered by deterministic tests. No private record content is emitted.

## Public endpoint

`GET /api/token-intelligence?chain=solana&address=<mint>`

No account, wallet or key is required from visitors. `chain` defaults to `solana`; other chains are rejected. Whitespace around an address is trimmed, then its base58 representation must decode to exactly 32 bytes. This is shape validation, not proof that the account exists or is a mint. Request URLs longer than 512 characters are rejected.

| Status | Meaning |
| --- | --- |
| 200 | `{ "report": ... }`; individual checks may be unknown, including every check during outages. Inspect evidence states, not HTTP status alone. |
| 400 | Invalid address, excessive URL length or unsupported chain. |
| 429 | Local client, active-work or new-scan budget exhausted. `Retry-After: 60`. |
| 503 | Operator pause, configuration error or unexpected collection failure. |
| 405 | Unsupported mutation method. HEAD returns no body and performs no scan. |

Responses are `no-store` to intermediaries; the application maintains a bounded two-minute process cache. A valid-shaped nonexistent account receives an explicit unverified/unknown report, not a safe verdict. No API writes cases, confirms fraud, signs or submits a transaction.

`ScanReport` is defined in `lib/token-intelligence/types.ts`: schema version, chain/mint, scan/expiry timestamps, mint identity, optional market, scores, investigation checks, provider sources and approved community case summaries. A check has an ID, category, state (`observed`, `warning`, `unknown`, `conflict`), explanation, source IDs, risk points and optional critical flag. Source status is `ok`, `unavailable`, `rate-limited` or `invalid`. HTTP success can still yield no usable evidence.

## Free integrations

Documentation checked during implementation; availability tested with real requests. No keys or paid plans were created. Provider terms and limits can change; the cited documents govern use.

| Provider | Actual requests / binding | Access and limits |
| --- | --- | --- |
| Solana RPC | `getAccountInfo` for mint/derived curve/candidate pool; `getTokenLargestAccounts`; `getSignaturesForAddress` with limit 10. Confirmed commitment; owner/program/discriminator/slot checks. | Public mainnet HTTPS by default. Public methods are shared, rate-limited and have no SLA. The official public RPC disables largest-holder queries with 429; an existing compatible free RPC may be configured server-side. |
| DEX Screener | `/token-pairs/v1/solana/{mint}`. Requires `chainId=solana` and exact requested `baseToken.address`; selects the largest returned reported-liquidity pool. | Anonymous public requests worked. Token-pair reference documents a 300/min limit; the application uses at most six new scans/minute/process. Terms restrict competing products and redistribution; this feature provides bounded derived investigations with source attribution, not a wholesale API mirror. |
| RugCheck | `/v1/tokens/{mint}/report`. Requires exact response `mint`; reads supplied warnings, metadata and token authority fields. | Anonymous single-token reports worked. Swagger distinguishes keyed bulk routes; these are not used. A dependable anonymous numerical quota was not established; six/minute is an application ceiling, not a provider entitlement. |
| GoPlus | `/api/v1/solana/token_security?contract_addresses={mint}`. Requires success code 1 and exact mint-keyed result. Reads supplied authority flags, metadata and holder sample. | Official beta endpoint documents optional/available Bearer authentication and 401/403 errors. Anonymous requests worked for some tokens; others lacked results and remained invalid/unknown. No guaranteed quota or complete coverage is assumed. |
| GeckoTerminal | `/api/v2/networks/solana/tokens/{mint}/pools?page=1`, used if DEX Screener has no usable base-token pool. Requires relationship `base_token.data.id=solana_{mint}`. | Anonymous access worked. Official API page currently describes a 10/min public tier. No paid CoinGecko plan is required; the scanner's six-new-scans/minute/process ceiling is below this nominal tier for a single process. |
| Raydium | `/pools/info/mint` with `mint1`, pool type all, liquidity sort and ten results. Requires `success=true` and exact mintA/mintB match. | Anonymous v3 API worked. This fallback reports bound pool existence only; no USD price is inferred from a native pair ratio. Numerical quota/SLA was not established. |
| Pump.fun / PumpSwap | Account data through Solana RPC, using official published program IDs, account discriminators and stable layout prefixes. | No undocumented Pump frontend API, scraping, account, trading API or subscription is used. RPC limits apply. |
| NovaGaia community | Bounded exact-address `threat_reports` ID lookup, then matching public-status `blacklist_cases`, projected only after four publication approvals. | Reuses existing Supabase server configuration; optional and independently timed out after three seconds. No new database/storage service. |

DEX discovery in the optional live-test script additionally uses latest token profiles and search solely to obtain test candidates. Candidate labels are not token identity or launch verification.

## Freshness, fallbacks and failure behavior

Each report preserves retrieval time and source availability. Most provider responses do not expose trustworthy current observation timestamps. `detectedAt`, token discovery time, pair creation time and an HTTP cache date are not substituted for evidence age. Source observation time remains null when unavailable. If a timestamped observation is supplied to collection, invalid/future (>30 seconds) or older-than-five-minute evidence is excluded; deterministic tests cover this. There is no claim that timestamp-free market data is fresh.

RPC supply/holder evidence must have slots within 150 of one another. Largest account balances use integer arithmetic; impossible sampled totals are discarded. GoPlus percentages are not combined with a different source's supply. Wrapped SOL's zero mint-supply semantics do not produce a fabricated holder denominator.

Market fallback order: DEX Screener → GeckoTerminal → Raydium existence-only. Security providers complement RPC; their scores/claims do not replace independent RPC checks or human review. No provider failure automatically clears a warning. No immediate automatic retries; unknown/error results share the short cache lifetime.

## Official references

- [Solana RPC](https://solana.com/developers/docs/rpc), [public clusters](https://solana.com/developers/docs/references/clusters), [largest token accounts](https://solana.com/developers/docs/rpc/http/gettokenlargestaccounts).
- [DEX Screener reference](https://docs.dexscreener.com/api/reference), [API terms](https://docs.dexscreener.com/api/api-terms-and-conditions).
- [RugCheck Swagger](https://api.rugcheck.xyz/swagger/index.html), [machine-readable schema](https://api.rugcheck.xyz/swagger/doc.json).
- [GoPlus Solana beta reference](https://docs.gopluslabs.io/reference/solanatokensecurityusingget), [free API overview](https://docs.gopluslabs.io/reference/api-overview).
- [GeckoTerminal public API](https://www.geckoterminal.com/dex-api).
- [Raydium v3 Swagger](https://api-v3.raydium.io/docs/). Some explanatory Raydium documentation URLs were inaccessible during research; the working public endpoint and schema were probed directly.
- [Official Pump public docs](https://github.com/pump-fun/pump-public-docs), [Pump IDL](https://raw.githubusercontent.com/pump-fun/pump-public-docs/main/idl/pump.json), [PumpSwap IDL](https://raw.githubusercontent.com/pump-fun/pump-public-docs/main/idl/pump_amm.json).

Do not interpret a successful unauthenticated probe as an unlimited access license, a legal opinion, or a reliability guarantee. Recheck terms before public deployment; do not activate paid services to resolve outages automatically.
