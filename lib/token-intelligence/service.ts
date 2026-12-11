import { createHash } from "node:crypto";
import { investigate } from "./scanner";
import { Providers } from "./providers";
import { decode58 } from "./solana";
import { communityEvidence } from "./community";
import type { ScanReport } from "./types";

export class BusyError extends Error {}
export class ScanService {
  private cache = new Map<string, { until: number; report: ScanReport }>();
  private pending = new Map<string, Promise<ScanReport>>();
  private clients = new Map<string, { until: number; count: number }>();
  private window = { until: 0, count: 0 };
  constructor(private collect: (address: string) => Promise<ScanReport>, private now = Date.now) {}
  async scan(address: string, client: string): Promise<ScanReport> {
    decode58(address);
    const now = this.now();
    for (const [key, value] of this.clients) if (value.until <= now) this.clients.delete(key);
    if (this.clients.size >= 1000 && !this.clients.has(client)) throw new BusyError("Scanner request limit reached. Try again in a minute.");
    const budget = this.clients.get(client) ?? { until: now+60000, count: 0 };
    if (++budget.count > 30) throw new BusyError("Too many requests. Try again in a minute.");
    this.clients.set(client,budget);
    for (const [key, value] of this.cache) if (value.until <= now) this.cache.delete(key);
    const cached = this.cache.get(address);
    if (cached) return cached.report;
    const pending = this.pending.get(address);
    if (pending) return pending;
    if (this.window.until <= now) this.window = { until: now+60000, count: 0 };
    if (this.pending.size >= 2 || this.window.count >= 6) throw new BusyError("Free public scan capacity reached. Try again in a minute.");
    this.window.count++;
    const work = this.collect(address).then(report => {
      if (this.cache.size >= 64) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(address,{ until: this.now()+120000, report });
      return report;
    }).finally(()=>this.pending.delete(address));
    this.pending.set(address,work);
    return work;
  }
}
export function clientKey(headers: Headers): string {
  // Only trust the hosting platform's overwritten header. All other deployments share a budget by default.
  const ip = process.env.VERCEL ? headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : null;
  return createHash("sha256").update((ip ?? "shared-public-budget").slice(0,128)).digest("hex").slice(0,24);
}
export const scannerService = new ScanService(async address => {
  const providers = new Providers(fetch, process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com");
  const [report, community] = await Promise.all([investigate(address,providers), communityEvidence(address)]);
  report.community = community;
  return report;
});
