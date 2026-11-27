import assert from "node:assert/strict";
import { login } from "../src/components/rbac/api.ts";

const originalFetch = globalThis.fetch;
globalThis.fetch = async () => {
  throw new Error("connection refused");
};

let result;
try {
  result = await login("admin", "admin123");
} catch {
  // The regression is that the helper throws instead of returning a UI error.
} finally {
  globalThis.fetch = originalFetch;
}

assert.deepEqual(result, {
  ok: false,
  error: "Unable to reach the server. Check that the app is running and try again.",
});

console.log("Client requests handle an unavailable server.");
