# Deploy (or redeploy) the registration API

**Status: deployed and live.** The web app is running and
`public/google-sheets-config.js` points at its `/exec` URL, so the site saves real
registrations. Keep this file for the three cases where you need it again: the API code
changes, the deployment has to be recreated, or the database is moved to another
Google account (the last one is at the bottom of this file).

> **The database has moved, and a second deployment is pending.** The registration
> database now belongs to **kbp.technoholic@gmail.com**, and the API is already
> pointed at that sheet. A web app deployment in that account is the last step of the
> cutover — see "Moving the database to the organisers' Google account" at the bottom
> of this file. Until it exists the site keeps saving through the deployment in the
> previous account, which is what is running today.
>
> **One update is pending on that running deployment.** It still has the
> older code, which
>
>  - returns the private access code in the register response — harmless, because the
>    chat never displays it, but the code should not leave the spreadsheet at all;
>  - asks for a Degree/Junior college type. The chat no longer asks the student that
>    question — it derives the type from the college in the official list — so with the
>    old deployment a college that is *not* on the list is refused with "Please choose
>    Degree College or Junior College". Listed colleges work either way.
>
> To apply both, redo steps 1–3 below with the current `google-apps-script/Code.gs` and
> use **Deploy → Manage deployments → edit the deployment → Version: New version**. That
> keeps the same `/exec` URL, so `public/google-sheets-config.js` needs no change.
> A deployment made from scratch in the new account starts with the current code and
> needs neither fix.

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

## 3. Deploy as a web app

1. **Deploy → New deployment**.
2. Select type **Web app**.
3. Description: `Technoholic 6.0 registration API`.
4. **Execute as: Me** (the account that owns the spreadsheet).
5. **Who has access: Anyone**. This is required: students are not signed in to Google,
   and "Anyone with a Google account" would break the site for them.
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

After the URL is live, run one registration from the site with a real-looking test
student (use `+test` in the email so it is obvious):

1. Choose two events plus a Project Expo team → confirm.
2. Check that the `Registration` tab got one row, each chosen event tab got one row with
   a `D…`/`P…`/`E…`/`H…` ID, and `Project Expo` got the team row. A registration with
   no event gets a `T…` ID in `Attending_Only_ID` instead.
3. Check the `Events` tab counts went up.
4. Read the private access code from column A of the new `Registration` row and use it to
   check, edit and then cancel the entry. Students never see this code; the chat only
   ever shows event IDs.
5. Delete (or cancel) the test rows afterwards.

If a write or its verification fails, the API marks the entry `Incomplete`, tells the
student nothing was saved, and leaves the rows for an organiser to reconcile. Never
email a student an ID from an `Incomplete` row.

## Moving the database to the organisers' Google account

The live registration database is owned by **kbp.technoholic@gmail.com**:

```
Technoholic 6.0 — Registrations
1hGz-eTqhUq9bJc7CpWsrSzfwGgGU8wHdCkA5ParK9W8
https://docs.google.com/spreadsheets/d/1hGz-eTqhUq9bJc7CpWsrSzfwGgGU8wHdCkA5ParK9W8/edit
```

That ownership was confirmed from the file's own Drive owner metadata — owner
`kbp.technoholic@gmail.com` (display name `KBP_Technoholic`), shared with nobody
else — not assumed from the fact that the sheet was created through that account.

The sheet has the same six tabs (`Registration`, `Devibes AI`, `Prompt4Planet`,
`EcoHype`, `Project Expo`, `Events`), the same exact headers the API verifies, the
same four `Events` rows, and all eight registrations with their event IDs and
private access codes unchanged. Nothing needs to be copied by hand. The columns
that hold the private access codes (`Registration` column A, column B of the four
event tabs) are protected ranges that only `kbp.technoholic@gmail.com` may edit.

`google-apps-script/Code.gs` opens that sheet **by ID** (`SPREADSHEET_ID`), so the
script writes to it whether it was opened from that sheet or is a standalone
project.

**What is still missing is a web app deployment running in that account.** A
deployment can only be created from inside the account that owns the spreadsheet,
so this is the one manual step. Until it exists, the site keeps writing through
the deployment in the previous account, which is what is running today.

1. Sign in to **kbp.technoholic@gmail.com** and open the spreadsheet above, then
   choose **Extensions → Apps Script**. (Or **script.google.com → New project**,
   which also works now that the sheet is opened by ID.)
2. Select all the existing code and delete it, paste `google-apps-script/Code.gs`,
   and save.
3. **Deploy → New deployment → Web app**, **Execute as: Me**, **Who has access:
   Anyone**. Copy the `/exec` URL. This is a *new* deployment, so the URL differs
   from the current one — unlike the redeploy case above.
4. **Verify the deployment before pointing the site at it:**

   ```bash
   npm run check:deployment -- 'https://script.google.com/macros/s/AKfy…/exec'
   ```

   The check asks the API for its own status and only passes when the deployment
   writes to spreadsheet `1hGz-eTqhUq9bJc7CpWsrSzfwGgGU8wHdCkA5ParK9W8` **and**
   runs as `kbp.technoholic@gmail.com`. It reads nothing but the event counts.
5. In `public/google-sheets-config.js`, put the new `/exec` URL in `WEB_APP_URL`
   and the old one in `FALLBACK_WEB_APP_URL`. The site tries the primary first
   and only uses the fallback when the primary cannot be reached, so the cutover
   never leaves the site unable to save.
6. `npm run build`, push, and let Pages publish.
7. Run the smoke test in section 5 against the new spreadsheet, then check that a
   row appeared in the **new** sheet's `Registration` tab — not the old one.
8. Once that passes, blank `FALLBACK_WEB_APP_URL` and rebuild. The old deployment
   is then no longer used.

### What the fallback may and may not do

The fallback exists for one case only: the primary deployment **cannot be reached**
(a network error, a timeout, a 5xx). That is a transport failure — the request
never reached the API, so nothing was written — and retrying it on the old
deployment is safe.

A registration the API **refuses** (event full, registration closed, duplicate
email, a bad access code) comes back as a structured rejection: the API answered,
and it decided not to write. The chat does **not** retry those on the fallback. It
must not: the old deployment writes to a different database, so the same
registration could end up in two spreadsheets, and the student would be told it
was saved twice.

### Cleaning up the previous account

Two earlier copies were prepared in the previous account
(`13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I`) and a temporary probe sheet
(`1lToNaT3K0A2UbL_PHb_poW5eeSYaPKHcbcnXv9zQQ5s`). Neither is visible from
`kbp.technoholic@gmail.com` — they belong to the other account. Delete them there
once the new deployment has passed the smoke test, so no stale copy of the
registration data is left behind.

Keep the old account's spreadsheet until the new deployment has passed the smoke
test. The two spreadsheets share access codes, so a student can look up an entry in
either; only the `WEB_APP_URL` decides which sheet receives new registrations.
