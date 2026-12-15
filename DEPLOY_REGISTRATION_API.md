# Deploy (or redeploy) the registration API

**This update requires a redeploy and one-time sheet migration.** The repository now
removes class/year and department/stream from the registration schema and adds email-
based ID lookup. The existing `/exec` deployment must be updated before those changes
are live. See the migration instructions below. Keep this file for API updates,
redeployment, or moving the database to another Google account.

> **The database stays where it is.** It lives in the organisers' account
> **mandharetushar338@gmail.com**:
>
> ```
> Technoholic 6.0 — Registrations
> 1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI
> ```
>
> That is the sheet the running deployment is bound to, so the database does not
> move and the site's `/exec` URL does not change. The API opens it by ID
> (`SPREADSHEET_ID`), so the same code serves it from whichever account owns it.
>
> **Redeploy after any change to `Code.gs`.** Editing the code in the Apps Script
> editor does not change what the `/exec` URL serves: the URL keeps serving the
> last published version until you publish a new one (**Manage deployments →
> edit → Version: New version**). The deployed version and the sheet's headers
> must match — the API verifies every header and fails closed when they do not.
>
> To apply both, redo steps 1–3 below with the current `google-apps-script/Code.gs`.
> Before deploying, make a backup copy of the spreadsheet. Run
> `migrateLegacyStudentColumns()` only if the old class/year and department/stream
> columns are still present, then run `migrateContactNumberColumns()` from the Apps
> Script editor. The latter moves `Contact_Number` next to the name column on the Registration,
> Devibes AI, Prompt4Planet, EcoHype and Project Expo tabs, preserving existing data. Then use **Deploy → Manage
> deployments → edit the deployment → Version: New version**. That keeps the same `/exec`
> URL, so `public/google-sheets-config.js` needs no change. The site assets can be
> rebuilt/deployed separately.

> **A second deployment exists but does not work, and the site must not be pointed at
> it.** The deployment
>
> ```
> https://script.google.com/macros/s/AKfycbwQderbimMOEMdGaIiRdIIH4pIrPTFSbD2T7UEE_UteLFhlsfy55efz6fKSIMRGF_lU/exec
> ```
>
> answers, but it cannot read the registration spreadsheet: it replies
> `{"ok":false,"error":"Event information is unavailable."}` to the site’s status
> request. That is what a deployment set to **Execute as: User accessing the web app**
> looks like — it runs as an anonymous visitor, who holds no granted spreadsheet
> scope, so every read and every write fails while the app itself still answers. Fix
> it in **Deploy → Manage deployments → edit → Execute as: Me** (the account that owns
> the spreadsheet), then redeploy it with the current code and check it with
> `npm run check:deployment -- '<exec-url>'`. The site keeps pointing at the working
> legacy deployment until that check passes.

Deploying cannot be automated from outside Google — an Apps Script web app must be
created from inside the account that owns the spreadsheet (no Apps Script connector or
`clasp` credential exists in this environment).

Everything you paste is already in this repository — nothing to edit by hand.

If you redeploy, use **Deploy → Manage deployments → edit the existing deployment →
Version: New version**, rather than creating a second deployment. Creating a new one
changes the `/exec` URL, which must then be updated in `public/google-sheets-config.js`
and the site rebuilt. Editing the existing deployment keeps the same URL.

## 1. Open the bound script

Open the registration spreadsheet, then **Extensions → Apps Script**:

https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit

The spreadsheet already has a bound script (it is how the earlier registrations were
saved). So that the old code cannot interfere, **select all of the existing code and
delete it**, then carry on with step 2. If you would rather keep it, instead use
**File → New → Project** and continue there — the deployment does not have to be bound,
it only has to run as you.

## 2. Paste the API

Copy the whole of `google-apps-script/Code.gs` from this repository, paste it into
`Code.gs` in the editor, and **Save** (⌘/Ctrl+S). The file has to be named `Code.gs`,
which it already is by default.

**There is a paste-ready copy: `google-apps-script/Code.paste.gs`.** It is the same
program with every comment removed, so it is easier to paste and easier to read in
the editor. It is generated, not written by hand:

```
npm run strip:comments
```

The comments are blanked out rather than deleted, so no token moves and the code
cannot change meaning. The test suite proves it: the whole backend suite has to
pass against the comment-free copy as well, and a test fails if the copy in the
repository no longer matches the source it was made from. If you change
`Code.gs`, run `npm run strip:comments` again before pasting.

### 2a. Set the manifest

The editor shows one file by default. To also set the manifest, open **Project
Settings** and turn on **Show "appsscript.json" manifest file in editor**. A
`appsscript.json` tab then appears beside `Code.gs`; open it and paste
`google-apps-script/appsscript.json` from this repository over it, then **Save**.

The manifest declares the scopes the API needs:

```
https://www.googleapis.com/auth/spreadsheets
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/script.scriptapp
```

