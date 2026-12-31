// Storage for Brand Astra.
// The app's data (the same sheets Code.gs uses: Requests, Submissions, Reviews, ...) is held in memory while the
// server runs and written to Postgres after every change, one row per sheet. Uploaded files go in their own table.
// More than one copy of the server may run on the same database (a new version starting while the old one stops, or a host that
// runs one copy per address). So every change goes through run(): it takes a lock in the database, loads whatever another copy
// changed, makes the change and saves it before letting go. Two copies can never overwrite each other's work.
// Without DATABASE_URL (local testing) everything is kept in data/local.json and data/files/.
// Moving to a new database (e.g. Neon → Supabase): set DATABASE_URL to the new one and MIGRATE_FROM_URL to the old one. On the
// first start, if the new database is empty, everything is copied across; if the copy fails, the app doesn't start, so the
// running version keeps the old database. Remove MIGRATE_FROM_URL afterwards.
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");

const LOCK = 7299625;                               // any fixed number: the name of the lock all copies share
const VERSION = "extract(epoch from updated_at)::text", VERSIONS = `select key, ${VERSION} as v from brand_astra_data`;
// Links to uploads hold the site's whole address. After a move (say Render → Hostinger), links saved under the old address are
// read as links to this one. Only our own hosts, and only /files/ with an id of the length this server makes.
const ownLinks = (text, baseUrl) => baseUrl ? text.replace(/https?:\/\/(?:[a-z0-9-]+\.)*(?:onrender\.com|hostingersite\.com|recykal\.(?:com|in)|localhost)(?::\d+)?\/files\/(?=[A-Za-z0-9_-]{16}(?![A-Za-z0-9_-]))/g, () => baseUrl + "/files/") : text;

