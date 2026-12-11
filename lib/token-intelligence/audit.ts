import { array, object, number, type Providers, type ProviderResult } from "./providers";
import { decode58, PUMP, PUMPSWAP, TOKEN_PROGRAM, TOKEN_2022 } from "./solana";
import type { AuditMetric, Check, Market, RugExplanation, TokenAudit } from "./types";

const validAddress = (v: unknown): v is string => { try { if (typeof v !== "string") return false; decode58(v); return true; } catch { return false; } };
const raw = (v: unknown): bigint | null => typeof v === "string" && /^\d{1,20}$/.test(v) && BigInt(v) <= BigInt("18446744073709551615") ? BigInt(v) : null;
const slot = (v: unknown): number | null => { const n=number(v); return n !== null && Number.isSafeInteger(n) && n>0 ? n : null; };
const date = (v: unknown): string | null => { const n=number(v); return n !== null && Number.isInteger(n) && n>1230768000 && n*1000<=Date.now() ? new Date(n*1000).toISOString() : null; };
const unknown = (detail: string, sources: string[]=[]): AuditMetric => ({value:null,state:"unknown",detail,sources});

export function holderCount(go: Record<string,unknown>, rug: Record<string,unknown>): AuditMetric {
  const counts = [number(go.holder_count),number(rug.totalHolders)].map(n=>n !== null && Number.isSafeInteger(n) && n>0 ? n : null);
  if(counts[0] !== null && counts[1] !== null && counts[0] !== counts[1]) return {value:null,state:"conflict",sources:["go","rug"],detail:`Provider holder counts differ: GoPlus ${counts[0]}, RugCheck ${counts[1]}. Indexing times and coverage are unknown; no exact count asserted.`};
  const value=counts[0] ?? counts[1];
  return value === null ? unknown("A complete holder count is unavailable. A top-holder sample is not a holder census; missing/zero provider placeholders are not displayed as zero holders.",["go","rug"])
    : {value,state:"observed",sources:counts[0] !== null ? ["go"] : ["rug"],detail:`Provider-reported ${value.toLocaleString("en-US")} holders. This is an indexed account/owner count, not unique people; observation time and completeness are unverified.`};
}

export function walletHoldings(data: unknown, mint: string, owner: string, supply: string, mintSlot: number): AuditMetric {
  const envelope=object(data), currentSlot=slot(object(envelope.context).slot), total=raw(supply);
  if (!currentSlot || Math.abs(currentSlot-mintSlot)>150 || !total || !Array.isArray(envelope.value)) return unknown("Creator-wallet holdings unavailable or out of sync with mint supply. Missing balances are not zero.",["dev-holdings","mint"]);
  let balance=BigInt(0);
  for(const value of envelope.value){
    const account=object(object(value).account), parsed=object(object(account.data).parsed), info=object(parsed.info);
    const amount=raw(object(info.tokenAmount).amount);
    if(![TOKEN_PROGRAM,TOKEN_2022].includes(String(account.owner)) || parsed.type !== "account" || info.mint !== mint || info.owner !== owner || amount === null) return unknown("A creator-wallet token account failed mint/owner/program/balance validation.",["dev-holdings"]);
    balance+=amount;
  }
  if(balance>total) return unknown("Creator-wallet balance conflicts with the mint supply snapshot.",["dev-holdings","mint"]);
  const value=Number(balance*BigInt(10000)/total)/100;
  return {value,state:value>=10 ? "warning" : "observed",sources:["dev-holdings","mint"],detail:`Wallet ${owner} holds ${balance} raw token units (${value}% of current mint supply), confirmed slot ${currentSlot}. This measures this wallet only, not all developer/insider wallets. A zero balance does not prove the developer sold nothing or controls no other wallets.`};
}

