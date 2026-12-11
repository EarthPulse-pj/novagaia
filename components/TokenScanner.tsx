"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import TokenAudit from "./TokenAudit";
import TokenPriceHistory from "./TokenPriceHistory";
import type { Check, ScanReport } from "@/lib/token-intelligence/types";
import { NVGAI_TOKEN_ADDRESS, NOVAPX1_TOKEN_ADDRESS } from "@/config/token";

type Saved = { address: string; at: string; risk: number; coverage: number };
const panel = "rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";
const button = "rounded-xl border border-white/20 px-4 py-3 text-sm font-semibold transition hover:border-emerald-300 focus-visible:outline-2 focus-visible:outline-emerald-300 disabled:opacity-50";
const money = (n: number | null | undefined) => n === null || n === undefined ? "Unknown" : n.toLocaleString("en-US",{ style: "currency", currency: "USD", maximumFractionDigits: n < 1 ? 9 : 2 });
function isPositive(check: Check, report: ScanReport): boolean {
  if (check.state !== "observed") return false;
  if (["mintAuthority", "freezeAuthority"].includes(check.id)) return true;
  if (check.id === "depth") return (report.market?.liquidityUsd ?? 0) >= 10000;
  if (check.id === "momentum") return (report.market?.changes.h1 ?? 0) > 0 && (report.market?.changes.h6 ?? 0) > 0;
  if (check.id === "pressure") return report.market?.buys24h !== null && report.market?.sells24h !== null
    && (report.market?.buys24h ?? 0) > (report.market?.sells24h ?? 0) && (report.market?.sells24h ?? 0) > 0;
  return false;
}

