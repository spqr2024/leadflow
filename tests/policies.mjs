import { db, one, rows, fresh } from "./common.mjs";
import assert from "node:assert/strict";
try {
  await rows("begin");
  const b = fresh();
  const { id } = await one(
    "select (lf.intake($1,$2,900)->>'lead_id')::int id",
    b,
    process.env.WEBHOOK_SECRET,
  );
  await rows("update lf.settings set value='' where name='interior'");
  await rows("select lf.qualify($1,$2)", id, {
    budget: 20,
    urgency: 0,
    service: 20,
    context: 10,
  });
  const l = await one(
    "select manager,priority,extract(epoch from due-received)::int sec from lf.leads join lf.events using(id) where id=$1",
    id,
  );
  assert.deepEqual(l, { manager: "Unassigned", priority: "B", sec: 14400 });
  const claim = async (channel) =>
    one(
      "update lf.deliveries set attempts=attempts+1,lease=gen_random_uuid(),state='sending',due=now()-interval '1 second' where lead_id=$1 and channel=$2 returning id,lease",
      id,
      channel,
    );
  const c = await claim("crm"),
    t = await claim("telegram"),
    s = await claim("sheets");
  const finish = async (j, code, wait = 0) =>
    (
      await one(
        "select lf.finish($1,$2,$3,'',$4) state",
        j.id,
        j.lease,
        code,
        wait,
      )
    ).state;
  assert.equal(await finish(c, 429, 130), "retry");
  assert.equal(
    (
      await one(
        "select extract(epoch from due-now())::int sec from lf.deliveries where id=$1",
        c.id,
      )
    ).sec,
    130,
  );
  assert.equal(await finish(s, 401), "manual");
  await rows("select lf.recover()");
  assert.equal(await finish(t, 200), "stale");
  assert.equal(
    (await one("select error from lf.deliveries where id=$1", t.id)).error,
    "uncertain",
  );
  assert.equal(
    (await one("select lf.review($1,'tester',false) ok", t.id)).ok,
    false,
  );
  assert.equal(
    (await one("select lf.review($1,'tester',true) ok", t.id)).ok,
    true,
  );
  for (const sec of [300, 1800, 0]) {
    const j = await claim("crm");
    assert.equal(await finish(j, 503), sec ? "retry" : "manual");
    assert.equal(
      (
        await one(
          "select extract(epoch from due-now())::int sec from lf.deliveries where id=$1",
          c.id,
        )
      ).sec,
      sec,
    );
  }
  console.log(
    "PASS missing owner, B SLA, 429, configuration, expired lease, manual guard, retry exhaustion",
  );
} finally {
  await rows("rollback");
  await db.end();
}
