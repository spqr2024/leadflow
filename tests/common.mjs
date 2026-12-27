import { env, connect } from "../tools/env.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
export const db = await connect();
export const rows = async (sql, ...p) => (await db.query(sql, p)).rows;
export const one = async (...p) => (await rows(...p))[0];
export const event = JSON.parse(readFileSync("examples/events.json"))[0];
export function fresh(extra = {}) {
  const id = crypto.randomUUID();
  return {
    ...event,
    email: id + "@example.org",
    created_at: new Date().toISOString(),
    ...extra,
    event_id: id,
    request_id: id,
  };
}
export async function post(b, expected = 202, secret = env.WEBHOOK_SECRET) {
  const r = await fetch(
    "http://127.0.0.1:" + (env.N8N_PORT || 5678) + "/webhook/leadflow/v1",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-webhook-secret": secret,
      },
      body: JSON.stringify(b),
      signal: AbortSignal.timeout(18000),
    },
  );
  const result = await r.json().catch(() => ({}));
  assert.equal(
    r.status,
    expected,
    JSON.stringify([r.status, result.status || result.message, expected]),
  );
  if (expected === 202 || expected === 200)
    assert.equal(result.event_id, b.event_id);
  return result.lead_id;
}
export const sleep = (t) => new Promise((r) => setTimeout(r, t));
export async function until(f, ms = 90000) {
  const start = Date.now();
  do {
    if (await f()) return;
    await sleep(1000);
  } while (Date.now() - start < ms);
  throw Error("Timed out: " + f.toString());
}
