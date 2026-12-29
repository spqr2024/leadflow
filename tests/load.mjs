import { fresh, db, one, post, until } from "./common.mjs";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
try {
  if (
    Object.keys(process.env).some(
      (k) => k.startsWith("LIVE_") && process.env[k] === "yes",
    )
  )
    throw Error("Mock only");
  const start = Date.now(),
    ids = [];
  for (let i = 0; i < 20; i++)
    ids.push(
      ...(await Promise.all(Array.from({ length: 5 }, () => post(fresh())))),
    );
  assert.equal(new Set(ids).size, 100);
  const intakeMs = Date.now() - start;
  await until(
    async () =>
      Number(
        (
          await one(
            "select count(*) n from lf.deliveries where lead_id=any($1) and state='sent' and task like 'lead/%'",
            ids,
          )
        ).n,
      ) === 300,
    600000,
  );
  const report = await one(
    "select count(*)::int deliveries,max(attempts) max_attempts,count(distinct channel)::int channels from lf.deliveries where lead_id=any($1) and task like 'lead/%'",
    ids,
  );
  assert.deepEqual(report, { deliveries: 300, max_attempts: 1, channels: 3 });
  const result = {
    leads: 100,
    concurrency: 5,
    intakeMs,
    totalMs: Date.now() - start,
    ...report,
  };
  mkdirSync(".local", { recursive: true });
  writeFileSync(".local/load.json", JSON.stringify(result, null, 2));
  console.log(result);
} finally {
  await db.end();
}
