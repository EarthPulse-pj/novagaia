import { object, number } from "./providers";
import type { AuditMetric, AuditReference } from "./types";

const percent=(v:unknown)=>{const n=number(v);return n!==null&&n>=0&&n<=100?n:null;};
export function reportedAudits(mint:string,pair:string|null,info:unknown,retrievedAt:string|null,now=Date.now()):AuditReference[]{
  const token=object(object(info).data),attributes=object(token.attributes),bound=token.id===`solana_${mint}`&&attributes.address===mint;
  const holders=object(attributes.holders),stamp=typeof holders.last_updated==="string"?Date.parse(holders.last_updated):NaN;
  const updatedAt=Number.isFinite(stamp)?new Date(stamp).toISOString():null;
  const stale=Number.isFinite(stamp)&&(now-stamp>300000||stamp>now+30000);
  const empty={devPercent:null,topTenPercent:null,bundlerPercent:null,sniperPercent:null,updatedAt:null,retrievedAt:null};
  return [
    {provider:"Pump.fun / PumpSwap",url:`https://pump.fun/coin/${mint}`,status:"reference-only",...empty,note:"Open the original audit. No permitted public audit-percentage feed was established; no values copied or assumed."},
    {provider:"DEX Screener",url:`https://dexscreener.com/solana/${pair??mint}`,status:"reference-only",...empty,note:"Market API connected. These four audit percentages are not in its documented public API; open the page to compare."},
    {provider:"GeckoTerminal",url:`https://www.geckoterminal.com/solana/tokens/${mint}`,status:!bound?"unavailable":stale?"stale":"reported",...empty,
      retrievedAt,updatedAt:bound?updatedAt:null,devPercent:bound?percent(attributes.developer_holding_percentage):null,
      topTenPercent:bound?percent(object(holders.distribution_percentage).top_10):null,
      note:!bound?"No mint-bound public audit response available.":"Original reported percentages. Top 10 may include pools, custody and treasury wallets. Bundler/sniper percentages are not supplied. Observation time applies to holder data; dev observation time is unknown."},
  ];
}
export function referencedTopTen(references:AuditReference[],now=Date.now()):AuditMetric {
  const r=references.find(s=>s.provider==="GeckoTerminal");
  const time=r?.updatedAt?Date.parse(r.updatedAt):NaN;
  if(!r||r.status!=="reported"||r.topTenPercent===null||!Number.isFinite(time)||now-time>300000||time>now+30000) return {value:null,state:"unknown",sources:["gecko-info"],detail:"Fresh Top 10 evidence is unavailable. Older source values are shown separately with timestamps."};
  return {value:r.topTenPercent,state:"observed",sources:["gecko-info"],detail:`GeckoTerminal reports ${r.topTenPercent}% in its Top 10 distribution, updated ${r.updatedAt}. Its coverage includes all wallet types; this is not Pump's exclusion-adjusted figure or proof of distinct people.`};
}
