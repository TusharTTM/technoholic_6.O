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
`Prompt4Planet_ID`, `EcoHype_ID`, `Project_Expo_ID`). The `Registration_ID` is the
only key: it is the second column of every event tab, so it ties each event row to
the student's registration.

`College_Type` is filled in automatically. The chat does **not** ask the student whether
they are at a degree or a junior college: it derives the type from the college they pick
in the official list (`Degree College`, `Junior College`). A college the student types in
themselves is recorded as `Other College`, and the name is stored exactly as entered. The bot also requires a contact number; the API validates it and stores its digits in `Contact_Number` on the master and selected event rows.

There is **no private access code**. The `Registration_ID` is printed on the
student's confirmation, so it is not a secret and not a credential: a student who
needs an entry checked, changed or cancelled contacts the organising team, and an
organiser makes the change in the sheet.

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
only one readable copy of the registrations is left:
`13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I` (a copy whose rows have now been
deleted, so it is an empty shell with the right headers),
`1lToNaT3K0A2UbL_PHb_poW5eeSYaPKHcbcnXv9zQQ5s` (an empty scratch sheet from
checking which account was connected), `1XVVKuuE2aFdOXuPi691rVon51uRDU5j1sXuSoNCS9Vo`
(an abandoned draft with the old eleven-column schema and no data), and
`1hGz-eTqhUq9bJc7CpWsrSzfwGgGU8wHdCkA5ParK9W8` in another Google account
(`kbp.technoholic@gmail.com`), which holds the same registrations. A spreadsheet
file cannot be deleted from the API used here, only its tabs, so these are deleted
by hand in Google Drive.


### Access to the spreadsheet

There are no private access codes, so there are no protected code ranges to
maintain. If the spreadsheet was migrated from an earlier version it may still
carry a protected range called "Private access codes (organisers only)": open
**Data → Protect sheets and ranges**, select it and delete it. The spreadsheet
should still never be shared as "anyone with the link": it holds the students'
names, email addresses and colleges. Share it with named people as Viewers
instead.

Check, edit and cancel are organiser actions. A student quotes their
`Registration_ID` (or their email address) to the organising team and an organiser
changes the sheet. `POST … {"action":"lookup","id":"T7"}` and the matching
`cancel` / `update` actions exist for that purpose; they accept a `Registration_ID`,
which is public, so they must never be exposed as student self-service.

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
   rather than a rewrite. If the account cannot open it, the API fails closed with
   "Database is not configured" and writes nothing. The ID identifies the sheet;
   it is not a credential — access still depends on the account running the
   deployment.

