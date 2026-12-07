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
the event name next to the ID. A student who is only attending the fest — no event —
is given a `T` ID of their own (`T1`, `T2`, `T3`…) in the `Attending_Only_ID` column
of the `Registration` tab, so there are five IDs in all: `D`, `P`, `E`, `H` and `T`.
There is **no general registration ID**: the `Registration` tab holds one column per
event (`Devibes_AI_ID`, `Prompt4Planet_ID`, `EcoHype_ID`, `Project_Expo_ID`), the
`Attending_Only_ID` column, plus a private access code that keys the row for check,
edit and cancel.

`College_Type` is filled in automatically. The chat does **not** ask the student whether
they are at a degree or a junior college: it derives the type from the college they pick
in the official list (`Degree College`, `Junior College`). A college the student types in
themselves is recorded as `Other College`, and the name is stored exactly as entered.

That access code is **not shown to students**. It is written into the spreadsheet only;
the API does not return it and the chat never displays it. Students are told their event
IDs and told to contact the organising team for changes. An organiser can hand over the
code (from column A of the `Registration` tab) when a student needs self-service, or make
the edit directly.

## Current status of the live spreadsheet

The organisers' spreadsheet — `Technoholic 6.0 — Registrations`, ID
`1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI` — is **live**: it has the five tabs below
with the released headers, the earlier entries migrated, and the Apps Script API deployed
as a web app. Its `/exec` URL is `WEB_APP_URL` in `public/google-sheets-config.js`.

Tabs now in the spreadsheet:

| Tab | State |
| --- | --- |
| `Registration` | released headers, existing entries |
| `Devibes AI` | released headers, existing entries |
| `Prompt4Planet` | released headers, existing entries |
| `EcoHype` | released headers, no entries yet |
| `Project Expo` | released headers, existing entries |
| `Events` | four event rows, all `Open`, deadline 19 December 2026 |
| `Legacy - Registrations`, `Legacy - Student Registrations`, `Legacy - Project Expo` | untouched read-only backups of the superseded layout |

## Required before opening registration

1. Create the five tabs with these exact headers (row 1, same order). The API fails
   closed with "Database is not configured" if a tab or header is missing or renamed.

   `Registration`
   `Registration_ID`, `Full_Name`, `Email_Address`, `College_Type`, `College_Name`,
   `Class_Year`, `Department_Stream`, `Devibes_AI_ID`, `Prompt4Planet_ID`,
   `EcoHype_ID`, `Project_Expo_ID`, `Attending_Only`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`, `Attending_Only_ID`

   `Devibes AI`, `Prompt4Planet`, `EcoHype` (identical headers)
   `Event_ID`, `Registration_ID`, `Full_Name`, `Email_Address`, `College_Type`,
   `College_Name`, `Class_Year`, `Department_Stream`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`

   `Project Expo`
   `Event_ID`, `Registration_ID`, `Team_Head_Name`, `Email_Address`, `College_Type`,
   `College_Name`, `Project_Name`, `Number_Of_Members`, `Member_1_Name`,
   `Member_2_Name`, `Member_3_Name`, `Member_4_Name`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`

   `Registration_ID` in the master tab is the **private access code** (64 hex
   characters). It is a bearer credential — anyone holding it can manage that entry —
   so it stays inside the spreadsheet and is never sent to a browser.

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

5. Test with an organiser-controlled registration: multiple events at once, "No Event",
   a Project Expo team, a correction through a code you read from the spreadsheet, then
   cancel it.
   Confirm the event IDs are `D…`/`P…`/`E…`/`H…` (and `T…` for a student who is only
   attending the fest), that they never change on edits, and that the `Registration` tab
   stays consistent with each event tab.

## The old database

Earlier versions used `Student Registrations`, `Registrations` (legacy) and other extra
tabs. The instructions now require exactly five tabs, so this API no longer reads them.
In the live spreadsheet those three tabs were renamed `Legacy - Registrations`,
`Legacy - Student Registrations` and `Legacy - Project Expo` and their contents were
left exactly as they were. Every row that was already a real registration was also
migrated into the new tabs, keeping its existing keys:

| Migrated entry | `Registration` row | Event tab row |
| --- | --- | --- |
| Tushar, `tusharttm@gmail.com`, Devibes AI team | access code `2aa9958e…cff81f`, `D1` | `Devibes AI` row `D1`, `Project Expo` row `H1` |
| Tushar, `ttm@gmail.com`, Prompt4Planet | access code `180eb694…2c2a8`, `P6001` | `Prompt4Planet` row `P6001`, `Project Expo` row `H2` |

Those two entries therefore keep the event IDs the students may already have been
given, and their private access codes still work. Their Project Expo rows were renamed
from the old `E1`/`E2` to `H1`/`H2` when Project Expo got its own letter, so the
Project Expo column holds no IDs that look like EcoHype ones. The `Legacy - *` tabs are ignored by
the chat: nothing in them is counted, checked for duplicates or shown to students.
Reconcile them by hand and delete them once you are satisfied.

## Operations and security

The chat never shows the private access code; it stays in column A of the `Registration`
tab for organisers. If a student needs to change or cancel an entry and does not have
the code, either give it to them after verifying their identity or make the change for
them. There is no email
verification, rate limiting, account login or recovery flow: organisers must verify
identity independently before helping a student who lost their code. Never publish the
spreadsheet or the access codes in it.

The Apps Script serialises its own writes with a script lock, recalculates organiser
counts after every write and verifies each row it wrote. If any write or verification
fails, the entry is marked `Incomplete`, the student is told the registration was not
completed, and the organisers must reconcile the tabs. Never let another tool or person
write to these tabs while registration is open — those writes bypass the lock.

`Registration_Status` uses `Confirmed`, `Cancelled` and `Incomplete`. `Incomplete` rows
are not counted and must be reviewed by an organiser. Students cannot change their event
selection after registering: they should cancel and register again, or the organisers can
adjust the row by hand.
