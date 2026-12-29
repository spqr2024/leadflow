import { fresh, db, one, rows, post, until } from "./common.mjs";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
const result = {};
const pass = (k, v) => {
  result[k] = v;
  console.log(k, v);
  mkdirSync(".local", { recursive: true });
  writeFileSync(".local/results.json", JSON.stringify(result, null, 2));
};
if (
  Object.entries(process.env).some(
    ([k, v]) => k.startsWith("LIVE_") && v === "yes",
  )
)
  throw Error("Use a dedicated demo");
try {
  const b = fresh();
  await post(b, 401, "incorrect");
  await post({ ...b, area_m2: 19 }, 422);
  await post({ ...b, comment: "x".repeat(34000) }, 413);
  await post({ ...b, request_id: crypto.randomUUID() }, 422);
  pass("validation", "401, 422, 413, mismatched ID");
  const id = await post(b);
  for (let i = 0; i < 5; i++) assert.equal(await post(b, 200), id);
  await post({ ...b, estimate_min_usd: 2900 }, 409);
  assert.equal(
    (
      await one(
        "select payload->>'estimate_min_usd' value from lf.events where id=$1",
        id,
      )
    ).value,
    "3000",
  );
  const id2 = await post(fresh({ email: b.email.toUpperCase() }));
  const fault = async (n, c, mode, times) =>
    rows(
      "insert into lf.faults values($1,$2,$3,$4)",
      c,
      "lead/" + n,
      mode,
      times,
    );
  const err = await post(fresh());
  await fault(err, "crm", "503", 2);
  const lost = await post(fresh());
  await fault(lost, "telegram", "lost", 1);
  const ids = [];
  const events = Array.from({ length: 20 }, () => fresh());
  for (const e of events) ids.push(await post(e));
  for (const e of events.slice(0, 5)) await post(e, 200);
  for (const area_m2 of [19, 1001, 20.5]) await post(fresh({ area_m2 }), 422);
  const more = [];
  for (const area_m2 of [20, 1000])
    more.push(await post(fresh({ locale: "uk", area_m2 })));
  const consultation = await post(
    fresh({
      service: "consultation",
      area_m2: null,
      package: null,
      timeline: "flexible",
      estimate_min_usd: 90,
      estimate_max_usd: 90,
    }),
  );
  more.push(consultation);
  const done = async (list) =>
    Number(
      (
        await one(
          "select count(*) n from lf.deliveries where lead_id=any($1) and state='sent' and task like 'lead/%'",
          list,
        )
      ).n,
    ) ===
    list.length * 3;
  await until(() => done([id, id2, ...ids, ...more]), 150000);
  const lead = await one(
    "select priority,score,duplicates,contact,reasons from lf.leads join lf.events using(id) where id=$1",
    id,
  );
  assert.deepEqual([lead.priority, lead.score, lead.duplicates], ["A", 90, 5]);
  assert.equal(
    (await one("select contact from lf.leads where id=$1", id2)).contact,
    lead.contact,
  );
  assert.equal(
    (await one("select priority from lf.leads where id=$1", consultation))
      .priority,
    "C",
  );
  pass("score", lead);
  assert.equal(
    (
      await one(
        "select count(distinct external_id) n from lf.deliveries where lead_id=any($1) and channel='crm'",
        [id, id2],
      )
    ).n,
    "2",
  );
  assert.equal(
    (
      await one(
        "select sum(attempts) n from lf.mock where task=$1",
        "lead/" + id,
      )
    ).n,
    "3",
  );
  assert.equal(
    (await one("select sum(duplicates) n from lf.events where id=any($1)", ids))
      .n,
    "5",
  );
  const counts = await rows(
    "select channel,sum(accepted) n from lf.mock where task=any($1) group by channel",
    ids.map((n) => "lead/" + n),
  );
  assert.deepEqual(
    counts.map((c) => c.n),
    ["20", "20", "20"],
  );
  pass("batch", counts);
  pass("contact", "one contact and two deals");
  pass(
    "boundaries",
    "20, 1000, consultation C, Ukrainian, duplicate and conflict",
  );
  const job = async (n, c) =>
    one(
      "select * from lf.deliveries where task=$1 and channel=$2",
      "lead/" + n,
      c,
    );
  await until(async () => (await job(lost, "telegram"))?.state === "manual");
  assert.equal((await job(lost, "telegram")).attempts, 1);
  pass("lostReceipt", "manual, one Telegram attempt");
  for (let i = 1; i <= 2; i++) {
    await until(async () => {
      const j = await job(err, "crm");
      return j?.attempts > i || (j?.state === "retry" && j.attempts === i);
    });
    await rows(
      "update lf.deliveries set due=now() where task=$1 and channel='crm' and state='retry' and attempts=$2",
      "lead/" + err,
      i,
    );
  }
  await until(() => done([err]));
  assert.deepEqual(
    [
      (await job(err, "crm")).attempts,
      (await job(err, "sheets")).attempts,
      (await job(err, "telegram")).attempts,
    ],
    [3, 1, 1],
  );
  pass("crmRecovery", "503 twice; 3/1/1 attempts, accelerated clock");
  await rows("BEGIN");
  try {
    await rows(
      "update lf.leads set due=now()-interval '1 minute' where id=any($1)",
      [id, id2],
    );
    assert.equal(
      (await one("select lf.set_status($1,'contacted','demo') ok", id2)).ok,
      true,
    );
    for (let i = 0; i < 2; i++)
      await rows("select lf.followup('2099-02-10T16:00:00Z')");
    assert.equal(
      (
        await one(
          "select count(*) n from lf.deliveries where task in ($1,$2)",
          "reminder/" + id,
          "reminder/" + id2,
        )
      ).n,
      "1",
    );
    assert.equal(
      (await one("select count(*) n from lf.reports where day='2099-02-10'")).n,
      "1",
    );
    pass("followup", "one reminder, contacted excluded, one Kyiv report");
  } finally {
    await rows("ROLLBACK");
  }
} finally {
  await db.end();
}
