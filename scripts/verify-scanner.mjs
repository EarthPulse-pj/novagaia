import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const checks = [
  ["deterministic-tests", ["scripts/test-scanner.mjs"]],
  ["typescript", ["node_modules/typescript/bin/tsc", "--noEmit"]],
  ["changed-code-lint", ["node_modules/eslint/bin/eslint.js", "lib/token-intelligence", "app/scanner", "app/api/token-intelligence", "components/TokenScanner.tsx", "components/TokenAudit.tsx", "components/OperationBlacklist.tsx", "components/Navbar.tsx", "components/Tokenomics.tsx", "app/admin/blacklist/page.tsx", "components/Learn.tsx", "app/api/blacklist/risk-assessment/route.ts", "app/api/blacklist/promoter-assessment/route.ts", "scripts", "tests"]],
  ["repository-lint", ["node_modules/eslint/bin/eslint.js", "--format", "json"]],
];
const results = [];
for (const [name,args] of checks) {
  const result = spawnSync(process.execPath,args,{encoding:"utf8",maxBuffer:5_000_000});
  const row = {name,exitCode:result.status,log:(result.stdout+result.stderr).slice(-12000)};
  if (name === "repository-lint") {
    const files = JSON.parse(result.stdout || "[]").filter(f=>f.messages.length).map(f=>({file:f.filePath.replace(process.cwd()+"\\",""),errors:f.errorCount,warnings:f.warningCount}));
    row.log = JSON.stringify(files,null,2);
  }
  results.push(row); console.log(`${name}: exit ${result.status}`);
}
mkdirSync("docs/evidence",{recursive:true});
writeFileSync("docs/evidence/verification.json",JSON.stringify({runAt:new Date().toISOString(),note:"Production build and local/browser smoke outcomes are reported separately in the test report.",results},null,2)+"\n");
if (results.some(r=>r.exitCode !== 0)) process.exitCode=1;
