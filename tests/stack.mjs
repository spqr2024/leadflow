import { db, one, rows, fresh, post, sleep, until } from "./common.mjs";
import { env, nenv } from "../tools/env.mjs";
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, createWriteStream } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { once } from "node:events";
const root = resolve(env.FORMA_PATH),
  dir = mkdtempSync(resolve(".local/stack-"));
const endpoint = "http://127.0.0.1:5678/webhook/leadflow/v1";
const url = "http://127.0.0.1:3279";
let forma, n8n;
function start(bin, args, cwd, environment) {
  const child = spawn(process.execPath, [bin, ...args], {
    cwd,
    env: environment,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const log = createWriteStream(dir + "/" + child.pid + ".log");
  child.stdout.pipe(log);
  child.stderr.pipe(log, { end: false });
  return child;
}
async function stop(p) {
  if (p && p.exitCode === null && !p.killed) {
    const exit = once(p, "exit");
    p.kill();
    await exit;
  }
}
async function up() {
  forma = start("run.mjs", [], root, {
    ...env,
    DB_DIRECTORY: dir,
    DEMO_MODE: "true",
    LIBSQL_URL: "",
    DELIVERY_MODE: "leadflow",
    PORT: "3279",
    WEBHOOK_URL: endpoint,
  });
  await until(
    async () =>
      fetch(url + "/en")
        .then((r) => r.ok)
        .catch(() => false),
    50000,
  );
}
async function engine() {
  n8n = start(
    env.N8N_BIN || "runtime/node_modules/n8n/bin/n8n",
    ["start"],
    process.cwd(),
    nenv,
  );
  await until(
    () =>
      fetch("http://127.0.0.1:5678/healthz/readiness")
        .then((r) => r.ok)
        .catch(() => false),
    120000,
  );
  await sleep(4500);
}
async function check(id) {
  const r = await one(
    "select count(*) n from lf.deliveries where lead_id=$1 and state='sent' and task like 'lead/%'",
    id,
  );
  return r.n === "3";
}
try {
  assert.equal(
    await fetch("http://127.0.0.1:5678/healthz")
      .then(() => true)
      .catch(() => false),
    false,
    "Start with demo n8n stopped",
  );
  await up();
  const {
    event_id,
    created_at,
    source,
    estimate_max_usd,
    estimate_min_usd,
    ...data
  } = fresh();
  const request = () =>
    fetch(url + "/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  const pair = await Promise.all([request(), request()]);
  assert.deepEqual(pair.map((x) => x.status).sort(), [200, 201]);
  const sqlite = new DatabaseSync(dir + "/demo.sqlite", { readOnly: true });
  const read = () =>
    sqlite.prepare("select state,attempt,event from leads").get();
  await until(() => read()?.state === "retry");
  assert.equal(sqlite.prepare("select count(*) n from leads").get().n, 1);
  const event = JSON.parse(read().event);
  assert.deepEqual(
    [event.estimate_min_usd, event.estimate_max_usd],
    [3000, 3450],
  );
  console.log("Saved once while n8n unavailable");
  await stop(forma);
  await engine();
  await up();
  await until(() => read().state === "sent", 135000);
  assert.deepEqual(JSON.parse(read().event), event);
  const id = (await one("select id from lf.events where event_id=$1", event_id))
    .id;
  await stop(n8n);
  console.log("Restarting n8n with accepted work", id);
  await engine();
  await until(() => check(id), 120000);
  const summary = await one(
    "select score,priority from lf.leads where id=$1",
    id,
  );
  assert.deepEqual(summary, { score: 90, priority: "A" });
  assert.equal(
    (
      await one(
        "select sum(accepted) n from lf.mock where task=$1",
        "lead/" + id,
      )
    ).n,
    "3",
  );
  assert.equal((await post(event, 200)).toString(), id);
  const result = {
    sqlite: read().state,
    attempts: read().attempt,
    id,
    ...summary,
    channels: 3,
  };
  console.log("PASS integrated restart", result);
  writeFileSync(".local/stack.json", JSON.stringify(result));
  sqlite.close();
} finally {
  await stop(forma);
  await stop(n8n);
  await db.end();
}
