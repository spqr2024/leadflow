import { connect, env } from "./env.mjs";
export async function summarize(
  { service, timeline, budget, locale },
  endpoint = "http://127.0.0.1:11434/api/generate",
) {
  const facts = { service, timeline, budget, locale };
  const fallback = [service, timeline, "$" + budget].join(" · ");
  if (!env.OLLAMA_MODEL) return fallback;
  try {
    const r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env.OLLAMA_MODEL,
        stream: false,
        prompt:
          "Summarize these structured facts in one sentence. " +
          JSON.stringify(facts),
      }),
      signal: AbortSignal.timeout(2500),
      redirect: "error",
    });
    const value = (await r.json()).response;
    return r.ok && typeof value === "string" && value.trim()
      ? value.trim().slice(0, 300)
      : fallback;
  } catch {
    return fallback;
  }
}
if (process.argv.includes("--pending")) {
  const db = await connect();
  try {
    const jobs = await db.query(
      "select id,payload->>'service' service,payload->>'timeline' timeline,payload->>'locale' locale,payload->>'estimate_min_usd' budget from lf.events join lf.leads using(id) where state='open' and summary not like 'AI %' order by id desc limit 10",
    );
    for (const j of jobs.rows) {
      const text = await summarize(j);
      if (text !== [j.service, j.timeline, "$" + j.budget].join(" · "))
        await db.query("update lf.leads set summary=$2 where id=$1", [
          j.id,
          "AI · " + text,
        ]);
    }
  } finally {
    await db.end();
  }
}
