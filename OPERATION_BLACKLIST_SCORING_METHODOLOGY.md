# Operation Blacklist scoring methodology

Version 2.0 automated evidence assessment. Human-reviewed V1.0 assessments remain separate and unchanged.

Current inventory: **33 checks**. Top 10 adds one zero-point observation check; protocol custody and account/owner definitions are explicit. Only fresh source timestamps can support the GeckoTerminal Top 10 check. Raw external audit references, stale figures and chart history add no risk or market points and cannot clear warnings. Old source figures may be displayed as references, never as fresh safety evidence.

## Follow-up audit metrics (11 December 2026)

The current inventory is **32 checks**, replacing the initial 29-check denominator below. Added checks are attributed-wallet holdings, indexed holder count and early-acquisition/sniper candidates; the original creation/bundle checks now use the new collector.

An attributed wallet holding at least 10% of coherent mint supply is a three-point distribution warning when attribution comes from a protocol field/record. Provider-only creator labels can surface measured wallet exposure but add no developer-attribution risk points. The module discloses that protocol/provider attribution does not establish a real-world developer or all related wallets. Holder-count discrepancies are zero-point conflicts that lower confidence; they are not fraud accusations. Bundle/early-acquisition heuristics remain zero-point warnings and do not independently trigger a critical floor.

Creator balances require exact requested mint, owner, approved token program, integer amounts, positive supply, coherent slots (≤150 apart) and a sample total no greater than supply. An explicit empty account result can establish that wallet's zero current balance; failed or missing results cannot. No holder count, current zero balance, creation age or absence of observed candidates establishes a non-rug outcome. The evidence explanation preserves these limits and keeps market momentum independent of security risk.

## Four independent measurements

1. **Observed Risk, 0–100:** a floor supported by observed warnings, with category caps and precautionary critical escalation. It does not estimate the probability of a rug pull.
2. **Market Potential, 0–100 or unknown:** a provisional public activity index. It does not forecast returns, infer organic demand, authorize a trade or reduce risk.
3. **Evidence Coverage, 0–100%:** known investigation checks divided by the fixed current inventory of 29 checks, rounded to the nearest percentage point. `observed` and `warning` count; `unknown` and `conflict` do not.
4. **Evidence Confidence:** Insufficient, Low, Moderate or High, calculated independently of market potential and the risk label.

No evidence is classified as "safe." An observed check is only the limited fact stated in its explanation. Positive observations cannot cancel negative findings. An empty or outage report can have observed risk zero alongside zero coverage and Insufficient confidence; its explicit warning prohibits interpreting this as a safety assessment.

## Preserved human category ceilings

| V1.0 category | Maximum |
| --- | ---: |
| Contract & Token Controls | 20 |
| Holder Distribution | 15 |
| Liquidity & Exit Risk | 15 |
| Team & Transparency | 10 |
| Website & Infrastructure | 10 |
| Marketing & Promotion | 10 |
| Community Behavior | 10 |
| On-Chain Behavior | 10 |
| **Total** | **100** |

The admin V1.0 checklist remains the full human assessment. Its contract indicators carry four points each, distribution/liquidity indicators three each, and the other categories two each. The scanner fills only supported automated indicators; it never writes those results over a saved investigator assessment. Broad category ceilings remain available for future reviewed evidence, so present automated point totals often cover only a small portion of 100.

## Current automated points

| Finding | Category | Points / condition |
| --- | --- | --- |
| Active mint authority | Contract | 4, explicit RPC authority on a verified mint |
| Active freeze authority | Contract | 4, plus critical floor |
| Active sensitive Token-2022 extension | Contract | 4 once for the module, plus critical floor |
| GoPlus supplied mutable/closable/restriction warning | Contract | 4 once; provider freshness remains unverified |
| Largest sampled token-account share ≥50% | Distribution | 3, coherent RPC snapshot only; not insider ownership |
| Selected pool reported liquidity < $10,000 | Liquidity | 3, nonnegative supplied USD depth |
| RugCheck named warnings | None added | 0 to avoid categorizing or double-counting heterogeneous provider claims; `danger` still triggers precautionary floor |
| Volume/liquidity >50× | On-chain heuristic | 0; warning cannot prove manipulation |
| Missing, malformed or unverified fields | Relevant check | 0 observed points; check remains unknown, not passed |
| Metadata, pressure, momentum, creator sample, provider holder sample, public case links | Relevant check | 0 risk points by themselves |

For every category, warning/conflict points are summed and capped at the category maximum. Unknown/observed checks add no warning points. Total is capped at 100.

**Critical floor:** risk is at least 60 when a supported critical warning or authority conflict exists. Current triggers are RPC freeze authority; an active permanent delegate, hook program, non-transferable extension or frozen default state; GoPlus non-transferable/default-frozen flags; RugCheck `danger`; or incompatible supplied authority evidence. Missing hook/delegate state stays unresolved; a disabled hook or initialized default state is not an active critical control.

This is precautionary and may flag legitimate centrally controlled tokens such as USDC. Authority capability is not malicious use; a provider's `danger` label is not an independently proven exploit. Warnings retain their source and explanatory context. The floor is an explicit V2.0 policy extension, not a rewritten V1.0 human verdict.

| Risk range | Automated label |
| --- | --- |
| 0–19 | Low Concern |
| 20–39 | Watch |
| 40–59 | High Risk |
| 60–79 | Critical Risk |
| 80–100 | Severe Risk |

The automated labels never include Confirmed Fraud. Existing human review/publication controls govern any fraud finding.

## Market potential

Requires supplied positive price, nonnegative pool liquidity and nonnegative 24h volume. Otherwise the score is null/Unknown. Data refers to the selected reported base-token pool, not a complete token market.

| Component | Points |
| --- | ---: |
| Liquidity ≥$100k / ≥$10k / lower | 30 / 15 / 0 |
| 24h volume ≥$100k / ≥$10k / lower | 20 / 10 / 0 |
| Supplied 1h change >0 | 15 |
| Supplied 6h change >0 | 15 |
| Supplied 24h buy count > sell count, with sell count >0 | 20 |

Maximum 100. Absent optional change/count components earn no points; explanations keep them unknown. Because source trade timestamps and organic counterparties may be unknown, even a high score is provisional. Reported capitalization/FDV does not affect this score. Liquidity ownership and risk do not improve because activity is high.

## Coverage and confidence limitations

- Unverified mint or coverage below 25% → **Insufficient**.
- Otherwise any conflict, or coverage below 50% → **Low**.
- Otherwise coverage below 80% → **Moderate**.
- Otherwise → **High**.

This is a transparent completeness/conflict rubric, not a statistical confidence interval or independent audit rating. Current free-data gaps ordinarily prevent High coverage/confidence. Provider-reported metadata and sampled activity can count as limited known checks even though attribution/freshness remain unverified; that does not satisfy the separate authenticity, insider, age or custody checks. Source quality and provenance must be read with the label.

Every token uses these exact rules. NVGAI, NOVAPX1 and sponsors have no allowlist or score adjustment. Public allegations and approved historical cases do not automatically add risk points or create fraud verdicts. Local score history must be compared alongside coverage and source availability; a lower score can reflect missing evidence rather than improvement.
