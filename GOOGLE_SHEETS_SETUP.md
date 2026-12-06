# Registration database setup

The chat follows the organisers' *Registration Chatbot — System Instructions*. That
document asks for **exactly five tabs** in the registration spreadsheet:

| Tab | One row per | Event ID format |
| --- | --- | --- |
| `Registration` | every person attending the fest | separate columns, see below |
| `Devibes AI` | Devibes AI entry | `D1`, `D2`, `D3`… |
| `Prompt4Planet` | Prompt4Planet entry | `P1`, `P2`, `P3`… |
| `EcoHype` | EcoHype entry | `E1`, `E2`, `E3`… |
| `Project Expo` | Project Expo team | `E1`, `E2`, `E3`… |

EcoHype and Project Expo both use the `E` prefix but are generated separately from
their own tab, and the chat always shows the event name next to the ID.
There is **no general registration ID**: the `Registration` tab holds one column per
event (`Devibes_AI_ID`, `Prompt4Planet_ID`, `EcoHype_ID`, `Project_Expo_ID`) plus a
private access code that lets a student check, edit or cancel their own entry.

## Required before opening registration

1. Create the five tabs with these exact headers (row 1, same order). The API fails
   closed with "Database is not configured" if a tab or header is missing or renamed.

   `Registration`
   `Registration_ID`, `Full_Name`, `Email_Address`, `College_Type`, `College_Name`,
   `Class_Year`, `Department_Stream`, `Devibes_AI_ID`, `Prompt4Planet_ID`,
   `EcoHype_ID`, `Project_Expo_ID`, `Attending_Only`, `Registration_Date`,
   `Registration_Status`, `Last_Updated`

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
   characters). It is a bearer credential — anyone holding it can manage that entry.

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

4. Paste the deployment's `/exec` URL into `WEB_APP_URL` in
   `public/google-sheets-config.js`, then build and deploy the website. Until then the
   chat fails closed and never pretends an entry was saved.

5. Test with an organiser-controlled registration: multiple events at once, "No Event",
   a Project Expo team, a correction through the private access code, then cancel it.
   Confirm the event IDs are `D…`/`P…`/`E…`, that they never change on edits, and that
   the `Registration` tab stays consistent with each event tab.

## The old database

Earlier versions used `Student Registrations`, `Registrations` (legacy) and other extra
tabs. The instructions now require exactly five tabs, so this API no longer reads them.
Keep them as read-only backups until you have reconciled them by hand, then delete them
from the live spreadsheet. They are ignored by the chat: nothing in the removed tabs is
counted, checked for duplicates or shown to students.

## Operations and security

The chat shows a private access code after a confirmed save. There is no email
verification, rate limiting, account login or recovery flow: organisers must verify
identity independently before helping a student who lost their code. Never publish the
spreadsheet or any access code.

The Apps Script serialises its own writes with a script lock, recalculates organiser
counts after every write and verifies each row it wrote. If any write or verification
fails, the entry is marked `Incomplete`, the student is told the registration was not
completed, and the organisers must reconcile the tabs. Never let another tool or person
write to these tabs while registration is open — those writes bypass the lock.

`Registration_Status` uses `Confirmed`, `Cancelled` and `Incomplete`. `Incomplete` rows
are not counted and must be reviewed by an organiser. Students cannot change their event
selection after registering: they should cancel and register again, or the organisers can
adjust the row by hand.
