import fs from "node:fs";
import assert from "node:assert/strict";
const files = fs.readdirSync("workflows").filter((n) => n.endsWith(".json"));
assert.equal(files.length, 5);
for (const file of files) {
  const flow = JSON.parse(fs.readFileSync("workflows/" + file));
  const names = new Set(flow.nodes.map((n) => n.name));
  assert.equal(names.size, flow.nodes.length);
  assert.ok(flow.nodes.some((n) => n.type.endsWith("stickyNote")));
  const reached = new Set();
  for (const [start, { main }] of Object.entries(flow.connections)) {
    assert.ok(names.has(start));
    reached.add(start);
    for (const { node } of main.flat()) {
      assert.ok(names.has(node));
      reached.add(node);
    }
  }
  for (const n of flow.nodes)
    if (!n.type.endsWith("stickyNote")) assert.ok(reached.has(n.name));
  assert.ok(!JSON.stringify(flow).includes("POSTGRES_PASSWORD"));
}
console.log("PASS 5 connected exports");
