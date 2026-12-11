import Link from "next/link";
import type { AuditMetric, ScanReport } from "@/lib/token-intelligence/types";

function Metric({title,metric,unit}:{title:string;metric:AuditMetric;unit:string}) {
  return <div className="min-w-0 rounded-xl border border-white/10 bg-black/30 p-4">
    <h3 className="text-xs text-slate-400">{title}</h3>
    <p className={`mt-2 text-xl font-semibold ${metric.state === "warning" || metric.state === "conflict" ? "text-amber-200" : "text-emerald-200"}`}>
      {metric.value === null ? metric.state === "conflict" ? "Conflicting" : "Unknown" : `${metric.value.toLocaleString("en-US")}${unit}`}
    </p>
    <p className="mt-1 text-xs text-slate-400">{metric.state === "observed" ? "Limited observation" : metric.state === "warning" ? "Review this evidence" : "Incomplete evidence"}</p>
    <details className="mt-3 text-xs leading-6 text-slate-300"><summary className="cursor-pointer text-emerald-300">What does this mean?</summary>
      <p className="mt-2">{metric.detail}</p><div className="mt-2 flex flex-wrap gap-3">{metric.sources.map(id=><Link key={id} href={`#source-${id}`} className="underline">Source: {id}</Link>)}</div>
    </details>
  </div>;
}

