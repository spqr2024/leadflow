const env = process.env;
async function call(signal, url, body, token, method = "POST") {
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
    redirect: "error",
  });
  const raw = await res.json().catch(() => ({}));
  if (!res.ok) {
    const h = res.headers.get("retry-after");
    const wait =
      Number(h) ||
      Math.ceil((Date.parse(h) - Date.now()) / 1000) ||
      raw.parameters?.retry_after ||
      0;
    throw { code: res.status, wait };
  }
  return raw;
}
export async function deliverLive(
  channel,
  key,
  p,
  signal = AbortSignal.timeout(14500),
) {
  try {
    const request = call.bind(null, signal);
    let id, contact;
    if (channel === "crm") {
      if (!env.HUBSPOT_TOKEN || !env.HUBSPOT_STAGE || !env.HUBSPOT_PIPELINE)
        return { code: 401, body: {} };
      const api = "https://api.hubapi.com/crm/v3/objects/";
      const upsert = async (type, field, value, properties) => {
        const result = await request(
          api + type + "/batch/upsert",
          { inputs: [{ idProperty: field, id: value, properties }] },
          env.HUBSPOT_TOKEN,
        );
        const external = result.results?.[0]?.id;
        if (!external) throw { code: 503 };
        return external;
      };
      contact = await upsert("contacts", "email", p.email, {
        email: p.email,
        firstname: p.name,
      });
      id = await upsert("deals", "leadflow_id", key, {
        leadflow_id: key,
        dealname: "Design " + p.lead_id,
        amount: String(p.budget),
        dealstage: env.HUBSPOT_STAGE,
        pipeline: env.HUBSPOT_PIPELINE,
      });
      await request(
        api + "deals/" + id + "/associations/contacts/" + contact + "/3",
        {},
        env.HUBSPOT_TOKEN,
        "PUT",
      );
    } else if (channel === "sheets") {
      if (!env.GOOGLE_TOKEN || !env.SHEET_ID) return { code: 401, body: {} };
      const base =
        "https://sheets.googleapis.com/v4/spreadsheets/" +
        encodeURIComponent(env.SHEET_ID) +
        "/values/";
      const lookup = await request(
        base + "Leads!A:A",
        undefined,
        env.GOOGLE_TOKEN,
        "GET",
      );
      const hits = (lookup.values || []).flatMap((row, i) =>
        String(row[0]) === String(p.lead_id) ? [i + 1] : [],
      );
      if (hits.length > 1 || hits[0] === 1) return { code: 409, body: {} };
      const row = hits[0];
      const values = [
        [p.lead_id, p.service, p.budget, p.priority, p.score, p.manager],
      ];
      const target = row ? "Leads!A" + row + ":F" + row : "Leads!A:F:append";
      const r = await request(
        base +
          target +
          "?valueInputOption=RAW" +
          (row ? "" : "&insertDataOption=INSERT_ROWS"),
        { values },
        env.GOOGLE_TOKEN,
        row ? "PUT" : "POST",
      );
      id = r.updatedRange || r.updates?.updatedRange;
    } else {
      if (!env.TELEGRAM_TOKEN || !env.MANAGER_CHAT_ID?.startsWith("-"))
        return { code: 401, body: {} };
      const text = p.day
        ? [
            "LeadFlow · " + p.day,
            "New briefs: " + p.incoming + " · Duplicates: " + p.duplicates,
            "A " + p.A + " / B " + p.B + " / C " + p.C,
            "Overdue: " + p.overdue,
            "Channels: " +
              Object.entries(p.delivery || {})
                .map(([k, v]) => k + " " + v)
                .join(", "),
          ].join("\n")
        : [
            p.type === "reminder" ? "Response overdue" : "New brief",
            p.manager,
            p.lead_id,
            p.service,
            p.priority,
            p.budget ? "$" + p.budget : undefined,
            p.link,
          ]
            .filter((x) => x !== undefined)
            .join(" · ");
      const r = await request(
        "https://api.telegram.org/bot" + env.TELEGRAM_TOKEN + "/sendMessage",
        { chat_id: env.MANAGER_CHAT_ID, text },
      );
      id = r.result?.message_id;
    }
    return { code: 200, body: { id, contact } };
  } catch (e) {
    return {
      code: Number.isInteger(e.code)
        ? e.code
        : channel === "telegram"
          ? 408
          : 503,
      wait: e.wait,
      body: {},
    };
  }
}
