# Deploying Brand Astra

Steps 1 to 5 set it up on Render from nothing. The live site uses **Neon** as its database. To move it, see [Moving to Hostinger](#moving-to-hostinger).

Brand Astra is Recykal's brand QC and task dashboard. This repository runs it as a small Node server:

- **Sign-in:** Google, restricted to @recykal.com accounts. On the sign-in page people choose **Employee** or **Brand team**. The brand team is the owners listed in `src/Code.gs` (`CONFIG.ADMINS`) plus anyone added in the app under **Team & access**.
- **Data:** a free [Supabase](https://supabase.com) Postgres database. Render's own free database is deleted after 30 days, so it isn't used. (Free Supabase projects pause after a week with no activity; resume them from the Supabase dashboard if that happens.)
- **Cost:** nothing. Render's free web service sleeps after 15 minutes without visitors, so the first person to open it after a quiet spell waits about a minute.

Setup takes about 30 minutes, in this order: Supabase, Render, Google sign-in, then email (optional).

## 1. Create the database (Supabase)

1. Sign up at **supabase.com** (the free plan; signing in with GitHub is quickest) and click **New project**.
2. Name it `brand-astra`, click **Generate a password** and save the password somewhere safe, and choose the region closest to your Render service (for example **Southeast Asia (Singapore)**). Click **Create new project** and wait a minute.
3. Click **Connect** at the top of the project. Under **Connection string**, choose **Session pooler** (Render can't reach the "Direct connection" address) and copy the URI. It looks like `postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-….pooler.supabase.com:5432/postgres`. Put your password in place of `[YOUR-PASSWORD]`. Keep it for step 2.

Brand Astra creates its two tables on first start.

### Moving from another database (e.g. Neon)

In Render → **Environment**: add `MIGRATE_FROM_URL` with the **old** connection string, change `DATABASE_URL` to the **new** Supabase string, and click **Save and deploy**. On its first start the app copies every record and uploaded file into the empty new database; the log says “Copied … records and … files”. If the copy fails, the app doesn't start and the running version keeps using the old database. Afterwards, delete `MIGRATE_FROM_URL` and save.

## 2. Create the web service (Render)

1. In Render, click **New → Blueprint** and connect this GitHub repository. Render reads `render.yaml` and proposes a free web service named **brand-astra**.
2. When it asks for values, fill in **DATABASE_URL** with the Supabase connection string. Leave the Google and email values empty for now, then click **Apply**.
3. When the deploy finishes, open the service's address, for example `https://brand-astra.onrender.com`. Until every setting is in, it shows the **demo** (sample data kept only in each visitor's browser, no sign-in), so you can share it for previews. Add `/setup` to the address, for example `https://brand-astra.onrender.com/setup`, to see which settings are still missing and the exact redirect address for step 3. Copy that address.

## 3. Turn on Google sign-in

Do this signed in to Google with a Recykal account. If Google says you can't create projects, ask your Google Workspace admin to do steps 1–4.

1. Go to **console.cloud.google.com**. Create a project named `Brand Astra` in the **recykal.com** organisation.
2. Open **APIs & Services → Library**, search for **Google Drive API** and click **Enable**. This lets Brand Astra check Google Slides and Docs links. Each person's own Google access is used, only for files they can already open.
3. Open **APIs & Services → OAuth consent screen**. Choose **Internal**, so only @recykal.com accounts can sign in and Google needs no app review. Set the app name to `Brand Astra` and the support email to marketing@recykal.com, then save.
4. Open **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**
   - Name: `Brand Astra on Render`
   - Authorised redirect URIs: the address from step 2, for example `https://brand-astra.onrender.com/auth/callback`
5. Click **Create** and copy the **Client ID** and **Client secret**.
6. Back in Render, open the service → **Environment**, set **GOOGLE_CLIENT_ID** and **GOOGLE_CLIENT_SECRET**, and save. Render restarts the app.

Open the address again. You'll see **Sign in with Google**.

## 4. Email (optional)

Render's free plan blocks email, so this needs a paid plan. After saving, open **Team & access** and click **Send me a test email**.

Without email, everything still appears in the app's notification bell. To send decisions, assignments, reminders and the morning digest by email from marketing@recykal.com:

1. Sign in to Google as marketing@recykal.com. Turn on 2-Step Verification if it isn't already on.
2. Go to **myaccount.google.com/apppasswords**, create an app password named `Brand Astra`, and copy the 16 letters. If the page says app passwords aren't available, your Workspace admin has to allow them.
3. In Render → **Environment**, set **SMTP_USER** to `marketing@recykal.com` and **SMTP_PASS** to the app password, then save.

The morning digest is sent with the first visit after 9 am each day, because the free service sleeps instead of running a timer.

## 5. Roll out

1. Open the app and sign in with **Brand team** using one of the owner accounts in `src/Code.gs`.
2. Add the rest of the brand team under **Team & access**. New members get an email if email is on.
3. Post your first request under **Requests**, and paste your template links under **Brand kit → Templates**.
4. Share the address with your team. Each person signs in with Google, confirms their name and team, and picks **Employee**.

**Backups:** under **Team & access → Storage, email and backup**, click **Download full backup** every week. The .zip holds every record and every uploaded file. Keep it private.

**Putting a backup back:** create a new, empty database, then run this on a computer with this repository, before pointing Render at the new database. It stops if the database has anything in it.

```
npm ci
DATABASE_URL="<the new database's connection string>" node restore.js brand-astra-full-backup-YYYY-MM-DD.zip
```

Then set **DATABASE_URL** in Render to the new database and deploy.

## Moving to Hostinger

Brand Astra runs as a **Web app** on any Hostinger web or cloud plan. The data stays in the same database, so nothing is copied.

**1. Try it with sample data.** Websites → **Add website** → **I need a new site** → **Web app**. Import this GitHub repository with these settings: framework **Express**, branch **main**, Node **24.x**, package manager **npm**, no build command, entry file **server.js**. Set `NODE_ENV` to `production` and remove the other variables. Deploy, and the address shows the demo. Then choose **⋮ → Turn off pull request previews**.

**2. Put the latest version on both hosts** before connecting the database to Hostinger. Versions before 28 December 2026 can overwrite each other's work when two of them use the same database.

**3. Switch.**
   1. In the app: **Team & access → Download full backup**.
   2. In Google Cloud → **Credentials** → the Brand Astra client, **add** `https://<new address>/auth/callback`. Keep the old one.
   3. In Hostinger → **Environment variables**, set `BASE_URL` (the new address), `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `SESSION_SECRET`, and save. `/setup` lists anything that's missing.
   4. Sign in on the new address and check: a Brand QC, an old submission and its file, and a test email.
   5. In Render → **Environment**, add `MOVED_TO` with the new address, and deploy. Old bookmarks then lead to the new site, and Render no longer touches the data.

**Going back:** remove `MOVED_TO` in Render and deploy. The data is still in the same database. Links to uploads work under whichever address is in use.

## Making changes

- **Brand rules and the dashboard:** edit the files in `src/` (`rules.js` for the rules, `check.js` for how files are measured, `app.html` for the page, `Code.gs` for the server logic). Then run `python3 src/build.py`, which rebuilds `app/`.
- **Brand team owners:** edit `ADMINS` at the top of `src/Code.gs` and rebuild.
- **Deploy:** commit and push. Render deploys every push to the main branch automatically.
- **Run it on your computer:** `npm install`, then `npm run dev`, and open http://localhost:3000. Without Google settings it offers a test sign-in for any @recykal.com address, and keeps data in `data/`.

## Settings (environment variables)

| Name | What it is |
|---|---|
| `DATABASE_URL` | Supabase connection string, Session pooler (required) |
| `MIGRATE_FROM_URL` | Only while moving databases: the old connection string. Remove it after the copy |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in client from step 3 (required) |
| `SESSION_SECRET` | Created automatically by the blueprint. Changing it signs everyone out |
| `BASE_URL` | The site's address. Required everywhere except Render, which fills it in |
| `MOVED_TO` | Only on the old host after a move: sends every visitor to this address |
| `SMTP_USER`, `SMTP_PASS` | Optional email, step 4 |
| `STORAGE_LIMIT_MB` | Optional: the size of your database plan, for the storage meter. 1024 (1 GB) if not set |
| `BASE_URL` | Only for a custom domain, e.g. `https://brand.recykal.com`. Also add its `/auth/callback` in Google |
| `GOOGLE_DRIVE` | Set to `0` to stop asking for read access to Google Drive. Google links then can't be checked automatically; uploads still can |
