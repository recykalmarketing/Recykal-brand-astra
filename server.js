// Brand Astra's server (Render or Hostinger): Recykal's brand QC and task dashboard.
//   Sign-in: Google, restricted to @recykal.com accounts (the page then asks Employee or Brand team).
//   App logic: app/Code.gs, the same server code as the Google Apps Script version, run by lib/gas.js.
//   Data: Postgres (DATABASE_URL), or data/ on this computer when testing locally.
// Environment: see .env.example and DEPLOY.md.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const cookieSession = require("cookie-session");
const { openStore } = require("./lib/store");
const { loadApp } = require("./lib/gas");
const { createMailer } = require("./lib/mailer");
const { makeBackup } = require("./lib/backup");

const PROD = process.env.NODE_ENV === "production";
const PORT = /^\d+$/.test(process.env.PORT || "3000") ? Number(process.env.PORT || 3000) : process.env.PORT;   // some hosts give a socket's path instead of a number
const ADDRESS = (process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || "").trim();
const BASE_URL = new URL(!ADDRESS ? `http://localhost:${typeof PORT === "number" ? PORT : 3000}` : /^https?:\/\//i.test(ADDRESS) ? ADDRESS : "https://" + ADDRESS).origin;
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID, CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const DEV_LOGIN = !PROD && !CLIENT_ID && process.env.DEV_LOGIN === "1";   // local testing only: sign in as any @recykal.com address
const DRIVE = process.env.GOOGLE_DRIVE !== "0";                            // read access to the user's own Google files, to check Slides/Docs links
const SESSION_SECRET = process.env.SESSION_SECRET || (PROD ? null : "local-only-secret");
// The app only opens once its database and Google sign-in are set; until then the address shows the demo
// and /setup lists what's missing.
const MISSING = PROD ? [!ADDRESS && "BASE_URL (this site's address, for example https://brand.recykal.in)", !process.env.DATABASE_URL && "DATABASE_URL (the Neon connection string)", !(CLIENT_ID && CLIENT_SECRET) && "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (the Google sign-in client)",
  !SESSION_SECRET && "SESSION_SECRET (any long random text)"].filter(Boolean) : [];

// The functions of Code.gs the page may call. Everything else in Code.gs is internal.
const API = new Set(["getState", "write", "saveProfile", "setMarketing", "requestMarketingAccess", "saveAutoCheck", "uploadForQc", "fileForQc", "logDownload", "getDownloads", "systemStatus", "sendTestEmail"]);
const LOOKUPS = new Set(["getState", "getDownloads"]);   // these only read; everything else in API may change the data
// Uploads: any file up to 25 MB. Only PDFs and pictures are ever shown inline; every other file (HTML included) downloads
// as an attachment inside a sandbox, so nothing in an upload can run on Brand Astra's own address.
const UPLOAD_MAX = 25 * 1048576;
const STORAGE_LIMIT = (Number(process.env.STORAGE_LIMIT_MB) || 1024) * 1048576;   // only for the storage meter; Neon's free plan holds 1 GB
const INLINE_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp", "image/gif"]);
const cleanMime = (m) => /^[\w.+-]+\/[\w.+-]+$/.test(String(m || "")) ? String(m).toLowerCase() : "application/octet-stream";
const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const GOOGLE_EXPORT = { "application/vnd.google-apps.presentation": "application/pdf", "application/vnd.google-apps.document": "application/pdf", "application/vnd.google-apps.drawing": "application/pdf", "application/vnd.google-apps.spreadsheet": "application/pdf" };

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function setupPage(missing) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Brand Astra · setup</title>
  <body style="font-family:Poppins,Arial,sans-serif;max-width:640px;margin:48px auto;padding:0 16px;color:#0B0F17;background:#fff">
  <h1 style="font-size:24px">Brand Astra isn't set up yet</h1>
  <p>Add these to the environment variables where the site is hosted, then save and deploy again:</p>
  <ul>${missing.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
  <p>For Google sign-in, use this redirect address: <code>${esc(BASE_URL)}/auth/callback</code></p>
  <p>The steps are in DEPLOY.md in the repository. Until then, the main address shows the demo with sample data.</p></body></html>`;
}

// An address people have saved can live on: the site may also answer under other names (www, the host's own address). They all lead
// to the one real address, so everyone uses the same copy of the server and stays signed in.
const HOME = new URL(BASE_URL).host, bare = (h) => h.replace(/^www\./, "");
const isOtherName = (h) => h !== HOME && (bare(h) === bare(HOME) || /\.(onrender|hostingersite)\.com$/.test(h));

const addIcons = (server) => { for (const name of ["favicon.ico", "apple-touch-icon.png"]) server.get("/" + name, (req, res) => res.sendFile(path.join(__dirname, "app", "icons", name), { maxAge: "1d" })); };

async function main() {
  if (process.env.MOVED_TO) {
    // After a move, the old host only needs this one setting: every visit goes on to the new address. It doesn't touch the data.
    const to = new URL(process.env.MOVED_TO).origin, server = express();
    server.disable("x-powered-by");
    server.get("/healthz", (req, res) => res.send("ok"));
    server.use((req, res) => res.redirect(to + req.originalUrl));
    server.listen(PORT, () => console.log("Brand Astra has moved to " + to));
    return;
  }
  if (MISSING.length) {
    // Not set up yet: the address shows the demo (sample data kept only in each visitor's browser, no sign-in),
    // and /setup lists what's still missing. Once every setting is in, the real app replaces the demo.
    const demo = fs.readFileSync(path.join(__dirname, "app", "Demo.html"), "utf8");
    const server = express();
    server.disable("x-powered-by");
    server.get("/healthz", (req, res) => res.send("ok"));
    server.use("/fonts", express.static(path.join(__dirname, "fonts"), { maxAge: "30d", fallthrough: false }));   // Poppins, for the font check
    server.use("/reader", express.static(path.join(__dirname, "reader"), { maxAge: "30d", fallthrough: false }));   // the text reader
    addIcons(server);
    server.get("/setup", (req, res) => res.status(503).type("html").set("Cache-Control", "no-store").send(setupPage(MISSING)));
    server.get("/", (req, res) => res.type("html").set("Cache-Control", "no-cache").send(demo));
    server.use((req, res) => res.redirect("/"));
    server.listen(PORT, () => console.log("Brand Astra demo (waiting for setup: " + MISSING.join("; ") + ")"));
    return;
  }
  const store = await openStore({ baseUrl: BASE_URL });
  const mailer = createMailer();
  const app = loadApp({ store, mailer, baseUrl: BASE_URL });
  const CONFIG = app.config();
  const DOMAIN = CONFIG.DOMAIN;
  const page = fs.readFileSync(path.join(__dirname, "app", "Index.html"), "utf8");
  const tokens = new Map();                         // session id → Google access token, kept in memory only (never in the cookie)

  const server = express();
  server.disable("x-powered-by");
  server.set("trust proxy", 1);
  // The host handles https and passes visits on; if it doesn't say so, the sign-in cookie would be refused.
  if (PROD && BASE_URL.startsWith("https://")) server.use((req, res, next) => { if (!req.headers["x-forwarded-proto"]) req.headers["x-forwarded-proto"] = "https"; next(); });
  server.use(cookieSession({ name: "ba", keys: [SESSION_SECRET], maxAge: 30 * 86400000, sameSite: "lax", secure: PROD, httpOnly: true }));
  // recykal.com/brand-astra (built in Framer) shows this site inside its page. Only Recykal's site and Framer's editor and previews may do that.
  // X-Frame-Options can't name other sites, so it must stay out: with it, that page goes blank.
  const FRAMES = ["'self'", "https://*.framer.app", "https://*.framer.website", "https://framer.com", "https://*.framer.com", "https://*.framercanvas.com", "https://framercanvas.com", "https://recykal.com", "https://www.recykal.com"];
  server.use((req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", "Content-Security-Policy": `frame-ancestors ${FRAMES.join(" ")};` });
    next();
  });
  const signedIn = (req) => req.session && req.session.email && req.session.email.endsWith("@" + DOMAIN) ? req.session.email : null;

  server.get("/healthz", (req, res) => res.send("ok"));
  if (PROD) server.use((req, res, next) => req.method === "GET" && isOtherName(String(req.get("host") || "").toLowerCase()) ? res.redirect(BASE_URL + req.originalUrl) : next());

  // ---------- the page ----------
  server.get("/", (req, res) => {
    const email = signedIn(req);
    const boot = email
      ? `window.BA = ${JSON.stringify({ signOutUrl: "/auth/logout", switchUrl: "/auth/google?switch=1" })};${RUN_SHIM}`
      : `window.BA_SIGNIN = ${JSON.stringify({ url: "/auth/google", error: String(req.query.error || "").slice(0, 40), domain: DOMAIN })};`;
    res.set("Cache-Control", "no-store").type("html").send(page.replace("<head>", `<head>\n<script>${boot}</script>`));
  });
  // The Recykal icon, for browsers that ask for a file (Safari, bookmarks, phone home screens). The page itself carries the tab icon.
  addIcons(server);
  // The Poppins font files (SIL Open Font License, fonts/Poppins-OFL.txt): the brand check compares letter shapes against them.
  server.use("/fonts", express.static(path.join(__dirname, "fonts"), { maxAge: "30d", fallthrough: false }));
  // The text reader (Apache-2.0, see reader/5.1.1/README.md): the brand check reads the words in pictures with it.
  server.use("/reader", express.static(path.join(__dirname, "reader"), { maxAge: "30d", fallthrough: false }));

  // ---------- Google sign-in ----------
  server.get("/auth/google", (req, res) => {
    if (DEV_LOGIN) return res.type("html").send(`<!doctype html><meta charset=utf-8><title>Local sign-in</title><body style="font-family:sans-serif;padding:40px">
      <h2>Local testing sign-in</h2><p>Google sign-in isn't configured, so on this computer you can sign in as any @${esc(DOMAIN)} address.</p>
      <form action="/auth/dev"><input name="email" placeholder="name@${esc(DOMAIN)}" size="40" autofocus> <button>Sign in</button></form>`);
    const state = crypto.randomBytes(16).toString("hex");
    req.session.oauthState = state;
    const scope = ["openid", "email", "profile"].concat(DRIVE ? ["https://www.googleapis.com/auth/drive.readonly"] : []).join(" ");
    const q = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: BASE_URL + "/auth/callback", response_type: "code", scope, state,
      prompt: req.query.switch ? "select_account consent" : "select_account", include_granted_scopes: "true" });
    res.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + q);
  });
  server.get("/auth/callback", async (req, res) => {
    try {
      if (!req.query.code || !req.query.state || req.query.state !== req.session.oauthState) return res.redirect("/?error=expired");
      delete req.session.oauthState;
      const tr = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code: String(req.query.code), client_id: CLIENT_ID, client_secret: CLIENT_SECRET, redirect_uri: BASE_URL + "/auth/callback", grant_type: "authorization_code" }) });
      const tok = await tr.json();
      if (!tr.ok || !tok.id_token) { console.warn("Google token error", tok.error); return res.redirect("/?error=google"); }
      // Google checks the ID token's signature and expiry; we check it was issued to this app, for a verified @recykal.com account
      // that belongs to a Google Workspace (hd is set). hd is the Workspace's primary domain, which can differ from recykal.com
      // when recykal.com is a secondary domain; the "Internal" sign-in screen already limits sign-in to that one Workspace.
      const ir = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(tok.id_token));
      const info = await ir.json();
      const email = String(info.email || "").toLowerCase();
      if (!ir.ok || info.aud !== CLIENT_ID || String(info.email_verified) !== "true") return res.redirect("/?error=google");
      if (!email.endsWith("@" + DOMAIN) || !info.hd) return res.redirect("/?error=domain");
      const sid = crypto.randomBytes(18).toString("hex");
      req.session = { email, sid };
      if (tok.access_token) tokens.set(sid, { token: tok.access_token, exp: Date.now() + (Number(tok.expires_in) || 3600) * 1000 - 60000 });
      res.redirect("/");
    } catch (e) { console.warn("Sign-in failed:", e.message); res.redirect("/?error=google"); }
  });
  server.get("/auth/dev", (req, res) => {
    if (!DEV_LOGIN) return res.status(404).end();
    const email = String(req.query.email || "").toLowerCase().trim();
    if (!email.endsWith("@" + DOMAIN)) return res.redirect("/?error=domain");
    req.session = { email, sid: crypto.randomBytes(18).toString("hex") };
    res.redirect("/");
  });
  server.get("/auth/logout", (req, res) => {
    if (req.session && req.session.sid) tokens.delete(req.session.sid);
    req.session = null;
    res.redirect("/");
  });

  // ---------- the app's server functions ----------
  // Files share a fixed budget of memory: small ones go through together, big ones wait their turn, so many large uploads
  // at once can't use up the server's memory. An upload that stops moving for two minutes is dropped and gives its turn back.
  const BUDGET = 34 * 1048576; let inUse = 0; const waiting = [];
  const takeTurn = (req, res, next) => {
    if (!["uploadForQc", "fileForQc"].includes(req.params.fn)) return next();
    if (!signedIn(req)) return res.status(401).json({ error: "Your sign-in has expired. Sign in again." });
    const size = Math.min(BUDGET, req.params.fn === "fileForQc" ? BUDGET : Math.max(1048576, Number(req.get("content-length")) || BUDGET));
    const job = { size, started: false, start() { job.started = true; inUse += size; req.setTimeout(120000, () => req.destroy()); next(); } };
    const pump = () => { while (waiting.length && inUse + waiting[0].size <= BUDGET) waiting.shift().start(); };
    res.on("close", () => { if (job.started) inUse -= size; else { const i = waiting.indexOf(job); if (i >= 0) waiting.splice(i, 1); } pump(); });
    waiting.push(job); pump();
  };
  server.post("/api/:fn", takeTurn, express.json({ limit: "36mb" }), async (req, res) => {
    const email = signedIn(req);
    if (!email) return res.status(401).json({ error: "Your sign-in has expired. Sign in again." });
    // Only this page may call the API: a same-origin request with the app's header (a cross-site form can't send either).
    const origin = req.get("origin");
    if (req.get("x-brand-astra") !== "1" || (origin && origin !== new URL(BASE_URL).origin)) return res.status(403).json({ error: "Not allowed." });
    const fn = req.params.fn, args = Array.isArray(req.body && req.body.args) ? req.body.args : [];
    if (!API.has(fn)) return res.status(404).json({ error: "Unknown function." });
    try {
      let result;
      if (fn === "uploadForQc") result = await uploadForQc(email, ...args);
      else if (fn === "fileForQc") result = await fileForQc(req, email, ...args);
      else if (fn === "systemStatus") result = await systemStatus(email);
      else if (fn === "sendTestEmail") { await brandTeamOnly(email); await mailer.test(email, CONFIG.APP_NAME, BASE_URL); result = { sent: email }; }
      // Looking things up. The page's refresh every minute sends the tag of what it already shows; it's answered from memory, compared with
      // the database every ten minutes at most, so the database can rest (Neon's free plan counts the hours it's awake).
      else if (LOOKUPS.has(fn)) result = await store.read(() => app.call(fn, args, email), fn === "getState" && args[0] ? 10 * 60000 : 0);
      else result = await store.run(() => app.call(fn, args, email));
      if (fn === "getState") {
        // The page asks every minute. If nothing changed since its last copy (its tag matches), a short "same" goes back.
        const body = JSON.stringify(result), tag = crypto.createHash("sha1").update(body).digest("base64url");
        if (args[0] === tag) res.json({ result: { same: true } });
        else res.type("json").send(`{"result":${body.slice(0, -1)},"tag":"${tag}"}}`);
      } else res.json({ result });
      daily();
    } catch (e) {
      res.status(400).json({ error: e && e.message ? e.message : String(e) });
    }
  });

  const isBrandTeam = (email) => store.read(() => app.call("isAdmin_", [email], email));
  const brandTeamOnly = async (email) => { if (!(await isBrandTeam(email))) throw new Error("Only the brand team can do this."); };
  /** For the brand team: how full the storage is, whether email works, and when the last full backup was taken. */
  async function systemStatus(email) {
    await brandTeamOnly(email);
    return { storage: Object.assign(await store.usage(), { limitBytes: STORAGE_LIMIT }), email: { on: mailer.enabled, from: mailer.from, error: mailer.lastError }, lastBackup: store.state.props.lastBackup || "" };
  }

  /** An upload for the brand check and the brand team: kept in the database, opened by anyone at Recykal with the link. */
  async function uploadForQc(email, name, mime, b64) {
    mime = cleanMime(mime);
    const bytes = Buffer.from(String(b64 || ""), "base64");
    if (!bytes.length) throw new Error("That file is empty.");
    if (bytes.length > UPLOAD_MAX) throw new Error("This file is over 25 MB. Compress the pictures, or share it as a Google Drive link instead.");
    const id = crypto.randomBytes(12).toString("base64url");
    const stamp = app.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HHmm");
    try { await store.saveFile(id, `${stamp} · ${email.split("@")[0]} · ${String(name || "upload").slice(0, 80)}`, mime, email, bytes); }
    catch (e) {
      console.error("Saving an upload failed:", e.message);
      throw new Error(e.code === "53100" || /size limit|disk full|no space/i.test(e.message) ? "Brand Astra's storage is full. Please tell the brand team, or share a Google Drive link instead." : "Your file couldn't be saved just now. Try again in a minute.");
    }
    return BASE_URL + "/files/" + id;
  }

  /** A file for the page's brand check: an upload from /files/, or a Google Drive file opened with the user's own Google access. */
  async function fileForQc(req, email, link) {
    link = String(link || "");
    if (link.startsWith(BASE_URL + "/files/")) {
      const f = await store.getFile(link.slice((BASE_URL + "/files/").length).split(/[/?#]/)[0]);
      if (!f) throw new Error("That upload no longer exists. Upload the file again.");
      return { name: f.name, mime: f.mime, b64: Buffer.from(f.data).toString("base64") };
    }
    const m = link.match(/\/d\/([A-Za-z0-9_-]{20,})/) || link.match(/[?&]id=([A-Za-z0-9_-]{20,})/);
    if (!/^https:\/\/(docs|drive)\.google\.com\//.test(link) || !m) throw new Error("Use a Google Slides, Docs or Drive link, or upload the file.");
    const t = tokens.get(req.session.sid);
    if (!DRIVE || !t || t.exp < Date.now()) throw new Error("To check a Google link, sign out and sign in again so Brand Astra can open your Google files (it asks once an hour). Or upload the file instead.");
    const auth = { Authorization: "Bearer " + t.token };
    const meta = await fetch(`https://www.googleapis.com/drive/v3/files/${m[1]}?fields=name,mimeType,size&supportsAllDrives=true`, { headers: auth });
    if (meta.status === 404 || meta.status === 403) throw new Error("Brand Astra can't open this file with your Google account. Check the link, or share it as “Anyone at Recykal with the link”.");
    if (!meta.ok) throw new Error("Google Drive didn't answer. Try again in a minute.");
    const info = await meta.json();
    const exportAs = GOOGLE_EXPORT[info.mimeType];
    if (!exportAs && /^application\/vnd\.google-apps\./.test(info.mimeType)) throw new Error("This kind of Google file can't be downloaded. Export it as PDF and upload that instead.");
    if (Number(info.size) > UPLOAD_MAX) throw new Error("This file is over 25 MB. Compress the pictures or split it, then try again.");
    const url = exportAs ? `https://www.googleapis.com/drive/v3/files/${m[1]}/export?mimeType=${encodeURIComponent(exportAs)}` : `https://www.googleapis.com/drive/v3/files/${m[1]}?alt=media&supportsAllDrives=true`;
    const fr = await fetch(url, { headers: auth });
    if (!fr.ok) throw new Error(fr.status === 403 ? "This file is too large for Google to export. Download it as PDF and upload that instead." : "Couldn't download the file from Google Drive. Try again.");
    const bytes = Buffer.from(await fr.arrayBuffer());
    if (bytes.length > UPLOAD_MAX) throw new Error("This file is over 25 MB. Compress the pictures or split it, then try again.");
    return { name: info.name + (exportAs ? ".pdf" : ""), mime: exportAs || info.mimeType, b64: bytes.toString("base64") };
  }

  // ---------- uploaded files and the admin backup ----------
  server.get("/files/:id", async (req, res) => {
    if (!signedIn(req)) return res.redirect("/");
    let f; try { f = await store.getFile(req.params.id); } catch (e) { console.warn("Opening a file failed:", e.message); return res.status(503).type("text").send("This file can't be opened just now. Try again in a minute."); }
    if (!f) return res.status(404).type("text").send("This file no longer exists.");
    const inline = INLINE_TYPES.has(f.mime);
    res.set({ "Content-Type": inline ? f.mime : "application/octet-stream", "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${String(f.name).replace(/[^\w .()-]/g, "_")}${f.mime === PPTX && !/\.pptx$/i.test(f.name) ? ".pptx" : ""}"`,
      "Cache-Control": "private, max-age=3600" });
    if (!inline) res.set("Content-Security-Policy", "sandbox; default-src 'none'; frame-ancestors 'self'");
    res.send(Buffer.from(f.data));
  });
  const noData = (res) => res.status(503).type("text").send("Brand Astra couldn't reach its data just now. Try again in a minute.");
  server.get("/admin/backup", async (req, res) => {
    const email = signedIn(req);
    let ok; try { ok = email && await isBrandTeam(email); } catch (e) { return noData(res); }
    if (!ok) return res.status(403).type("text").send("Only the brand team can download the backup.");
    res.set("Content-Disposition", `attachment; filename="brand-astra-backup-${new Date().toISOString().slice(0, 10)}.json"`).json({ exportedAt: new Date().toISOString(), sheets: store.state.sheets });
  });

  // Everything: records and uploaded files, as one zip. restore.js puts it back.
  let backingUp = false;
  server.get("/admin/full-backup", async (req, res) => {
    const email = signedIn(req);
    let ok; try { ok = email && await isBrandTeam(email); } catch (e) { return noData(res); }
    if (!ok) return res.status(403).type("text").send("Only the brand team can download the backup.");
    if (backingUp) return res.status(429).type("text").send("A backup is already being downloaded. Try again when it's done.");
    backingUp = true;
    try {
      res.set({ "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="brand-astra-full-backup-${app.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd")}.zip"`, "Cache-Control": "no-store" });
      const r = await makeBackup(store, res);
      res.end();
      console.log(`Full backup by ${email}: ${r.files} files, ${Math.round(r.bytes / 1048576)} MB`);
      await store.run(() => { store.state.props.lastBackup = new Date().toISOString(); store.markDirty("props"); });
    } catch (e) {
      console.warn("Backup failed:", e.message);
      if (!res.headersSent) { res.removeHeader("Content-Disposition"); res.status(500).type("text").send("The backup didn't work: " + e.message); } else res.destroy();   // a broken download shows as failed, never as a finished file
    } finally { backingUp = false; }
  });

  // ---------- the morning digest and deadline reminders ----------
  // Runs once a day after the digest hour: by a timer while the server is awake, or on the first request if it was asleep.
  // It's a change like any other, so with two copies of the server only the first one sends it.
  async function daily() {
    try {
      const now = new Date(), today = app.formatDate(now, "Asia/Kolkata", "yyyy-MM-dd"), hour = Number(app.formatDate(now, "Asia/Kolkata", "HH"));
      const done = () => store.state.props.lastDaily === today;
      if (hour < (CONFIG.DAILY_DIGEST_HOUR || 9) || done()) return;
      await store.run(() => {
        if (done()) return;
        store.state.props.lastDaily = today; store.markDirty("props");
        if (app.has("dailyDigest")) app.call("dailyDigest", [], "");
      });
    } catch (e) { console.warn("Daily digest failed:", e.message); }
  }

  setInterval(daily, 10 * 60000).unref();

  server.listen(PORT, () => console.log(`Brand Astra on ${BASE_URL} (port ${PORT}) · data: ${process.env.DATABASE_URL ? "Postgres" : "data/local.json"} · email: ${mailer.enabled ? "on" : "off"}${DEV_LOGIN ? " · local test sign-in" : ""}`));
}

// google.script.run for the page, over /api: same calls, same success and failure handlers as in Apps Script.
const RUN_SHIM = `(function () {
  function runner(ok, fail) {
    return new Proxy({}, { get: function (_, name) {
      if (name === "withSuccessHandler") return function (f) { return runner(f, fail); };
      if (name === "withFailureHandler") return function (f) { return runner(ok, f); };
      return function () {
        var args = Array.prototype.slice.call(arguments);
        fetch("/api/" + name, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-Brand-Astra": "1" }, body: JSON.stringify({ args: args }) })
          .then(function (r) {
            if (r.status === 401) { location.href = "/"; return; }
            return r.json().catch(function () { return { error: "Brand Astra didn't answer. Try again." }; }).then(function (j) {
              if (r.ok && !j.error) { if (ok) ok(j.result); } else if (fail) fail(new Error(j.error || "Error " + r.status));
            });
          }, function () { if (fail) fail(new Error("Can't reach Brand Astra. Check your connection and try again.")); });
      };
    } });
  }
  window.google = { script: { run: runner(null, null) } };
})();`;

main().catch((e) => { console.error(e); process.exit(1); });
