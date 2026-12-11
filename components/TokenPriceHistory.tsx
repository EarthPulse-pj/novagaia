"use client";

import { useState } from "react";
import type { PriceHistory } from "@/lib/token-intelligence/types";
import { candleSegments } from "@/lib/token-intelligence/history";

const price=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumSignificantDigits:5}).format(n);
const stamp=(n:number)=>new Date(n*1000).toISOString().slice(0,16).replace("T"," ")+" UTC";

export default function TokenPriceHistory({history}:{history:PriceHistory}) {
  const [range,setRange]=useState<"24h"|"7d">("7d");
  const [hoverTime,setHoverTime]=useState<number|null>(null);
  if(!history) return null;
  const cutoff=Date.parse(history.retrievedAt)-(range==="24h"?86400000:7*86400000);
  const candles=history.candles.filter(c=>c.time*1000>=cutoff);
  const selected=candles.find(c=>c.time===hoverTime)??candles[candles.length-1];
  const min=Math.min(...candles.map(c=>c.close)), max=Math.max(...candles.map(c=>c.close));
  const span=max-min || (max || 1)*0.02;
  const first=candles[0]?.time??0,last=candles[candles.length-1]?.time??0;
  const x=(time:number)=>first===last?360:24+(time-first)/(last-first)*672;
  const y=(close:number)=>max===min?120:20+(max-close)/span*200;
  return <section aria-label="Token price history" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-semibold">Price history</h2><p className="mt-2 text-xs text-slate-400">Hourly closing prices · USD · selected pool</p></div>
      <div className="flex gap-2">{(["24h","7d"] as const).map(value=><button key={value} type="button" aria-pressed={range===value} onClick={()=>setRange(value)} className={`rounded-lg border px-4 py-2 text-sm ${range===value?"border-emerald-300 bg-emerald-300/10 text-emerald-200":"border-white/20 text-slate-300"}`}>{value==="7d"?"7 days":"24 hours"}</button>)}</div>
    </div>
    {history.status!=="available" || !candles.length ? <p role="status" className="mt-6 rounded-xl border border-white/10 p-5 text-sm text-slate-400">{history.status!=="available"?history.detail:"No hourly candles in this range. Try 7 days."}</p> : <>
      <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs text-slate-400"><span>Low {price(min)}</span><span>High {price(max)}</span></div>
      <svg viewBox="0 0 720 240" preserveAspectRatio="none" role="img" aria-label={`Hourly token closing prices for ${range}. Missing intervals are not connected.`} tabIndex={0}
        className="mt-3 h-56 w-full rounded-xl bg-black/30 focus:outline-2 focus:outline-emerald-300"
        onPointerMove={event=>{const rect=event.currentTarget.getBoundingClientRect();const target=first+Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width))*(last-first);setHoverTime(candles.reduce((best,c)=>Math.abs(c.time-target)<Math.abs(best.time-target)?c:best).time);}}
        onKeyDown={event=>{if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;event.preventDefault();const index=candles.findIndex(c=>c.time===selected.time);setHoverTime(candles[Math.max(0,Math.min(candles.length-1,index+(event.key==="ArrowRight"?1:-1)))].time);}}>
        <title>Real hourly closing prices in US dollars</title>
        {[20,70,120,170,220].map(v=><line key={v} x1="24" x2="696" y1={v} y2={v} stroke="white" strokeOpacity="0.08"/>)}
        {candleSegments(candles).map((segment,i)=><polyline key={i} points={segment.map(c=>`${x(c.time)},${y(c.close)}`).join(" ")} fill="none" stroke="#6ee7b7" strokeWidth="2" vectorEffect="non-scaling-stroke"/>)}
        {candles.map(c=><circle key={c.time} cx={x(c.time)} cy={y(c.close)} r={c.time===selected.time?5:2.5} fill={c.time===selected.time?"#ffffff":"#6ee7b7"}/>)}
      </svg>
      <div className="mt-3 flex justify-between gap-4 text-xs text-slate-400"><span>{stamp(first)}</span><span className="text-right">{stamp(last)}</span></div>
      <p aria-live="polite" className="mt-4 text-sm text-emerald-200">{stamp(selected.time)} · Close {price(selected.close)} · Volume {price(selected.volume)}</p>
      <p className="mt-2 text-xs text-slate-400">Move over the graph or use arrow keys. Gaps stay blank. The latest candle may change.</p>
    </>}
    <p className="mt-4 text-xs leading-6 text-slate-400">{history.detail} Retrieved {new Date(history.retrievedAt).toUTCString()}.</p>
    {history.pool && <a href="#source-history" className="mt-2 inline-block text-xs text-emerald-300 underline">History source</a>}
  </section>;
}
