import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const uuid = (s) =>
  createHash("sha256")
    .update(s)
    .digest("hex")
    .slice(0, 32)
    .replace(/(.{8})(.{4})(.{4})(.{4})(.*)/, "$1-$2-$3-$4-$5");
mkdirSync("workflows", { recursive: true });
let w;
function node(name, type, typeVersion, x, parameters, extra = {}, y = 280) {
  const n = {
    id: uuid(w.id + name),
    name,
    type: "n8n-nodes-base." + type,
    typeVersion,
    position: [x, y],
    parameters,
    ...extra,
  };
  w.nodes.push(n);
  return name;
}
function edge(from, to, index = 0) {
  const { main } = (w.connections[from] ??= { main: [] });
  while (main.length <= index) main.push([]);
  main[index].push({ node: to, type: "main", index: 0 });
  return to;
}
function pg(name, x, query, params, extra = {}) {
  return node(
    name,
    "postgres",
    2.6,
    x,
    {
      operation: "executeQuery",
      query,
      options: params
        ? {
            queryReplacement: "={{ [" + params + "] }}",
            queryBatching: "independently",
          }
        : {},
    },
    {
      credentials: {
        postgres: { id: "LeadFlowPostgres", name: "LeadFlow database" },
      },
      ...extra,
    },
  );
}
function group(title, content, x, width, color, y = 80, height = 390) {
  node(
    title,
    "stickyNote",
    1,
    x,
    { content: "## " + title + "\n" + content, color, width, height },
    {},
    y,
  );
}
function begin(i, title) {
  w = {
    id: "LeadFlowDemo000" + i,
    name: "0" + i + " · " + title,
    active: false,
    settings: {
      executionOrder: "v1",
      timezone: "Europe/Kyiv",
      saveDataSuccessExecution: "none",
      saveDataErrorExecution: "none",
      saveManualExecutions: false,
    },
    nodes: [],
    connections: {},
    pinData: {},
    tags: [],
  };
}
function save() {
  writeFileSync(
    "workflows/" + w.name.replace(" · ", "-").replaceAll(" ", "-") + ".json",
    JSON.stringify(w, null, 2) + "\n",
  );
}
function schedule(seconds) {
  return node("Clock", "scheduleTrigger", 1.2, 0, {
    rule: {
      interval: [
        seconds
          ? { field: "seconds", secondsInterval: seconds }
          : { field: "cronExpression", expression: "0 */15 * * * *" },
      ],
    },
  });
}
begin(1, "Lead Intake");
const hook = node(
  "Receive Forma event",
  "webhook",
  2.1,
  0,
  {
    httpMethod: "POST",
    path: "leadflow/v1",
    responseMode: "responseNode",
    options: {},
  },
  { webhookId: uuid("intake") },
);
const intake = pg(
  "Validate and commit",
  320,
  "SELECT lf.intake($1::jsonb,$2::text,$3::int) AS receipt",
  `JSON.stringify($json.body??{}), $json.headers["x-webhook-secret"] || '', Math.max(Number($json.headers["content-length"]||0),encodeURIComponent(JSON.stringify($json.body??{})).replace(/%[0-9A-F]{2}/g,"x").length)`,
  { onError: "continueErrorOutput" },
);
function reply(name, y, status, body) {
  return node(
    name,
    "respondToWebhook",
    1.4,
    680,
    {
      respondWith: "json",
      responseBody: body,
      options: { responseCode: status },
    },
    {},
    y,
  );
}
edge(hook, intake);
edge(
  intake,
  reply(
    "Return durable receipt",
    280,
    "={{ $json.receipt.code }}",
    "={{ $json.receipt }}",
  ),
);
edge(
  intake,
  reply("Storage unavailable", 630, 503, '{"status":"unavailable"}'),
  1,
);
group(
  "01 / Trusted intake",
  "Verify secret, size and fields. Commit one event and a pending lead together.",
  -70,
  635,
  5,
);
group("02 / Confirmation", "202 new · 200 replay · 409 conflict", 590, 410, 4);
group(
  "Retry safely",
  "Never acknowledge a failed commit.",
  590,
  410,
  3,
  500,
  310,
);
save();
begin(2, "Lead Qualification");
let a = schedule(10);
a = edge(
  a,
  pg(
    "Read pending briefs",
    270,
    "SELECT id,payload->>'service' AS service,(payload->>'estimate_min_usd')::int AS budget,payload->>'timeline' AS timeline,length(coalesce(payload->>'comment','')) AS chars FROM lf.events JOIN lf.leads USING(id) WHERE state='pending' ORDER BY id LIMIT 50",
  ),
);
a = edge(
  a,
  node("Explain each point", "set", 3.4, 570, {
    assignments: {
      assignments: Object.entries({
        lead: "$json.id",
        budget: "$json.budget>=3000?40:$json.budget>=1000?20:0",
        urgency: '$json.timeline==="within_30_days"?30:0',
        service:
          '["architecture","interior","consultation"].includes($json.service)?20:0',
        context: "$json.chars>=50?10:0",
      }).map(([name, value]) => ({
        id: uuid(name),
        name,
        value: "={{ " + value + " }}",
        type: "number",
      })),
    },
    options: {},
  }),
);
a = edge(
  a,
  pg(
    "Assign and queue channels",
    900,
    "SELECT lf.qualify($1::bigint,$2::jsonb) AS lead",
    `$json.lead,JSON.stringify({budget:$json.budget,urgency:$json.urgency,service:$json.service,context:$json.context})`,
  ),
);
group("01 / Backlog", "Only scoring inputs leave PostgreSQL.", -80, 570, 5);
group(
  "02 / Transparent scoring",
  "Budget + timing + service + context. A ≥ 70 · B ≥ 40 · C below 40. Assign once under lock.",
  500,
  670,
  4,
);
save();
begin(3, "Lead Delivery");
a = schedule(10);
a = edge(
  a,
  pg(
    "Claim ready deliveries",
    250,
    "SELECT id,lease,channel,payload,task FROM lf.claim(60)",
  ),
);
a = edge(
  a,
  node(
    "Dispatch by channel",
    "httpRequest",
    4.2,
    570,
    {
      method: "POST",
      url:
        '={{ "' +
        (process.env.ADAPTER_URL || "http://127.0.0.1:8787") +
        '/" + $json.channel }}',
      sendBody: true,
      specifyBody: "json",
      jsonBody: "={{ {key:$json.task,payload:$json.payload} }}",
      options: {
        timeout: 6000,
        response: {
          response: {
            fullResponse: true,
            neverError: true,
            responseFormat: "json",
          },
        },
      },
    },
    { onError: "continueRegularOutput" },
  ),
);
const ref = "$('Claim ready deliveries').item.json";
edge(
  a,
  pg(
    "Record channel outcome",
    890,
    "SELECT lf.finish($1::bigint,$2::uuid,$3::int,$4::text,$5::int,$6::text) AS result",
    ref +
      ".id," +
      ref +
      ".lease,Number($json.statusCode||0),String($json.body?.id||''),Number($json.headers?.['retry-after']||0),String($json.body?.contact||'')",
  ),
);
group(
  "01 / Independent jobs",
  "One lease per channel. Skip rows already being delivered.",
  -80,
  565,
  5,
);
group(
  "02 / CRM · Sheets · Telegram",
  "The local adapter handles one channel per request. Store the receipt or schedule recovery. Never replay successful channels.",
  490,
  680,
  6,
);
save();
begin(4, "Follow-up and Reporting");
a = schedule(0);
a = edge(
  a,
  pg("Queue overdue reminders", 300, "SELECT lf.followup() AS new_reminders"),
);
edge(
  a,
  pg(
    "Read daily status",
    630,
    "SELECT count(*) AS daily_reports FROM lf.reports WHERE day=(now() AT TIME ZONE 'Europe/Kyiv')::date",
  ),
);
group(
  "01 / Open briefs",
  "Every 15 minutes. A 1 h · B 4 h · C 24 h. Stop on contact.",
  -80,
  600,
  5,
);
group(
  "02 / Daily summary",
  "18:00 Kyiv time. One internal report per day.",
  540,
  470,
  4,
);
save();
begin(5, "Error Recovery");
a = schedule(15);
a = edge(
  a,
  pg("Reclaim expired leases", 300, "SELECT lf.recover() AS retry_count"),
);
edge(
  a,
  pg(
    "Count manual reviews",
    630,
    "SELECT channel,count(*) FROM lf.deliveries WHERE state='manual' GROUP BY channel",
  ),
);
group(
  "01 / Delay and reclaim",
  "Only failed jobs. Wait 1, 5 and 30 minutes or longer on rate limits.",
  -80,
  600,
  5,
);
group(
  "02 / Operator review",
  "Reconcile uncertain Telegram sends before any replay.",
  540,
  475,
  3,
);
save();
