"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { indexPack, plan } = require("../lib/resource-index.cjs");
const { createHash } = require("node:crypto");
const { inflateRawSync } = require("node:zlib");
// Fixture produite avec zipfile. Deux fichiers texte, dont un compressé.
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "docspace-index-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "sample.zip");
  fs.writeFileSync(
    file,
    Buffer.from(
      "UEsDBBQAAAAAAIFgjl1X7nGSBQAAAAUAAAAFAAAAYS5kYXRmaXJzdFBLAwQUAAAACACBYI5d9utO5gsAAAA8AAAABQAAAGIuZGF0K05Nzs9LKSaLBABQSwECFAAUAAAAAACBYI5dV+5xkgUAAAAFAAAABQAAAAAAAAAAAAAAgAEAAAAAYS5kYXRQSwECFAAUAAAACACBYI5d9utO5gsAAAA8AAAABQAAAAAAAAAAAAAAgAEoAAAAYi5kYXRQSwUGAAAAAAIAAgBmAAAAVgAAAAAA",
      "base64",
    ),
  );
  return file;
}
test("Un fichier modifié, un réutilisé et un supprimé", (t) => {
  const file = fixture(t),
    index = indexPack(file);
  const [first, second] = index.entries;
  const diff = plan(
    index,
    new Map([
      [first.name, first.sha256],
      [second.name, "old"],
      ["old.dat", "old"],
    ]),
  );
  assert.deepEqual(diff, {
    reuse: ["a.dat"],
    remove: ["old.dat"],
    download: [second],
    bytes: second.length,
  });
  const payload = fs
    .readFileSync(file)
    .subarray(second.start, second.start + second.length);
  assert.equal(
    createHash("sha256").update(inflateRawSync(payload)).digest("hex"),
    second.sha256,
  );
  assert.equal(
    plan(index, new Map(index.entries.map((e) => [e.name, e.sha256]))).bytes,
    0,
  );
});
test("Refuser les données corrompues et les chemins imbriqués", (t) => {
  const file = fixture(t),
    data = fs.readFileSync(file);
  data[indexPack(file).entries[0].start] ^= 1;
  fs.writeFileSync(file, data);
  assert.throws(() => indexPack(file), /CRC/);
  fs.writeFileSync(
    file,
    Buffer.from(data.toString("latin1").replaceAll("a.dat", "a/b.c"), "latin1"),
  );
  assert.throws(() => indexPack(file), /invalid/);
});
