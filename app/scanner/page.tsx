import type { Metadata } from "next";
import Link from "next/link";
import TokenScanner from "@/components/TokenScanner";

export const metadata: Metadata = {
  title: "Token Intelligence Scanner | NovaGaia",
  description: "Free Solana token evidence: contract controls, liquidity, market activity and transparent unknowns. No wallet connection required.",
};
export default async function ScannerPage({ searchParams }: { searchParams: Promise<{ address?: string | string[] }> }) {
  const params = await searchParams;
  const initialAddress = typeof params.address === "string" ? params.address.slice(0,100) : "";
  return <main className="min-h-screen bg-[#020605] px-4 py-8 text-white sm:px-6">
    <div className="mx-auto max-w-6xl">
      <nav aria-label="Scanner navigation" className="mb-12 flex flex-wrap items-center justify-between gap-4 text-sm">
        <Link href="/" className="text-xl font-bold"><span className="text-emerald-300">Nova</span>Gaia</Link>
        <div className="flex flex-wrap gap-5"><Link href="/#operation-blacklist">Our principles</Link><Link href="/case-overview">Reviewed cases</Link><Link href="/#learn">Learn</Link><Link href="/#report">Submit evidence</Link></div>
      </nav>
      <header className="mb-10 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-300">Operation Blacklist V2.0 · Public intelligence</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-6xl">Follow the evidence.<br/><span className="text-emerald-300">Understand the risk.</span></h1>
        <p className="mt-5 text-base leading-7 text-slate-300">Investigate a Solana token with public blockchain and market data. Free, read-only research. No account or wallet connection.</p>
      </header>
      <TokenScanner initialAddress={initialAddress}/>
      <footer className="mt-12 border-t border-white/10 py-8 text-sm leading-7 text-slate-400">
        <p>We don&apos;t blacklist people or tokens. We document evidence.</p>
        <p>NVGAI, NOVAPX1 and sponsors receive the same checks. Only human-reviewed evidence can support a confirmed fraud finding. No safety or profit guarantees.</p>
      </footer>
    </div>
  </main>;
}
