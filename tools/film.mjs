import { chromium } from "playwright";
import { dashboard } from "./dashboard.mjs";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
const token = randomUUID(),
  server = await dashboard(token);
const browser = await chromium.launch({ channel: "msedge" });
const size = { width: 1440, height: 960 };
mkdirSync("recordings", { recursive: true });
const p = await browser.newPage({
  viewport: size,
  recordVideo: { dir: "recordings", size },
});
const show = async (text, ms = 5000) => {
  await p.evaluate((text) => {
    document.querySelector("#film")?.remove();
    const el = document.createElement("div");
    el.id = "film";
    el.innerText = text;
    el.style.cssText =
      "position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#132329;color:white;border-left:5px solid #7fdfb3;padding:16px 24px;z-index:9999;border-radius:8px;font:500 23px Arial;white-space:nowrap;pointer-events:none";
    (document.querySelector("dialog[open]") || document.body).append(el);
  }, text);
  await p.waitForTimeout(ms);
};
const click = (s) => p.locator(s).first().click();
try {
  await p.goto(new URL("../dashboard/index.html", import.meta.url).href);
  await show(
    "LeadFlow 1.1   /   From design enquiry to a manager’s next action",
  );
  await click("#fail");
  await p.fill("[name=name]", "Avery Stone");
  await show(
    "Interactive sandbox   /   Submit a brief and simulate a CRM outage.",
  );
  await click("#entry button");
  await show(
    "Watch the CRM retry while the other channels keep their receipts.",
    7000,
  );
  await click("tr[data-id] button");
  await show(
    "Inspect score factors, ownership and individual delivery attempts.",
    6000,
  );
  await click("[data-state=won]");
  await click('[href="#review"]');
  await show("A missing receipt needs a human decision before another send.");
  await click("tr[data-id] button");
  await click("[data-review]");
  await p.fill("#receipt", "demo-receipt");
  await show("Verify the external receipt first. Here we use a simulated ID.");
  await click("#confirm");
  await click('[href="#history"]');
  await show("Trace individual events in the activity log.");
  await click('[href="#insights"]');
  await show("Compare priorities and the distribution of work.");
  await p.goto("http://127.0.0.1:8790/#key=" + token);
  await p.waitForSelector('#sync:text("Updated")', { state: "attached" });
  await show(
    "Local mode   /   Real n8n and PostgreSQL with simulated providers.",
  );
  await click("#new");
  await p.fill("[name=name]", "Taylor Lane");
  await click("#entry button");
  await show(
    "The local webhook accepts the brief and queues three deliveries.",
    11000,
  );
  await p.fill("#search", "Taylor Lane");
  await click("tr[data-id] button");
  await show("Open the database record to check delivery status.", 5500);
  await p.goto(new URL("../portfolio/workflow-3.jpg", import.meta.url).href);
  await show(
    "Inside n8n   /   Three branches route receipts and recovery separately.",
    6500,
  );
} finally {
  await p.close();
  await p.video().saveAs("recordings/tour.webm");
  await browser.close();
  server.close();
}
