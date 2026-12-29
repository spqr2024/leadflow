import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const get = (name) => readFileSync("dashboard/" + name, "utf8");
const css = get("ui.css").replace(
  "manrope.woff2",
  "data:font/woff2;base64," +
    readFileSync("dashboard/manrope.woff2").toString("base64"),
);
const page = get("index.html").replace("mark.svg","data:image/svg+xml;base64,"+readFileSync("dashboard/mark.svg").toString("base64"))
  .replace(/<link[^>]+ui\.css[^>]*>/, () => "<style>" + css + "</style>")
  .replace(
    /<script src="ui\.js"><\/script>/,
    () => "<script>" + get("ui.js") + "</script>",
  );
mkdirSync(".local", { recursive: true });
writeFileSync(
  ".local/LeadFlow-Demo.html",
  page + "\n<!-- " + get("manrope-LICENSE.txt").replaceAll("--", "—") + " -->",
);