1. Create the five tabs with these exact headers (row 1, same order). The API fails
   closed with "Database is not configured" if a tab or header is missing or renamed.

   `Registration`
   `Registration_ID`, `Full_Name`, `Contact_Number`, `Email_Address`, `College_Type`,
   `College_Name`, `Devibes_AI_ID`, `Prompt4Planet_ID`, `EcoHype_ID`, `Project_Expo_ID`,
   `Attending_Only`, `Registration_Date`, `Registration_Status`, `Last_Updated`

   `Devibes AI`, `Prompt4Planet`, `EcoHype` (identical headers)
   `Event_ID`, `Registration_ID`, `Full_Name`, `Contact_Number`, `Email_Address`,
   `College_Type`, `College_Name`, `Registration_Date`, `Registration_Status`, `Last_Updated`

   `Project Expo`
   `Event_ID`, `Registration_ID`, `Team_Head_Name`, `Contact_Number`, `Email_Address`,
   `College_Type`, `College_Name`, `Project_Name`, `Number_Of_Members`, `Member_1_Name`,
   `Member_2_Name`, `Member_3_Name`, `Member_4_Name`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`

   The bot and spreadsheet no longer collect or store a student's class/year or department/stream.

   **Existing sheet migration:** make a backup copy of the spreadsheet first. In the Apps Script editor, run `migrateLegacyStudentColumns()` if class/year and department/stream columns are still present, then run `migrateContactNumberColumns()` to place `Contact_Number` directly after the name column on `Registration`, `Devibes AI`, `Prompt4Planet`, `EcoHype`, and `Project Expo`. It moves an existing contact column when present or inserts one if missing, preserving the other columns and registration rows. Afterward, deploy the script as a new web-app version so the public API uses the current layout and contact-number field.

   `Registration_ID` is the student's short ID: `V1`, `V2`… for a visitor and
   `T1`, `T2`… for a competition participant. It is the second column of every
   event tab, so it ties each event row to its registration. It is the only key:
   there is no private access code and no password column anywhere.

2. **Optional** `Events` tab. Leave it out and every event is open, because the only
   published schedule is the uploaded rulebooks (Devibes AI is on 19 December 2026 at
   2:00 PM). Create it only if you want the API to block an event: the API needs the
   headers `Event_ID`, `Event_Name`, `Eligibility`, `Registration_Status`,
   `Current_Registrations`, and `Registration_Deadline`, one row per event with
   the exact event name, its ID prefix (`D`, `P`, `E`, or `H`),
   `Registration_Status` set to `Open`, and a future `Registration_Deadline`
   with a timezone. Anything else blocks that event.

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
   competition participant is `T…`, and that the `Registration` tab stays
   consistent with each event tab. Event IDs never change; the `Registration_ID`
   prefix follows the events (see *Registration_ID lifecycle* below), so removing
   the last event or adding the first one reissues the ID and retires the old one.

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
| Tushar, `tusharttm@gmail.com`, Devibes AI team | `T1`, `D1` | `Devibes AI` row `D1`, `Project Expo` row `H1` |
| Tushar, `ttm@gmail.com`, Prompt4Planet | `T2`, `P1` | `Prompt4Planet` row `P1`, `Project Expo` row `H2` |

Those two entries therefore keep the event IDs the students may already have been
given. Their Project Expo rows were renamed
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

Every registration was copied into the new-account spreadsheet with its IDs
unchanged, so switching the site over loses nobody.

**Duplicate removed and IDs reassigned from the start, on 15 December 2026.** A
double submission by Sangeeta Maurya had left two rows: a failed first attempt
(`T20` on `Registration`, `P9` on `Prompt4Planet`, status `Incomplete`) and the
confirmed retry (`T21`, `P10`, `Confirmed`). The failed duplicate row was deleted
from both tabs. Every remaining entry was then renumbered in row order from 1,
in a single pass: `Registration_ID` per series (`T1`–`T28`, `V1`–`V3`) and each
event tab from its own letter (`D1`–`D10`, `P1`–`P16`, `E1`–`E5`, `H1`–`H10`),
updated in both the event tabs (`Event_ID`, `Registration_ID`) and the
`Registration` master's event-ID columns. Only the IDs changed: names, contact
details, colleges, dates and statuses are as they were. The next IDs issued are
therefore `T29`, `V4`, `D11`, `P17`, `E6` and `H11`. The Prompt4Planet count on
`Events` was corrected to 16. A full copy of every tab taken before the change is
in the spreadsheet **"Technoholic 6.0 Registrations Backup — Before Renumber —
2026-12-15"** (`1H_dTJNDnCuDsRHZHwoBXysjIDizNIzjGFw8TGCMCxl0`).

**Registration_ID lifecycle, from 15 December 2026.** The `Registration_ID`
prefix always says what the person is: `V…` when they have no competition event
and `T…` when they have at least one. A confirmed registrant who removes their
last event gets the next `V` number; one who adds a first event gets the next
`T` number. The old ID goes on the **Retired IDs** tab (`Retired_ID`,
`Replaced_By`, `Retired_On`), every event-tab row for the person (including old
`Cancelled` rows) is updated to the new ID, and the old ID is never issued to
anyone else. Event IDs keep their letter and number for life. `lookup`, `update`
and `cancel` still accept a retired ID and follow it to the current one.

The rule is checked in three places:

- **On every `register` and `update`** — the write always issues the right
  prefix, and the whole sheet is re-checked inside the same script lock after the
  write; a Confirmed row with the wrong prefix is reissued and listed in the
  result.
- **Hourly, by an Apps Script time-driven trigger** — run
  `installRegistrationIdTrigger()` once from the Apps Script editor after
  deploying. It calls `checkRegistrationIds()`, which re-checks every Confirmed
  row, clears rows an older version left `Incomplete` (retiring any ID they
  held), corrects the organiser `Events` counts, and reports anything odd. It
  needs the `https://www.googleapis.com/auth/script.scriptapp` scope declared in
  `appsscript.json`; approve the permission prompt the first time. Remove the
  trigger with `removeRegistrationIdTrigger()`, or run `checkRegistrationIds()`
  by hand whenever you like.
