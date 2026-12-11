export type EvidenceState = "observed" | "warning" | "unknown" | "conflict";
export type Check = {
  id: string; module: string; title: string; state: EvidenceState;
  detail: string; sources: string[]; points: number; critical?: boolean;
};
export type Source = {
  id: string; name: string; url: string; status: "ok" | "unavailable" | "rate-limited" | "invalid";
  retrievedAt: string; sourceTime: string | null; detail: string;
};
export type Market = {
  provider: string; pair: string; dex: string; priceUsd: number | null;
  liquidityUsd: number | null; volume24h: number | null; marketCap: number | null;
  fdv: number | null; changes: Record<string, number | null>;
  buys24h: number | null; sells24h: number | null; pairCreatedAt: string | null;
};
export type AuditMetric = {
  value: number | null; state: EvidenceState; detail: string; sources: string[];
};
export type TokenAudit = {
  createdAt: string | null; creationBasis: "protocol-record" | "mint-initialization" | "unknown";
  creationSignature: string | null; creationSlot: number | null;
  creator: string | null; creatorBasis: "launch-record" | "protocol-field" | "provider-label" | "unknown";
  developerHoldings: AuditMetric; holderCount: AuditMetric;
  topTenHolders: AuditMetric;
  bundles: AuditMetric; snipers: AuditMetric;
  activity: { sampledTransactions: number; earlyWindowSlots: number; multiWalletTransactions: number; earlyBuyerWallets: number; detail: string };
};
export type RugExplanation = { headline: string; warnings: string[]; mitigating: string[]; gaps: string[]; conclusion: string };
export type PriceCandle = { time: number; open: number; high: number; low: number; close: number; volume: number };
export type PriceHistory = { status: "available" | "unavailable"; pool: string | null; intervalSeconds: 3600; retrievedAt: string; candles: PriceCandle[]; detail: string };
export type AuditReference = {
  provider: string; url: string; status: "reported" | "stale" | "reference-only" | "unavailable";
  retrievedAt: string | null; updatedAt: string | null;
  devPercent: number | null; topTenPercent: number | null; bundlerPercent: number | null; sniperPercent: number | null; note: string;
};
export type ScanReport = {
  version: "2.0"; chain: "solana"; address: string; scannedAt: string; expiresAt: string;
  identity: { name: string | null; symbol: string | null; program: string | null; verifiedMint: boolean };
  market: Market | null; checks: Check[]; sources: Source[];
  audit: TokenAudit; rugExplanation: RugExplanation;
  history: PriceHistory;
  auditReferences: AuditReference[];
  scores: { risk: number; band: string; potential: number | null; coverage: number;
    confidence: "High" | "Moderate" | "Low" | "Insufficient"; critical: boolean; assessment: string };
  community: { status: "available" | "unavailable"; checkedAt?: string; reason?: "configuration" | "timeout" | "database" | null; cases: { caseNumber: string; projectName: string; status: string }[] };
};