export default function TokenScanner({ initialAddress = "" }: { initialAddress?: string }) {
  const [address,setAddress] = useState(initialAddress);
  const [report,setReport] = useState<ScanReport | null>(null);
  const [previous,setPrevious] = useState<ScanReport | null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");
  const [saved,setSaved] = useState<Saved[]>([]);
  const [watch,setWatch] = useState<string[]>([]);
  const abort = useRef<AbortController | null>(null);
  useEffect(()=>{
    const timer = setTimeout(()=>{
    try {
      const history: unknown = JSON.parse(localStorage.getItem("novagaia-scan-history") || "[]");
      const list: unknown = JSON.parse(localStorage.getItem("novagaia-watchlist") || "[]");
      if (Array.isArray(history)) setSaved(history.filter((s): s is Saved => s && typeof s.address === "string" && typeof s.at === "string" && typeof s.risk === "number" && typeof s.coverage === "number").slice(0,12));
      if (Array.isArray(list)) setWatch(list.filter((s): s is string=>typeof s === "string" && s.length <= 44).slice(0,12));
    } catch { /* Storage is optional, including private browsing. */ }
    },0);
    return ()=>{ clearTimeout(timer); abort.current?.abort(); };
  },[]);
  async function scan(event: FormEvent) {
    event.preventDefault(); if (busy) return;
    setError(""); setMessage(""); setBusy(true); setReport(null);
    const controller = new AbortController(); abort.current = controller;
    const timeout = setTimeout(()=>controller.abort(),58000);
    try {
      const response = await fetch(`/api/token-intelligence?chain=solana&address=${encodeURIComponent(address.trim())}`,{ signal: controller.signal });
      const body = await response.json();
      if (!response.ok || !body.report) throw new Error(body.error || "Unable to complete the scan.");
      const next: ScanReport = body.report; setReport(next);
      const history = [{ address: next.address, at: next.scannedAt, risk: next.scores.risk, coverage: next.scores.coverage },...saved].slice(0,12);
      setSaved(history);
      try { localStorage.setItem("novagaia-scan-history",JSON.stringify(history)); } catch { /* Optional storage. */ }
      window.history.replaceState(null,"",`/scanner?address=${next.address}`);
    } catch (e) { setError(controller.signal.aborted ? "Scan cancelled or timed out. Try again; some free providers may be unavailable." : e instanceof Error ? e.message : "Scan unavailable."); }
    finally { clearTimeout(timeout); setBusy(false); abort.current = null; }
  }
  async function share() {
    if (!report) return;
    const url = `${window.location.origin}/scanner?address=${report.address}`;
    try { await navigator.clipboard.writeText(url); setMessage("Link copied. Recipients choose when to run a new scan; this is not a permanent snapshot."); }
    catch { setMessage(`Share this link: ${url}`); }
  }
  function download() {
    if (!report) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{ type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `novagaia-${report.address}-${report.scannedAt.slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url);
  }
  function toggleWatch() {
    if (!report) return;
    const next = watch.includes(report.address) ? watch.filter(a=>a !== report.address) : [report.address,...watch].slice(0,12);
    setWatch(next); try { localStorage.setItem("novagaia-watchlist",JSON.stringify(next)); } catch { setMessage("Watchlist is available for this session only; browser storage is disabled."); }
  }
  return <div className="space-y-6">
    <form onSubmit={scan} className={panel}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Token Intelligence Scanner</h2><span className="rounded-full border border-emerald-300/25 px-3 py-1 text-xs text-emerald-300">Public data · $0 access</span></div>
      <div className="grid gap-4 sm:grid-cols-[150px_1fr_auto]">
        <label className="block text-sm text-slate-300">Blockchain<select aria-label="Blockchain" className="mt-2 w-full rounded-xl border border-white/20 bg-slate-950 p-3"><option value="solana">Solana mainnet</option></select></label>
        <label className="block min-w-0 text-sm text-slate-300">Token mint address<input required maxLength={100} spellCheck={false} autoCapitalize="none" autoComplete="off" value={address} onChange={e=>setAddress(e.target.value)} placeholder="Paste the full Solana mint address" className="mt-2 w-full rounded-xl border border-white/20 bg-slate-950 p-3 font-mono text-sm focus:outline-emerald-300"/></label>
        <button disabled={busy} className="self-end rounded-xl bg-emerald-300 px-6 py-3 font-bold text-black hover:bg-emerald-200 disabled:opacity-50">{busy ? "Investigating…" : "Investigate token"}</button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400"><span>Research examples:</span>{[["NVGAI",NVGAI_TOKEN_ADDRESS],["NOVAPX1",NOVAPX1_TOKEN_ADDRESS],["Wrapped SOL","So11111111111111111111111111111111111111112"]].map(([label,mint])=><button key={mint} type="button" onClick={()=>setAddress(mint)} className="rounded-full border border-white/15 px-3 py-2 hover:text-emerald-300">{label}</button>)}</div>
      {initialAddress && !report && <p className="mt-4 text-sm text-slate-400">A shared address is loaded. Select Investigate token to retrieve current evidence.</p>}
      {busy && <div role="status" aria-live="polite" className="mt-5 rounded-xl bg-emerald-300/10 p-4 text-sm text-emerald-200"><p className="animate-pulse">Requesting blockchain, security and market evidence, then checking fallbacks and scoring…</p><p className="mt-2 text-xs">Free providers can take up to a minute. Unavailable checks remain unknown.</p><button type="button" className="mt-3 underline" onClick={()=>abort.current?.abort()}>Cancel scan</button></div>}
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-300/30 bg-rose-300/10 p-4 text-rose-200">{error}</p>}
    </form>
    {report && <>
      <section className={panel} aria-label="Investigation summary">
        <div className="flex flex-wrap justify-between gap-4"><div><p className="text-xs uppercase tracking-widest text-emerald-300">Evidence snapshot · v{report.version}</p><h2 className="mt-2 text-2xl font-bold">{report.identity.name || "Unverified token identity"} {report.identity.symbol && <span className="text-slate-400">({report.identity.symbol})</span>}</h2><p className="mt-3 break-all font-mono text-xs text-slate-300">{report.address}</p></div><Link href={`https://explorer.solana.com/address/${report.address}`} target="_blank" rel="noopener noreferrer" className="text-sm text-emerald-300 underline">View blockchain account ↗</Link></div>
        <p className="mt-3 text-xs text-slate-400">Retrieved {new Date(report.scannedAt).toUTCString()} · cached for up to 2 minutes · underlying provider observation times may be unknown</p>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Observed Risk",`${report.scores.risk}/100`,report.scores.band],["Market Potential",report.scores.potential === null ? "Unknown" : `${report.scores.potential}/100`,"Provisional activity index; not a forecast"],["Evidence Coverage",`${report.scores.coverage}%`,"Known checks / all investigation checks"],["Evidence Confidence",report.scores.confidence,"Limited by gaps, conflicts and freshness"]].map(([title,value,caption])=><div key={title} className="rounded-xl border border-white/10 bg-black/40 p-4"><h3 className="text-xs text-slate-400">{title}</h3><p className={`mt-2 text-2xl font-bold ${title === "Observed Risk" && report.scores.critical ? "text-rose-300" : "text-emerald-200"}`}>{value}</p><p className="mt-2 text-xs leading-5 text-slate-400">{caption}</p></div>)}</div>
        <p className={`mt-5 rounded-xl border p-4 text-sm leading-6 ${report.scores.critical ? "border-rose-300/40 bg-rose-300/10 text-rose-100" : "border-amber-300/30 bg-amber-300/5 text-amber-100"}`}>{report.scores.assessment} Unknown evidence never counts as safe. Critical warnings cannot be offset by momentum.</p>
        <div className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">{[["Price",money(report.market?.priceUsd)],["Pool liquidity",money(report.market?.liquidityUsd)],["24h volume",money(report.market?.volume24h)],["Market cap (estimate)",money(report.market?.marketCap)]].map(([k,v])=><div key={k}><p className="text-xs text-slate-400">{k}</p><p className="mt-1 break-all">{v}</p></div>)}</div>
        <div className="mt-6 flex flex-wrap gap-3"><button className={button} onClick={share}>Copy report link</button><button className={button} onClick={download}>Download evidence JSON</button><button className={button} onClick={toggleWatch}>{watch.includes(report.address) ? "Remove from watchlist" : "Watch on this device"}</button><button className={button} onClick={()=>{setPrevious(report); setMessage("Comparison saved for this session. Scan a second address to compare.");}}>Keep for comparison</button><Link className={button} href="/#report">Report suspicious activity</Link></div>
        {message && <p role="status" className="mt-4 break-all text-sm text-emerald-200">{message}</p>}
      </section>
      <TokenAudit report={report}/>
      <TokenPriceHistory history={report.history}/>
      {previous && previous.address !== report.address && <section className={panel}><h2 className="text-lg font-semibold">Compare evidence snapshots</h2><div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><caption className="mb-3 text-left text-xs text-slate-400">Scores reflect different retrieval times and coverage. Neither score establishes safety.</caption><thead><tr><th className="p-2">Token</th><th className="p-2">Observed risk</th><th className="p-2">Potential</th><th className="p-2">Coverage</th></tr></thead><tbody>{[previous,report].map(r=><tr key={r.address} className="border-t border-white/10"><td className="max-w-48 break-all p-2">{r.identity.symbol || r.address}</td><td className="p-2">{r.scores.risk}</td><td className="p-2">{r.scores.potential ?? "Unknown"}</td><td className="p-2">{r.scores.coverage}%</td></tr>)}</tbody></table></div></section>}
      <div className="grid gap-6 md:grid-cols-2">{[true,false].map(warnings=><section key={String(warnings)} className={panel}><h2 className={`text-lg font-semibold ${warnings ? "text-rose-200" : "text-emerald-200"}`}>{warnings ? "Warnings & conflicting evidence" : "Positive observed indicators"}</h2><p className="mt-2 text-xs leading-5 text-slate-400">{warnings ? "Capabilities and heuristics are warnings, not accusations." : "Limited observations; these do not cancel security warnings."}</p><ul className="mt-4 space-y-3">{report.checks.filter(c=>warnings ? c.state === "warning" || c.state === "conflict" : isPositive(c, report)).map(c=><li key={c.id} className="rounded-xl border border-white/10 p-3 text-sm"><span className="font-semibold">{c.critical && "Critical · "}{c.title}</span><p className="mt-2 leading-6 text-slate-300">{c.detail}</p></li>)}</ul>{!report.checks.some(c=>warnings ? c.state === "warning" || c.state === "conflict" : isPositive(c, report)) && <p className="mt-4 text-sm text-slate-400">{warnings ? "No warnings observed in the available evidence. Unknown checks remain unresolved." : "No qualifying indicators available."}</p>}</section>)}</div>
      <section className={panel}><h2 className="text-xl font-semibold">Investigation modules</h2><p className="mt-2 text-sm text-slate-400">Observed = a limited fact was retrieved. Unknown = unresolved, never a passed security check.</p><div className="mt-5 space-y-3">{report.checks.map(c=><details key={c.id} className="rounded-xl border border-white/10 bg-black/20"><summary className="flex cursor-pointer items-center justify-between gap-3 p-4 text-sm"><span>{c.title}</span><span className={`shrink-0 rounded-full px-2 py-1 text-xs ${c.state === "observed" ? "bg-emerald-300/10 text-emerald-200" : c.state === "unknown" ? "bg-slate-300/10 text-slate-300" : "bg-rose-300/10 text-rose-200"}`}>{c.state}</span></summary><div className="border-t border-white/10 p-4 text-sm leading-7 text-slate-300"><p>{c.detail}</p><p className="mt-2 text-xs text-slate-400">{c.module} · {c.points ? `${c.points} observed risk points (subject to category cap)` : "No observed risk points"}</p><div className="mt-3 flex flex-wrap gap-3">{c.sources.map(id=>report.sources.find(s=>s.id === id)).filter(s=>!!s).map(s=><Link key={s.id} href={`#source-${s.id}`} className="text-xs text-emerald-300 underline">{s.name}</Link>)}</div></div></details>)}</div></section>
      <section className={panel}><h2 className="text-lg font-semibold">Reviewed community intelligence</h2><p className="mt-3 text-sm leading-6 text-slate-300">{report.community.status === "unavailable" ? "Community database unavailable. No conclusion about prior reports can be drawn." : report.community.cases.length ? "Publication-approved cases matched by exact mint. Review the evidence and responses in context." : "No publication-approved exact-address matches returned (bounded lookup). This does not mean there are no allegations or risks."}</p>{report.community.cases.map(c=><p key={c.caseNumber} className="mt-3 text-sm"><Link href="/case-overview" className="text-emerald-300 underline">{c.caseNumber} · {c.projectName} · {c.status}</Link></p>)}<p className="mt-3 text-sm"><Link className="text-emerald-300 underline" href="/#report">Submit evidence for human review</Link> · <Link className="text-emerald-300 underline" href="/#learn">Learn how to evaluate crypto risk</Link></p></section>
      <section className={panel}><h2 className="text-lg font-semibold">Sources & availability</h2><p className="mt-2 text-sm text-slate-400">Retrieval timestamps show when we asked, not when the provider last observed the token.</p><ul className="mt-4 space-y-4">{report.sources.map(s=><li id={`source-${s.id}`} key={s.id} className="break-words border-t border-white/10 pt-4 text-sm"><div className="flex flex-wrap justify-between gap-2"><Link className="text-emerald-300 underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.name} ↗</Link><span>{s.status}</span></div><p className="mt-2 text-xs text-slate-400">Retrieved {new Date(s.retrievedAt).toUTCString()} · Observation time: {s.sourceTime || "unknown"}</p><p className="mt-1 text-xs leading-6 text-slate-300">{s.detail}</p></li>)}</ul></section>
    </>}
    <section className={panel}><h2 className="text-lg font-semibold">Your research notebook</h2><p className="mt-2 text-sm leading-6 text-slate-400">Local watchlist and last 12 scan summaries, stored only in this browser. No background monitoring or shared watchlist. Changes in evidence coverage can change scores.</p><div className="mt-4 flex flex-wrap gap-2">{watch.map(a=><button key={a} className={`${button} max-w-full break-all font-mono text-xs`} onClick={()=>setAddress(a)}>{a}</button>)}</div><div className="mt-4 space-y-2">{saved.slice(0,6).map((s,i)=><button key={`${s.at}-${i}`} className="block w-full break-all rounded-lg border border-white/10 p-3 text-left text-xs text-slate-300 hover:border-emerald-300" onClick={()=>setAddress(s.address)}>{s.address}<br/><span className="text-slate-400">{new Date(s.at).toUTCString()} · Risk {s.risk}/100 · Coverage {s.coverage}%</span></button>)}</div>{(saved.length > 0 || watch.length > 0) && <button className={`${button} mt-4`} onClick={()=>{setSaved([]);setWatch([]);try{localStorage.removeItem("novagaia-scan-history");localStorage.removeItem("novagaia-watchlist");}catch{/* Optional storage. */}}}>Clear local notebook</button>}</section>
  </div>;
}
