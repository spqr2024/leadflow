import { db, rows } from "./common.mjs";
import assert from "node:assert/strict";
try {
  await rows("begin");
  await rows(`insert into lf.deliveries(channel,task,payload,due)
    select 'crm', 'lease-test/' || n, '{}', now()-interval '1 year'
    from generate_series(1,60) n`);
  const ids = new Set();
  for (let i = 0; i < 10; i++) {
    const jobs = await rows(
      "select id,lease,extract(epoch from due-now())::int ttl from lf.claim(60)",
    );
    assert.equal(jobs.length, 6);
    for (const job of jobs) {
      assert.equal(job.ttl, 180);
      assert.ok(job.lease);
      ids.add(job.id);
    }
  }
  assert.equal(ids.size, 60);
  console.log("PASS 60 unique jobs, batches capped at 6, lease 180 s");
} finally {
  await rows("rollback");
  await db.end();
}
