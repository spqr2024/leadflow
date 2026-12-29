import { connect } from "./env.mjs";
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
mkdirSync("portfolio", { recursive: true });
const db = await connect();
try {
  const proof = JSON.parse(readFileSync(".local/stack.json"));
  const batch = JSON.parse(readFileSync(".local/results.json"));
  const query = async (sql, ...v) => (await db.query(sql, v)).rows;
  const [lead] = await query(
    "select id,score,priority,manager,reasons,summary from lf.leads where id=$1",
    proof.id,
  );
  const output = await query(
    "select channel,state,attempts from lf.deliveries where lead_id=$1 order by channel",
    proof.id,
  );
  const retries = await query(
    "select action,details->>'channel' as channel,details->>'code' as code, details->>'attempt' as attempt from lf.audit where lead_id=(select max(lead_id) from lf.audit where details->>'code'='503') and action in ('sent','retry') order by id",
  );
  const data = { proof, batch, lead, output, retries };
  writeFileSync("portfolio/evidence.json", JSON.stringify(data, null, 2));
  const path = "portfolio/index.html";
  const html = readFileSync(path, "utf8").replace(
    /const data = \{[\s\S]*?root = document.getElementById\("slide"\);/,
    () =>
      "const data = " +
      JSON.stringify(data, null, 2).replaceAll("<", "\\u003c") +
      ',\n      root = document.getElementById("slide");',
  );
  writeFileSync(path, html);
  console.log({ lead, output, retries });
} finally {
  await db.end();
}
