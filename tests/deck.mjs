import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  for (const width of [320, 390, 768, 1440]) {
    const p = await b.newPage({ viewport: { width, height: 860 } });
    await p.goto(new URL("../portfolio/index.html", import.meta.url).href);
    for (let i = 0; i < 10; i++) {
      await p.evaluate(() =>
        Promise.all(Array.from(document.images, (x) => x.decode())),
      );
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        width + " slide " + i,
      );
      assert.equal(
        await p.innerText("#count"),
        String(i + 1).padStart(2, "0") + " / 10",
      );
      await p.keyboard.press("ArrowRight");
    }
    console.log("PASS deck at", width);
    await p.close();
  }
} finally {
  await b.close();
}
