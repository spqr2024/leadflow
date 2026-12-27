import { connect, config } from "../tools/env.mjs";
import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const source = await connect();
try {
  await source.query("create database leadflow_restore_test");
} finally {
  await source.end();
}
config.database = "leadflow_restore_test";
const db = await connect();
try {
  await db.query(readFileSync("database/001.sql", "utf8"));
  await db.query(
    "create table lf.mock(channel text,task text,attempts int,accepted int,primary key(channel,task));create table lf.faults(channel text,task text,mode text,remaining int,primary key(channel,task));",
  );
  copyFileSync(".local/demo-backup.json", ".local/restore-test.json");
  const expected = JSON.parse(readFileSync(".local/restore-test.json")).events;
  for (const mode of ["restore", "reset", "restore"]) {
    const r = spawnSync(
      process.execPath,
      ["tools/snapshot.mjs", mode, "--confirm-local-demo"],
      {
        stdio: "inherit",
        env: { ...process.env, POSTGRES_DB: config.database },
      },
    );
    assert.equal(r.status, 0);
    assert.equal(
      (await db.query("select id from lf.events")).rowCount,
      mode === "reset" ? 0 : expected.length,
    );
  }
  console.log("PASS isolated database round trip", expected.length);
} finally {
  await db.end();
}
