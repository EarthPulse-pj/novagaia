import test from "node:test";
import assert from "node:assert/strict";
import { decode58, encode58, curveAddress, readCurve, readPool, TOKEN_PROGRAM, TOKEN_2022, PUMP, PUMPSWAP } from "../.scanner-tests/lib/token-intelligence/solana.js";
import { investigate, dexMarkets } from "../.scanner-tests/lib/token-intelligence/scanner.js";
import { Providers } from "../.scanner-tests/lib/token-intelligence/providers.js";
import { score } from "../.scanner-tests/lib/token-intelligence/scoring.js";
import { ScanService, BusyError } from "../.scanner-tests/lib/token-intelligence/service.js";
import { holderCount, walletHoldings, initializedMint, verifiedTransaction, acquisitionOwners, collectAudit } from "../.scanner-tests/lib/token-intelligence/audit.js";
import { lookupCommunity } from "../.scanner-tests/lib/token-intelligence/community.js";
import { parsePriceHistory, candleSegments } from "../.scanner-tests/lib/token-intelligence/history.js";
import { reportedAudits, referencedTopTen } from "../.scanner-tests/lib/token-intelligence/references.js";

const SOL = "So11111111111111111111111111111111111111112";
const NVGAI = "7gTRGxdbJdyefr3YU8mnrUJxAqjxQfeZ7UjCiYQoWray";
const NOVAPX1 = "5PEyzvHSLGJgHFm8kheKfZRiMpwV2mbkAts8X73ipump";
const mintData = (overrides={}) => ({ context: { slot: 1000 }, value: { owner: TOKEN_PROGRAM, data: { parsed: { type: "mint", info: { isInitialized: true, supply: "10000000000000000000", mintAuthority: null, freezeAuthority: null, ...overrides } } } } });
function result(id,data,status="ok") {
  return { source: { id,name:id,url:"https://example.com",status,retrievedAt:new Date().toISOString(),sourceTime:null,detail:"test fixture" },data };
}
function mock(options={}) {
  return {
    async rpc(id) {
      if (options.outage) return result(id,null,"unavailable");
      const data = id === "mint" ? options.mint ?? mintData() : id === "curve" ? options.curve ?? {context:{slot:1000},value:null}
        : id === "holders" ? options.holders ?? null : id === "pool" ? options.pool ?? null : id === "creator" ? options.creator ?? [] : null;
      return result(id,data);
    },
    async dex() { const r = result("dex",options.dex ?? [],options.outage ? "unavailable" : "ok"); if(options.stale) r.source.sourceTime="2020-01-01T00:00:00Z"; return r; },
    async rug() { return result("rug",options.rug ?? null,options.outage ? "unavailable" : "ok"); },
    async go() { return result("go",options.go ?? null,options.outage ? "unavailable" : "ok"); },
    async gecko() { return result("gecko",options.gecko ?? null,options.outage ? "unavailable" : "ok"); },
    async ray() { return result("ray",options.ray ?? null,options.outage ? "unavailable" : "ok"); },
    async history() { return result("history",options.history ?? null,options.outage ? "unavailable" : "ok"); },
    async info() { return result("gecko-info",options.info ?? null,options.outage ? "unavailable" : "ok"); },
  };
}
function pair(address=SOL, extra={}) { return {chainId:"solana",pairAddress:NVGAI,dexId:"raydium",baseToken:{address,name:"Fixture",symbol:"TEST"},priceUsd:"1",liquidity:{usd:120000},volume:{h24:200000},priceChange:{h1:5,h6:10},txns:{h24:{buys:200,sells:100}},...extra}; }
const check = (r,id) => r.checks.find(c=>c.id===id);
function curveData(complete=false) {
  const bytes=Buffer.alloc(206); Buffer.from([23,183,248,55,96,216,172,96]).copy(bytes);bytes.writeBigUInt64LE(100n,24);bytes.writeBigUInt64LE(200n,32);bytes.writeBigUInt64LE(1000n,40);bytes[48]=complete?1:0;decode58(NVGAI).copy(bytes,49);
  return {owner:PUMP,data:[bytes.toString("base64"),"base64"]};
}
function poolData(mint=SOL) {
  const bytes=Buffer.alloc(300);Buffer.from([241,154,109,4,17,177,109,188]).copy(bytes);decode58(mint).copy(bytes,43);decode58(NVGAI).copy(bytes,75);decode58(NOVAPX1).copy(bytes,211);
  return {owner:PUMPSWAP,data:[bytes.toString("base64"),"base64"]};
}

