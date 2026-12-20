import assert from "node:assert/strict";
import { POST } from "../src/app/api/usage/route.ts";
const recorded = [];
const original = console.info;
console.info = payload => recorded.push(JSON.parse(payload));
try {
  const path = "https://example.org/api/usage";
  const post = headers => POST(new Request(path, { method: "POST", headers }));
  const allowed = { "sec-fetch-site": "same-origin", "x-feature": "packages" };
  assert.equal(post({}).status, 400);
  assert.equal(post({ ...allowed, "x-feature": "user content" }).status, 400);
  assert.equal(post({ ...allowed, "sec-gpc": "1" }).status, 204);
  assert.equal(post({ ...allowed, dnt: "1" }).status, 204);
  assert.equal(recorded.length, 0);
  assert.equal(post(allowed).status, 204);
  assert.deepEqual(recorded, [{ feature: "packages" }]);
} finally {
  console.info = original;
}
