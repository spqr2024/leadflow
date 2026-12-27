import { connect, config } from "./env.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const db = await connect();
const tables = [
  "settings",
  "contacts",
  "events",
  "leads",
  "deliveries",
  "audit",
  "reports",
  "mock",
  "faults",
];
const file =
  config.database === "leadflow"
    ? ".local/demo-backup.json"
    : ".local/restore-test.json";
try {
  if (
    !["leadflow", "leadflow_restore_test"].includes(config.database) ||
    !["127.0.0.1", "db"].includes(config.host)
  )
    throw Error("Local demo only");
  const mode = process.argv[2];
  if (!["backup", "restore", "reset"].includes(mode))
    throw Error("Use backup, reset or restore");
  await db.query("begin isolation level repeatable read");
  if (mode === "backup") {
    const data = {};
    for (const t of tables)
      data[t] = (
        await db.query("select row_to_json(x) entry from lf." + t + " x")
      ).rows.map((r) => r.entry);
    mkdirSync(".local", { recursive: true });
    writeFileSync(file, JSON.stringify(data), { mode: 0o600 });
  } else {
    if (
      process.argv[3] !== "--confirm-local-demo" ||
      process.env.ALLOW_REAL_DELIVERY === "approved"
    )
      throw Error("Local demo confirmation required");
    const snapshot = JSON.parse(readFileSync(file, "utf8"));
    if (mode === "reset") {
      await db.query(
        "truncate " +
          tables
            .slice(1)
            .map((t) => "lf." + t)
            .join(",") +
          " restart identity",
      );
    } else {
      for (const t of tables.slice(1)) {
        if ((await db.query("select 1 from lf." + t + " limit 1")).rowCount)
          throw Error("Restore only into empty demo");
        await db.query(
          "insert into lf." +
            t +
            " overriding system value select * from jsonb_populate_recordset(null::lf." +
            t +
            ",$1::jsonb)",
          [JSON.stringify(snapshot[t])],
        );
        if (["contacts", "events", "deliveries", "audit"].includes(t))
          await db.query(
            "select setval(pg_get_serial_sequence('lf." +
              t +
              "','id'),coalesce(max(id),1),count(*)>0) from lf." +
              t,
          );
      }
      for (const r of snapshot.settings)
        if (r.name !== "secret_hash")
          await db.query(
            "insert into lf.settings values($1,$2) on conflict(name) do update set value=excluded.value",
            [r.name, r.value],
          );
    }
  }
  await db.query("commit");
  console.log(mode, "complete");
} finally {
  await db.end();
}