for (const address of [SOL,NVGAI,NOVAPX1,"11111111111111111111111111111111"]) test(`base58 roundtrip ${address}`,()=>assert.equal(encode58(decode58(address)),address));
for (const invalid of ["", "hello", "0".repeat(44),"1".repeat(44), "<script>alert(1)</script>","https://localhost/x", " "+SOL]) test(`reject invalid address ${invalid.slice(0,20)}`,()=>assert.throws(()=>decode58(invalid)));
test("curve PDA is deterministic and mint-specific",()=>{assert.equal(curveAddress(SOL),curveAddress(SOL));assert.notEqual(curveAddress(SOL),curveAddress(NOVAPX1));assert.equal(decode58(curveAddress(SOL)).length,32);});
test("curve account requires program ownership and discriminator",()=>{assert.equal(readCurve(curveData()).complete,false);assert.equal(readCurve({...curveData(),owner:TOKEN_PROGRAM}),null);const a=curveData();a.data[0]=Buffer.alloc(206).toString("base64");assert.equal(readCurve(a),null);});
test("pool account requires program and mint binding",()=>{assert.equal(readPool(poolData(),SOL).base,SOL);assert.equal(readPool(poolData(),NOVAPX1),null);assert.equal(readPool({...poolData(),owner:PUMP},SOL),null);});
test("initialized standard SPL mint / revoked authorities",async()=>{const r=await investigate(SOL,mock());assert.equal(r.identity.verifiedMint,true);assert.equal(check(r,"mintAuthority").state,"observed");assert.equal(r.scores.risk,0);assert.match(r.scores.assessment,/Incomplete/);});
test("unknown authority fields never pass",async()=>{const m=mintData();delete m.value.data.parsed.info.mintAuthority;const r=await investigate(SOL,mock({mint:m}));assert.equal(check(r,"mintAuthority").state,"unknown");});
test("active freeze control enforces critical floor despite maximum momentum",async()=>{const r=await investigate(SOL,mock({mint:mintData({freezeAuthority:NVGAI,mintAuthority:NVGAI}),dex:[pair()]}));assert.equal(r.scores.potential,100);assert.ok(r.scores.risk>=60);assert.equal(r.scores.critical,true);assert.equal(check(r,"mintAuthority").points,4);});
test("Token-2022 unknown extensions never count as safe",async()=>{const m=mintData();m.value.owner=TOKEN_2022;const r=await investigate(SOL,mock({mint:m}));assert.equal(check(r,"extensions").state,"unknown");});
test("Token-2022 permanent delegate is critical",async()=>{const m=mintData({extensions:[{extension:"permanentDelegate",state:{delegate:NVGAI}}]});m.value.owner=TOKEN_2022;const r=await investigate(SOL,mock({mint:m}));assert.equal(check(r,"extensions").state,"warning");assert.ok(r.scores.risk>=60);});
test("disabled hooks and initialized default state are not active critical controls",async()=>{const m=mintData({extensions:[{extension:"transferHook",state:{programId:null}},{extension:"defaultAccountState",state:{state:"initialized"}}]});m.value.owner=TOKEN_2022;const r=await investigate(SOL,mock({mint:m}));assert.equal(check(r,"extensions").state,"unknown");assert.equal(r.scores.critical,false);});
test("nonexistent account is unknown rather than safe",async()=>{const r=await investigate(SOL,mock({mint:{context:{slot:1000},value:null}}));assert.equal(r.identity.verifiedMint,false);assert.equal(r.scores.confidence,"Insufficient");assert.match(check(r,"identity").detail,/No account/);});
test("wallet or token account cannot masquerade as mint",async()=>{const m=mintData();m.value.data.parsed.type="account";const r=await investigate(SOL,mock({mint:m}));assert.equal(r.identity.verifiedMint,false);});
test("missing RPC context prevents mint verification",async()=>{const m=mintData();delete m.context;const r=await investigate(SOL,mock({mint:m}));assert.equal(r.identity.verifiedMint,false);});
test("all-provider outage remains insufficient with no market score",async()=>{const r=await investigate(SOL,mock({outage:true}));assert.equal(r.scores.coverage,0);assert.equal(r.scores.confidence,"Insufficient");assert.equal(r.scores.potential,null);assert.ok(r.checks.every(c=>c.state==="unknown"));});
test("mint-mismatched RugCheck results rejected",async()=>{const r=await investigate(SOL,mock({rug:{mint:NVGAI,risks:[{name:"Wrong token"}],tokenMeta:{name:"Fake"}}}));assert.equal(check(r,"rugcheck").state,"unknown");assert.equal(r.identity.name,null);assert.equal(r.sources.find(s=>s.id==="rug").status,"invalid");});
test("GoPlus binds exact mint and response code",async()=>{const r=await investigate(SOL,mock({go:{code:1,result:{[NVGAI]:{non_transferable:"1"}}}}));assert.equal(check(r,"goplus").state,"unknown");});
test("conflicting authority providers cannot clear RPC warnings",async()=>{const r=await investigate(SOL,mock({mint:mintData({freezeAuthority:NVGAI}),rug:{mint:SOL,token:{mintAuthority:null,freezeAuthority:null}},go:{code:1,result:{[SOL]:{freezable:{status:"0"}}}}}));assert.equal(check(r,"authority-agreement").state,"conflict");assert.equal(check(r,"freezeAuthority").state,"warning");assert.ok(r.scores.risk>=60);});
test("DEX pairs must match chain and base mint",()=>{assert.equal(dexMarkets([pair(NVGAI),pair(SOL,{chainId:"ethereum"})],SOL).length,0);});
test("largest-liquidity base-token pool selected",async()=>{const r=await investigate(SOL,mock({dex:[pair(SOL,{liquidity:{usd:2}}),pair(SOL,{liquidity:{usd:20000},pairAddress:NOVAPX1})]}));assert.equal(r.market.pair,NOVAPX1);});
test("stale timestamped evidence excluded",async()=>{const r=await investigate(SOL,mock({dex:[pair()],stale:true}));assert.equal(r.market,null);assert.equal(r.sources.find(s=>s.id==="dex").status,"invalid");});
test("GeckoTerminal fallback is bound to base mint",async()=>{const r=await investigate(SOL,mock({gecko:{data:[{attributes:{address:NVGAI,base_token_price_usd:"1",reserve_in_usd:"20000",volume_usd:{h24:"10000"}},relationships:{base_token:{data:{id:`solana_${SOL}`}},dex:{data:{id:"raydium"}}}}]}}));assert.equal(r.market.provider,"gecko");});
test("Raydium fallback reports existence without inventing price",async()=>{const r=await investigate(SOL,mock({ray:{success:true,data:{data:[{mintA:{address:SOL},mintB:{address:NVGAI}}]}}}));assert.equal(r.market,null);assert.match(check(r,"market").detail,/Raydium reports/);assert.equal(r.scores.potential,null);});
test("verified Pump.fun curve uses real reserve units and no fake graduation",async()=>{const r=await investigate(NOVAPX1,mock({curve:{context:{slot:1000},value:curveData()}}));assert.equal(check(r,"curve").state,"observed");assert.match(check(r,"curve").detail,/active/);assert.equal(check(r,"pumpswap").state,"unknown");assert.equal(r.market,null);});
test("completed curve alone does not establish PumpSwap migration",async()=>{const r=await investigate(NOVAPX1,mock({curve:{context:{slot:1000},value:curveData(true)}}));assert.match(check(r,"curve").detail,/does not prove/);assert.equal(check(r,"pumpswap").state,"unknown");});
test("PumpSwap pool confirmed by program/discriminator/mint",async()=>{const r=await investigate(SOL,mock({dex:[pair(SOL,{dexId:"pumpswap"})],pool:{context:{slot:1000},value:poolData()}}));assert.equal(check(r,"pumpswap").state,"observed");assert.match(check(r,"pumpswap").detail,/not established/);});
test("holder raw integers remain precise and pools are not called insiders",async()=>{const r=await investigate(SOL,mock({holders:{context:{slot:1000},value:[{amount:"6000000000000000000"}]}}));assert.match(check(r,"concentration").detail,/60%/);assert.equal(check(r,"concentration").points,3);assert.equal(check(r,"insiders").state,"unknown");});
test("incoherent holder slots remain unknown",async()=>{const r=await investigate(SOL,mock({holders:{context:{slot:2000},value:[{amount:"6000000000000000000"}]}}));assert.equal(check(r,"concentration").state,"unknown");});
test("volume anomaly never proves wash trading",async()=>{const r=await investigate(SOL,mock({dex:[pair(SOL,{volume:{h24:10000000},liquidity:{usd:1000}})]}));assert.equal(check(r,"manipulation").state,"warning");assert.equal(check(r,"wash").state,"unknown");assert.equal(check(r,"manipulation").points,0);});
test("identical evidence produces identical standards for own tokens",async()=>{const a=await investigate(NVGAI,mock());const b=await investigate(NOVAPX1,mock());assert.deepEqual(a.scores,b.scores);});
test("omitted RugCheck risks array remains unknown",async()=>{const r=await investigate(SOL,mock({rug:{mint:SOL}}));assert.equal(check(r,"rugcheck").state,"unknown");});
test("reports without comparable authorities do not establish agreement",async()=>{const r=await investigate(SOL,mock({rug:{mint:SOL},go:{code:1,result:{[SOL]:{metadata:{name:"fixture"}}}}}));assert.equal(check(r,"authority-agreement").state,"unknown");});
test("provider danger warning enforces precautionary floor without becoming fraud verdict",async()=>{const r=await investigate(SOL,mock({rug:{mint:SOL,risks:[{name:"Fixture warning",level:"danger"}]},dex:[pair()]}));assert.ok(r.scores.risk>=60);assert.equal(check(r,"rugcheck").points,0);assert.equal(r.scores.potential,100);assert.match(check(r,"rugcheck").detail,/not confirmed fraud/);});
test("malformed negative market quantities become unknown",async()=>{const r=await investigate(SOL,mock({dex:[pair(SOL,{liquidity:{usd:-1},volume:{h24:-10}})]}));assert.equal(r.market.liquidityUsd,null);assert.equal(r.market.volume24h,null);assert.equal(r.scores.potential,null);assert.equal(check(r,"depth").state,"unknown");});
test("category ceilings and Severe Risk label never become fraud verdict",()=>{const checks=Object.entries({"Contract & Token Controls":20,"Holder Distribution":15,"Liquidity & Exit Risk":15,"Team & Transparency":10,"Website & Infrastructure":10,"Marketing & Promotion":10,"Community Behavior":10,"On-Chain Behavior":10}).map(([module])=>({id:module,module,title:module,state:"warning",detail:"fixture",sources:[],points:100}));const s=score(checks,null,true);assert.equal(s.risk,100);assert.equal(s.band,"Severe Risk");assert.doesNotMatch(s.band,/fraud/i);});
test("provider 429 retained without retry storm",async()=>{let calls=0;const p=new Providers(async()=>{calls++;return new Response("",{status:429});});const r=await p.dex(SOL);assert.equal(r.source.status,"rate-limited");assert.equal(r.data,null);assert.equal(calls,1);});
test("malformed JSON and RPC errors become unavailable",async()=>{const p=new Providers(async()=>new Response("not json"));assert.equal((await p.dex(SOL)).source.status,"unavailable");const q=new Providers(async()=>Response.json({jsonrpc:"2.0",error:{code:-1}}));assert.equal((await q.rpc("x","getAccountInfo",[])).source.status,"invalid");});
test("provider concurrency bounded to three",async()=>{let active=0,max=0;const p=new Providers(async()=>{active++;max=Math.max(active,max);await new Promise(r=>setTimeout(r,5));active--;return Response.json([]);});await Promise.all(Array.from({length:10},()=>p.dex(SOL)));assert.ok(max<=3);});
test("unapproved URL and insecure RPC configuration rejected",async()=>{const p=new Providers();await assert.rejects(p.request("x","x","https://localhost/secrets"));assert.throws(()=>new Providers(fetch,"http://localhost"));});
test("oversized provider body rejected",async()=>{const p=new Providers(async()=>new Response("[]",{headers:{"content-length":"2000000"}}));assert.equal((await p.dex(SOL)).source.status,"unavailable");});
test("service coalesces duplicate scans, caches and expires",async()=>{let calls=0,now=0;const s=new ScanService(async a=>{calls++;return investigate(a,mock());},()=>now);const [a,b]=await Promise.all([s.scan(SOL,"a"),s.scan(SOL,"b")]);assert.equal(calls,1);assert.equal(a,b);await s.scan(SOL,"a");assert.equal(calls,1);now=130000;await s.scan(SOL,"a");assert.equal(calls,2);});
test("service limits active distinct scans and per-client requests",async()=>{let finish;const deferred=new Promise(r=>finish=r);const s=new ScanService(()=>deferred);const a=s.scan(SOL,"a"),b=s.scan(NVGAI,"b");await assert.rejects(s.scan(NOVAPX1,"c"),BusyError);finish({});await Promise.all([a,b]);for(let i=0;i<29;i++)await s.scan(SOL,"a");await assert.rejects(s.scan(SOL,"a"),BusyError);});
test("service caps uncached work per minute",async()=>{const s=new ScanService(async()=>({}));for(let i=1;i<=6;i++)await s.scan(encode58(Buffer.alloc(32,i)),"a");await assert.rejects(s.scan(encode58(Buffer.alloc(32,7)),"b"),BusyError);});

