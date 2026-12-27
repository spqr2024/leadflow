import { nenv, connect } from "./env.mjs";
import { spawn } from "node:child_process";
const db = await connect();
await db.query("create schema if not exists engine");
if (nenv.DB_POSTGRESDB_SCHEMA === "engine_check")
  await db.query("create schema if not exists engine_check");
await db.end();
const bin = process.env.N8N_BIN || "runtime/node_modules/n8n/bin/n8n";
const child = spawn(process.execPath, [bin, ...process.argv.slice(2)], {
  env: nenv,
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 1));
