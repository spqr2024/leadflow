import { summarize } from "../tools/ai.mjs";
import assert from "node:assert/strict";
const data = {
  service: "interior",
  timeline: "within_30_days",
  budget: 3000,
  locale: "en",
  comment: "Never pass me",
  email: "hidden@example.org",
};
process.env.OLLAMA_MODEL = "local-test";
assert.equal(
  await summarize(data, "http://127.0.0.1:1"),
  "interior · within_30_days · $3000",
);
let body;
global.fetch = async (_, opts) => {
  body = opts.body;
  return Response.json({ response: "Interior brief" });
};
assert.equal(await summarize(data), "Interior brief");
assert.doesNotMatch(body, /hidden|Never pass/);
console.log("PASS unavailable model and allowlisted synthetic payload");