The first two are for the spreadsheet and the `status` check. The third is for the
hourly Registration_ID sheet check (`installRegistrationIdTrigger`); a deployment that
never installs the trigger still works without it, but the editor run of
`installRegistrationIdTrigger()` fails until the scope is in the manifest.

This is worth doing by hand rather than leaving it to Google's inference. Without
it, a deployment can come up with no spreadsheet scope at all, and it then fails with
a bare permission error that reads like a broken spreadsheet rather than a missing
permission. The manifest also pins the timezone to `Asia/Calcutta`, so the sheet and
the script agree on when a registration happened.

## 3. Deploy as a web app

1. **Deploy → New deployment**.
2. Select type **Web app**.
3. Description: `Technoholic 6.0 registration API`.
4. **Execute as: Me** (the account that owns the spreadsheet). This must be **Me**,
   not **User accessing the web app**. Under the latter the script runs as an
   anonymous visitor, who holds no granted spreadsheet scope, so every request fails
   with `You do not have permission to call SpreadsheetApp.openById`. A deployment
   set that way looks live — it answers — but it cannot read or write anything.
5. **Who has access: Anyone**. This is required: students are not signed in to Google,
   and "Anyone with a Google account" would break the site for them. Note that this
   setting controls *who may call* the app; it does not change what the app runs as.
6. **Deploy**, then **Authorize access** on the consent screen. Google shows
   "Google hasn't verified this app" because it is a personal script: choose
   **Advanced → Go to … (unsafe)** to continue. The script only ever touches this
   spreadsheet.
7. Copy the **Web app URL**. It ends in `/exec`, e.g.
   `https://script.google.com/macros/s/AKfy…/exec`.

## 4. Put the URL in the site config

The `/exec` URL belongs in `WEB_APP_URL` in `public/google-sheets-config.js`; that is what
switches the chat from failing closed to real saving, real event IDs and working
check / edit / cancel. The URL is shipped to the browser, so it is public by design and
holds no secret — all access control lives in the spreadsheet. Rebuild the site after
changing it.

Never publish the URL with secrets, and never put credentials into that file — the URL
itself is public by design, the data behind it is not.

## 5. Smoke test (organisers)

### 5a. The automated part

```
$ npm run smoke:test -- '<exec-url>'
deployment  https://script.google.com/macros/s/AKfy…/exec

database    Technoholic 6.0 — Registrations (1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI)
account     mandharetushar338@gmail.com
confirmed   8 before the test

registered  smoke-test@technoholic.invalid -> Devibes AI D9
verified    the sheet now holds 9 confirmed registrations
```

It registers one clearly-marked test student and checks the sheet counted it.
That proves the deployment can **write**, which `npm run check:deployment` cannot:
a deployment that reads fine but cannot write would silently drop every
student's registration.

It stops there on purpose. The new row's `Registration_ID` (column A of the
`Registration` tab, the row whose email is `smoke-test@technoholic.invalid`) is
the key the API issued, so finish the test with it:

```
$ npm run smoke:test -- '<exec-url>' 'T12'
looked up   the Registration_ID read the entry back
cancelled   the entry was cancelled and no longer reads back
```

There is no private access code: the `Registration_ID` is printed to the student
and is not a secret. Delete the cancelled test row afterwards.

### 5b. The manual part

Run one registration from the site with a real-looking test
student (use `+test` in the email so it is obvious):

1. Choose two events plus a Project Expo team → confirm.
2. Check that the `Registration` tab got one row, each chosen event tab got one row with
   a `D…`/`P…`/`E…`/`H…` ID, and `Project Expo` got the team row. The row's
   `Registration_ID` is `T…` for a competition participant and `V…` for a visitor
   (a registration with no event).
3. Check the `Events` tab counts went up.
4. Read the `Registration_ID` from the new `Registration` row and use it to check,
   edit and then cancel the entry. It is the same ID the student was shown.
5. Delete (or cancel) the test rows afterwards.

If a write or its verification fails, the API clears the rows that attempt had written,
tells the student nothing was saved, and consumes no ID: the next confirmed registration
gets the same numbers. Nothing is left in the sheet for an organiser to reconcile.

After deploying this version, run `installRegistrationIdTrigger()` once from the Apps
Script editor. It installs the hourly `checkRegistrationIds()` trigger (it re-checks the
Registration_ID prefix against the events, clears anything an older version left
`Incomplete`, retires IDs that must not be reused, and corrects the `Events` counts).
The manifest now asks for `https://www.googleapis.com/auth/script.scriptapp` for that
trigger; approve the permission prompt the first time. `removeRegistrationIdTrigger()`
removes it again.

## When the checker says the database is not reachable

```
$ npm run check:deployment -- '<exec-url>'
deployment  https://script.google.com/macros/s/AKfy…/exec
spreadsheet (none reachable)
title       (none reachable)
account     mandharetushar338@gmail.com

This deployment cannot reach the registration database:
  The registration spreadsheet 1_abSi… could not be opened by the account
  running this deployment (mandharetushar338@gmail.com): …
```