test("holder census uses supplied positive counts and never a top-holder sample length",()=>{
 assert.equal(holderCount({holder_count:"1234",holders:[{}]},{}).value,1234);
 assert.equal(holderCount({holders:[{},{}]},{}).value,null);
 assert.equal(holderCount({holder_count:"0"},{totalHolders:0}).state,"unknown");
 assert.equal(holderCount({holder_count:"1234"},{totalHolders:1235}).state,"conflict");
});
const tokenAccount = (amount,mint=SOL,owner=NVGAI) => ({account:{owner:TOKEN_PROGRAM,data:{parsed:{type:"account",info:{mint,owner,tokenAmount:{amount}}}}}});
test("creator holdings sum multiple accounts with exact raw units",()=>{
 const m=walletHoldings({context:{slot:1000},value:[tokenAccount("100"),tokenAccount("25")]},SOL,NVGAI,"1000",1000);
 assert.equal(m.value,12.5);assert.equal(m.state,"warning");assert.match(m.detail,/this wallet only/);
});
test("verified empty creator accounts can establish only that wallet's zero current balance",()=>{
 const m=walletHoldings({context:{slot:1000},value:[]},SOL,NVGAI,"1000",1000);
 assert.equal(m.value,0);assert.match(m.detail,/does not prove/);
});
test("missing balances, wrong owner/mint and stale supply slots cannot become zero dev holdings",()=>{
 for(const data of [null,{context:{slot:2000},value:[]},{context:{slot:1000},value:[tokenAccount("100",NOVAPX1)]},{context:{slot:1000},value:[tokenAccount("100",SOL,NOVAPX1)]}]) assert.equal(walletHoldings(data,SOL,NVGAI,"1000",1000).value,null);
});
const launchSignature="2".repeat(88);
function launchTx({mint=SOL,slot=1000,initialize=false,owners=[]}={}){
 return {slot,blockTime:1760000000,transaction:{signatures:[launchSignature],message:{instructions:initialize?[{programId:TOKEN_PROGRAM,parsed:{type:"initializeMint2",info:{mint}}}]:[{programId:PUMP}]}},meta:{err:null,preTokenBalances:[],postTokenBalances:owners.map((owner,i)=>({accountIndex:i,mint,owner,uiTokenAmount:{amount:"10"}}))}};
}
test("mint creation requires actual successful bound initialization, not pair or detected date",()=>{
 assert.equal(initializedMint(launchTx({initialize:true}),SOL),true);
 assert.equal(initializedMint(launchTx({initialize:true,mint:NOVAPX1}),SOL),false);
 assert.equal(verifiedTransaction(launchTx(),"3".repeat(88),1000),null);
 const failed=launchTx();failed.meta.err={error:"fixture"};assert.equal(verifiedTransaction(failed,launchSignature,1000),null);
});
test("current official curve layout yields creation slot and launch creator; legacy layout cannot",()=>{
 const value=curveData(),bytes=Buffer.from(value.data[0],"base64");bytes.writeBigUInt64LE(1000n,166);decode58(NOVAPX1).copy(bytes,174);value.data[0]=bytes.toString("base64");
 assert.equal(readCurve(value).createdSlot,1000);assert.equal(readCurve(value).launchCreator,NOVAPX1);
 value.data[0]=bytes.subarray(0,81).toString("base64");assert.equal(readCurve(value).createdSlot,null);
});
const auditInput={address:SOL,mintVerified:true,mintSlot:1000,supply:"1000",creator:null,creatorBasis:"unknown",protocolCreatedSlot:null,curveAddress:curveAddress(SOL),poolAddress:null,go:{},rug:{}};
test("collect audit proves creation with a bound initialization transaction",async()=>{
 const providers={async rpc(id){return result(id,id==="launch-history"?[{signature:launchSignature,slot:1000,err:null}]:id==="launch-tx-0"?launchTx({initialize:true}):null);}};
 const audit=await collectAudit(auditInput,providers,r=>r.data);
 assert.equal(audit.creationBasis,"mint-initialization");assert.equal(audit.createdAt,new Date(1760000000000).toISOString());assert.equal(audit.creationSignature,launchSignature);
});
test("protocol creation-slot block time is distinct from provider detected time",async()=>{
 const providers={async rpc(id){return result(id,id==="creation-time"?1760000000:[]);}};
 const audit=await collectAudit({...auditInput,protocolCreatedSlot:990,rug:{detectedAt:"2020-01-01"}},providers,r=>r.data);
 assert.equal(audit.creationBasis,"protocol-record");assert.equal(audit.creationSlot,990);assert.equal(audit.createdAt,new Date(1760000000000).toISOString());
});
test("missing launch history retains unknown bundle/sniper metrics rather than false zero",async()=>{
 const providers={async rpc(id){return result(id,null,"unavailable");}};
 const audit=await collectAudit(auditInput,providers,r=>r.data);
 assert.equal(audit.createdAt,null);assert.equal(audit.snipers.value,null);assert.equal(audit.bundles.value,null);
});
test("early acquisitions exclude attributed creator/protocol wallets and remain heuristics",async()=>{
 assert.deepEqual(acquisitionOwners(launchTx({owners:[NVGAI,NOVAPX1]}),SOL,[NVGAI]),[NOVAPX1]);
 const providers={async rpc(id){return result(id,id==="launch-history"?[{signature:launchSignature,slot:1000,err:null}]:id==="creation-time"?1760000000:id==="launch-tx-0"?launchTx({owners:[NVGAI,NOVAPX1]}):null);}};
 const audit=await collectAudit({...auditInput,protocolCreatedSlot:1000},providers,r=>r.data);
 assert.equal(audit.snipers.value,2);assert.equal(audit.bundles.value,1);assert.match(audit.bundles.detail,/not proof of a Jito bundle/);assert.match(audit.snipers.detail,/not proven sniper bots/);
});
test("rug explanation states evidence limits even with low observed risk",async()=>{
 const r=await investigate(SOL,mock());assert.match(r.rugExplanation.conclusion,/rug pull remains possible/i);assert.ok(r.rugExplanation.gaps.length>0);assert.ok(r.rugExplanation.mitigating.some(s=>s.includes("revoked")));
});
const publication={caseReview:true,evidenceReviewed:true,riskAssessmentReviewed:true,publicDisclosureReady:true};
test("community lookup emits only approved public projection and matches exact mint",async()=>{
 let requested=null;
 const store={async reportIds(mint){requested=mint;return {data:[{id:"private-report-id"}],error:null};},async publicCases(ids){assert.deepEqual(ids,["private-report-id"]);return {data:[
  {case_number:7,subject:"Public case",status:"published",publication_checklist:publication,contact:"private@example.com",evidence:"private notes"},
  {case_number:8,subject:"Unreviewed",status:"published",publication_checklist:{...publication,evidenceReviewed:false}},
  {case_number:9,subject:"Private",status:"open",publication_checklist:publication}],error:null};}};
 const r=await lookupCommunity(NVGAI,store);assert.equal(requested,NVGAI);assert.equal(r.status,"available");assert.deepEqual(r.cases,[{caseNumber:"NG-BL-0007",projectName:"Public case",status:"published"}]);assert.doesNotMatch(JSON.stringify(r),/private@example|private notes|private-report-id/);
});
test("community provider errors and malformed responses remain unavailable",async()=>{
 for(const response of [{data:null,error:{code:"offline"}},{data:{},error:null}]){const r=await lookupCommunity(SOL,{async reportIds(){return response;},async publicCases(){throw Error("must not run");}});assert.equal(r.status,"unavailable");assert.equal(r.reason,"database");}
});
test("empty community matches are a successful lookup, not a no-risk verdict",async()=>{
 const r=await lookupCommunity(SOL,{async reportIds(){return {data:[],error:null};},async publicCases(){throw Error("must not run");}});assert.equal(r.status,"available");assert.deepEqual(r.cases,[]);
});

