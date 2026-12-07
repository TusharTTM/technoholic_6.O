# Registration database setup

The chat follows the organisers' *Registration Chatbot — System Instructions*. That
document asks for **exactly five tabs** in the registration spreadsheet:

| Tab | One row per | Event ID format |
| --- | --- | --- |
| `Registration` | every person attending the fest | separate columns, see below |
| `Devibes AI` | Devibes AI entry | `D1`, `D2`, `D3`… |
| `Prompt4Planet` | Prompt4Planet entry | `P1`, `P2`, `P3`… |
| `EcoHype` | EcoHype entry | `E1`, `E2`, `E3`… |
| `Project Expo` | Project Expo team | `H1`, `H2`, `H3`… |

Every event has its own letter, counted from its own tab, and the chat always shows
the event name next to the ID. Every student also gets a short `Registration_ID` of
their own in the first column of the `Registration` tab, one series per kind of
student: `V1`, `V2`, `V3`… for a **visitor** (attending the fest and no competition
event) and `T1`, `T2`, `T3`… for a **competition participant** (one or more events).
The two series are counted separately and never consume each other's numbers.
The `Registration` tab holds one column per event (`Devibes_AI_ID`,
`Prompt4Planet_ID`, `EcoHype_ID`, `Project_Expo_ID`), plus a private `Access_Code`
in the last column that keys the row for check, edit and cancel. The `Access_Code`
is not a registration ID and is never displayed.

`College_Type` is filled in automatically. The chat does **not** ask the student whether
they are at a degree or a junior college: it derives the type from the college they pick
in the official list (`Degree College`, `Junior College`). A college the student types in
themselves is recorded as `Other College`, and the name is stored exactly as entered.

That access code is **not shown to students**. It is written into the spreadsheet only;
the API does not return it and the chat never displays it. Students are told their
registration and event IDs and told to contact the organising team for changes. An
organiser can hand over the code (from the `Access_Code` column, column P of the
`Registration` tab) when a student needs self-service, or make the edit directly.

## Current status of the live spreadsheet

The registration database is owned by the organisers' Google account
**mandharetushar338@gmail.com**, and it is the sheet the running Apps Script
deployment is bound to:

| Spreadsheet | ID | State |
| --- | --- | --- |
| The live database | `1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI` | **live** — the running deployment is bound to this sheet, the site's `WEB_APP_URL` points at that deployment, and every new registration lands here. The API opens it by ID (`SPREADSHEET_ID`), so the same code serves it from whichever account owns it. |

https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit

It has the six tabs the API verifies and the contents below:

| Tab | State |
| --- | --- |
| `Registration` | released headers, existing entries |
| `Devibes AI` | released headers, existing entries |
| `Prompt4Planet` | released headers, existing entries |
| `EcoHype` | released headers, existing entries |
| `Project Expo` | released headers, existing entries |
| `Events` | four event rows, all `Open`, deadline 19 December 2026 |

The `Legacy - *` backup tabs that used to be in the old spreadsheet are gone from it
as well; nothing reads them.

Three spare copies of this database have existed and should be deleted, so that
only one readable copy of the registrations and the private access codes is left:
`13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I` (a copy whose rows have now been
deleted, so it is an empty shell with the right headers),
`1lToNaT3K0A2UbL_PHb_poW5eeSYaPKHcbcnXv9zQQ5s` (an empty scratch sheet from
checking which account was connected), `1XVVKuuE2aFdOXuPi691rVon51uRDU5j1sXuSoNCS9Vo`
(an abandoned draft with the old eleven-column schema and no data), and
`1hGz-eTqhUq9bJc7CpWsrSzfwGgGU8wHdCkA5ParK9W8` in another Google account
(`kbp.technoholic@gmail.com`), which holds the same registrations and the same
access codes. A spreadsheet file cannot be deleted from the API used here, only its
tabs, so these are deleted by hand in Google Drive.


### Protection of the private access codes

The columns that hold the private access codes — column P (`Access_Code`) of
`Registration` and column B of each of the four event tabs — are **protected ranges**
that only
`mandharetushar338@gmail.com` may edit. Everyone else, including any other Google
account that is given access to the spreadsheet, can read the sheet but cannot
change an access code. The owner of the spreadsheet can always edit them, so the
backend is unaffected.

The spreadsheet must also never be shared as "anyone with the link". The access
codes are bearer credentials: anyone holding one can look up, edit or cancel that
registration through the public API. Share it with named people as Viewers
instead.

### Updating the API

The database stays where it is, so updating the API is a redeploy and nothing
else. It cannot be done from outside Google: an Apps Script deployment is
edited from inside the account that owns the spreadsheet.

The API resolves its target sheet by **ID** (`SPREADSHEET_ID` in
`google-apps-script/Code.gs`), so the script writes to the database whether it was
opened from that sheet or is a standalone project. Only the account running the
deployment has to be allowed to edit the sheet.

The API never falls back to "the sheet this script is bound to". This account
holds several spreadsheets - the live database, an old duplicate, an old-schema
copy and a scratch file - so a bound fallback could quietly write registrations
into the wrong one, where students would never find them. It fails loudly
instead.

