const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x ?? "").replace(/[<>&"']/g, (v) => "&#" + v.charCodeAt(0) + ";");
const icon = (n, size = 18) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  ({
    overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    leads:
      "M3 20v-2a5 5 0 015-5h2a5 5 0 015 5v2M9 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7M16 4a3 3 0 010 6M18 14q4 1 3 6",
    review: "M10 4Q12 1 14 4L22 19Q23 21 20 21H4Q1 21 2 19ZM12 9v4m0 4v.2",
    insights: "M4 20V11M11 20V4M18 20V8",
    history: "M3 10a9 9 0 119 11Q6 21 4 17M3 4v6h6M12 7v6l4 2",
    refresh: "M3 10a9 9 0 0117-3M20 3v5h-5M21 14a9 9 0 01-17 3M4 21v-5h5",
    plus: "M5 12h14M12 5v14",
    fail: "M13 2 4 14h7l-1 8 10-13h-8z",
    export: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
    search: "M10 17a7 7 0 100-14 7 7 0 000 14M15 15l6 6",
    close: "M6 6l12 12M18 6 6 18",
    next: "M9 5l7 7-7 7",
    prev: "M15 5l-7 7 7 7",
    check: "M4 12l5 5L20 6",
    star: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
    crm: "M5 3l8 8M15 9V3M14 18l-4 4M15 18a5 5 0 100-10 5 5 0 000 10M4 6a2 2 0 100-4 2 2 0 000 4",
    sheets: "M5 2h10l4 4v16H5zM9 10h7v8H9zM9 14h7M12.5 10v8",
    telegram: "M2 11l20-8-4 18-8-6 7-7L8 14z",
  }[n] || "") +
  '"/></svg>';
const channels = ["crm", "sheets", "telegram"],
  providers = ["HubSpot CRM", "Google Sheets", "Telegram"];
const menus = {
  overview: "Overview",
  leads: "Leads",
  review: "Review",
  history: "Activity",
  insights: "Insights",
};
const now = () => Date.now(),
  money = (n) => "$" + Number(n).toLocaleString("en-US"),
  when = (t) =>
    new Date(t).toLocaleString("en-GB", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
const service = (k) =>
  ({
    interior: "Interior",
    architecture: "Architecture",
    consultation: "Consultation",
  })[k] || "Other";
let mode = "demo",
  demo = [],
  all = [],
  page = 1,
  screen = "overview",
  token = "",
  last = "",
  noticeTimer,
  busy = false;
const local = location.hostname === "127.0.0.1" && location.port === "8790";
if (local && location.hash.startsWith("#key=")) {
  sessionStorage.setItem("lf-key", location.hash.slice(5));
  history.replaceState(null, "", location.pathname);
}
if (local) {
  token = sessionStorage.getItem("lf-key") || "";
  if (token) mode = "local";
}
const names = [
  "Elena Rivera",
  "Noah Bennett",
  "Maya Chen",
  "Luca Rossi",
  "Sofia Park",
  "Theo Laurent",
  "Aya Collins",
  "Henry Blake",
  "Olivia Reed",
  "Nora Hayes",
  "Leo Green",
  "Zoe Martin",
];
function sample(
  id,
  name,
  kind,
  budget,
  urgent,
  state = "sent",
  stamp = now(),
  long = false,
) {
  const reasons = {
    budget: budget >= 3000 ? 40 : budget >= 1000 ? 20 : 0,
    urgency: urgent ? 30 : 0,
    service: 20,
    context: long ? 10 : 0,
  };
  const score = Object.values(reasons).reduce((a, b) => a + b, 0);
  const jobs = channels.map((channel, i) => ({
    channel,
    id: id * 10 + i,
    state: i === 0 ? state : "sent",
    attempts: 1,
  }));
  return {
    id,
    name,
    kind,
    budget,
    reasons,
    score,
    priority: score >= 70 ? "A" : score >= 40 ? "B" : "C",
    manager: kind === "consultation" ? "Coordinator" : service(kind) + " team",
    stamp,
    jobs,
    state: "open",
    log: [
      {
        text:
          state === "sent"
            ? "All channels delivered"
            : state === "manual"
              ? "CRM needs review"
              : "CRM returned 503",
        at: stamp + 2000,
      },
      { text: "Qualified · " + score + " points", at: stamp + 1000 },
      { text: "Brief accepted", at: stamp },
    ],
  };
}
function reset() {
  demo = names.map((name, i) =>
    sample(
      1208 - i,
      name,
      [
        "interior",
        "architecture",
        "consultation",
        "interior",
        "architecture",
        "interior",
      ][i % 6],
      [3000, 5400, 90, 2100, 6525, 1200][i % 6],
      i % 3 === 0 || i === 4,
      [1, 8].includes(i) ? "manual" : "sent",
      now() - 60000 * [2, 8, 17, 38, 53, 69, 150, 310, 415, 780, 1300, 1840][i],
      i % 4 === 1,
    ),
  );
  all = demo;
}
function status(d) {
  const j = d.jobs;
  return j.some((x) => x.state === "manual")
    ? "Review"
    : j.some((x) => x.state === "retry")
      ? "Retry"
      : j.length &&
          j.every((x) => x.state === "sent" || x.state === "cancelled")
        ? "Delivered"
        : "In progress";
}
const badge = (s) =>
  '<span class="pill ' +
  (["Review", "manual"].includes(s)
    ? "bad"
    : ["Retry", "retry"].includes(s)
      ? "warn"
      : ["sent", "Delivered"].includes(s)
        ? ""
        : "gray") +
  '">' +
  esc(s) +
  "</span>";
const events = () =>
  all
    .flatMap((d) => d.log.map((e) => ({ ...e, d })))
    .sort((a, b) => b.at - a.at);
const totals = () => [
  all.length,
  all.filter((d) => d.priority === "A").length,
  all.filter((d) => status(d) === "Delivered").length,
  all.filter((d) => status(d) === "Review").length,
];
function spark(test) {
  const counts = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const d of all)
    if (test(d)) {
      const age = now() - d.stamp;
      if (age < 86400000) counts[Math.max(0, 7 - Math.floor(age / 10800000))]++;
    }
  const points = counts
    .map((v, i) => i * 13 + "," + (31 - (v * 26) / Math.max(...counts, 1)))
    .join(" ");
  return (
    '<svg class="spark" aria-label="Leads in three-hour bins over 24 hours" viewBox="0 0 91 36"><polygon points="0,36 ' +
    points +
    ' 91,36" fill="currentColor" opacity=".11"/><polyline points="' +
    points +
    '" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  );
}
function render() {
  const v = totals(),
    review = v[3],
    rate = v[0] ? Math.round((v[2] * 100) / v[0]) + "% of leads" : "No leads";
  $("mode").innerHTML = (mode === "demo" ? "Demo data" : "Local n8n") + "　⌄";
  $("sync").textContent = mode === "demo" ? "Simulation only" : last;
  document.querySelector("nav").innerHTML = Object.entries(menus)
    .map(
      ([key, value]) =>
        '<a href="#' +
        key +
        '" class="' +
        (screen === key ? "on" : "") +
        '">' +
        icon(key) +
        value +
        (key === "review" && review ? "<em>" + review + "</em>" : "") +
        "</a>",
    )
    .join("");
  $("title").textContent = {
    overview: "Lead overview",
    leads: "All leads",
    review: "Manual review",
    insights: "Pipeline insights",
    history: "Activity log",
  }[screen];
  $("crumb").textContent = menus[screen];
  $("disclosure").textContent =
    mode === "demo"
      ? "Interactive simulation · Fictional leads · No data is sent."
      : "Local PostgreSQL · Synthetic data only · Provider simulators · Refreshes every 5 seconds.";
  $("kpis").innerHTML = v
    .map(
      (n, i) =>
        '<div class="metric"><div class="statTop">' +
        ["Total leads", "Priority A", "Delivered", "Needs review"][i] +
        icon(["leads", "star", "check", "review"][i]) +
        "</div><b>" +
        n +
        "</b><small>" +
        ["All loaded briefs", "High priority", rate, "Manual checks"][i] +
        "</small>" +
        spark(
          [
            () => true,
            (d) => d.priority === "A",
            (d) => status(d) === "Delivered",
            (d) => status(d) === "Review",
          ][i],
        ) +
        "</div>",
    )
    .join("");
  $("kpis").hidden = screen !== "overview" && screen !== "insights";
  document
    .querySelector(".columns")
    .classList.toggle("wide", screen !== "overview");
  $("listTitle").textContent = {
    overview: "Recent leads",
    leads: "Lead directory",
    review: "Check before resending",
    history: "Delivery history",
    insights: "Lead breakdown",
  }[screen];
  const detailed = ["insights", "history"].includes(screen);
  $("filters").hidden = detailed;
  $("export").hidden = detailed;
  $("status").hidden = screen === "review";
  const jobs = all.flatMap((d) => d.jobs);
  $("side").innerHTML =
    '<div class="box"><h2>Delivery health</h2>' +
    channels
      .map((c, i) => {
        const live = jobs.filter(
            (x) => x.channel === c && x.state !== "cancelled",
          ),
          success = live.filter((x) => x.state === "sent").length,
          percent = live.length ? Math.round((100 * success) / live.length) : 0;
        return (
          '<div class="health"><span class="tag"><i style="background:' +
          ["#ffeee5", "#e4f6e6", "#e4f2ff"][i] +
          ";color:" +
          ["#c64214", "#248245", "#1474af"][i] +
          '">' +
          icon(c, 16) +
          "</i>" +
          providers[i] +
          "</span><b>" +
          (live.length ? percent + "%" : "—") +
          '</b></div><div class="bar"><div style="width:' +
          percent +
          '%"></div></div>'
        );
      })
      .join("") +
    '<button class="link" data-view="insights">View insights →</button></div><div class="box"><h2>Recent activity</h2>' +
    events()
      .filter((e, i, a) => i === a.findIndex((x) => x.d === e.d))
      .slice(0, 3)
      .map(step)
      .join("") +
    '<button class="link" data-view="history">All activity →</button></div>';
  table();
}
function step(e) {
  return (
    '<div class="step"><i>' +
    icon(/manual|503|review/i.test(e.text) ? "review" : "history", 16) +
    "</i><div><b>" +
    esc(e.text) +
    "</b><small>#" +
    e.d.id +
    " · " +
    when(e.at) +
    "</small></div></div>"
  );
}
function filtered() {
  return all.filter(
    (d) =>
      (screen !== "review" || status(d) === "Review") &&
      (!$("priority").value || d.priority === $("priority").value) &&
      (screen === "review" ||
        !$("status").value ||
        status(d) === $("status").value) &&
      [d.name, d.id, service(d.kind), d.manager]
        .join(" ")
        .toLowerCase()
        .includes($("search").value.toLowerCase()),
  );
}
function table() {
  let list = filtered(),
    limit = screen === "overview" ? 6 : 10;
  const history = screen === "history";
  if (history) {
    list = events();
    limit = 16;
  }
  const max = Math.max(1, Math.ceil(list.length / limit));
  page = Math.min(max, Math.max(page, 1));
  const rows = list.slice((page - 1) * limit, page * limit);
  $("pages").hidden = screen === "insights" || !rows.length;
  $("pages").innerHTML =
    "<small>" +
    ((page - 1) * limit + 1) +
    "–" +
    ((page - 1) * limit + rows.length) +
    " of " +
    list.length +
    '</small><div class="buttons" style="width:auto"><button aria-label="Previous page" data-page="-1" ' +
    (page === 1 ? "disabled" : "") +
    ">" +
    icon("prev", 14) +
    '</button><button aria-label="Next page" data-page="1" ' +
    (page === max ? "disabled" : "") +
    ">" +
    icon("next", 14) +
    "</button></div>";
  if (screen === "insights") {
    const chart = (title, values, fn) =>
      "<h3>" +
      title +
      "</h3>" +
      values
        .map((v) => {
          const n = all.filter((d) => fn(d) === v).length;
          return (
            '<div class="health">' +
            v +
            "<b>" +
            n +
            '</b></div><div class="bar"><div style="width:' +
            (100 * n) / Math.max(1, all.length) +
            '%"></div></div>'
          );
        })
        .join("");
    $("table").innerHTML =
      '<div class="chart"><h2>' +
      money(all.reduce((s, d) => s + d.budget, 0)) +
      " · estimated value</h2><small>Lower estimates, not earned revenue</small>" +
      chart("By service", ["Interior", "Architecture", "Consultation"], (d) =>
        service(d.kind),
      ) +
      chart(
        "By priority",
        ["A", "B", "C", "Pending"],
        (d) => d.priority || "Pending",
      ) +
      chart(
        "By delivery",
        ["Delivered", "Retry", "Review", "In progress"],
        status,
      ) +
      "</div>";
    return;
  }
  $("table").innerHTML = !rows.length
    ? '<div class="empty">No matching records</div>'
    : history
      ? '<div class="history">' + rows.map(step).join("") + "</div>"
      : "<table><thead><tr>" +
        ["Lead", "Service", "Budget", "Score", "Delivery", ""]
          .map((x) => "<th>" + x + "</th>")
          .join("") +
        "</tr></thead><tbody>" +
        rows
          .map(
            (d) =>
              '<tr data-id="' +
              d.id +
              '"><td><button><span class="initial">' +
              esc(
                d.name
                  .split(" ")
                  .slice(0, 2)
                  .map((s) => s[0])
                  .join(""),
              ) +
              "</span><span>" +
              esc(d.name) +
              "<small>#" +
              d.id +
              "</small></span></button></td><td>" +
              service(d.kind) +
              "</td><td>" +
              money(d.budget) +
              "</td><td>" +
              (d.priority
                ? d.score +
                  ' <span class="priority ' +
                  d.priority +
                  '">' +
                  d.priority +
                  "</span>"
                : "—") +
              "</td><td>" +
              badge(status(d)) +
              "</td><td>" +
              icon("next", 14) +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table>";
}
const modal = $("modal");
function dialog(title, html) {
  modal.innerHTML =
    '<div class="row"><h2>' +
    esc(title) +
    '</h2><button aria-label="Close" class="close">' +
    icon("close") +
    "</button></div>" +
    html +
    '<p role="alert" id="alert"></p>';
  modal.querySelector(".close").onclick = () => modal.close();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function notify(s) {
  if (modal.open) {
    $("alert").textContent = s;
    return;
  }
  $("toast").textContent = s;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("toast").textContent = ""), 4000);
}
function details(id) {
  const d = all.find((x) => x.id == id);
  if (!d) return;
  dialog(
    d.name,
    "<p>#" +
      d.id +
      " · " +
      service(d.kind) +
      " · " +
      money(d.budget) +
      " · " +
      esc(d.manager || "Pending assignment") +
      '</p><div class="row"><b>Lead score</b><h2>' +
      (d.priority ? d.score + " / 100　" + d.priority : "Pending") +
      '</h2></div><div class="bar"><div style="width:' +
      Number(d.score) +
      '%"></div></div><p>' +
      Object.entries(d.reasons || {})
        .map(([k, v]) => esc(k) + " +" + Number(v))
        .join(" · ") +
      "</p><hr><h3>Delivery receipts</h3>" +
      d.jobs
        .map(
          (j) =>
            '<div class="health"><div>' +
            esc(providers[channels.indexOf(j.channel)]) +
            "<small>" +
            esc(j.task || "Lead") +
            " · " +
            j.attempts +
            " attempts</small></div>" +
            badge(j.state) +
            (j.state === "manual"
              ? '<button data-review="' +
                j.id +
                '" data-lead="' +
                d.id +
                '">Reconcile</button>'
              : "") +
            "</div>",
        )
        .join("") +
      "<hr><h3>Manager status · " +
      esc(d.state) +
      "</h3>" +
      (["open", "contacted"].includes(d.state)
        ? '<div class="buttons">' +
          ["contacted", "won", "lost"]
            .filter((v) => v !== d.state)
            .map(
              (v) =>
                '<button data-state="' +
                v +
                '" data-lead="' +
                d.id +
                '">Mark ' +
                v +
                "</button>",
            )
            .join("") +
          "</div>"
        : "") +
      "<hr><h3>History</h3>" +
      d.log.map((e) => step({ ...e, d })).join(""),
  );
}
async function api(body) {
  const r = await fetch("/api/ops", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok)
    throw Error(
      {
        401: "Open the private link printed by the local server.",
        409: "Status changed. Refresh before retrying.",
        503: "Service unavailable. Check the local services.",
      }[r.status] || "Request rejected.",
    );
  return r.json();
}
async function refresh() {
  if (mode === "local") {
    try {
      const data = await api({ action: "list" });
      if (mode !== "local") return;
      all = data;
      last = "Updated " + new Date().toLocaleTimeString();
    } catch (e) {
      last = "Disconnected";
      $("sync").textContent = last;
      notify(e.message);
      return;
    }
  } else all = demo;
  render();
}
function log(d, text) {
  d.log.unshift({ text, at: now() });
}
async function perform(body) {
  if (busy) return;
  busy = true;
  try {
    if (mode === "local") {
      await api(body);
      if (body.action === "create") {
        history.replaceState(null, "", "#overview");
        screen = "overview";
        resetFilters();
      }
      await refresh();
      modal.close();
      notify("Request accepted · automatic refresh every 5 s");
      return;
    }
    let d = demo.find((x) => x.id == body.lead);
    if (body.action === "create") {
      const fixed = body.kind === "consultation";
      const budget = fixed
        ? 90
        : Math.round(
            body.area *
              (body.kind === "interior" ? 30 : 45) *
              (body.extended ? 1.25 : 1),
          );
      d = sample(
        demo[0].id + 1,
        body.name,
        body.kind,
        budget,
        body.fast,
        body.fault ? "retry" : "sent",
      );
      demo.unshift(d);
      if (body.fault) {
        setTimeout(() => {
          d.jobs[0].attempts++;
          log(d, "CRM returned 503 · retry scheduled");
          if (mode === "demo") render();
        }, 2400);
        setTimeout(() => {
          d.jobs[0].attempts++;
          d.jobs[0].state = "sent";
          log(d, "CRM recovered · third attempt");
          if (mode === "demo") {
            render();
            notify("CRM recovered · no repeat notifications");
          }
        }, 5800);
      }
    } else if (body.action === "status") {
      d.state = body.state;
      log(d, "Manager marked " + body.state);
    } else {
      const j = d.jobs.find((x) => x.id == body.job);
      j.state = "sent";
      if (body.action === "retry") j.attempts++;
      log(
        d,
        body.action === "retry"
          ? "Manual retry delivered"
          : "Receipt reconciled",
      );
    }
    modal.close();
    if (body.action === "create") {
      location.hash = "overview";
      resetFilters();
    }
    render();
    notify(
      body.fault ? "CRM 503 · two accelerated retries" : "Updated #" + d.id,
    );
  } catch (e) {
    notify(e.message);
  } finally {
    busy = false;
  }
}
function create(fault = false) {
  dialog(
    fault ? "Simulate CRM outage" : "New test lead",
    "<p>" +
      (fault
        ? "CRM returns 503 twice. Sheets and Telegram continue. " +
          (mode === "demo"
            ? "Recovery runs in 6 seconds."
            : "Real retry delays apply (1 and 5 minutes).")
        : "Use a fictional name. No external messages.") +
      '</p><form id="entry"><label>Display name<input name="name" required maxlength="42" value="Alex Demo"></label><label>Service<select name="kind"><option value="interior">Interior</option><option value="architecture">Architecture</option><option value="consultation">Consultation</option></select></label><label id="area">Area in m²<input name="area" type="number" min="20" max="1000" required value="80"></label><label id="extended"><input type="checkbox" name="extended" checked>Extended package</label><label><input type="checkbox" name="fast" checked>Start within 30 days</label><div class="row"><b id="fee"></b><button class="primary">Create test lead</button></div></form>',
  );
  const f = $("entry"),
    v = f.elements;
  f.oninput = () => {
    let fixed = v.kind.value === "consultation";
    $("area").hidden = $("extended").hidden = fixed;
    v.area.disabled = fixed;
    $("fee").textContent = money(
      fixed
        ? 90
        : Math.round(
            Number(v.area.value) *
              (v.kind.value === "interior" ? 30 : 45) *
              (v.extended.checked ? 1.25 : 1),
          ),
    );
  };
  f.oninput();
  f.onsubmit = (e) => {
    e.preventDefault();
    if (!v.name.value.trim()) return notify("Enter a name");
    perform({
      action: "create",
      name: v.name.value.trim(),
      kind: v.kind.value,
      area: Number(v.area.value),
      fast: v.fast.checked,
      extended: v.extended.checked,
      fault,
    });
  };
}
function resetFilters() {
  page = 1;
  for (const k of ["priority", "status", "search"]) $(k).value = "";
}
function navigate() {
  const dest = location.hash.slice(1);
  screen = Object.hasOwn(menus, dest) ? dest : "overview";
  resetFilters();
  render();
}
function choose() {
  dialog(
    "Data source",
    '<p>Demo data stays in this tab. Local mode connects to your private LeadFlow server with synthetic providers.</p><div class="buttons"><button id="offline">Demo data</button><button class="primary" id="local">Local n8n</button></div><button class="link" id="reset">Reset demo samples</button>',
  );
  $("offline").onclick = () => {
    mode = "demo";
    modal.close();
    navigateDemo();
  };
  $("local").onclick = async () => {
    if (!local || !token)
      return notify(
        "Run pnpm dashboard and open the private URL in your terminal.",
      );
    try {
      all = await api({ action: "list" });
      mode = "local";
      modal.close();
      navigate();
      await refresh();
    } catch (e) {
      notify(e.message);
    }
  };
  $("reset").onclick = () => {
    mode = "demo";
    reset();
    modal.close();
    navigateDemo();
  };
}
function navigateDemo() {
  all = demo;
  navigate();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(
    "[data-page],[data-id],[data-view],[data-state],[data-review]",
  );
  if (!b) return;
  const a = b.dataset;
  if (a.page) {
    page += Number(a.page);
    table();
  } else if (a.view) location.hash = a.view;
  else if (a.id) details(a.id);
  else if (a.state) perform({ action: "status", lead: a.lead, state: a.state });
  else if (a.review) {
    dialog(
      "Reconcile delivery",
      '<p>Check the destination before retrying. A confirmed receipt closes the task without another send.</p><label>Receipt ID<input maxlength="100" id="receipt"></label><button id="confirm" class="primary">Confirm receipt</button><hr><label><input type="checkbox" id="absent">I verified that nothing was received</label><button id="retry" disabled>Retry only this channel</button>',
    );
    const info = { lead: a.lead, job: a.review };
    $("confirm").onclick = () => {
      const receipt = $("receipt").value.trim();
      if (!receipt) return notify("Enter the external receipt ID.");
      perform({ ...info, action: "confirm", receipt });
    };
    $("absent").onchange = () => ($("retry").disabled = !$("absent").checked);
    $("retry").onclick = () =>
      perform({ ...info, action: "retry", absent: true });
  }
});
for (const key of ["priority", "status", "search"])
  $(key).oninput = () => {
    page = 1;
    table();
  };
$("export").onclick = () => {
  const out = [
    ["ID", "Service", "Budget", "Score", "Priority", "Delivery"],
    ...filtered().map((d) => [
      d.id,
      service(d.kind),
      d.budget,
      d.score,
      d.priority,
      status(d),
    ]),
  ];
  const a = document.createElement("a");
  a.download = "leadflow-" + mode + ".csv";
  a.href = URL.createObjectURL(
    new Blob([out.map((row) => row.join(",")).join("\n")], {
      type: "text/csv",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
for (const [key, name] of [
  ["new", "plus"],
  ["fail", "fail"],
  ["export", "export"],
  ["refresh", "refresh"],
  ["searchBox", "search"],
])
  $(key).insertAdjacentHTML("afterbegin", icon(name, 16));
$("mode").onclick = choose;
$("new").onclick = () => create();
$("fail").onclick = () => create(true);
$("refresh").onclick = () => refresh();
window.onhashchange = navigate;
reset();
if (mode === "local") all = [];
navigate();
refresh();
setInterval(() => {
  if (mode === "local" && !modal.open && !busy && !document.hidden) refresh();
}, 5000);
