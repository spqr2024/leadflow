import { connect, env, config } from "./env.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const db = await connect();
try {
  await db.query("CREATE SCHEMA IF NOT EXISTS engine");
  for (const name of ["001", "002"])
    await db.query(readFileSync("database/" + name + ".sql", "utf8"));
  await db.query(
    "insert into lf.settings values ('secret_hash',encode(sha256(convert_to($1,'UTF8')),'hex')) on conflict(name) do update set value=excluded.value",
    [env.WEBHOOK_SECRET],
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
          ...config,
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
