# Google Sheets sync — setup guide

Every registration made through the website bot is automatically appended as a
row in a Google Sheet, so organisers see all registrations in one place —
even though each visitor's browser is separate.

```
Student's browser  ──POST──▶  Apps Script Web App  ──▶  Google Sheet
                     (registration-bot.html)      (Code.gs)      (Registrations tab)
```

The sheet is already created for you:

- **Technoholic 6.0 — Registrations**
  https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit
- Tab: `Registrations` — columns: Registration ID, Name / Team Leader, Email,
  College, Event, Phone Number, Team Members, Source, Registered At.

The website cannot write to Google Sheets directly (that needs a Google
login), so a tiny Apps Script sits in between. It takes about 5 minutes to
deploy, once.

## Step 1 — Open the Apps Script editor

1. Open the spreadsheet above.
2. Menu: **Extensions → Apps Script**. (This opens a script bound to this
   sheet, so it can write to it without extra permissions.)
3. Delete whatever is in `Code.gs` and paste the full contents of
   [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
4. Save (Ctrl/Cmd + S). Name the project `Technoholic Sheets Receiver`.

## Step 2 — Deploy as a Web App

1. **Deploy → New deployment** (type: *Web app*).
2. **Execute as:** *Me* (your Google account).
3. **Who has access:** *Anyone* — this is required, because students submit
   from their own browsers without signing in.
4. Click **Deploy**, authorise when Google asks (it will warn the app is
   unverified — click **Advanced → Go to project (unsafe)** → **Allow**).
5. Copy the **Web App URL**. It looks like:
   `https://script.google.com/macros/s/AKfycb.../exec`

> Redeploying later (after editing `Code.gs`)? Use **Deploy → Manage
> deployments → Edit → New version** so the URL stays the same.

## Step 3 — Connect the website

Paste the Web App URL into **one** of these (first match wins):

1. **Admin dashboard (no redeploy):** open the site → type `/admin` in the
   chat → unlock → *Google Sheets sync* panel → paste the URL → **Save &
   test**. This saves it on that device only.
2. **Config file (every visitor):** edit
   [`public/google-sheets-config.js`](public/google-sheets-config.js) and set
   `WEB_APP_URL` to the URL, then commit + push. This is the one to use for
   the live site.
3. **URL parameter (testing):** open
   `registration-bot.html?sheetsUrl=<web-app-url>`.

The dashboard panel shows the connection state, a **Sync all registrations**
button (pushes every locally stored record — safe to re-run, duplicates are
skipped by Registration ID), and an **Open spreadsheet** link.

## How syncing behaves

- Each completed registration is sent to the sheet immediately. The student
  sees "Saved ✓ · Sent to Google Sheets" (or "sync queued" if offline).
- If the network fails, the record is queued on the device (encrypted) and
  retried automatically on the next visit and whenever the browser comes
  back online.
- Deleting a registration in the admin dashboard also removes its row from
  the sheet (best-effort).
- The local encrypted browser store and CSV export keep working exactly as
  before — Sheets is an additional copy, not a replacement.

## Optional: shared secret

To stop random people spamming the sheet with the Web App URL:

1. In the Apps Script editor: **Project Settings → Script properties** →
   add `SHEETS_SECRET` with a random value (e.g. `technoholic-2026-xxxx`).
2. Put the same value in `SECRET` in `public/google-sheets-config.js`
   (or the admin dashboard override). Keep the real value out of public
   commits if you care — the URL alone is already hard to guess.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Dashboard says "Not connected" | Paste the Web App URL (Step 3) and click **Save & test**. |
| "Save & test" fails | Open the Web App URL in a browser tab — you should see `{"ok":true,...}`. If you see a Google sign-in page, the deployment's access is not *Anyone*. If you see an error page, redeploy with **New version**. |
| Registrations save locally but never reach the sheet | Check the sheet's **Extensions → Apps Script → Executions** log for errors. Common cause: the script was deployed *before* pasting `Code.gs`, or the sheet tab was renamed (it must be `Registrations`). |
| Duplicate rows | Should not happen — rows are de-duplicated by Registration ID. If you see them, the old script version is still deployed; redeploy with **New version**. |
| Sheet shows old columns | The script adds headers automatically on first write. If the tab already has different headers, clear row 1 and let the script recreate them. |
