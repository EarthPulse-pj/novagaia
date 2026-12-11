import type { Source } from "./types";

export const object = (v: unknown): Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
export const array = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
export const string = (v: unknown): string | null => typeof v === "string" ? v.slice(0, 500) : null;
export const number = (v: unknown): number | null => (typeof v === "number" || typeof v === "string" && v.trim() !== "") && Number.isFinite(Number(v)) ? Number(v) : null;
export const amount = (v: unknown): number | null => { const n = number(v); return n !== null && n >= 0 ? n : null; };
export type ProviderResult = { source: Source; data: unknown };
export type Fetcher = typeof fetch;
const hosts = new Set(["api.mainnet-beta.solana.com", "api.dexscreener.com", "api.rugcheck.xyz", "api.gopluslabs.io", "api.geckoterminal.com", "api-v3.raydium.io"]);
const geckoBudget = { until: 0, count: 0 };

export class Providers {
  private deadline = Date.now() + 45000;
  private active = 0;
  private waiting: (() => void)[] = [];
  constructor(private fetcher: Fetcher = fetch, private rpcUrl = "https://api.mainnet-beta.solana.com") {
    const u = new URL(rpcUrl);
    if (u.protocol !== "https:" || u.username || u.password) throw new Error("RPC configuration must use HTTPS");
  }
  async request(id: string, name: string, url: string, body?: unknown): Promise<ProviderResult> {
    // URLs originate only in this module / server configuration, never from token metadata or visitors.
    if (!hosts.has(new URL(url).hostname) && url !== this.rpcUrl) throw new Error("Provider host not permitted");
    if (this.active >= 3) await new Promise<void>(resolve => this.waiting.push(resolve));
    this.active++;
    const source: Source = { id, name, url: url === this.rpcUrl ? "https://solana.com/developers/docs/rpc" : url,
      status: "ok", retrievedAt: new Date().toISOString(), sourceTime: null, detail: "Retrieved now; underlying observation time not supplied." };
    try {
      const remaining = this.deadline - Date.now();
      if (remaining <= 0) throw new Error("Scan time budget exhausted");
      if(new URL(url).hostname === "api.geckoterminal.com") {
        if(geckoBudget.until<=Date.now()){geckoBudget.until=Date.now()+60000;geckoBudget.count=0;}
        if(geckoBudget.count>=8){source.status="rate-limited";source.detail="Local free-provider request budget reached. Try again later.";return {source,data:null};}
        geckoBudget.count++;
      }
      const response = await this.fetcher(url, {
        method: body ? "POST" : "GET", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(Math.min(5500,remaining)),
        headers: { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) {
        source.status = response.status === 429 ? "rate-limited" : "unavailable";
        source.detail = `HTTP ${response.status}; no successful check inferred.`;
        return { source, data: null };
      }
      if (Number(response.headers.get("content-length")) > 1_500_000) throw new Error("Response too large");
      const reader = response.body?.getReader(); if (!reader) throw new Error("Empty response");
      const chunks: Uint8Array[] = []; let size = 0;
      try {
        while (true) {
          const { value, done } = await reader.read(); if (done) break;
          size += value.length;
          if (size > 1_500_000) { await reader.cancel(); throw new Error("Response too large"); }
          chunks.push(value);
        }
      } finally { reader.releaseLock(); }
      const data: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      return { source, data };
    } catch {
      source.status = "unavailable"; source.detail = "Timeout, network failure, redirect, oversized or malformed response; evidence unavailable.";
      return { source, data: null };
    } finally { this.active--; this.waiting.shift()?.(); }
  }
  async rpc(id: string, method: string, params: unknown[]): Promise<ProviderResult> {
    const result = await this.request(id, `Solana RPC · ${method}`, this.rpcUrl, { jsonrpc: "2.0", id, method, params });
    const envelope = object(result.data);
    if (envelope.error || !Object.hasOwn(envelope, "result")) {
      if (result.source.status === "ok") { result.source.status = "invalid"; result.source.detail = "RPC error or invalid envelope; evidence unavailable."; }
      result.data = null;
    } else result.data = envelope.result;
    return result;
  }
  dex(mint: string) { return this.request("dex", "DEX Screener", `https://api.dexscreener.com/token-pairs/v1/solana/${mint}`); }
  rug(mint: string) { return this.request("rug", "RugCheck", `https://api.rugcheck.xyz/v1/tokens/${mint}/report`); }
  go(mint: string) { return this.request("go", "GoPlus Security (beta)", `https://api.gopluslabs.io/api/v1/solana/token_security?contract_addresses=${mint}`); }
  gecko(mint: string) { return this.request("gecko", "GeckoTerminal", `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools?page=1`); }
  info(mint: string) { return this.request("gecko-info","GeckoTerminal reported audit",`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/info`); }
  history(mint: string,pool: string) { return this.request("history","GeckoTerminal price history",`https://api.geckoterminal.com/api/v2/networks/solana/pools/${pool}/ohlcv/hour?aggregate=1&limit=168&currency=usd&token=${mint}&include_empty_intervals=false`); }
  ray(mint: string) { return this.request("ray", "Raydium", `https://api-v3.raydium.io/pools/info/mint?mint1=${mint}&poolType=all&poolSortField=liquidity&sortType=desc&pageSize=10&page=1`); }
}
