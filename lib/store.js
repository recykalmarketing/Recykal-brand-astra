// Storage for Brand Astra on Render.
// The app's data (the same sheets Code.gs uses: Requests, Submissions, Reviews, ...) is held in memory while the
// server runs and written to Postgres after every change, one row per sheet. Uploaded files go in their own table.
// Without DATABASE_URL (local testing) everything is kept in data/local.json and data/files/.
// Moving to a new database (e.g. Neon → Supabase): set DATABASE_URL to the new one and MIGRATE_FROM_URL to the old one. On the
// first start, if the new database is empty, everything is copied across; if the copy fails, the app doesn't start, so the
// running version keeps the old database. Remove MIGRATE_FROM_URL afterwards.
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");

async function openStore() {
  const url = process.env.DATABASE_URL;
  const state = { props: {}, sheets: {} };          // sheets: name → { rows: [[...]] }
  const dirty = new Set();
  let saving = Promise.resolve();
  let reading = 0; const readers = [];
  let pool = null;

  if (url) {
    const { Pool } = require("pg");
    const ssl = (u) => /localhost|127\.0\.0\.1/.test(u) ? false : { rejectUnauthorized: false };
    pool = new Pool({ connectionString: url, ssl: ssl(url), max: 4 });
    pool.on("error", (e) => console.warn("Database connection closed:", e.message));   // the next query opens a new one; without this the server would stop
    await pool.query(`create table if not exists brand_astra_data (key text primary key, value jsonb not null, updated_at timestamptz not null default now())`);
    await pool.query(`create table if not exists brand_astra_files (id text primary key, name text not null, mime text not null, owner text not null,
      created_at timestamptz not null default now(), data bytea not null)`);
    const from = process.env.MIGRATE_FROM_URL;
    if (from && from !== url) await migrate(pool, new Pool({ connectionString: from, ssl: ssl(from), max: 2 }));
    await load();
  } else {
    fs.mkdirSync(path.join(DATA_DIR, "files"), { recursive: true });
    const f = path.join(DATA_DIR, "local.json");
    if (fs.existsSync(f)) Object.assign(state, JSON.parse(fs.readFileSync(f, "utf8")));
  }

  async function load() {
    const { rows } = await pool.query("select key, value from brand_astra_data");
    if (dirty.size) return;                            // something changed here meanwhile: keep it
    rows.forEach((r) => {
      if (r.key === "props") state.props = r.value;
      else if (r.key.startsWith("sheet:")) state.sheets[r.key.slice(6)] = r.value;
    });
  }
  // During a deploy the old server keeps saving for a few seconds after this one has read the data. So it's read once more
  // just before the first person's first request.
  let fresh = null;

  return {
    state,
    ready() { if (!pool) return Promise.resolve(); if (!fresh) fresh = load().catch((e) => { fresh = null; throw e; }); return fresh; },
    markDirty: (key) => dirty.add(key),              // "props" or "sheet:<name>"
    /** Write every changed sheet. Called after each request, before the response goes out. */
    // One at a time, so an older copy can never land on top of a newer one. If a write fails it's tried once more, and what
    // couldn't be saved stays marked, so the next change saves it too.
    flush() {
      const run = saving.then(() => this.flushNow());
      saving = run.catch(() => {});
      return run;
    },
    async flushNow() {
      if (!dirty.size) return;
      const keys = [...dirty]; dirty.clear();
      try { await this.writeKeys(keys); }
      catch (e) {
        console.warn("Saving failed, trying again:", e.message);
        await new Promise((r) => setTimeout(r, 1500));
        try { await this.writeKeys(keys); }
        catch (e2) { keys.forEach((k) => dirty.add(k)); console.error("Saving failed:", e2.message); throw new Error("Brand Astra couldn't save just now. Try again in a minute."); }
      }
    },
    async writeKeys(keys) {
      if (!pool) { fs.writeFileSync(path.join(DATA_DIR, "local.json"), JSON.stringify(state)); return; }
      for (const k of keys) {
        const value = k === "props" ? state.props : state.sheets[k.slice(6)];
        // A renamed or removed sheet leaves its old key behind: delete that row instead of writing null.
        if (value === undefined) { await pool.query("delete from brand_astra_data where key = $1", [k]); continue; }
        await pool.query(`insert into brand_astra_data (key, value, updated_at) values ($1, $2, now())
          on conflict (key) do update set value = excluded.value, updated_at = now()`, [k, JSON.stringify(value)]);
      }
    },
    async saveFile(id, name, mime, owner, bytes) {
      if (pool) await pool.query("insert into brand_astra_files (id, name, mime, owner, data) values ($1, $2, $3, $4, $5)", [id, name, mime, owner, bytes]);
      else {
        fs.writeFileSync(path.join(DATA_DIR, "files", id), bytes);
        fs.writeFileSync(path.join(DATA_DIR, "files", id + ".json"), JSON.stringify({ name, mime, owner }));
      }
    },
    /** Every upload, oldest first, without its contents. */
    async listFiles() {
      if (pool) return (await pool.query("select id, name, mime, owner, created_at, octet_length(data)::int as size from brand_astra_files order by created_at")).rows;
      const dir = path.join(DATA_DIR, "files");
      return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => { const id = f.slice(0, -5), st = fs.statSync(path.join(dir, id)); return Object.assign({ id, created_at: st.mtime.toISOString(), size: st.size }, JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))); });
    },
    /** How much room is used: { files, fileBytes, totalBytes }. */
    async usage() {
      if (!pool) { const l = await this.listFiles(), b = l.reduce((n, f) => n + f.size, 0); return { files: l.length, fileBytes: b, totalBytes: b + JSON.stringify(state).length }; }
      const r = (await pool.query("select count(*)::int as files, coalesce(sum(octet_length(data)), 0)::float8 as bytes, pg_database_size(current_database())::float8 as total from brand_astra_files")).rows[0];
      return { files: r.files, fileBytes: r.bytes, totalBytes: r.total };
    },
    /** Puts a backup into an empty database, all of it or nothing. Returns the number of records. */
    async restore(records, readFile) {
      const busy = Object.values(state.sheets).some((s) => s.rows.length > 1) || (await this.listFiles()).length;
      if (busy) throw new Error("this database already has data in it. Use a new, empty one.");
      const props = Object.assign({}, records.props, { SHEET_ID: "brand-astra" });   // without this marker the app would think it's new and clear the sheets
      const count = Object.values(records.sheets).reduce((n, s) => n + Math.max(0, s.rows.length - 1), 0);
      if (!pool) {
        for (const f of records.files) { fs.writeFileSync(path.join(DATA_DIR, "files", f.id), readFile(f.id)); fs.writeFileSync(path.join(DATA_DIR, "files", f.id + ".json"), JSON.stringify({ name: f.name, mime: f.mime, owner: f.owner })); }
        fs.writeFileSync(path.join(DATA_DIR, "local.json"), JSON.stringify({ props, sheets: records.sheets }));
        return count;
      }
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query("delete from brand_astra_data");                                // only empty sheets with headings, checked above
        for (const [k, v] of [["props", props], ...Object.entries(records.sheets).map(([n, s]) => ["sheet:" + n, s])]) await c.query("insert into brand_astra_data (key, value) values ($1, $2)", [k, JSON.stringify(v)]);
        for (const f of records.files) await c.query("insert into brand_astra_files (id, name, mime, owner, created_at, data) values ($1, $2, $3, $4, $5, $6)", [f.id, f.name, f.mime, f.owner, f.created_at, readFile(f.id)]);
        await c.query("commit");
      } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
      return count;
    },
    async close() { if (pool) await pool.end(); },
    async getFile(id) {
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) return null;
      if (pool) {                                      // two at a time: reading a big file takes a lot of memory for a moment
        while (reading >= 2) await new Promise((r) => readers.push(r));
        reading++;
        try { const { rows } = await pool.query("select name, mime, owner, data from brand_astra_files where id = $1", [id]); return rows[0] || null; }
        finally { reading--; const n = readers.shift(); if (n) n(); }
      }
      const f = path.join(DATA_DIR, "files", id);
      if (!fs.existsSync(f)) return null;
      return Object.assign(JSON.parse(fs.readFileSync(f + ".json", "utf8")), { data: fs.readFileSync(f) });
    },
  };
}

