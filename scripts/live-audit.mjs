// Genuine, read-only localhost scanner + community integration smoke test.
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
const base=new URL(process.env.SCANNER_BASE_URL||"http://127.0.0.1:3100");
assert.ok(["127.0.0.1","localhost","[::1]"].includes(base.hostname));
const addresses=["6Q2XpLwrqfBmq4mzyVNnmjej3d7gxCZ3TKfeCUADCgbg","5PEyzvHSLGJgHFm8kheKfZRiMpwV2mbkAts8X73ipump"];
try{
 const r=await fetch("https://api.dexscreener.com/token-profiles/latest/v1",{signal:AbortSignal.timeout(8000),redirect:"error"});
 const data=await r.json();const latest=Array.isArray(data)?data.find(p=>p.chainId==="solana"&&typeof p.tokenAddress==="string"&&p.tokenAddress.endsWith("pump")):null;
 if(latest&&!addresses.includes(latest.tokenAddress))addresses.push(latest.tokenAddress);
}catch{/* Discovery is optional; no origin is inferred from a suffix. */}
const reports=[];
for(const address of addresses){
 const response=await fetch(new URL(`/api/token-intelligence?chain=solana&address=${address}`,base),{signal:AbortSignal.timeout(60000)});
 const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));assert.ok(body.report.audit);assert.ok(body.report.rugExplanation);
 reports.push(body.report);console.log(JSON.stringify({address,identity:body.report.identity.name,createdAt:body.report.audit.createdAt,creationBasis:body.report.audit.creationBasis,devHoldings:body.report.audit.developerHoldings.value,holders:body.report.audit.holderCount.value,bundles:body.report.audit.bundles.state,snipers:body.report.audit.snipers.state,community:body.report.community.status,communityReason:body.report.community.reason,checks:body.report.checks.length}));
}
await mkdir("docs/evidence",{recursive:true});await writeFile("docs/evidence/audit-live.json",JSON.stringify({runAt:new Date().toISOString(),notice:"Genuine public evidence snapshots, not endorsements or guaranteed current safety. No private database records are stored.",reports},null,2)+"\n");
