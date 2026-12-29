import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";
import { connect, env } from "./env.mjs";
const sql = `SELECT l.id,e.payload->>'name' AS name,e.payload->>'service' AS kind,
(e.payload->>'estimate_min_usd')::integer AS budget,l.score,l.priority,l.manager,l.state,l.reasons,
floor(extract(epoch FROM e.received)*1000)::double precision stamp,
COALESCE((SELECT json_agg(json_build_object('channel',channel,'task',task,'id',id,'attempts',attempts,'state',state) ORDER BY id)
 FROM lf.deliveries d WHERE d.lead_id=l.id),'[]') jobs,
COALESCE((SELECT json_agg(json_build_object('text',action||coalesce(' · '||(details->>'channel'),'')||coalesce(' · HTTP '||(details->>'code'),''),'at',floor(extract(epoch FROM at)*1000)) ORDER BY id DESC)
 FROM lf.audit a WHERE a.lead_id=l.id),'[]') log
FROM lf.leads l JOIN lf.events e USING(id) ORDER BY l.id DESC LIMIT 500`;
const host = "127.0.0.1:8790";
const files = {
  "/": "index.html",
  "/ui.js": "ui.js",
  "/ui.css": "ui.css",
  "/manrope.woff2": "manrope.woff2",
  "/mark.svg": "mark.svg",
};
const types = ["text/html", "text/javascript", "text/css", "font/woff2", "image/svg+xml"];
export async function dashboard(token) {
  if (
    ["CRM", "TELEGRAM", "SHEETS"].some((k) => env["LIVE_" + k] === "yes") ||
    env.ALLOW_REAL_DELIVERY === "approved"
  )
    throw Error("Dashboard requires mock-only environment");
  const db = await connect();
  const server = createServer(async (req, res) => {
    const reply = (code, data) => {
      res.writeHead(code, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    };
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    if (req.headers.host !== host) return reply(403, {});
    if (req.method === "GET" && Object.hasOwn(files, req.url)) {
      res.writeHead(200, {
        "content-type": types[Object.keys(files).indexOf(req.url)],
      });
      return res.end(readFileSync("dashboard/" + files[req.url]));
    }
    if (req.url !== "/api/ops" || req.method !== "POST") return reply(404, {});
    if (
      req.headers.origin !== "http://" + host ||
      req.headers.authorization !== "Bearer " + token
    )
      return reply(401, {});
    try {
      let raw = "";
      for await (const part of req) {
        raw += part;
        if (raw.length > 4096) return reply(413, {});
      }
      const x = JSON.parse(raw);
      if (x.action === "list") return reply(200, (await db.query(sql)).rows);
      if (x.action === "create") {
        const { kind, area, extended, fast, name } = x;
        if (
          !["interior", "architecture", "consultation"].includes(kind) ||
          !Number.isInteger(area) ||
          area < 20 ||
          area > 1000 ||
          typeof name !== "string" ||
          !name.trim() ||
          name.length > 42
        )
          return reply(422, {});
        const id = randomUUID(),
          fixed = kind === "consultation",
          fee = fixed
            ? 90
            : (kind === "interior" ? 30 : 45) * area * (extended ? 1.25 : 1);
        const data = {
          event_id: id,
          request_id: id,
          source: "forma",
          created_at: new Date().toISOString(),
          email: id + "@example.org",
          name,
          service: kind,
          area_m2: fixed ? null : area,
          package: fixed ? null : extended ? "extended" : "basic",
          timeline: fast ? "within_30_days" : "flexible",
          locale: "en",
          consent: true,
          estimate_min_usd: Math.round(fee),
          estimate_max_usd: fixed ? 90 : Math.round((fee * 115) / 100),
        };
        if (x.fault)
          await db.query("INSERT INTO lf.faults VALUES('crm',$1,'503',2)", [
            "event/" + id,
          ]);
        const r = await fetch(
          "http://127.0.0.1:" + (env.N8N_PORT || 5678) + "/webhook/leadflow/v1",
          {
            method: "POST",
            redirect: "error",
            headers: {
              "Content-Type": "application/json",
              "X-Webhook-Secret": env.WEBHOOK_SECRET,
            },
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(8000),
          },
        );
        const ack = await r.json();
        return reply(
          r.status === 202 && ack.event_id === id && ack.status === "accepted"
            ? 200
            : 503,
          {},
        );
      }
      let result;
      if (x.action === "status")
        result = await db.query(
          "select lf.set_status($1,$2,'local-operator') ok",
          [x.lead, x.state],
        );
      else if (x.action === "retry" && x.absent === true)
        result = await db.query(
          "select lf.review($1,'local-operator',true) ok",
          [x.job],
        );
      else if (
        x.action === "confirm" &&
        typeof x.receipt === "string" &&
        x.receipt.length <= 100
      )
        result = await db.query(
          "select lf.confirm_receipt($1,'local-operator',$2) ok",
          [x.job, x.receipt],
        );
      else return reply(422, {});
      return reply(result.rows[0]?.ok ? 200 : 409, {});
    } catch {
      return reply(503, {});
    }
  });
  server.on("close", () => db.end());
  await new Promise((r) => server.listen(8790, "127.0.0.1", r));
  return server;
}
if (process.argv.includes("--start")) {
  const token = randomBytes(32).toString("hex");
  await dashboard(token);
  console.log(
    "Private operator URL · keep local\nhttp://" + host + "/#key=" + token,
  );
}
