import pg from "pg";
import { connect, config, env } from "../tools/env.mjs";
import { provision } from "../tools/roles.mjs";
import assert from "node:assert/strict";
const admin = await connect();
try {
  const user = new pg.Client(
    await provision(admin, config, env.N8N_ENCRYPTION_KEY),
  );
  await provision(admin, config, env.N8N_ENCRYPTION_KEY);
  await user.connect();
  try {
    assert.equal(
      (
        await user.query(
          "select has_schema_privilege('engine','USAGE') or has_schema_privilege('lf','CREATE') as elevated",
        )
      ).rows[0].elevated,
      false,
    );
    await user.query("begin");
    await user.query("select * from lf.claim(60)");
    await user.query("select lf.recover()");
    await user.query("rollback");
    console.log("PASS restricted role and idempotent provisioning");
  } finally {
    await user.end();
  }
} finally {
  await admin.end();
}