export function verifiedTransaction(data: unknown, signature: string, expectedSlot: number): Record<string,unknown> | null {
  const t=object(data), tx=object(t.transaction), meta=object(t.meta);
  return slot(t.slot)===expectedSlot && meta.err===null && array(tx.signatures).includes(signature) ? t : null;
}
export function initializedMint(transaction: Record<string,unknown>, mint: string): boolean {
  const instructions=array(object(object(transaction.transaction).message).instructions)
    .concat(array(object(transaction.meta).innerInstructions).flatMap(g=>array(object(g).instructions)));
  return instructions.map(object).some(i=>[TOKEN_PROGRAM,TOKEN_2022].includes(String(i.programId))
    && ["initializeMint","initializeMint2"].includes(String(object(i.parsed).type)) && object(object(i.parsed).info).mint===mint);
}
export function acquisitionOwners(transaction: Record<string,unknown>, mint: string, excluded: string[]): string[] {
  const instructions=array(object(object(transaction.transaction).message).instructions)
    .concat(array(object(transaction.meta).innerInstructions).flatMap(g=>array(object(g).instructions)));
  if(!instructions.map(object).some(i=>i.programId===PUMP || i.programId===PUMPSWAP)) return [];
  const meta=object(transaction.meta), before=new Map<number,bigint>();
  for(const b of array(meta.preTokenBalances).map(object)){
    if(b.mint !== mint || !Number.isInteger(b.accountIndex)) continue;
    const value=raw(object(b.uiTokenAmount).amount);if(value !== null) before.set(Number(b.accountIndex),value);
  }
  const owners=new Set<string>();
  for(const b of array(meta.postTokenBalances).map(object)){
    const value=raw(object(b.uiTokenAmount).amount);
    if(b.mint===mint && Number.isInteger(b.accountIndex) && validAddress(b.owner) && !excluded.includes(b.owner)
      && value !== null && value>(before.get(Number(b.accountIndex)) ?? BigInt(0))) owners.add(b.owner);
  }
  return [...owners];
}

type AuditInput = { address: string; mintVerified: boolean; mintSlot: number | null; supply: string;
  creator: string | null; creatorBasis: TokenAudit["creatorBasis"]; protocolCreatedSlot: number | null;
  curveAddress: string; poolAddress: string | null; go: Record<string,unknown>; rug: Record<string,unknown> };

