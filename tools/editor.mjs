import { chromium } from "playwright";
import fs from "node:fs";

const b = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
const state = ".local/editor.json";
const p = await b.newPage({
  viewport: { width: 1590, height: 920 },
  ...(fs.existsSync(state) ? { storageState: state } : {}),
});
const base = "http://127.0.0.1:5678";
try {
  fs.mkdirSync("portfolio", { recursive: true });
  for (let i = 1; i <= 5; i++) {
    await p.goto(base + "/workflow/LeadFlowDemo000" + i);
    await p
      .getByText("Published", { exact: true })
      .first()
      .waitFor({ timeout: 30000 });
    await p.waitForTimeout(2900);
    if (
      await p
        .getByText("Production Checklist", { exact: true })
        .first()
        .isVisible()
    ) {
      await p.mouse.click(394, 105);
      await p.waitForTimeout(700);
    }
    await p.mouse.move(1500, 600);
    await p.screenshot({
      path: "portfolio/workflow-" + i + ".jpg",
      quality: 91,
    });
    console.log(i, (await p.locator("body").innerText()).slice(0, 55));
  }
} finally {
  await b.close();
}
