const test = require("node:test");
const assert = require("node:assert/strict");
const { isPrivate } = require("../scripts/check-public.cjs");
test("Private storage and exports stay outside the release", () => {
  for (const file of ["data/a", "nested/uploads/x", "backup/x", ".env.production", "archive.SQL", "dir/.env.example", "dir/accounts.json", "firebase-adminsdk-x.json", "test/serviceAccount.json", "id_ed25519", "x.PFX", "copy.tar.gz", "dir\\DM_history.json"])
    assert.equal(isPrivate(file), true, file);
});
test("Public examples and documentation are allowed", () => {
  for (const file of [".env.example", "docs/messages.png", "public/app.js", "package-lock.json"])
    assert.equal(isPrivate(file), false, file);
});
