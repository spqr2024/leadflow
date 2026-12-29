import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const demo = new URL(
  process.argv.includes("--bundle")
    ? "../.local/LeadFlow-Demo.html"
    : "../dashboard/index.html",
  import.meta.url,
).href;
const testLocal = !process.argv.includes("--offline");
let server;
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(
      engine === chromium
        ? { channel: process.env.BROWSER_CHANNEL || "msedge" }
        : {},
    );
    try {
      const p = await browser.newPage({
        viewport: { width: 1440, height: 960 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6500);
      await p.goto(demo);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForSelector("[data-id]");
      for (let width of [1440, 1280, 1024, 960, 768, 740, 430, 390, 360, 320]) {
        await p.setViewportSize({ width, height: width > 740 ? 960 : 844 });
        const delta = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert.ok(delta <= 1, width + " overflow " + delta);
        if (engine === chromium && [1440, 390].includes(width))
          await p.screenshot({
            path: "portfolio/dashboard-" + width + ".jpg",
            quality: 92,
          });
      }
      const pendingExport = p.waitForEvent("download");
      await p.click("#export");
      const file = await pendingExport;
      assert.ok(file.suggestedFilename().endsWith(".csv"));
      await file.delete();
      await p.click("#new");
      await p.fill("[name=name]", "Demo User");
      await p.click("#entry button");
      await p.fill("#search", "Demo User");
      await p.click("tr[data-id] button");
      assert.match(await p.innerText("dialog"), /90.*100/);
      await p.click("[data-state=won]");
      await p.fill("#search", "");
      await p.click('[href="#review"]');
      await p.locator("tr[data-id] button").first().click();
      await p.click("[data-review]");
      assert.ok(await p.isDisabled("#retry"));
      await p.fill("#receipt", "demo-receipt");
      await p.click("#confirm");
      await p.click("#fail");
      await p.click("#entry button");
      await p.waitForSelector(".pill.warn");
      await p.waitForSelector("tr[data-id] .pill", { timeout: 9000 });
      await p.waitForFunction(
        () =>
          document.querySelector("tr[data-id] .pill")?.innerText ===
          "Delivered",
        null,
        { timeout: 12000 },
      );
      await p.selectOption("#priority", "A");
      await p.selectOption("#status", "Delivered");
      for (const section of ["leads", "history", "insights", "review"]) {
        await p.click('[href="#' + section + '"]');
        await p.waitForTimeout(120);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          section,
        );
      }
      if (testLocal && engine === chromium) {
        const { dashboard } = await import("../tools/dashboard.mjs");
        const token = randomUUID();
        server = await dashboard(token);
        const base = "http://127.0.0.1:8790";
        const bad = await fetch(base + "/api/ops", {
          method: "POST",
          headers: { origin: base },
        });
        assert.equal(bad.status, 401);
        const forged = await fetch(base + "/api/ops", {
          method: "POST",
          headers: {
            origin: "https://example.invalid",
            authorization: "Bearer " + token,
          },
          body: JSON.stringify({ action: "list" }),
        });
        assert.equal(forged.status, 401);
        await p.goto(base + "/#key=" + token);
        await p.waitForSelector('#sync:text("Updated")', { state: "attached" });
        await p.click("#new");
        const name = "Check " + randomUUID().slice(0, 7);
        await p.fill("[name=name]", name);
        await p.click("#entry button");
        await p.waitForSelector("dialog[open]", { state: "hidden", timeout: 15000 });
        await p.fill("#search", name);
        const row = p.locator("tr[data-id]").filter({hasText:name});
        await row.locator("button").click();
        assert.equal(await p.inputValue("#search"),name);
        assert.ok((await p.innerText("dialog")).includes(name));
        await p.keyboard.press("Escape");
        await p.click("#mode");
        await p.click("#offline");
        await p.waitForSelector('#mode:text("Demo data")');
        console.log(
          "PASS local API, anonymous denial, real intake and mode change",
        );
      }
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        engine.name(),
        "ten viewport widths, score, filters, manager, review, outage, history, insights",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server?.close();
}
