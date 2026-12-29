import { createServer } from "node:http";
import { connect, env } from "./env.mjs";
import { summarize } from "./ai.mjs";
import { deliverLive } from "./live.mjs";
const db = await connect();
await db.query(`CREATE TABLE IF NOT EXISTS lf.mock(channel text,task text,attempts int default 0,accepted int default 0,primary key(channel,task));
CREATE TABLE IF NOT EXISTS lf.faults(channel text, task text,mode text,remaining int,primary key(channel,task))`);
const base = "http://127.0.0.1:8787";
const server = createServer(async (req, res) => {
  const reply = (code, b) => {
    res.writeHead(code, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify(b));
  };
  try {
    if (req.method === "GET" && /^\/leads\/\d+$/.test(req.url)) {
      const { rows } = await db.query(
        "select id,priority,score,manager,summary,state from lf.leads where id=$1",
        [req.url.substring(7)],
      );
      return reply(rows.length ? 200 : 404, rows[0] || {});
    }
    const channel = req.url.slice(1);
    if (
      req.method !== "POST" ||
      !["crm", "sheets", "telegram", "summary"].includes(channel) ||
      !req.headers["content-type"]?.startsWith("application/json")
    )
      return reply(404, {});
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 16384) return reply(413, {});
    }
    if (channel === "summary") {
      const { id } = JSON.parse(raw);
      const job = (
        await db.query(
          "select payload->>'service' service,payload->>'timeline' timeline,payload->>'locale' locale,payload->>'estimate_min_usd' budget from lf.events where id=$1",
          [id],
        )
      ).rows[0];
      if (!job) return reply(404, {});
      const text = await summarize(job);
      if (
        text !== [job.service, job.timeline, "\u0024" + job.budget].join(" · ")
      )
        await db.query("update lf.leads set summary=$2 where id=$1", [
          id,
          "AI · " + text,
        ]);
      return reply(200, { id });
    }
    const { key, payload: p } = JSON.parse(raw);
    if (!key || !p || typeof key !== "string") return reply(422, {});
    if (env["LIVE_" + channel.toUpperCase()] === "yes") {
      if (
        env.ALLOW_REAL_DELIVERY !== "approved" ||
        !env.ADAPTER_SECRET ||
        req.headers["x-adapter-secret"] !== env.ADAPTER_SECRET
      )
        return reply(403, {});
      const stop = new AbortController();
      res.once("close", () => stop.abort());
      const r = await deliverLive(
        channel,
        key,
        p,
        AbortSignal.any([stop.signal, AbortSignal.timeout(14500)]),
      );
      if (r.wait) res.setHeader("retry-after", r.wait);
      return reply(r.code, r.body);
    }
    await db.query(
      "insert into lf.mock(channel,task,attempts) values($1,$2,1) on conflict(channel,task) do update set attempts=lf.mock.attempts+1",
      [channel, key],
    );
    const { rows } = await db.query(
      "update lf.faults set remaining=remaining-1 where channel=$1 and task=$2 and remaining>0 returning mode",
      [channel, key],
    );
    const mode = rows[0]?.mode;
    if (mode && mode !== "lost") {
      if (mode === "429") res.setHeader("retry-after", "125");
      return reply(Number(mode), { error: "synthetic" });
    }
    await db.query(
      "update lf.mock set accepted=case when channel='telegram' then accepted+1 else 1 end where channel=$1 and task=$2",
      [channel, key],
    );
    if (mode === "lost") return req.socket.destroy();
    let contact;
    if (channel === "crm")
      contact =
        "contact-" +
        (
          await db.query("select contact from lf.leads where id=$1", [
            p.lead_id,
          ])
        ).rows[0]?.contact;
    reply(200, { id: channel + "-" + key, contact });
  } catch {
    reply(500, { error: "adapter" });
  }
});
server.listen(8787, env.ADAPTER_BIND || "127.0.0.1", () =>
  console.log("Demo adapter ready", base),
);
