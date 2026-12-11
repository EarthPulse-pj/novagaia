// Read-only public network smoke test. Run npm test first to compile the scanner.
// Does not load .env files, trading-bot modules, wallet or portfolio data.
import { mkdir, writeFile } from "node:fs/promises";
import { investigate } from "../.scanner-tests/lib/token-intelligence/scanner.js";
import { Providers } from "../.scanner-tests/lib/token-intelligence/providers.js";

const examples = [
  ["Wrapped SOL", "So11111111111111111111111111111111111111112"],
  ["NVGAI", "7gTRGxdbJdyefr3YU8mnrUJxAqjxQfeZ7UjCiYQoWray"],
  ["NOVAPX1", "5PEyzvHSLGJgHFm8kheKfZRiMpwV2mbkAts8X73ipump"],
  ["USDC (authority capability test, not a fraud allegation)", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"],
  ["Deterministic random address (existence must be checked)", "BDL6cYN8XnMnRS4jPzKPGZsPV4XfHP7MdjJz5bJm8YqM"],
];
const discovery = [];
async function publicJson(url) {
  const response = await fetch(url,{signal:AbortSignal.timeout(8000),redirect:"error"});
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
try {
  const profiles = await publicJson("https://api.dexscreener.com/token-profiles/latest/v1");
  const candidate = profiles.find(p=>p.chainId === "solana" && typeof p.tokenAddress === "string" && p.tokenAddress.endsWith("pump"));
  if (candidate) examples.push(["Recent Pump.fun candidate (origin requires on-chain validation)",candidate.tokenAddress]);
} catch (e) { discovery.push({kind:"recent Pump.fun",error:e.message}); }
for (const [query,label,predicate] of [
  ["PYUSD","PYUSD name-search candidate (brand and program unverified)",p=>p.baseToken?.symbol === "PYUSD"],
  ["Fartcoin","PumpSwap candidate",p=>p.dexId === "pumpswap"],
]) {
  try {
    const response = await publicJson(`https://api.dexscreener.com/latest/dex/search?q=${query}`);
    const selected = response.pairs.filter(p=>p.chainId === "solana" && predicate(p)).sort((a,b)=>(b.liquidity?.usd??0)-(a.liquidity?.usd??0))[0];
    if (selected) examples.push([label,selected.baseToken.address]);
    else discovery.push({kind:label,error:"No matching candidate returned"});
  } catch(e) { discovery.push({kind:label,error:e.message}); }
}
const reports = [];
for (const [label,address] of examples) {
  try {
    const report = await investigate(address,new Providers());
    reports.push({label,report});
    console.log(JSON.stringify({label,address,verifiedMint:report.identity.verifiedMint,scores:report.scores,providers:report.sources.map(s=>`${s.id}:${s.status}`),curve:report.checks.find(c=>c.id==="curve").state,pumpswap:report.checks.find(c=>c.id==="pumpswap").state}));
  } catch(e) { reports.push({label,address,error:e.message});console.log(label,e.message); }
}
await mkdir("docs/evidence",{recursive:true});
await writeFile("docs/evidence/token-intelligence-live.json",JSON.stringify({runAt:new Date().toISOString(),notice:"Genuine read-only smoke observations; warnings are not fraud verdicts. No .env files loaded. Candidate labels are not independently verified origin.",discovery,reports},null,2)+"\n");
const probes = [];
for (const [label,request] of [["Raydium mint lookup",()=>new Providers().ray(examples[1][1])],["GeckoTerminal mint pool lookup",()=>new Providers().gecko(examples[1][1])]]) {
  const value = await request(); probes.push({label,...value});
  console.log(JSON.stringify({probe:label,status:value.source.status,topLevelKeys:value.data ? Object.keys(value.data) : []}));
}
await writeFile("docs/evidence/provider-probes.json",JSON.stringify({runAt:new Date().toISOString(),probes},null,2)+"\n");