const candleNow=1760000000000;
const candlesResponse=(rows,mint=SOL)=>({data:{attributes:{ohlcv_list:rows}},meta:{base:{address:mint}}});
test("price history validates token binding, sorts candles and keeps real closes",()=>{
 const r=parsePriceHistory(candlesResponse([[1759999200,2,3,1,2.5,10],[1759995600,1,2,1,1.5,20]]),SOL,NVGAI,candleNow);
 assert.equal(r.status,"available");assert.equal(r.candles[0].close,1.5);assert.equal(r.candles[1].volume,10);
 assert.equal(parsePriceHistory(candlesResponse([[1759999200,2,3,1,2.5,10]],NVGAI),SOL,NVGAI,candleNow).status,"unavailable");
});
test("history rejects future, stale, impossible and negative candles without inventing points",()=>{
 const rows=[[1760002800,1,1,1,1,1],[1700000000,1,1,1,1,1],[1759999200,3,2,1,3,10],[1759995600,1,2,1,1.5,-20]];
 assert.equal(parsePriceHistory(candlesResponse(rows),SOL,NVGAI,candleNow).candles.length,0);
 assert.equal(parsePriceHistory(null,SOL,NVGAI,candleNow).status,"unavailable");
});
test("sparse history renders gaps instead of interpolating missing hours",()=>{
 const r=parsePriceHistory(candlesResponse([[1759999200,2,3,1,2.5,10],[1759981200,1,2,1,1.5,20]]),SOL,NVGAI,candleNow);
 assert.equal(candleSegments(r.candles).length,2);assert.equal(candleSegments([]).length,0);
});
test("history transport uses fixed public host, USD and requested token address",async()=>{
 let url;const p=new Providers(async u=>{url=String(u);return Response.json(candlesResponse([]));});
 await p.history(SOL,NVGAI);assert.ok(url.startsWith("https://api.geckoterminal.com/"));assert.ok(url.includes(`token=${SOL}`));assert.ok(url.includes("currency=usd"));assert.ok(url.includes("include_empty_intervals=false"));
});
test("free GeckoTerminal calls share a bounded process budget",async()=>{
 let calls=0;const p=new Providers(async()=>{calls++;return Response.json(candlesResponse([]));});let last;
 for(let i=0;i<9;i++)last=await p.history(SOL,NVGAI);
 assert.ok(calls<=8);assert.equal(last.source.status,"rate-limited");assert.match(last.source.detail,/budget/);
});
function sourceAudit(attributes={},mint=SOL){return {data:{id:`solana_${mint}`,attributes:{address:mint,...attributes}}};}
test("source audit values retain their percentages, timestamps and provenance",()=>{
 const time=new Date(candleNow-60000).toISOString();const refs=reportedAudits(SOL,NVGAI,sourceAudit({developer_holding_percentage:"0",holders:{distribution_percentage:{top_10:"12.34"},last_updated:time}}),new Date(candleNow).toISOString(),candleNow);
 assert.equal(refs[2].devPercent,0);assert.equal(refs[2].topTenPercent,12.34);assert.equal(refs[2].bundlerPercent,null);assert.equal(refs[2].sniperPercent,null);assert.equal(refs[2].updatedAt,time);
 assert.equal(referencedTopTen(refs,candleNow).value,12.34);assert.equal(refs[0].status,"reference-only");assert.ok(refs[1].url.startsWith("https://dexscreener.com/solana/"));
});
test("stale source figures remain visible as references but never fresh evidence",()=>{
 const refs=reportedAudits(SOL,null,sourceAudit({developer_holding_percentage:"1.24",holders:{distribution_percentage:{top_10:"99.99"},last_updated:"2020-01-01T00:00:00Z"}}),new Date(candleNow).toISOString(),candleNow);
 assert.equal(refs[2].status,"stale");assert.equal(refs[2].topTenPercent,99.99);assert.equal(referencedTopTen(refs,candleNow).state,"unknown");
});
test("missing, malformed and wrong-mint audits cannot yield reassuring zeroes",()=>{
 for(const data of [null,sourceAudit({developer_holding_percentage:"0"},NVGAI),sourceAudit({developer_holding_percentage:"-1",holders:{distribution_percentage:{top_10:"101"}}})]){
 const refs=reportedAudits(SOL,null,data,null,candleNow);assert.equal(refs[2].devPercent,null);assert.equal(refs[2].topTenPercent,null);assert.equal(referencedTopTen(refs,candleNow).value,null);
 }
});