/** Copy every record and file from the old database into an empty new one, in one transaction. */
async function migrate(target, source) {
  const has = await target.query("select (select count(*) from brand_astra_data)::int as d, (select count(*) from brand_astra_files)::int as f");
  if (has.rows[0].d || has.rows[0].f) { console.log("MIGRATE_FROM_URL is set, but the new database already has data: nothing copied. Remove MIGRATE_FROM_URL."); await source.end(); return; }
  const client = await target.connect();
  try {
    const data = await source.query("select key, value, updated_at from brand_astra_data");
    const ids = (await source.query("select id from brand_astra_files order by created_at")).rows.map((r) => r.id);
    await client.query("begin");
    for (const r of data.rows) await client.query("insert into brand_astra_data (key, value, updated_at) values ($1, $2, $3)", [r.key, JSON.stringify(r.value), r.updated_at]);
    for (const id of ids) {   // one file at a time, so large uploads don't all sit in memory
      const f = (await source.query("select id, name, mime, owner, created_at, data from brand_astra_files where id = $1", [id])).rows[0];
      await client.query("insert into brand_astra_files (id, name, mime, owner, created_at, data) values ($1, $2, $3, $4, $5, $6)", [f.id, f.name, f.mime, f.owner, f.created_at, f.data]);
    }
    await client.query("commit");
    console.log(`Copied ${data.rows.length} records and ${ids.length} files from the old database. You can now remove MIGRATE_FROM_URL.`);
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw new Error("Copying from the old database failed, so the app didn't start (the running version keeps the old database): " + e.message);
  } finally { client.release(); await source.end(); }
}

module.exports = { openStore };