1. In **mandharetushar338@gmail.com**, open the **live** spreadsheet and choose
   **Extensions → Apps Script**. (A standalone **File → New → Project** works too.)
2. Delete any existing code, paste `google-apps-script/Code.gs`, and save.
3. In **Project Settings**, turn on **Show "appsscript.json" manifest file in
   editor**, open the `appsscript.json` tab that appears, and paste
   `google-apps-script/appsscript.json` over it, then save. The manifest declares
   the `spreadsheets` scope explicitly and pins the timezone to `Asia/Calcutta`.
   Left to inference, a deployment can end up with no spreadsheet scope and fail
   with a bare Google permission error.
4. **Deploy → Manage deployments → edit the deployment → Version: New version**,
   execute as **Me**, access **Anyone**. The same `/exec` URL keeps working, so
   `public/google-sheets-config.js` needs no change.

   **Execute as** must be **Me**. Under "User accessing the web app" the script
   runs as an anonymous visitor, who holds no spreadsheet scope, so every request
   fails with `You do not have permission to call SpreadsheetApp.openById` even
   though the deployment appears to be live.

   The script may be opened from the sheet itself (**Extensions → Apps Script**)
   or as a standalone project (**File → New → Project**); either works, because
   the sheet is resolved by ID. What matters is that the account running the
   deployment can edit it.
5. Check the deployment before trusting it:
   `npm run check:deployment -- '<exec-url>'`. It only passes when the deployment
   writes to `1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI` **and** runs as
   `mandharetushar338@gmail.com`.

   It also catches a deployment that answers but cannot reach the spreadsheet at
   all. That reads `spreadsheet (none reachable)` and explains which
   spreadsheet it wanted and which account it runs as — every registration
   against such a deployment would fail, so it must not be put in
   `WEB_APP_URL`.
5. Run the smoke test in
   [DEPLOY_REGISTRATION_API.md](DEPLOY_REGISTRATION_API.md) against that sheet.

A brand-new deployment, rather than a new version, gets a different `/exec` URL.
Then put it in `WEB_APP_URL` and the old one in `FALLBACK_WEB_APP_URL` in
`public/google-sheets-config.js`: the site tries the primary first and only falls
back when the primary cannot be reached, so the switch never leaves the site
unable to save. A registration the API *refuses* is never retried on the fallback,
because that could write the same entry into two databases.


## Required before opening registration

0. **Which spreadsheet the API writes to.** `SPREADSHEET_ID` in
   `google-apps-script/Code.gs` names the one live registration database. The API
   opens that sheet by ID whenever the running account is allowed to edit it, so
   the same script serves the database from whichever Google account owns it —
   that is what makes moving the database between accounts a deployment change
   rather than a rewrite. If the account cannot open it, the API falls back to
   the spreadsheet the script is bound to, so an older deployment keeps working
   instead of failing. If neither is available the API fails closed with
   "Database is not configured" and writes nothing. The ID identifies the sheet;
   it is not a credential — access still depends on the account running the
   deployment.

