// A full backup of Brand Astra as one .zip: records.json (every sheet) plus every uploaded file. Nothing extra to install:
// files go in as they are (no compression), one at a time, so even a large backup needs little memory.
//   makeBackup(store, out)   writes the zip to a stream (the "Download full backup" button)
//   readBackup(file)         opens a backup for restore.js
const fs = require("fs"), path = require("path");
const zlib = require("zlib");

const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = zlib.crc32 || ((b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; });
const MAX = 4 * 1024 ** 3 - 64 * 1048576;            // the plain zip format ends at 4 GB

async function makeBackup(store, out) {
  const files = await store.listFiles();
  if (files.reduce((n, f) => n + f.size, 0) > MAX) throw new Error("The uploads are over 4 GB, too large for one backup file. Use the database's own backups instead.");
  let offset = 0; const central = [];
  const write = (b) => new Promise((resolve, reject) => {
    if (out.destroyed) return reject(new Error("The download was stopped."));
    offset += b.length;
    if (out.write(b)) return resolve();
    const done = () => { out.off("drain", done); out.off("close", stop); resolve(); }, stop = () => { out.off("drain", done); reject(new Error("The download was stopped.")); };
    out.once("drain", done); out.once("close", stop);
  });
  const add = async (name, data) => {
    const n = Buffer.from(name), head = Buffer.alloc(30), at = offset, crc = crc32(data);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(0x21, 12);
    head.writeUInt32LE(crc, 14); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(n.length, 26);
    await write(Buffer.concat([head, n])); await write(data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0x21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    central.push(Buffer.concat([c, n]));
  };
  const records = { app: "Brand Astra", version: 2, exportedAt: new Date().toISOString(), props: store.state.props, sheets: store.state.sheets, files };
  await add("records.json", Buffer.from(JSON.stringify(records)));
  for (const f of files) {
    const x = await store.getFile(f.id);
    if (!x) throw new Error("A file went missing during the backup. Try again.");
    await add(`files/${f.id}`, Buffer.from(x.data));
  }
  const start = offset, dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(start, 16);
  await write(dir); await write(end);
  return { files: files.length, bytes: offset };
}

function asRecords(bytes) {
  const records = JSON.parse(bytes.toString("utf8"));
  if (records.app !== "Brand Astra" || !records.sheets) throw new Error("This isn't a Brand Astra backup.");
  return records;
}
/** The same backup after it was unzipped. There are no checksums left, so every file's size is compared with the record of it. */
function readFolder(dir) {
  const read = (name) => { try { return fs.readFileSync(path.join(dir, name)); } catch (e) { throw new Error(`The backup has no ${name}.`); } };
  const records = asRecords(read("records.json"));
  records.files.forEach((f) => { if (!/^[A-Za-z0-9_-]+$/.test(f.id) || read(`files/${f.id}`).length !== f.size) throw new Error(`${f.name} is damaged in this backup.`); });
  return { records, read, close() {} };
}

/** Opens a backup and checks it is complete. read(name) returns one entry and checks it isn't damaged. */
function readBackup(file) {
  if (fs.statSync(file).isDirectory()) return readFolder(file);      // Safari unzips a download by itself, so a backup is often a folder
  const fd = fs.openSync(file, "r"), size = fs.fstatSync(fd).size;
  const get = (pos, len) => { const b = Buffer.alloc(len); if (pos < 0 || fs.readSync(fd, b, 0, len, pos) !== len) throw new Error("This backup is incomplete. Download it again."); return b; };
  if (size < 22) throw new Error("This backup is incomplete. Download it again.");
  const end = get(size - 22, 22);
  if (end.readUInt32LE(0) !== 0x06054b50) throw new Error("This backup is incomplete, or isn't a Brand Astra backup. Download it again.");
  const entries = new Map(), dir = get(end.readUInt32LE(16), end.readUInt32LE(12));
  for (let p = 0; p < dir.length;) {
    const n = dir.readUInt16LE(p + 28), name = dir.toString("utf8", p + 46, p + 46 + n);
    entries.set(name, { crc: dir.readUInt32LE(p + 16), len: dir.readUInt32LE(p + 20), at: dir.readUInt32LE(p + 42) + 30 + n });
    p += 46 + n + dir.readUInt16LE(p + 30) + dir.readUInt16LE(p + 32);
  }
  const read = (name) => {
    const e = entries.get(name); if (!e) throw new Error(`The backup has no ${name}.`);
    const b = get(e.at, e.len); if (crc32(b) !== e.crc) throw new Error(`${name} is damaged in this backup.`);
    return b;
  };
  const records = asRecords(read("records.json"));
  records.files.forEach((f) => { if (!entries.has(`files/${f.id}`)) throw new Error("This backup is missing uploaded files. Download it again."); });
  return { records, read, close: () => fs.closeSync(fd) };
}

module.exports = { makeBackup, readBackup };
