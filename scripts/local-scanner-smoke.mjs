import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = new URL(process.env.SCANNER_BASE_URL || "http://127.0.0.1:3100");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Smoke tests must target localhost");
const results = [];
async function check(path, expected, options={}) {
  const response = await fetch(new URL(path,base),{signal:AbortSignal.timeout(30000),...options});
  assert.equal(response.status,expected,`${options.method || "GET"} ${path}`);
  results.push({path,method:options.method||"GET",expected,status:response.status});
}
await check("/scanner",200);
await check("/api/token-intelligence?address=not-an-address",400);
await check("/api/token-intelligence?chain=ethereum&address=So11111111111111111111111111111111111111112",400);
await check("/api/token-intelligence",200,{method:"HEAD"});
await check("/api/token-intelligence",405,{method:"POST"});
for (const name of ["risk-assessment","promoter-assessment"]) {
  await check(`/api/blacklist/${name}?case_id=auth-smoke-test`,401);
  await check(`/api/blacklist/${name}`,401,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({case_id:"auth-smoke-test"})});
}
await mkdir("docs/evidence",{recursive:true});
await writeFile("docs/evidence/local-api-smoke.json",JSON.stringify({runAt:new Date().toISOString(),note:"Unauthenticated local requests. Assessment writes must be rejected before reaching the database.",results},null,2)+"\n");
console.log(`${results.length} local route / authorization checks passed.`);