1. Create the five tabs with these exact headers (row 1, same order). The API fails
   closed with "Database is not configured" if a tab or header is missing or renamed.

   `Registration`
   `Registration_ID`, `Full_Name`, `Email_Address`, `College_Type`, `College_Name`,
   `Class_Year`, `Department_Stream`, `Devibes_AI_ID`, `Prompt4Planet_ID`,
   `EcoHype_ID`, `Project_Expo_ID`, `Attending_Only`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`, `Access_Code`

   `Devibes AI`, `Prompt4Planet`, `EcoHype` (identical headers)
   `Event_ID`, `Access_Code`, `Full_Name`, `Email_Address`, `College_Type`,
   `College_Name`, `Class_Year`, `Department_Stream`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`

   `Project Expo`
   `Event_ID`, `Access_Code`, `Team_Head_Name`, `Email_Address`, `College_Type`,
   `College_Name`, `Project_Name`, `Number_Of_Members`, `Member_1_Name`,
   `Member_2_Name`, `Member_3_Name`, `Member_4_Name`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`

   `Registration_ID` in the master tab is the student's short ID: `V1`, `V2`… for a
   visitor and `T1`, `T2`… for a competition participant. `Access_Code` — the last
   column of the `Registration` tab and the second column of every event tab — is
   the **private access code** (64 hex characters). It is a bearer credential —
   anyone holding it can manage that entry — so it stays inside the spreadsheet and
   is never sent to a browser.

2. **Optional** `Events` tab. Leave it out and every event is open, because the only
   published schedule is the uploaded rulebooks (Devibes AI is on 19 December 2026 at
   2:00 PM). Create it only if you want the API to block an event: the API needs the
   headers `Event_ID`, `Event_Name`, `Event_Description`, `Event_Date`, `Event_Time`,
   `Venue`, `Eligibility`, `Registration_Status`, `Maximum_Participants`,
   `Current_Registrations`, `Available_Seats`, `Registration_Deadline`, one row per
   event with the exact event name, `Registration_Status` set to `Open`, a blank
   `Maximum_Participants` for no limit (or a positive integer) and a future
   `Registration_Deadline` with a timezone. Anything else blocks that event.

3. In the spreadsheet choose **Extensions → Apps Script**, replace the script with
   `google-apps-script/Code.gs`, save, and deploy as a **Web app** executing as the
   owner and accessible to anyone. The deployment must be bound to this spreadsheet.
   (Done: see [DEPLOY_REGISTRATION_API.md](DEPLOY_REGISTRATION_API.md) to repeat it.)

4. Paste the deployment's `/exec` URL into `WEB_APP_URL` in
   `public/google-sheets-config.js`, then build and deploy the website. (Done.) If the
   URL is ever empty the chat fails closed and never pretends an entry was saved.

5. Test with an organiser-controlled registration: a visitor-only registration,
   multiple technoholic events at once, Project Expo with the Team Head answering
   **Yes**, and a team member answering **No** to the Team Head question. Then test
   a correction through a code you read from the spreadsheet and cancel the entry.
   Confirm the event IDs are `D…`/`P…`/`E…`/`H…`, that a visitor is `V…` and a
   competition participant is `T…`, that they never change on edits, and that the
   `Registration` tab stays consistent with each event tab.

## The old database

Earlier versions used `Student Registrations`, `Registrations` (legacy) and other extra
tabs. The instructions now require exactly five tabs, so this API no longer reads them.
Those three tabs were kept for a while as `Legacy - Registrations`,
`Legacy - Student Registrations` and `Legacy - Project Expo`, with their contents left
exactly as they were, and have since been removed from the live spreadsheet. Every row
that was already a real registration was also migrated into the new tabs, keeping its
existing keys:

| Migrated entry | `Registration` row | Event tab row |
| --- | --- | --- |
| Tushar, `tusharttm@gmail.com`, Devibes AI team | access code `2aa9958e…cff81f`, `D1` | `Devibes AI` row `D1`, `Project Expo` row `H1` |
| Tushar, `ttm@gmail.com`, Prompt4Planet | access code `180eb694…2c2a8`, `P1` | `Prompt4Planet` row `P1`, `Project Expo` row `H2` |

Those two entries therefore keep the event IDs the students may already have been
given, and their private access codes still work. Their Project Expo rows were renamed
from the old `E1`/`E2` to `H1`/`H2` when Project Expo got its own letter, so the
Project Expo column holds no IDs that look like EcoHype ones.

**The Prompt4Planet IDs were renumbered once, on 7 December 2026.** The oldest version
of the API gave every event ID a floor of `6000`, so the first Prompt4Planet entry was
migrated in as `P6001` and the ones after it followed as `P6002`, `P6003` and `P6004`.
The floor was removed with the rewrite in `621d183`, but the migrated row kept the
number it was given, and the allocator takes the highest ID already in the tab — so the
series kept climbing from `6001`. The four rows were renamed to `P1`, `P2`, `P3` and
`P4` in **both** the `Registration` tab (column `Prompt4Planet_ID`) and the
`Prompt4Planet` tab (column `Event_ID`), in one pass, so no row was left behind. The
next Prompt4Planet registration is therefore `P5`, and the series matches every other
event. Only the IDs changed: the registration keys, the students' details, the
`Registration_Date` and the `Last_Updated` stamps are exactly as they were.

Every registration was copied into the new-account spreadsheet with its IDs and access
codes unchanged, so switching the site over loses nobody. The access codes in the
`Access_Code` column
of the `Registration` tab are the same in both spreadsheets.

## Operations and security

The database is owned by **mandharetushar338@gmail.com**. The API resolves it by ID,
so the deployment can live in that account and still write to it; access follows the
account that runs the deployment, not the identifier.

The chat never shows the private access code; it stays in the `Access_Code` column of
the `Registration` tab for organisers, and that column (with column B of the event tabs)
is a protected
range only the owner account can edit. If a student needs to change or cancel an entry and does not have
the code, either give it to them after verifying their identity or make the change for
them. There is no email
verification, rate limiting, account login or recovery flow: organisers must verify
identity independently before helping a student who lost their code. Never publish the
spreadsheet or the access codes in it.

To see which spreadsheet a deployment is really using, and which account runs it,
call the API's read-only `status` action (`npm run check:deployment -- '<exec-url>'`
does this and checks the answer). It returns the spreadsheet ID and title, the account
the deployment runs as, and the event counts — never a name, an email address or an
access code.

The Apps Script serialises its own writes with a script lock, recalculates organiser
counts after every write and verifies each row it wrote. If any write or verification
fails, the entry is marked `Incomplete`, the student is told the registration was not
completed, and the organisers must reconcile the tabs. Never let another tool or person
write to these tabs while registration is open — those writes bypass the lock.

`Registration_Status` uses `Confirmed`, `Cancelled` and `Incomplete`. `Incomplete` rows
are not counted and must be reviewed by an organiser. Students cannot change their event
selection after registering: they should cancel and register again, or the organisers can
adjust the row by hand.