export async function collectAudit(input: AuditInput, providers: Providers, capture: (r: ProviderResult)=>unknown): Promise<TokenAudit> {
  const audit: TokenAudit={createdAt:null,creationBasis:"unknown",creationSignature:null,creationSlot:null,
    creator:input.creator,creatorBasis:input.creatorBasis,
    developerHoldings:unknown("No attributed creator wallet with coherent on-chain holdings available."),holderCount:holderCount(input.go,input.rug),
    topTenHolders:unknown("Top 10 concentration evidence is unavailable."),
    bundles:unknown("Complete Jito bundle membership is unavailable from standard public RPC. Unknown is not 0% bundled."),
    snipers:unknown("Launch-window acquisition coverage is unavailable. Unknown is not 0% snipers."),
    activity:{sampledTransactions:0,earlyWindowSlots:10,multiWalletTransactions:0,earlyBuyerWallets:0,detail:"At most 20 mint signatures and three transactions are examined. No complete launch or creator history is claimed."}};
  if(!input.mintVerified || !input.mintSlot) return audit;
  const [history, balances]=await Promise.all([
    providers.rpc("launch-history","getSignaturesForAddress",[input.address,{limit:20,commitment:"confirmed"}]),
    input.creator && validAddress(input.creator) && input.supply !== "0" ? providers.rpc("dev-holdings","getTokenAccountsByOwner",[input.creator,{mint:input.address},{encoding:"jsonParsed",commitment:"confirmed"}]) : Promise.resolve(null),
  ]);
  const signatures=array(capture(history)).map(object).filter(s=>typeof s.signature === "string" && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(s.signature) && slot(s.slot) && s.err===null);
  if(balances && input.creator) audit.developerHoldings=walletHoldings(capture(balances),input.address,input.creator,input.supply,input.mintSlot);
  const protocolSlot=slot(input.protocolCreatedSlot);
  if(protocolSlot && protocolSlot<=input.mintSlot){
    audit.creationSlot=protocolSlot;
    audit.createdAt=date(capture(await providers.rpc("creation-time","getBlockTime",[protocolSlot])));
    if(audit.createdAt) audit.creationBasis="protocol-record";
  }
  const candidates=signatures.filter(s=>!audit.creationSlot || Number(s.slot)>=audit.creationSlot && Number(s.slot)<=audit.creationSlot+10)
    .sort((a,b)=>Number(a.slot)-Number(b.slot)).slice(0,3);
  const transactions=await Promise.all(candidates.map(async(s,i)=>{
    const data=capture(await providers.rpc(`launch-tx-${i}`,"getTransaction",[s.signature,{encoding:"jsonParsed",commitment:"confirmed",maxSupportedTransactionVersion:0}]));
    return verifiedTransaction(data,String(s.signature),Number(s.slot));
  }));
  const verified=transactions.filter((t): t is Record<string,unknown>=>t !== null);
  if(!audit.createdAt){
    const initialization=verified.find(t=>initializedMint(t,input.address) && date(t.blockTime));
    if(initialization){audit.createdAt=date(initialization.blockTime);audit.creationSlot=Number(initialization.slot);audit.creationSignature=String(array(object(initialization.transaction).signatures)[0]);audit.creationBasis="mint-initialization";}
  }
  const early=verified.filter(t=>audit.creationSlot !== null && Number(t.slot)>=audit.creationSlot && Number(t.slot)<=audit.creationSlot+10);
  const excluded=[input.creator,input.curveAddress,input.poolAddress].filter((a): a is string=>!!a);
  const groups=early.map(t=>acquisitionOwners(t,input.address,excluded));
  const earlyOwners=new Set(groups.flat());
  audit.activity.sampledTransactions=verified.length;
  audit.activity.multiWalletTransactions=groups.filter(g=>g.length>1).length;
  audit.activity.earlyBuyerWallets=earlyOwners.size;
  const txSources=candidates.map((_,i)=>`launch-tx-${i}`);
  if(audit.activity.multiWalletTransactions>0) audit.bundles={value:audit.activity.multiWalletTransactions,state:"warning",sources:txSources,detail:`${audit.activity.multiWalletTransactions} sampled launch-window transaction(s) increased balances for multiple non-excluded wallets. This is a coordination heuristic, not proof of a Jito bundle, common ownership or malicious intent. Complete bundled-supply percentage remains unknown.`};
  if(earlyOwners.size>0) audit.snipers={value:earlyOwners.size,state:"warning",sources:txSources,detail:`${earlyOwners.size} distinct recipient wallet(s) gained tokens during sampled Pump/PumpSwap activity in slots ${audit.creationSlot}–${audit.creationSlot!+10}. These are early-acquisition candidates, not proven sniper bots. Transfers, fee recipients or protocol accounts can be included; complete supply share and launch coverage are unknown.`};
  return audit;
}

export function explainRug(checks: Check[], audit: TokenAudit, market: Market | null): RugExplanation {
  const warnings=checks.filter(c=>c.state==="warning" || c.state==="conflict").map(c=>`${c.title}: ${c.detail}`).slice(0,8);
  const mitigating=checks.filter(c=>c.state==="observed" && ["mintAuthority","freezeAuthority"].includes(c.id)).map(c=>`${c.title}: ${c.detail}`);
  if(audit.developerHoldings.value !== null && audit.developerHoldings.value<10) mitigating.push(`The attributed wallet currently holds ${audit.developerHoldings.value}% of supply. Related wallets and past sales are not excluded.`);
  const gaps=["Liquidity custody/lock expiry and beneficial ownership are unresolved.","Recent signature samples do not establish full developer history or prove the absence of past rugs."];
  if(audit.bundles.state==="unknown") gaps.push("Bundle coverage is incomplete; no zero-bundle claim can be made.");
  if(audit.snipers.state==="unknown") gaps.push("Launch-window coverage is incomplete; no zero-sniper claim can be made.");
  if(!audit.createdAt) gaps.push("Token creation date is not verified. Pool age and first discovery are not substitutes.");
  if(!market) gaps.push("Market and exit-depth data are unavailable.");
  return {headline:warnings.length ? "Rug-pull warning signs require review" : "No rug-pull warning observed in the available evidence",
    warnings,mitigating,gaps,conclusion:"A rug pull remains possible. This bounded snapshot cannot establish that a token is rug-proof or confirm fraud. Revoked authorities, small current holdings or positive activity reduce only the specific concerns described; they do not rule out liquidity removal, hidden related wallets, coordinated sales or later changes. No numeric rug probability is inferred."};
}