async function openStore({ baseUrl = "" } = {}) {
  const url = process.env.DATABASE_URL;
  const state = { props: {}, sheets: {} };          // sheets: name → { rows: [[...]] }
  const dirty = new Set();                          // "props" or "sheet:<name>": changed since the last save
  const seen = new Map();                           // key → the version of that row this copy holds
  let checkedAt = 0;                                // when this copy last compared itself with the database; 0 = it must before the next use
  let queue = Promise.resolve();
  let reading = 0; const readers = [];
  let pool = null;

  if (url) {
    const { Pool } = require("pg");
    const ssl = (u) => /localhost|127\.0\.0\.1/.test(u) ? false : { rejectUnauthorized: false };
    pool = new Pool({ connectionString: url, ssl: ssl(url), max: 4, keepAlive: true, connectionTimeoutMillis: 20000, query_timeout: 120000 });   // never wait forever: others are queued behind
    pool.on("error", (e) => console.warn("Database connection closed:", e.message));   // the next query opens a new one; without this the server would stop
    pool.on("connect", (c) => c.on("error", () => {}));   // the same for a connection in use: the query it was running reports the error
    await pool.query(`create table if not exists brand_astra_data (key text primary key, value jsonb not null, updated_at timestamptz not null default now())`);
    await pool.query(`create table if not exists brand_astra_files (id text primary key, name text not null, mime text not null, owner text not null,
      created_at timestamptz not null default now(), data bytea not null)`);
    const from = process.env.MIGRATE_FROM_URL;
    if (from && from !== url) await migrate(pool, new Pool({ connectionString: from, ssl: ssl(from), max: 2 }));
    await refresh(pool, (await pool.query(VERSIONS)).rows);
  } else {
    fs.mkdirSync(path.join(DATA_DIR, "files"), { recursive: true });
    const f = path.join(DATA_DIR, "local.json");
    if (fs.existsSync(f)) Object.assign(state, JSON.parse(fs.readFileSync(f, "utf8")));
  }

  /** Load the rows that differ from what this copy holds, and drop the ones that are gone. */
  async function refresh(db, versions) {
    const stale = versions.filter((v) => seen.get(v.key) !== v.v).map((v) => v.key);
    const rows = stale.length ? (await db.query(`select key, value::text as value, ${VERSION} as v from brand_astra_data where key = any($1)`, [stale])).rows : [];
    const now = new Set(versions.map((v) => v.key));
    rows.forEach((r) => {
      const value = JSON.parse(ownLinks(r.value, baseUrl));
      if (r.key === "props") state.props = value;
      else if (r.key.startsWith("sheet:")) state.sheets[r.key.slice(6)] = value;
      seen.set(r.key, r.v);
    });
    if (!now.has("props")) state.props = {};
    Object.keys(state.sheets).forEach((n) => { if (!now.has("sheet:" + n)) delete state.sheets[n]; });
    [...seen.keys()].forEach((k) => { if (!now.has(k)) seen.delete(k); });
    checkedAt = Date.now();
  }
  /** What this copy holds can't be trusted any more: load everything again before the next use. */
  function forget() { dirty.clear(); seen.clear(); checkedAt = 0; }
  /** One at a time in this copy. */
  function inTurn(job) { const p = queue.then(job); queue = p.catch(() => {}); return p; }

  /** Opens a transaction that holds the lock all copies share. Gives the connection and the version of every row. */
  async function lock() {
    const db = await pool.connect();
    try {
      const all = await db.query(`begin; set local lock_timeout = '20s'; set local idle_in_transaction_session_timeout = '30s'; select pg_advisory_xact_lock(${LOCK}); ${VERSIONS}`);
      return { db, versions: all[all.length - 1].rows };
    } catch (e) { db.release(e); throw e; }          // a connection in an unknown state is closed, never reused
  }
  async function lockTwice() {
    try { return await lock(); }
    catch (e) { console.warn("Database didn't answer, trying again:", e.message); await new Promise((r) => setTimeout(r, 1500)); return lock(); }
  }
  const NOT_SAVED = "Brand Astra couldn't save just now. Try again in a minute.";

  return {
    state,
    markDirty: (key) => dirty.add(key),              // "props" or "sheet:<name>"
    /** Look something up. `maxAge`: how old this copy's data may be, in ms (it only matters when another copy runs too). */
    async read(fn, maxAge = 0) {
      if (!pool) return this.run(fn);
      let changed = false;
      const result = await inTurn(async () => {
        if (!checkedAt || Date.now() - checkedAt > maxAge) {
          try { await refresh(pool, (await pool.query(VERSIONS)).rows); }
          catch (e) { console.error("Loading failed:", e.message); throw new Error("Brand Astra couldn't reach its data just now. Try again in a minute."); }
        }
        try { return fn(); } finally { if (dirty.size) { changed = true; forget(); } }
      });
      return changed ? this.run(fn) : result;        // it changed something after all (someone's "last seen"): done again as a change
    },
    /** Make a change: `fn` changes `state` and marks what it touched. Resolves when it's saved. If `fn` throws, what it changed before that is still saved. */
    run(fn) {
      if (!pool) return inTurn(() => {
        try { return fn(); }
        finally { if (dirty.size) { dirty.clear(); fs.writeFileSync(path.join(DATA_DIR, "local.json"), JSON.stringify(state)); } }
      });
      return inTurn(async () => {
        let t; try { t = await lockTwice(); } catch (e) { console.error("Database not reached:", e.message); throw new Error(NOT_SAVED); }
        let result, failed = null, writes;
        try {
          await refresh(t.db, t.versions);
          try { result = fn(); } catch (e) { failed = e; }
          // Taken down at once, so nothing that happens while saving can slip in.
          // A renamed or removed sheet leaves its old key behind: that row is deleted instead of writing null.
          writes = [...dirty].map((key) => { const v = key === "props" ? state.props : state.sheets[key.slice(6)]; return { key, text: v === undefined ? null : JSON.stringify(v) }; });
          dirty.clear();
        } catch (e) { t.db.release(e); forget(); console.error("Loading failed:", e.message); throw new Error(NOT_SAVED); }
        const before = new Map(seen), after = new Map();
        const save = async () => {
          for (const w of writes) {
            if (w.text === null) { await t.db.query("delete from brand_astra_data where key = $1", [w.key]); after.set(w.key, undefined); }
            else after.set(w.key, (await t.db.query(`insert into brand_astra_data (key, value, updated_at) values ($1, $2, clock_timestamp())
              on conflict (key) do update set value = excluded.value, updated_at = clock_timestamp() returning ${VERSION} as v`, [w.key, w.text])).rows[0].v);
          }
          await t.db.query("commit");
          t.db.release();
        };
        try {
          try { await save(); }
          catch (e) {
            t.db.release(e);                         // closing the connection also lets go of the lock
            console.warn("Saving failed, trying again:", e.message);
            await new Promise((r) => setTimeout(r, 1500));
            t = await lock();
            const is = new Map(t.versions.map((v) => [v.key, v.v])), all = (m) => writes.every((w) => is.get(w.key) === m.get(w.key));
            if (after.size === writes.length && all(after)) { await t.db.query("commit"); t.db.release(); }      // it was saved; only the answer got lost
            else if (all(before)) { try { await save(); } catch (e2) { t.db.release(e2); throw e2; } }
            else { t.db.release(new Error("changed")); throw new Error("another copy changed the same data meanwhile"); }
          }
        } catch (e) { forget(); console.error("Saving failed:", e.message); throw new Error(NOT_SAVED); }
        after.forEach((v, k) => { if (v === undefined) seen.delete(k); else seen.set(k, v); });
        checkedAt = Date.now();
        if (failed) throw failed;
        return result;
      });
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

module.exports = { openStore, ownLinks };
