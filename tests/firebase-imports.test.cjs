const test = require("node:test");
const assert = require("node:assert/strict");
test("Optional Firebase adapter loads with the locked SDK, offline", async () => {
  const { initializeApp, deleteApp, cert } = require("firebase-admin/app");
  const { getDatabase } = require("firebase-admin/database");
  assert.equal(typeof cert, "function");
  const app = initializeApp({ databaseURL: "https://demo-docspace.firebaseio.com" }, "offline-test");
  try {
    assert.equal(getDatabase(app).ref("demo").key, "demo");
  } finally { await deleteApp(app); }
});
