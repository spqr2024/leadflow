import { createHmac } from "node:crypto";
export async function provision(db, config, key) {
  const user = "lf_workflows";
  const password = createHmac("sha256", key)
    .update("leadflow/local/workflow-v1")
    .digest("hex");
  await db.query("begin");
  try {
    const { rows } = await db.query(
      "select shobj_description(oid,'pg_authid') as mark,rolsuper,rolcreaterole,rolcreatedb,rolreplication,rolbypassrls from pg_roles where rolname='lf_workflows'",
    );
    if (!rows.length) {
      await db.query(
        "CREATE ROLE lf_workflows LOGIN PASSWORD '" + password + "'",
      );
      await db.query("COMMENT ON ROLE lf_workflows IS 'LeadFlow demo v1.1'");
    } else if (
      rows[0].mark !== "LeadFlow demo v1.1" ||
      Object.values(rows[0]).includes(true)
    )
      throw Error("Use a dedicated PostgreSQL cluster");
    await db.query(`GRANT USAGE ON SCHEMA lf TO lf_workflows;
 GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA lf TO lf_workflows;
 GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA lf TO lf_workflows;
 GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA lf TO lf_workflows;`);
    await db.query("commit");
    return { ...config, user, password };
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}
