// Read-only verification of the existing website database; never prints credentials or report contents.
import { createClient } from "@supabase/supabase-js";
import { mkdir,writeFile } from "node:fs/promises";
process.loadEnvFile(".env.local");
const configured=!!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SECRET_KEY;
const evidence={checkedAt:new Date().toISOString(),configured,tables:[],approvedLookup:null};
if(configured){
 const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 for(const table of ["threat_reports","blacklist_cases"]){
  const start=Date.now();const r=await client.from(table).select("id",{count:"exact",head:true}).abortSignal(AbortSignal.timeout(15000));
  evidence.tables.push({table,status:r.status,success:!r.error,errorCode:r.error?.code||null,durationMs:Date.now()-start});
 }
 const cases=await client.from("blacklist_cases").select("report_id,publication_checklist").in("status",["published","response","update","cleared"]).limit(20).abortSignal(AbortSignal.timeout(15000));
 const approved=(cases.data||[]).filter(c=>{const p=c.publication_checklist;return p?.caseReview===true&&p.evidenceReviewed===true&&p.riskAssessmentReviewed===true&&p.publicDisclosureReady===true;});
 const ids=approved.map(c=>c.report_id).filter(id=>typeof id==="string");
 evidence.approvedLookup={querySucceeded:!cases.error,approvedCasesInSample:approved.length,matchingPublicMintAvailable:false};
 if(ids.length){const reports=await client.from("threat_reports").select("contract_address").in("id",ids).limit(20).abortSignal(AbortSignal.timeout(15000));evidence.approvedLookup.matchingPublicMintAvailable=!!reports.data?.some(r=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(r.contract_address||""));
 // Only addresses already eligible for public publication are written to the local verification artifact.
 evidence.approvedLookup.publicMints=(reports.data||[]).map(r=>r.contract_address).filter(a=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a||""));}
}
await mkdir("docs/evidence",{recursive:true});await writeFile("docs/evidence/community-connectivity.json",JSON.stringify(evidence,null,2)+"\n");console.log(JSON.stringify(evidence));