- **Read-only, in `status`** — a Confirmed row whose prefix does not match its
  events is listed under `anomalies`, and `npm run check:deployment` prints it.

Nothing is kept from a write that fails: the row is cleared again, no ID is
consumed (the numbers are recomputed from the sheet on the next write, never
stored in a counter), and the student is told the registration did not go
through. Only `Confirmed` registrations exist in the sheet.

**Registration_ID prefix renumbered from the start, on 15 December 2026.**
`V1` (Sanchit narayan Dalvi) was confirmed with Project Expo `H3` — a
participant holding a `V` ID. Every Confirmed row was therefore renumbered in
row order in one pass so participants are `T1`–`T29` and visitors `V1`–`V2`:
`Registration!A2:A32` and the `Registration_ID` column (B) of every event tab
(`Devibes AI`, `Prompt4Planet`, `EcoHype`, `Project Expo`) were rewritten
together. Event IDs were **not** touched: they keep their letter and number for
life (`D1`–`D10`, `P1`–`P16`, `E1`–`E5`, `H1`–`H10`). The counts are unchanged
(10 / 16 / 5 / 10 entries, 37 participants, 2 visitors, 39 people). The
`Retired IDs` tab (headers only for now) was created for future ID switches.
The next IDs issued are `T30`, `V3`, `D11`, `P17`, `E6` and `H11`. A full copy
of the sheet before this renumber is **"Technoholic 6.0 Registrations Backup —
Before Prefix Renumber — 2026-12-15"**
(`195j6sYXnEEJrqYK1BN5pjpp7seociHOkBlDSMVAQ4ng`).

## Operations and security

The database is owned by **mandharetushar338@gmail.com**. The API resolves it by ID,
so the deployment can live in that account and still write to it; access follows the
account that runs the deployment, not the identifier.

There is no private access code and no student-facing self-service. If a student
needs to change or cancel an entry, an organiser verifies their identity and makes
the change in the sheet. There is no email verification, rate limiting, account
login or recovery flow: identity is checked by the organisers, not by the API.
Never publish the spreadsheet: it holds the students' names, email addresses and
colleges.

To see which spreadsheet a deployment is really using, and which account runs it,
call the API's read-only `status` action (`npm run check:deployment -- '<exec-url>'`
does this and checks the answer). It returns the spreadsheet ID and title, the account
the deployment runs as, and the event counts — never a name or an email address.

The Apps Script serialises its own writes with a script lock, recalculates organiser
counts after every write and verifies each row it wrote. If any write or verification
fails, everything that attempt wrote is cleared again, the student is told the
registration was not completed, and no ID is issued. Never let another tool or person
write to these tabs while registration is open — those writes bypass the lock.

`Registration_Status` uses `Confirmed` and `Cancelled` (rows an older version left
`Incomplete` are cleared by the hourly sheet check). A student can add open events or
remove events through **Update details**. Removed event entries are marked `Cancelled`
instead of being deleted and keep their event ID; a later re-addition receives the
next event ID. The `Registration_ID` changes prefix only when the student's events go
from none to some or from some to none, as described under *Registration_ID
lifecycle*.
