import type { Check, Market, ScanReport } from "./types";

// Preserve V1.0 category ceilings. Automated findings are a separate, partial assessment.
export const categories: Record<string, number> = {
  "Contract & Token Controls": 20, "Holder Distribution": 15, "Liquidity & Exit Risk": 15,
  "Team & Transparency": 10, "Website & Infrastructure": 10, "Marketing & Promotion": 10,
  "Community Behavior": 10, "On-Chain Behavior": 10,
};
export function score(checks: Check[], market: Market | null, verifiedMint: boolean): ScanReport["scores"] {
  let risk = 0;
  for (const [category, max] of Object.entries(categories)) {
    risk += Math.min(max, checks.filter(c => c.module === category && (c.state === "warning" || c.state === "conflict"))
      .reduce((sum, c) => sum + c.points, 0));
  }
  const critical = checks.some(c => c.critical && (c.state === "warning" || c.state === "conflict"));
  if (critical) risk = Math.max(60, risk);
  risk = Math.min(100, risk);
  const coverage = Math.round(checks.filter(c => c.state === "observed" || c.state === "warning").length / checks.length * 100);
  const conflict = checks.some(c => c.state === "conflict");
  const confidence = !verifiedMint || coverage < 25 ? "Insufficient" : conflict || coverage < 50 ? "Low" : coverage < 80 ? "Moderate" : "High";
  const band = risk < 20 ? "Low Concern" : risk < 40 ? "Watch" : risk < 60 ? "High Risk" : risk < 80 ? "Critical Risk" : "Severe Risk";
  // Each term requires a real numeric measurement. Missing market data produces no score.
  let potential: number | null = null;
  if (market && market.priceUsd !== null && market.priceUsd > 0 && market.liquidityUsd !== null && market.volume24h !== null) {
    potential = (market.liquidityUsd >= 100000 ? 30 : market.liquidityUsd >= 10000 ? 15 : 0)
      + (market.volume24h >= 100000 ? 20 : market.volume24h >= 10000 ? 10 : 0)
      + ((market.changes.h1 ?? -Infinity) > 0 ? 15 : 0)
      + ((market.changes.h6 ?? -Infinity) > 0 ? 15 : 0)
      + (market.buys24h !== null && market.sells24h !== null && market.buys24h > market.sells24h && market.sells24h > 0 ? 20 : 0);
  }
  return { risk, band, potential, coverage, confidence, critical,
    assessment: !verifiedMint ? "Mint identity unverified. Risk score is only the observed evidence floor; this is not a safety assessment."
      : critical ? "Critical warnings require review regardless of market momentum. This is not a fraud verdict."
      : coverage < 80 || conflict ? "Incomplete or conflicting evidence. A low observed score does not establish safety."
      : "Observed evidence only. No safety or profit guarantee; human review is required for fraud findings." };
}
