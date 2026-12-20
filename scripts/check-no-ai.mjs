import assert from "node:assert/strict";

const origin = process.argv[2] ?? "http://localhost:3000";
const home = await fetch(origin, { signal: AbortSignal.timeout(15000) });
assert.equal(home.status, 200);
assert.equal(home.headers.get("cross-origin-opener-policy"), "same-origin");
assert.equal(home.headers.get("cross-origin-embedder-policy"), "credentialless");

for (const route of ["messages", "messages/cancel", "projects/create-with-prompt", "quick-edit", "suggestion"]) {
  const response = await fetch(new URL(`/api/${route}`, origin), {
    method: "POST",
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 503, route);
  assert.equal((await response.json()).error, "AI features are disabled", route);
}

for (const route of ["import", "export", "export/cancel", "export/reset"]) {
  const response = await fetch(new URL(`/api/github/${route}`, origin), {
    method: "POST",
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 401, route);
}
