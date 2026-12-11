import { Providers, array, object, number, amount, string, type ProviderResult } from "./providers";
import { curveAddress, decode58, readCurve, readPool, TOKEN_PROGRAM, TOKEN_2022 } from "./solana";
import { score } from "./scoring";
import type { AuditMetric, Check, Market, ScanReport } from "./types";
import { collectAudit, explainRug } from "./audit";
import { parsePriceHistory } from "./history";
import { reportedAudits, referencedTopTen } from "./references";

const controls = "Contract & Token Controls", holders = "Holder Distribution", liquidity = "Liquidity & Exit Risk";
const chain = "On-Chain Behavior", team = "Team & Transparency";
export function dexMarkets(data: unknown, mint: string): Market[] {
  return array(data).map(object).filter(p => p.chainId === "solana" && object(p.baseToken).address === mint && typeof p.pairAddress === "string")
    .slice(0, 100).map(p => ({ provider: "dex", pair: String(p.pairAddress), dex: string(p.dexId) ?? "unknown",
      priceUsd: amount(p.priceUsd), liquidityUsd: amount(object(p.liquidity).usd), volume24h: amount(object(p.volume).h24),
      marketCap: amount(p.marketCap), fdv: amount(p.fdv),
      changes: Object.fromEntries(["m5", "h1", "h6", "h24"].map(t => [t, number(object(p.priceChange)[t])])),
      buys24h: amount(object(object(p.txns).h24).buys), sells24h: amount(object(object(p.txns).h24).sells),
      pairCreatedAt: validDate(number(p.pairCreatedAt)),
    })).sort((a,b) => (b.liquidityUsd ?? -1) - (a.liquidityUsd ?? -1));
}
function validDate(n: number | null): string | null {
  return n !== null && n > 0 && n <= Date.now() && n > 1e12 ? new Date(n).toISOString() : null;
}
function geckoMarket(data: unknown, mint: string): Market | null {
  for (const item of array(object(data).data)) {
    const p = object(item), a = object(p.attributes);
    if (object(object(object(p.relationships).base_token).data).id !== `solana_${mint}`) continue;
    const dex = string(object(object(object(p.relationships).dex).data).id);
    if (typeof a.address !== "string") continue;
    return { provider: "gecko", pair: a.address, dex: dex ?? "unknown", priceUsd: amount(a.base_token_price_usd),
      liquidityUsd: amount(a.reserve_in_usd), volume24h: amount(object(a.volume_usd).h24), marketCap: amount(a.market_cap_usd), fdv: amount(a.fdv_usd),
      changes: Object.fromEntries(["m5","h1","h6","h24"].map(t => [t,number(object(a.price_change_percentage)[t])])),
      buys24h: amount(object(object(a.transactions).h24).buys), sells24h: amount(object(object(a.transactions).h24).sells),
      pairCreatedAt: null };
  }
  return null;
}
export async function investigate(address: string, providers = new Providers()): Promise<ScanReport> {
  decode58(address);
  const checks: Check[] = [], sources: ScanReport["sources"] = [];
  const add = (id: string, module: string, title: string, state: Check["state"], detail: string, sourceIds: string[], points = 0, critical = false) =>
    checks.push({ id, module, title, state, detail, sources: sourceIds, points, critical });
  const capture = (r: ProviderResult) => {
    sources.push(r.source);
    if (r.source.sourceTime !== null) {
      const age = Date.now() - Date.parse(r.source.sourceTime);
      if (!Number.isFinite(age) || age < -30000 || age > 300000) {
        r.source.status = "invalid"; r.source.detail = "Source observation timestamp is stale, invalid or in the future; excluded from scoring.";
        return null;
      }
    }
    return r.data;
  };
  const [mintResult, dexResult, rugResult, goResult, curveResult, infoResult] = await Promise.all([
    providers.rpc("mint", "getAccountInfo", [address, { encoding: "jsonParsed", commitment: "confirmed" }]),
    providers.dex(address), providers.rug(address), providers.go(address),
    providers.rpc("curve", "getAccountInfo", [curveAddress(address), { encoding: "base64", commitment: "confirmed" }]),
    providers.info(address),
  ]);
  const mintEnvelope = object(capture(mintResult)); const mintAccount = object(mintEnvelope.value);
  const parsed = object(object(mintAccount.data).parsed), mint = object(parsed.info);
  const program = string(mintAccount.owner);
  const slot = number(object(mintEnvelope.context).slot);
  const verifiedMint = slot !== null && slot > 0 && (program === TOKEN_PROGRAM || program === TOKEN_2022)
    && parsed.type === "mint" && mint.isInitialized === true && typeof mint.supply === "string" && /^\d{1,20}$/.test(mint.supply)
    && BigInt(mint.supply) <= BigInt("18446744073709551615");
  add("identity", controls, "Solana mint identity", verifiedMint ? "observed" : "unknown",
    verifiedMint ? `Initialized mint owned by ${program}; confirmed RPC slot ${slot}. This verifies an account, not a brand endorsement.`
      : mintEnvelope.value === null && mintResult.source.status === "ok" ? "No account exists at this address at the queried commitment." : "The address could not be verified as an initialized SPL mint. A wallet or token account is not a mint.", ["mint"]);
  for (const [key, label] of [["mintAuthority", "Mint authority"], ["freezeAuthority", "Freeze authority"]]) {
    const has = verifiedMint && Object.hasOwn(mint, key) && (mint[key] === null || typeof mint[key] === "string");
    const active = has && mint[key] !== null;
    add(key, controls, label, !has ? "unknown" : active ? "warning" : "observed",
      !has ? "RPC authority evidence unavailable." : active ? `${mint[key]}. ${key === "mintAuthority" ? "Can issue additional supply." : "Can freeze token accounts, limiting transfers."} Capability does not prove abuse.` : "Authority is revoked in the confirmed RPC snapshot.", ["mint"], active ? 4 : 0, active && key === "freezeAuthority");
  }
  const extensions = array(mint.extensions).map(object);
  const extNames = extensions.map(e => string(e.extension)).filter((s): s is string => !!s);
  const dangerous = extensions.filter(e => {
    const name = string(e.extension) ?? "", state = object(e.state);
    const activeKey = (value: unknown) => typeof value === "string" && value !== "11111111111111111111111111111111";
    return /nonTransferable/i.test(name)
      || /permanentDelegate/i.test(name) && activeKey(state.delegate)
      || /^transferHook$/i.test(name) && activeKey(state.programId)
      || /defaultAccountState/i.test(name) && (state.state === "frozen" || state.accountState === "frozen");
  }).map(e=>String(e.extension));
  const token2022 = verifiedMint && program === TOKEN_2022;
  add("extensions", controls, "Token-2022 extensions", !verifiedMint ? "unknown" : dangerous.length ? "warning" : token2022 ? "unknown" : "observed",
    !verifiedMint ? "Token program unverified." : token2022 ? `Token-2022 detected. Parsed extensions: ${extNames.join(", ") || "not provided"}. ${dangerous.length ? "Transfer restrictions or privileged controls require review." : "Unparsed extensions, hooks and fee authorities require review; no clean bill of health inferred."}` : "Standard SPL Token program; Token-2022 extensions do not apply.", ["mint"], dangerous.length ? 4 : 0, dangerous.length > 0);
  add("transfer-fees", controls, "Transfer fees and upgrade controls", token2022 ? "unknown" : verifiedMint ? "observed" : "unknown",
    token2022 ? "Token-2022 fee schedules, upgrade authorities and hooks require extension-specific review. Fees may change." : verifiedMint ? "Standard SPL mint has no Token-2022 transfer-fee extension. Global program upgrade governance is outside this check." : "Mint program unavailable.", ["mint"]);
  const dexData = capture(dexResult); const markets = dexMarkets(dexData, address); let market: Market | null = markets[0] ?? null;
  let gecko: Market | null = null;
  if (!market) { const r = await providers.gecko(address); gecko = geckoMarket(capture(r), address); market = gecko; }
  const rugRaw = object(capture(rugResult)); const rug = rugRaw.mint === address ? rugRaw : {};
  if (rugResult.source.status === "ok" && rugRaw.mint !== address) { rugResult.source.status = "invalid"; rugResult.source.detail = "Missing or mismatched mint binding."; }
  const goEnvelope = object(capture(goResult)); const go = goEnvelope.code === 1 ? object(object(goEnvelope.result)[address]) : {};
  if (goResult.source.status === "ok" && !Object.keys(go).length) { goResult.source.status = "invalid"; goResult.source.detail = "Missing token result or unsuccessful response code."; }
  const curveEnvelope = object(capture(curveResult)); const curveSlot = number(object(curveEnvelope.context).slot);
  const curve = curveSlot && curveSlot > 0 ? readCurve(curveEnvelope.value) : null;
  add("curve", chain, "Pump.fun bonding curve", curve ? "observed" : "unknown",
    curve ? `Verified program owner, discriminator and mint-derived curve PDA ${curveAddress(address)} at slot ${curveSlot}. ${curve.complete ? "Curve complete; completion alone does not prove PumpSwap migration." : "Bonding curve active."} Real token reserve units: ${curve.realTokenReserves}; real quote reserve units: ${curve.realQuoteReserves}. Virtual reserves are not cash liquidity. Quote currency, fee upgrades and USD valuation remain unverified.`
      : "No verified Pump.fun curve available. An address suffix does not prove Pump.fun origin.", ["curve"]);
  let poolCreator: string | null = null;
  const pumpPair = markets.find(p => /pump/i.test(p.dex) && !/fun/i.test(p.dex));
  let poolVerified = false;
  if (pumpPair) {
    try {
      decode58(pumpPair.pair);
      const poolEnvelope = object(capture(await providers.rpc("pool", "getAccountInfo", [pumpPair.pair, { encoding: "base64", commitment: "confirmed" }])));
      const pool = number(object(poolEnvelope.context).slot) ? readPool(poolEnvelope.value, address) : null;
      poolVerified = !!pool; poolCreator = pool?.creator ?? null;
    } catch { /* Invalid external pair addresses are not fetched. */ }
  }
  add("pumpswap", chain, "PumpSwap / graduated market", poolVerified ? "observed" : "unknown",
    poolVerified ? `Mint-bound PumpSwap pool ${pumpPair?.pair} verified by account owner and discriminator. ${curve?.complete ? "Completed curve and live pool support migration." : "Graduation from Pump.fun is not established by pool existence alone."} Pool reserves and LP custody need separate review.`
      : "No mint-bound PumpSwap pool verified. Market labels alone do not establish graduation.", poolVerified ? ["pool","dex"] : ["dex","curve"]);
  const providerMeta = object(rug.tokenMeta), goMeta = object(go.metadata);
  const chosenPair = array(dexData).map(object).find(p => p.chainId === "solana" && object(p.baseToken).address === address && p.pairAddress === market?.pair);
  const name = string(providerMeta.name) ?? string(goMeta.name) ?? string(object(chosenPair?.baseToken).name);
  const symbol = string(providerMeta.symbol) ?? string(goMeta.symbol) ?? string(object(chosenPair?.baseToken).symbol);
  add("metadata", team, "Token name and symbol", name && symbol ? "observed" : "unknown",
    name && symbol ? `${name} (${symbol}) is provider-reported metadata. Names and symbols can be duplicated; use the full mint address.` : "Bound name/symbol metadata unavailable.", ["rug","go","dex"]);
  let authorityConflict = false, comparableAuthorities = 0;
  for (const [key, goKey] of [["mintAuthority","mintable"],["freezeAuthority","freezable"]]) {
    const rpcCheck = checks.find(c => c.id === key);
    if (!verifiedMint || !rpcCheck || rpcCheck.state === "unknown") continue;
    const rpcActive = mint[key] !== null;
    const rugToken = object(rug.token);
    const rugKnown = Object.hasOwn(rugToken,key) && (rugToken[key] === null || typeof rugToken[key] === "string");
    const goStatus = object(go[goKey]).status;
    if (rugKnown || goStatus === "0" || goStatus === "1") comparableAuthorities++;
    if (rugKnown && (rugToken[key] !== null) !== rpcActive || (goStatus === "0" || goStatus === "1") && (goStatus === "1") !== rpcActive) authorityConflict = true;
  }
  add("authority-agreement", controls, "Cross-source authority agreement", authorityConflict ? "conflict" : comparableAuthorities === 2 ? "observed" : "unknown",
    authorityConflict ? "RPC and a third-party authority report disagree. Preserve RPC capability warnings; cached provider data cannot clear them. Human review required." : "Agreement is limited to fields actually supplied; third-party observation timestamps are generally unavailable.", ["mint","rug","go"], 0, authorityConflict);
  const riskItems = array(rug.risks).map(object);
  add("rugcheck", controls, "RugCheck warnings", Array.isArray(rug.risks) ? riskItems.length ? "warning" : "observed" : "unknown",
    Array.isArray(rug.risks) ? riskItems.length ? riskItems.slice(0,10).map(r => `${string(r.name) ?? "Warning"}: ${string(r.description) ?? "No description"}`).join(" · ") + " Provider allegations / warnings, not confirmed fraud. Observation freshness is unverified." : "RugCheck returned no listed warnings. This does not establish safety; observation freshness is unverified."
      : "No mint-bound RugCheck report available.", ["rug"], 0, riskItems.some(r=>r.level === "danger"));
  const goFlags = ["balance_mutable_authority","closable","default_account_state_upgradable","transfer_fee_upgradable","transfer_hook_upgradable"]
    .filter(k => object(go[k]).status === "1");
  const goCritical = go.non_transferable === "1" || go.default_account_state === "2";
  add("goplus", controls, "GoPlus security warnings", goFlags.length || goCritical ? "warning" : "unknown",
    goFlags.length || goCritical ? `Provider-reported controls: ${goFlags.join(", ")}${goCritical ? "; non-transferable or default-frozen state" : ""}. Source observation time unavailable; investigate on chain before conclusions.`
      : "No independently timestamped complete GoPlus security assessment. Missing flags or zero flags do not prove safety.", ["go"], goFlags.length || goCritical ? 4 : 0, goCritical);
  // Holder RPC queries are bounded and optional. Public Solana RPC may disable them entirely.
  let concentration: number | null = null;
  let rpcTopTen: AuditMetric | null = null;
  if (verifiedMint && BigInt(String(mint.supply)) > BigInt(0)) {
    const largestEnvelope = object(capture(await providers.rpc("holders", "getTokenLargestAccounts", [address, { commitment: "confirmed" }])));
    const largestSlot = number(object(largestEnvelope.context).slot);
    const entries = array(largestEnvelope.value).slice(0,20).map(object);
    if (largestSlot && slot && Math.abs(largestSlot-slot) <= 150 && entries.length && entries.every(e => typeof e.amount === "string" && /^\d{1,20}$/.test(e.amount))) {
      const sum = entries.reduce((s,e) => s + BigInt(String(e.amount)), BigInt(0)); const supply = BigInt(String(mint.supply));
      if (sum <= supply) {
        concentration = Number(sum * BigInt(10000) / supply) / 100;
        const top=entries.map(e=>BigInt(String(e.amount))).sort((a,b)=>a>b?-1:a<b?1:0).slice(0,10).reduce((s,a)=>s+a,BigInt(0));
        rpcTopTen={value:Number(top*BigInt(10000)/supply)/100,state:"observed",sources:["holders","mint"],detail:"Largest 10 returned token accounts as a share of confirmed mint supply. Includes pool/curve custody and may contain several accounts for one owner; not Pump's adjusted Top 10 wallet figure."};
      }
    }
  }
  add("concentration", holders, "Largest token-account concentration", concentration !== null ? concentration >= 50 ? "warning" : "observed" : "unknown",
    concentration !== null ? `Largest sampled token accounts hold ${concentration}% of mint supply. Includes pools, custody and curve accounts; this is not distinct-owner or insider concentration.` : "Coherent RPC holder sample unavailable. Public RPC can disable this method. No holder safety conclusion inferred.", ["holders","mint"], concentration !== null && concentration >= 50 ? 3 : 0);
  const reportedHolders = array(go.holders).map(object).filter(h => number(h.percent) !== null);
  add("provider-holders", holders, "Provider holder sample", reportedHolders.length ? "observed" : "unknown",
    reportedHolders.length ? `GoPlus reports ${reportedHolders.length} sampled holders; total reported holder count ${string(go.holder_count) ?? "unknown"}. Identity, freshness, custody exclusions and beneficial ownership are not independently verified.` : "No bound provider holder sample available.", ["go"]);
  add("whales", holders, "Whales and beneficial owners", "unknown", "Token accounts and provider samples do not establish distinct people, whale exposure or related-wallet ownership. Pool/custody exclusion and owner aggregation require further evidence.", ["holders","go"]);
  const creatorCandidate = curve?.launchCreator ?? curve?.creator ?? poolCreator ?? string(rug.creator);
  let creator: string | null = null;
  try { if(creatorCandidate && creatorCandidate !== "11111111111111111111111111111111") { decode58(creatorCandidate); creator=creatorCandidate; } } catch { /* Unattributed provider labels cannot trigger arbitrary RPC reads. */ }
  const creatorBasis = !creator ? "unknown" : curve?.launchCreator ? "launch-record" : curve || poolCreator ? "protocol-field" : "provider-label";
  let creatorActivity: string | null = null;
  if (creator) {
    const recent = array(capture(await providers.rpc("creator", "getSignaturesForAddress", [creator, { limit: 10, commitment: "confirmed" }]))).map(object);
    if (recent.length) creatorActivity = `${recent.length} recent address signatures sampled; ${recent.filter(s=>s.err !== null).length} reported failed. This is not full history, token-specific sales, launch-signer proof or developer identity.`;
  }
  add("developer", team, "Developer / creator activity", creatorActivity ? "observed" : "unknown",
    creatorActivity ? `Protocol-state creator field ${creator}. ${creatorActivity}` : "No verified protocol-state creator and recent history available. Metadata authority and provider creator labels do not establish launch signer or developer identity.", creatorActivity ? ["curve","pool","creator"] : ["rug"]);
  add("insiders", holders, "Insiders and coordinated allocations", "unknown", "Common funding, beneficial ownership and launch allocation evidence are incomplete. Provider insider counts alone are not proof.", ["rug"]);
  const audit = await collectAudit({address,mintVerified:verifiedMint,mintSlot:slot,supply:String(mint.supply ?? "0"),
    creator,creatorBasis,protocolCreatedSlot:curve?.createdSlot ?? null,curveAddress:curveAddress(address),poolAddress:pumpPair?.pair ?? null,go,rug},providers,capture);
  const auditReferences=reportedAudits(address,market?.pair??null,capture(infoResult),infoResult.source.retrievedAt);
  audit.topTenHolders=rpcTopTen??referencedTopTen(auditReferences);
  add("top-ten",holders,"Top 10 holdings",audit.topTenHolders.state,audit.topTenHolders.detail,audit.topTenHolders.sources);
  add("dev-holdings", holders, "Developer / attributed creator holdings", audit.developerHoldings.state,
    `${audit.developerHoldings.detail} Attribution basis: ${audit.creatorBasis}; this is not a census of developer-controlled wallets.`,audit.developerHoldings.sources,
    audit.developerHoldings.state === "warning" && creatorBasis !== "provider-label" ? 3 : 0);
  add("holder-count", holders, "Number of holders", audit.holderCount.state,audit.holderCount.detail,audit.holderCount.sources);
  add("bundles", chain, "Bundles / coordinated launches", audit.bundles.state,audit.bundles.detail,audit.bundles.sources);
  add("snipers", chain, "Snipers / early acquisitions", audit.snipers.state,audit.snipers.detail,audit.snipers.sources);
  let rayObserved = false;
  if (!market) {
    const rayEnvelope = object(capture(await providers.ray(address)));
    const pools = array(object(rayEnvelope.data).data).map(object).filter(p => object(p.mintA).address === address || object(p.mintB).address === address);
    rayObserved = rayEnvelope.success === true && pools.length > 0;
  }
  const marketSources = market ? [market.provider] : rayObserved ? ["ray"] : ["dex","gecko","ray"];
  add("market", liquidity, "Market price, capitalization and volume", market ? "observed" : "unknown",
    market ? `Largest returned base-token pool ${market.pair} (${market.dex}); not an aggregate or executable quote. Market cap and FDV are provider estimates with different supply definitions. Underlying trade timestamp unavailable; retrieval time is not evidence age.` : rayObserved ? "Raydium reports a mint-bound pool. Pricing and capitalization are unavailable; no USD values inferred." : "No usable bound market returned by free providers. New curves may not be indexed.", marketSources);
  const depth = market?.liquidityUsd;
  add("depth", liquidity, "Liquidity depth", depth !== null && depth !== undefined && depth >= 0 ? depth < 10000 ? "warning" : "observed" : "unknown",
    depth !== null && depth !== undefined && depth >= 0 ? `Provider-reported pool liquidity $${depth.toLocaleString("en-US")}. ${depth < 10000 ? "Thin liquidity can make exits difficult." : "Reported depth does not guarantee an exit."} Pool liquidity is not LP custody or a lock.` : "Pool depth unavailable. Bonding-curve virtual reserves are never counted as withdrawable liquidity.", marketSources, depth !== null && depth !== undefined && depth < 10000 ? 3 : 0);
  add("lp", liquidity, "Liquidity ownership / withdrawal protection", "unknown", "LP ownership, burned amounts, custody, lock expiry and withdrawal permissions have not been independently verified. Provider lock percentages alone are insufficient.", ["rug","go"]);
  add("pressure", chain, "Buy / sell pressure", market?.buys24h !== null && market?.buys24h !== undefined && market.sells24h !== null ? "observed" : "unknown",
    market && market.buys24h !== null && market.sells24h !== null ? `${market.buys24h} buys / ${market.sells24h} sells over the provider's 24h window. Counts are not dollar flow, unique traders, or proof of organic demand.` : "Bound buy/sell window unavailable.", marketSources);
  add("momentum", chain, "Price momentum", market && Object.values(market.changes).some(v=>v !== null) ? "observed" : "unknown",
    market ? Object.entries(market.changes).map(([t,v])=>`${t}: ${v === null ? "unknown" : `${v}%`}`).join(" · ") + ". Historical changes are not forecasts; source trade freshness unverified." : "Price-change windows unavailable.", marketSources);
  const ratio = market && market.volume24h !== null && market.liquidityUsd !== null && market.liquidityUsd > 0 ? market.volume24h / market.liquidityUsd : null;
  add("manipulation", chain, "Volume / liquidity anomaly", ratio !== null && ratio > 50 ? "warning" : "unknown",
    ratio !== null && ratio > 50 ? `24h volume / reported liquidity is ${ratio.toFixed(1)}×. Heuristic warning only; high turnover can be legitimate. This does not prove wash trading.` : "No conclusive manipulation evidence. Trade-level counterparties, timing and repeated-wallet flows require further analysis.", marketSources, 0);
  add("wash", chain, "Wash trading and suspicious transactions", "unknown", "Aggregated volume cannot distinguish self-trading, bots and legitimate activity. Full transaction attribution is outside this bounded free scan.", marketSources);
  const pairAge = market?.pairCreatedAt;
  add("age", team, "Token creation date and history", audit.createdAt ? "observed" : "unknown",
    audit.createdAt ? `Token creation observed ${audit.createdAt}, slot ${audit.creationSlot}, basis: ${audit.creationBasis}. ${audit.creationSignature ? `Initialization signature: ${audit.creationSignature}.` : "Time is the block timestamp of the official protocol creation-slot record."} This does not verify the developer's full history.`
      : pairAge ? `Creation date unavailable. Market pair created ${pairAge}; pair age is not token creation age. Bounded mint history did not prove initialization.` : "Token creation date and full developer history unverified. Bounded history is not an archive; no launch time inferred from discovery.",
    audit.creationBasis === "protocol-record" ? ["curve","creation-time"] : audit.creationBasis === "mint-initialization" ? ["launch-history","launch-tx-0","launch-tx-1","launch-tx-2"] : ["launch-history",...marketSources]);
  const links = array(object(chosenPair?.info).websites).concat(array(object(chosenPair?.info).socials)).map(object).map(l=>string(l.url)).filter((u): u is string=>!!u);
  add("links", "Website & Infrastructure", "Project website and social links", "unknown", links.length ? `Provider lists ${links.length} website/social links. Ownership, authenticity, domain safety and project claims remain unverified. No project URLs are fetched server-side.` : "No authenticated project website or social presence verified. Missing provider links do not prove fraud.", ["dex"]);
  add("impersonation", "Website & Infrastructure", "Impersonation / duplicate names", "unknown", "Names and symbols are not unique. No authoritative brand registry or complete duplicate-name census checked; always verify the full address independently.", ["rug","go","dex"]);
  add("promotion", "Marketing & Promotion", "Promotional claims and sponsor treatment", "unknown", "Return claims, paid promotion and disclosures require human evidence review. NVGAI, NOVAPX1 and sponsors use exactly the same automated rules.", []);
  add("community", "Community Behavior", "Community conduct and reports", "unknown", "Community submissions are allegations until reviewed. Only publication-approved historical cases are linked separately; no automated fraud verdict is issued.", []);
  const scannedAt = new Date().toISOString();
  let history = parsePriceHistory(null,address,market?.pair ?? null);
  if(market){
    try { decode58(market.pair); history=parsePriceHistory(capture(await providers.history(address,market.pair)),address,market.pair); }
    catch { /* Unvalidated or unavailable pool history stays explicitly unavailable. */ }
  }
  return { version: "2.0", chain: "solana", address, scannedAt, expiresAt: new Date(Date.now()+120000).toISOString(),
    identity: { name, symbol, program, verifiedMint }, market, checks, sources, audit, rugExplanation: explainRug(checks,audit,market), history, auditReferences,
    scores: score(checks,market,verifiedMint), community: { status: "unavailable", cases: [] } };
}
