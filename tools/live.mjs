const env = process.env;
async function request(url, body, token, method = "POST") {
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4500),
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
export async function deliverLive(channel, key, p) {
  try {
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
      const row = Number(p.lead_id) + 1;
      const range = "Leads!A" + row + ":F" + row;
      const r = await request(
        "https://sheets.googleapis.com/v4/spreadsheets/" +
          encodeURIComponent(env.SHEET_ID) +
          "/values/" +
          encodeURIComponent(range) +
          "?valueInputOption=RAW",
        {
          values: [
            [p.lead_id, p.service, p.budget, p.priority, p.score, p.manager],
          ],
        },
        env.GOOGLE_TOKEN,
        "PUT",
      );
      id = r.updatedRange;
    } else {
      if (!env.TELEGRAM_TOKEN || !env.MANAGER_CHAT_ID?.startsWith("-"))
        return { code: 401, body: {} };
      const text = p.day
        ? JSON.stringify(p)
        : [
            p.type || "Brief",
            p.lead_id,
            p.service,
            p.priority,
            p.budget,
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
