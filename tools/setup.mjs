import { connect, env, config } from "./env.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { provision } from "./roles.mjs";
const db = await connect();
const table =
  env.LF_REIMPORT === "yes"
    ? "engine_check.workflow_entity"
    : "engine.workflow_entity";
try {
  if (
    (await db.query("SELECT to_regclass($1) as existing", [table])).rows[0]
      .existing
  ) {
    const { rowCount } = await db.query(
      "SELECT 1 FROM " + table + " WHERE id LIKE 'LeadFlowDemo000%' LIMIT 1",
    );
    if (rowCount && !process.argv.includes("--upgrade"))
      throw Error(
        "Existing workflows protected. Stop n8n and use bootstrap --upgrade after backup.",
      );
  }
  await db.query("CREATE SCHEMA IF NOT EXISTS engine");
  for (const name of ["001", "002", "003"])
    await db.query(readFileSync("database/" + name + ".sql", "utf8"));
  await db.query(
    "insert into lf.settings values ('secret_hash',encode(sha256(convert_to($1,'UTF8')),'hex')) on conflict(name) do update set value=excluded.value",
    [env.WEBHOOK_SECRET],
  );
  await db.query(
    "insert into lf.settings values('ai',$1) on conflict(name) do update set value=excluded.value",
    [env.OLLAMA_MODEL ? "on" : "off"],
  );
  mkdirSync(".local", { recursive: true });
  writeFileSync(
    ".local/credentials.json",
    JSON.stringify([
      {
        id: "LeadFlowPostgres",
        type: "postgres",
        name: "LeadFlow database",
        data: {
          ...(await provision(db, config, env.N8N_ENCRYPTION_KEY)),
          ssl: "disable",
          allowUnauthorizedCerts: false,
          sshTunnel: false,
        },
      },
    ]),
    { mode: 0o600 },
  );
  console.log("Schema ready");
} finally {
  await db.end();
}
