import { deliverLive } from "../tools/live.mjs";
import assert from "node:assert/strict";
Object.assign(process.env, {
  HUBSPOT_TOKEN: "mock",
  HUBSPOT_STAGE: "incoming",
  HUBSPOT_PIPELINE: "demo",
  GOOGLE_TOKEN: "mock",
  SHEET_ID: "demo",
  TELEGRAM_TOKEN: "mock",
  MANAGER_CHAT_ID: "-111",
});
const calls = [];
global.fetch = async (url, opts) => {
  calls.push([url, opts]);
  return Response.json({
    values: [["lead_id"], ["9"], ["1"]],
    results: [{ id: "1" }],
    updatedRange: "Leads!A2:F2",
    result: { message_id: 101 },
  });
};
const p = {
  lead_id: 1,
  service: "interior",
  budget: 3000,
  email: "demo@example.org",
  name: "Alex",
  priority: "A",
  manager: "Demo",
  score: 90,
  comment: "private",
};
for (const channel of ["crm", "sheets", "telegram"])
  assert.equal((await deliverLive(channel, "lead/1", p)).code, 200);
assert.equal(calls.length, 6);
assert.ok(calls[1][1].body.includes("leadflow_id"));
assert.ok(decodeURIComponent(calls[4][0]).includes("Leads!A3:F3"));
assert.doesNotMatch(calls[5][1].body, /private|example.org/);
global.fetch = async () =>
  Response.json({}, { status: 429, headers: { "retry-after": "120" } });
assert.equal((await deliverLive("crm", "lead/1", p)).wait, 120);
global.fetch = async () => {
  throw Error();
};
assert.equal((await deliverLive("telegram", "lead/1", p)).code, 408);
global.fetch = async () =>
  Response.json({ values: [["lead_id"], ["1"], ["1"]] });
assert.equal((await deliverLive("sheets", "lead/1", p)).code, 409);
let append = false;
global.fetch = async (url, options) => {
  if (options.method === "GET") return Response.json({ values: [["lead_id"]] });
  append = url.includes(":append?") && options.method === "POST";
  return Response.json({ updates: { updatedRange: "Leads!A2:F2" } });
};
assert.equal((await deliverLive("sheets", "lead/1", p)).code, 200);
assert.ok(append);
const started = Date.now();
global.fetch = async (url, { signal }) => {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 2100);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(Error("cancelled"));
      },
      { once: true },
    );
  });
  return Response.json({ results: [{ id: "1" }] });
};
assert.equal((await deliverLive("crm", "lead/1", p)).code, 200);
const elapsed = Date.now() - started;
assert.ok(elapsed > 6000 && elapsed < 14500);
const cancelStart = Date.now();
assert.equal(
  (await deliverLive("crm", "lead/1", p, AbortSignal.timeout(50))).code,
  503,
);
assert.ok(Date.now() - cancelStart < 1800);
console.log(
  "PASS provider stubs, sorted and duplicate rows, append, cancellation, slow CRM ms",
  elapsed,
);