The deployment is live and answering, but it cannot open the spreadsheet, so
**every registration would fail**. The site must not be pointed at it.

The cause is almost always one of these:

| Cause | Fix |
| --- | --- |
| The deployment runs as **User accessing the web app** instead of **Me**. The script then runs as an anonymous visitor with no spreadsheet scope. | **Deploy → Manage deployments → edit → Execute as: Me**, then create a new version. |
| The manifest has no `spreadsheets` scope. | Turn on **Show "appsscript.json" manifest file in editor** and paste `google-apps-script/appsscript.json` from this repository, then redeploy. |
| The deployment was made in a different Google account that cannot edit the spreadsheet. | Share the spreadsheet with that account as an editor, or deploy from **mandharetushar338@gmail.com**. |
| The deployment runs an older version of the API (the checker says **Unknown request.**). | Redeploy the current `google-apps-script/Code.gs` with **Manage deployments → edit → Version: New version**. |

A standalone project is not a dead end: the API opens the spreadsheet by ID, so
a standalone project works as long as the account running it can edit that
spreadsheet. What it cannot do is fall back to a bound sheet when the
configured ID is unreachable — the organisers' account holds several
spreadsheets, and a registration written into the wrong one is lost to the
students. The API therefore fails loudly instead.

## Moving the database to another Google account

The database lives in the organisers' account **mandharetushar338@gmail.com**, and
that is where it stays:

```
Technoholic 6.0 — Registrations
1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI
```

A move is only ever a change of the ID in `SPREADSHEET_ID` plus a deployment made
in the new account — the site keeps serving from the same URL throughout. If that
is ever needed again:

1. In the **new** account, open the new spreadsheet and choose **Extensions →
   Apps Script**. (Or **script.google.com → New project**, which also works now
   that the sheet is opened by ID.)
2. Select all the existing code and delete it, paste `google-apps-script/Code.gs`,
   and save.
3. **Deploy → New deployment → Web app**, **Execute as: Me**, **Who has access:
   Anyone**. Copy the `/exec` URL. This is a *new* deployment, so the URL differs
   from the current one.
4. **Verify the new deployment before pointing the site at it:**

   ```bash
   npm run check:deployment -- 'https://script.google.com/macros/s/AKfy…/exec'
   ```

   The check asks the API for its own status and only passes when the deployment
   writes to the expected spreadsheet **and** runs as the expected account. It
   reads nothing but the event counts.
5. Put the new URL in `WEB_APP_URL` and the old one in `FALLBACK_WEB_APP_URL` in
   `public/google-sheets-config.js`. The site tries the primary first and only
   uses the fallback when the primary cannot be reached, so the switch never
   leaves the site unable to save.
6. `npm run build`, push, and let Pages publish.
7. Run the smoke test in section 5 against the new spreadsheet, then check that a
   row appeared in the **new** sheet's `Registration` tab — not the old one.
8. Once that passes, blank `FALLBACK_WEB_APP_URL` and rebuild. The old deployment
   is then no longer used.

Keep the old spreadsheet until the new deployment has passed the smoke test. Only
the `WEB_APP_URL` decides which sheet receives new registrations.

### What the fallback may and may not do

The fallback exists for one case only: the primary deployment **cannot be reached**
(a network error, a timeout, a 5xx). That is a transport failure — the request
never reached the API, so nothing was written — and retrying it on the old
deployment is safe.

A registration the API **refuses** (event full, registration closed, duplicate
email, a Registration_ID that does not exist) comes back as a structured rejection: the API answered,
and it decided not to write. The chat does **not** retry those on the fallback. It
must not: the old deployment writes to a different database, so the same
registration could end up in two spreadsheets, and the student would be told it
was saved twice.

### Cleaning up spare copies

Three leftovers exist and should be deleted, so that only one readable copy of the
registration data is left:

| Spreadsheet | ID | What to do |
| --- | --- | --- |
| `Technoholic 6.0 — Registrations` (spare copy) | `13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I` | Its registration and event rows have been deleted; it is an empty shell with the right headers. Delete the file. |
| `ZZ DELETE ME - temporary probe (no data)` | `1lToNaT3K0A2UbL_PHb_poW5eeSYaPKHcbcnXv9zQQ5s` | An empty scratch sheet from checking which account was connected. Delete the file. |
| `TechnoHolic_Registration_Database` | `1XVVKuuE2aFdOXuPi691rVon51uRDU5j1sXuSoNCS9Vo` | An abandoned draft with the old eleven-column schema and no data. Delete the file. |

A fourth copy was prepared in another Google account
(`1hGz-eTqhUq9bJc7CpWsrSzfwGgGU8wHdCkA5ParK9W8`, owned by
`kbp.technoholic@gmail.com`). It holds the same registrations and the same access
codes, and it is not where the live database is — delete it from that account.

A spreadsheet file cannot be deleted from the API used here, only its tabs, so
these four files are deleted by hand in Google Drive. Until then, treat any copy
as a copy: only the sheet named above receives new registrations.
