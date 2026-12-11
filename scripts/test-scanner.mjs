import { spawnSync } from "node:child_process";

for (const args of [["node_modules/typescript/bin/tsc", "-p", "tsconfig.scanner.json"], ["--test", "tests/token-intelligence.test.mjs"]]) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
