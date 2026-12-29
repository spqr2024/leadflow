import { spawnSync } from "node:child_process";
import { unlinkSync } from "node:fs";
function run(...args) {
  const r = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (r.status !== 0) throw Error("Bootstrap failed: " + args[0]);
}
const upgrade = process.argv.includes("--upgrade");
if (upgrade)
  run(
    "tools/n8n.mjs",
    "export:workflow",
    "--all",
    "--output=.local/before-" + Date.now() + ".json",
  );
run("tools/setup.mjs", ...(upgrade ? ["--upgrade"] : []));
try {
  run("tools/n8n.mjs", "import:credentials", "--input=.local/credentials.json");
} finally {
  unlinkSync(".local/credentials.json");
}
run("tools/n8n.mjs", "import:workflow", "--separate", "--input=workflows/");
for (let i = 1; i <= 5; i++)
  run("tools/n8n.mjs", "publish:workflow", "--id=LeadFlowDemo000" + i);
