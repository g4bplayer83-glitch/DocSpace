"use strict";
const fs = require("node:fs"),
  crypto = require("node:crypto"),
  zlib = require("node:zlib");
const LIMIT = 200 * 1024 * 1024;
const digest = (b) => crypto.createHash("sha256").update(b).digest("hex");
const allowed =
  /^[A-Za-z0-9_.-]+\.(png|dat|ez|ayd|m4|m4a|ogg|wav|ttf|otf|strings)$/;
// Index exact compressed ZIP spans, so unchanged installed files need no transfer.
// The APK must verify each expanded file's SHA before an atomic directory swap.
function buildIndex(file, rows) {
  const fd = fs.openSync(file, "r"),
    packSize = fs.fstatSync(fd).size,
    seen = new Set(),
    entries = [];
  let total = 0;
  const read = (offset, length) => {
    if (
      !Number.isSafeInteger(offset) ||
      !Number.isSafeInteger(length) ||
      offset < 0 ||
      length < 0 ||
      offset + length > packSize
    )
      throw Error("ZIP bounds");
    const data = Buffer.alloc(length);
    if (fs.readSync(fd, data, 0, length, offset) !== length)
      throw Error("ZIP truncated");
    return data;
  };
  try {
    if (packSize < 22 || packSize > 200 * 1024 * 1024)
      throw Error("ZIP pack size");
    if (!Array.isArray(rows) || !rows.length || rows.length > 10000)
      throw Error("ZIP entry count");
    for (const row of rows) {
      if (
        typeof row.name !== "string" ||
        !allowed.test(row.name) ||
        row.name.includes("..") ||
        seen.has(row.name) ||
        row.flags & 1 ||
        ![0, 8].includes(row.method)
      )
        throw Error("ZIP entry invalid");
      seen.add(row.name);
      if (
        !Number.isSafeInteger(row.size) ||
        row.size < 0 ||
        row.size > 64 * 1024 * 1024 ||
        !Number.isSafeInteger(row.packed) ||
        row.packed < 0 ||
        row.packed > 200 * 1024 * 1024
      )
        throw Error("ZIP size");
      total += row.size;
      if (total > 256 * 1024 * 1024) throw Error("ZIP expanded size");
      const header = read(row.offset, 30);
      if (
        header.readUInt32LE(0) !== 0x04034b50 ||
        header.readUInt16LE(8) !== row.method ||
        header.readUInt16LE(6) & 1
      )
        throw Error("ZIP header");
      const nameLength = header.readUInt16LE(26),
        extra = header.readUInt16LE(28);
      if (read(row.offset + 30, nameLength).toString("utf8") !== row.name)
        throw Error("ZIP filename mismatch");
      const start = row.offset + 30 + nameLength + extra,
        packed = read(start, row.packed);
      const bytes =
        row.method === 0
          ? packed
          : zlib.inflateRawSync(packed, { maxOutputLength: 64 * 1024 * 1024 });
      if (bytes.length !== row.size) throw Error("ZIP length mismatch");
      if (crc32(bytes) !== row.crc) throw Error("ZIP CRC mismatch");
      entries.push({
        name: row.name,
        sha256: digest(bytes),
        size: bytes.length,
        method: row.method,
        start,
        length: row.packed,
      });
    }
    return {
      format: 1,
      packSha256: digest(fs.readFileSync(file)),
      packSize,
      expandedSize: total,
      entries,
    };
  } finally {
    fs.closeSync(fd);
  }
}
function plan(index, installed) {
  if (index.format !== 1 || !Array.isArray(index.entries))
    throw Error("Unsupported resource index");
  const download = [],
    reuse = [],
    remove = [];
  let bytes = 0;
  for (const entry of index.entries) {
    if (installed.get(entry.name) === entry.sha256) reuse.push(entry.name);
    else {
      download.push(entry);
      bytes += entry.length;
    }
  }
  const names = new Set(index.entries.map((e) => e.name));
  for (const name of installed.keys()) if (!names.has(name)) remove.push(name);
  return { download, reuse, remove, bytes };
}

function zipIndex(file) {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    if (size < 22 || size > LIMIT)
      throw Error("Archive vide ou trop volumineuse.");

    const tail = Buffer.alloc(Math.min(size, 65557));
    fs.readSync(fd, tail, 0, tail.length, size - tail.length);

    let e = -1;
    for (let i = tail.length - 22; i >= 0; i--)
      if (
        tail.readUInt32LE(i) === 0x06054b50 &&
        i + 22 + tail.readUInt16LE(i + 20) === tail.length
      ) {
        e = i;
        break;
      }

    if (e < 0 || tail.readUInt16LE(e + 4) || tail.readUInt16LE(e + 6))
      throw Error("Archive ZIP non prise en charge.");

    const count = tail.readUInt16LE(e + 10),
      bytes = tail.readUInt32LE(e + 12),
      offset = tail.readUInt32LE(e + 16);

    if (
      count < 1 ||
      count > 10000 ||
      bytes > 4 * 1024 * 1024 ||
      offset + bytes > size
    )
      throw Error("Index ZIP invalide.");

    const central = Buffer.alloc(bytes);
    fs.readSync(fd, central, 0, bytes, offset);
    const rows = [];
    let at = 0;

    for (let i = 0; i < count; i++) {
      if (at + 46 > bytes || central.readUInt32LE(at) !== 0x02014b50)
        throw Error("Index ZIP incomplet.");

      const n = central.readUInt16LE(at + 28),
        extra = central.readUInt16LE(at + 30),
        comment = central.readUInt16LE(at + 32);

      rows.push({
        name: central.toString("utf8", at + 46, at + 46 + n),
        crc: central.readUInt32LE(at + 16),
        flags: central.readUInt16LE(at + 8),
        method: central.readUInt16LE(at + 10),
        packed: central.readUInt32LE(at + 20),
        size: central.readUInt32LE(at + 24),
        offset: central.readUInt32LE(at + 42),
      });
      at += 46 + n + extra + comment;
    }

    if (at !== bytes || new Set(rows.map((r) => r.name)).size !== rows.length)
      throw Error("Entrées ZIP ambiguës.");

    return rows;
  } finally {
    fs.closeSync(fd);
  }
}
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function crc32(b) {
  let c = 0xffffffff;
  for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function indexPack(file) {
  return buildIndex(file, zipIndex(file));
}
module.exports = { indexPack, plan };