export default function TokenAudit({report}:{report:ScanReport}) {
  const audit=report.audit, explanation=report.rugExplanation;
  if(!audit || !explanation) return null;
  const groups: [string,string[]][] = [["Observed concerns",explanation.warnings],["Limited mitigating observations",explanation.mitigating],["What prevents a clear conclusion",explanation.gaps]];
  return <>
    <section aria-label="Token audit" className="rounded-2xl border border-emerald-300/20 bg-white/[0.03] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs uppercase tracking-widest text-emerald-300">On-chain audit</p><h2 className="mt-2 text-xl font-semibold">Launch, ownership & early activity</h2></div>
        <p className="max-w-sm text-xs leading-6 text-slate-400">Unknown never means 0%. Early acquisitions are candidates for review, not proof of bots or bundles.</p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-white/10 bg-black/30 p-4">
          <h3 className="text-xs text-slate-400">Token created</h3><p className="mt-2 break-words text-base font-semibold text-emerald-200">{audit.createdAt ? new Date(audit.createdAt).toUTCString() : "Unknown"}</p>
          <p className="mt-2 text-xs leading-6 text-slate-400">{audit.creationBasis === "protocol-record" ? "Official protocol creation-slot record + blockchain block time." : audit.creationBasis === "mint-initialization" ? "Successful mint initialization transaction." : "No verified creation record in the bounded history. Pool age is different."}</p>
          {audit.creationSignature && <Link href={`https://explorer.solana.com/tx/${audit.creationSignature}`} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs text-emerald-300 underline">View creation transaction ↗</Link>}
        </div>
        <Metric title="Dev / attributed wallet holdings" metric={audit.developerHoldings} unit="%"/>
        {audit.topTenHolders && <Metric title="Top 10 holdings · source definition" metric={audit.topTenHolders} unit="%"/>}
        <Metric title="Number of holders" metric={audit.holderCount} unit=""/>
        <Metric title="Bundles · coordination candidates" metric={audit.bundles} unit=" candidate tx"/>
        <Metric title="Snipers · early acquisition candidates" metric={audit.snipers} unit=" candidate wallets"/>
        <div className="min-w-0 rounded-xl border border-white/10 bg-black/30 p-4">
          <h3 className="text-xs text-slate-400">Research coverage</h3><p className="mt-2 text-xl font-semibold text-emerald-200">{audit.activity.sampledTransactions} verified tx sampled</p>
          <p className="mt-2 text-xs leading-6 text-slate-400">{audit.activity.detail} Early activity is examined within the creation slot plus {audit.activity.earlyWindowSlots} slots.</p>
        </div>
      </div>
      <p className="mt-4 break-all text-xs leading-6 text-slate-400">{audit.creator ? <>Attributed wallet: <Link href={`https://explorer.solana.com/address/${audit.creator}`} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline">{audit.creator}</Link>. Basis: {audit.creatorBasis}. This does not identify every developer-controlled wallet.</> : "Developer / creator wallet attribution is unresolved."}</p>
      <Link href={`https://explorer.solana.com/address/${report.address}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-xl border border-white/20 px-4 py-3 text-sm text-emerald-300">View public on-chain activity ↗</Link>
    </section>
    {report.auditReferences?.length>0 && <section aria-label="Public audit references" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <h2 className="text-xl font-semibold">Public audit references</h2>
      <p className="mt-2 text-sm text-slate-400">Original source values, separate from NovaGaia checks. Wallet definitions and update times may differ.</p>
      <p className="mt-3 text-xs leading-6 text-slate-300">Some websites show audits without offering those figures through a permitted public API. Those links are for manual comparison, not failed checks. Bundler and sniper percentages are not supplied by the connected audit feed.</p>
      <div className="mt-4 flex flex-wrap gap-3" aria-label="Manual audit comparisons">{report.auditReferences.filter(r=>r.status==="reference-only").map(r=><Link key={r.provider} href={r.url} target="_blank" rel="noopener noreferrer" title={r.note} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-emerald-300 underline">Compare on {r.provider} ↗</Link>)}</div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
        <caption className="mb-3 text-left text-xs text-slate-400">Not reported means the source omitted a value. Not supplied means the feed does not offer that metric. Neither means 0%. Old figures stay labeled stale.</caption>
        <thead><tr>{["Source","Dev","Top 10","Bundlers","Snipers","Status"].map(t=><th key={t} className="p-3">{t}</th>)}</tr></thead>
        <tbody>{report.auditReferences.filter(r=>r.status!=="reference-only").map(r=><tr key={r.provider} className="border-t border-white/10 align-top">
          <td className="max-w-72 p-3"><Link href={r.url} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline">{r.provider} ↗</Link>
            <p className="mt-2 text-xs text-slate-400">Holder update: {r.updatedAt?new Date(r.updatedAt).toUTCString():"Unknown"}</p>
            <details className="mt-2 text-xs leading-6 text-slate-400"><summary className="cursor-pointer">Source details</summary><p>{r.note}</p><p>Retrieved: {r.retrievedAt?new Date(r.retrievedAt).toUTCString():"No API value fetched"}</p><p>Holder data updated: {r.updatedAt?new Date(r.updatedAt).toUTCString():"Unknown"}</p></details></td>
          {[r.devPercent,r.topTenPercent,r.bundlerPercent,r.sniperPercent].map((v,i)=><td key={i} className="p-3">{v!==null?`${v}%`:i>=2?"Not supplied":r.status==="unavailable"?"No response":"Not reported"}</td>)}
          <td className={`p-3 text-xs ${r.status==="stale"?"text-amber-200":"text-slate-400"}`}>{r.status==="stale"?"Stale holder data":r.status}
            {r.status==="unavailable" && <p className="mt-2">{report.sources.find(s=>s.id==="gecko-info")?.detail??r.note}</p>}
          </td>
        </tr>)}</tbody>
      </table></div>
    </section>}
    <section aria-label="Rug-pull evidence explanation" className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.03] p-5 sm:p-6">
      <p className="text-xs uppercase tracking-widest text-amber-200">Rug-pull evidence assessment</p><h2 className="mt-2 text-xl font-semibold">{explanation.headline}</h2>
      <p className="mt-3 text-sm leading-7 text-slate-300">{explanation.conclusion}</p>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">{groups.map(([title,items])=><div key={title} className="min-w-0">
        <h3 className="text-sm font-semibold text-amber-100">{title}</h3><ul className="mt-3 space-y-3 text-sm leading-6 text-slate-300">{items.map((item,i)=><li key={i} className="rounded-lg border border-white/10 p-3">{item}</li>)}</ul>
        {items.length === 0 && <p className="mt-3 text-sm text-slate-400">No qualifying observation in this snapshot.</p>}
      </div>)}</div>
      <p className="mt-5 text-xs leading-6 text-slate-400">A high holder count does not prove broad ownership. Current wallet holdings do not reveal all historical sales or related wallets. Momentum cannot cancel security warnings. Confirmed fraud requires human review.</p>
    </section>
  </>;
}
