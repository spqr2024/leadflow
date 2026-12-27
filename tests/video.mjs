import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { one, rows, db, until, sleep } from "./common.mjs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import fs from "node:fs";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
const env = process.env;
const deck = pathToFileURL(resolve("portfolio/index.html")).href;
const base = "http://127.0.0.1:3283";
const dir = fs.mkdtempSync(resolve(".local/video-"));
const server = spawn(process.execPath, ["run.mjs"], {
  cwd: resolve(env.FORMA_PATH),
  env: {
    ...env,
    PORT: "3283",
    WEBHOOK_URL: "http://127.0.0.1:5678/webhook/leadflow/v1",
    DELIVERY_MODE: "leadflow",
    DB_DIRECTORY: dir,
    LIBSQL_URL: "",
    DEMO_MODE: "true",
  },
});
const b = await chromium.launch({ channel: env.BROWSER_CHANNEL || "msedge" });
const size = { width: 1440, height: 810 };
try {
  console.log("Recording a local demonstration");
  await until(() =>
    fetch(base + "/en")
      .then((r) => r.ok)
      .catch(() => false),
  );
  const p = await b.newPage({
    viewport: size,
    recordVideo: { dir: "recordings", size },
    reducedMotion: "reduce",
  });
  const start = Date.now();
  async function slide(i, delay, file) {
    if (p.url() !== deck) await p.goto(deck);
    await p.evaluate((i) => {
      position = i;
      go(0);
    }, i);
    await p.evaluate(() =>
      Promise.all(Array.from(document.images, (x) => x.decode())),
    );
    if (file)
      await p.screenshot({ path: "portfolio/" + file + ".jpg", quality: 94 });
    await sleep(delay);
  }
  await slide(0, 3400, "cover");
  await p.goto(base + "/en");
  await sleep(2500);
  await p.click(".actions a.btn");
  await sleep(2000);
  await p.locator(".pin").last().click();
  await sleep(2000);
  await p.click(".walk a.textlink");
  await sleep(1500);
  await p.click(".story a.btn");
  await p.fill("[name=area]", "80");
  await p.check("[value=extended]");
  await sleep(3200);
  await p.fill("[name=name]", "Alex Demo");
  await p.fill("[name=email]", "alex@example.org");
  await p.fill("[name=comment]", "Test brief");
  await p.check("[name=consent]");
  await sleep(2600);
  await p.click("button[type=submit]");
  await p.waitForSelector(".success");
  await sleep(3000);
  const sql = new DatabaseSync(dir + "/demo.sqlite", { readOnly: true });
  const key = sql.prepare("select key from leads").get().key;
  sql.close();
  await slide(5, 5300);
  await slide(6, 5300);
  await slide(7, 5300);
  const out = () =>
    rows(
      "select channel,d.state,attempts from lf.events e join lf.deliveries d on e.id=d.lead_id where event_id=$1 and d.state='sent' order by channel",
      key,
    );
  await until(async () => (await out()).length === 3, 50000);
  const lead = await one(
    "select id,reasons,score,priority,manager from lf.leads join lf.events using(id) where event_id=$1",
    key,
  );
  assert.equal(lead.score, 90);
  console.log(lead);
  await p.evaluate((x) => Object.assign(data, x), {
    lead,
    output: await out(),
  });
  await slide(1, 4900, "score");
  await slide(2, 5100, "delivery");
  await slide(9, 4800);
  await slide(3, 6500, "recovery");
  await slide(4, Math.max(2600, 69000 - (Date.now() - start)));
  const video = p.video();
  await p.close();
  await video.saveAs("portfolio/demo.webm");
  const raw = fs.readFileSync("portfolio/demo.webm");
  console.log(
    "Video duration ms",
    raw.readDoubleBE(raw.indexOf(Buffer.from("448988", "hex")) + 3),
  );
} finally {
  server.kill();
  await b.close();
  await db.end();
}
