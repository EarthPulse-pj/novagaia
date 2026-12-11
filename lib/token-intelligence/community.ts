import type { ScanReport } from "./types";
import { array, object, string } from "./providers";

export type CommunityStore = {
  reportIds(address: string, signal: AbortSignal): Promise<{ data: unknown; error: unknown }>;
  publicCases(ids: string[], signal: AbortSignal): Promise<{ data: unknown; error: unknown }>;
};

export async function lookupCommunity(address: string, store: CommunityStore): Promise<ScanReport["community"]> {
  const checkedAt = new Date().toISOString();
  const signal = AbortSignal.timeout(8000);
  try {
    const reports = await store.reportIds(address, signal);
    if (reports.error || !Array.isArray(reports.data)) throw new Error("Database unavailable");
    const ids = array(reports.data).map(object).map(r=>string(r.id)).filter((id): id is string=>!!id).slice(0,50);
    if (!ids.length) return { status: "available", checkedAt, reason: null, cases: [] };
    const result = await store.publicCases(ids,signal);
    if (result.error || !Array.isArray(result.data)) throw new Error("Database unavailable");
    const cases = array(result.data).map(object).filter(c=>{
      const p = object(c.publication_checklist);
      return ["published","response","update","cleared"].includes(String(c.status))
        && p.caseReview === true && p.evidenceReviewed === true && p.riskAssessmentReviewed === true && p.publicDisclosureReady === true;
    }).slice(0,20).map(c=>({ caseNumber: `NG-BL-${String(c.case_number).padStart(4,"0")}`, projectName: string(c.subject) ?? "Unspecified subject", status: String(c.status) }));
    return { status: "available", checkedAt, reason: null, cases };
  } catch {
    return { status: "unavailable", checkedAt, reason: signal.aborted ? "timeout" : "database", cases: [] };
  }
}

export async function communityEvidence(address: string): Promise<ScanReport["community"]> {
  // Use only approved published cases. Never return raw submissions, contacts, attachments or private notes.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return { status: "unavailable", checkedAt: new Date().toISOString(), reason: "configuration", cases: [] };
  try {
    const { supabaseAdmin } = await import("../supabase-admin");
    return lookupCommunity(address, {
      reportIds: async (mint,signal) => await supabaseAdmin.from("threat_reports").select("id").eq("contract_address",mint).limit(50).abortSignal(signal),
      publicCases: async (ids,signal) => await supabaseAdmin.from("blacklist_cases").select("case_number, subject, status, publication_checklist")
        .in("report_id",ids).in("status",["published","response","update","cleared"]).limit(20).abortSignal(signal),
    });
  } catch { return { status: "unavailable", checkedAt: new Date().toISOString(), reason: "database", cases: [] }; }
}
