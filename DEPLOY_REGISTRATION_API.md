# Deploy the registration API (one-time, ~2 minutes)

The spreadsheet is already in the right shape. This is the only step that cannot be
automated from outside Google: an Apps Script web app must be created and deployed from
inside the account that owns the spreadsheet (no Apps Script connector / `clasp`
credential exists in this environment).

Everything you paste is already in this repository — nothing to edit by hand.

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

## 4. Send the URL back

Paste that `/exec` URL into the chat. It is then written into
`public/google-sheets-config.js` as `WEB_APP_URL`, which switches the chat from
"registration is not connected" to real saving, real event IDs and working
check / edit / cancel.

Never publish the URL with secrets, and never put credentials into that file — the URL
itself is public by design, the data behind it is not.

## 5. Smoke test (organisers)

After the URL is live, run one registration from the site with a real-looking test
student (use `+test` in the email so it is obvious):

1. Choose two events plus a Project Expo team → confirm.
2. Check that the `Registration` tab got one row, each chosen event tab got one row with
   a `D…`/`P…`/`E…` ID, and `Project Expo` got the team row.
3. Check the `Events` tab counts went up.
4. Use the private access code to check, edit and then cancel the entry.
5. Delete (or cancel) the test rows afterwards.

If a write or its verification fails, the API marks the entry `Incomplete`, tells the
student nothing was saved, and leaves the rows for an organiser to reconcile. Never
email a student an ID from an `Incomplete` row.
