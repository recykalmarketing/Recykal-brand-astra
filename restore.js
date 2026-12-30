// Puts a full backup (.zip) back into an EMPTY database. It never overwrites: if the database has anything in it, it stops.
//   DATABASE_URL=... node restore.js brand-astra-full-backup-2026-12-23.zip   (or the folder, if the zip was already opened)
// Without DATABASE_URL it restores to data/ on this computer, to look inside a backup (npm run dev opens it).
const { openStore } = require("./lib/store");
const { readBackup } = require("./lib/backup");

async function restore(file) {
  const b = readBackup(file);
  b.records.files.forEach((f) => b.read(`files/${f.id}`));          // check every file before touching the database
  const store = await openStore();
  try {
    const rows = await store.restore(b.records, (id) => b.read(`files/${id}`));
    console.log(`Restored ${rows} records and ${b.records.files.length} files from the backup of ${b.records.exportedAt.slice(0, 16).replace("T", " ")} UTC.`);
  } finally { b.close(); await store.close(); }
}
if (!process.argv[2]) { console.error("Usage: node restore.js <backup.zip or its folder>"); process.exit(1); }
restore(process.argv[2]).catch((e) => { console.error("Nothing was restored: " + e.message); process.exit(1); });
