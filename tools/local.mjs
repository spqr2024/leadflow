import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
mkdirSync(".local", { recursive: true });
if (!existsSync(".env")) {
  const secret = () => randomBytes(32).toString("hex");
  writeFileSync(
    ".env",
    [
      "POSTGRES_PASSWORD=" + secret(),
      "N8N_ENCRYPTION_KEY=" + secret(),
      "WEBHOOK_SECRET=" + secret(),
      "POSTGRES_USER=leadflow",
      "POSTGRES_DB=leadflow",
      "PGPORT=55439",
      "N8N_PORT=5678",
    ].join("\n") + "\n",
    { mode: 0o600, flag: "wx" },
  );
}
process.loadEnvFile();
const databaseDir = resolve(".local/pg");
const db = new EmbeddedPostgres({
  databaseDir,
  port: +process.env.PGPORT,
  user: "leadflow",
  password: process.env.POSTGRES_PASSWORD,
  persistent: true,
  authMethod: "scram-sha-256",
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
});
if (!existsSync(databaseDir + "/PG_VERSION")) await db.initialise();
await db.start();
try {
  await db.createDatabase("leadflow");
} catch (e) {
  if (e.code !== "42P04") throw e;
}
console.log("Local PostgreSQL ready");
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, async () => {
    await db.stop();
    process.exit();
  });
