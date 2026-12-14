"use strict";
const fs = require("node:fs");
const { indexPack, plan } = require("../lib/resource-index.cjs");
const [file, previous, ...extra] = process.argv.slice(2);
try {
  if (!file || extra.length)
    throw Error(
      "Usage: node scripts/resources.cjs pack.zip [ancien-index.json]",
    );
  const current = indexPack(file);
  let output = current;
  if (previous) {
    const old = JSON.parse(fs.readFileSync(previous, "utf8"));
    if (old.format !== 1 || !Array.isArray(old.entries))
      throw Error("Index précédent incompatible");
    output = plan(current, new Map(old.entries.map((e) => [e.name, e.sha256])));
  }
  console.log(JSON.stringify(output, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
