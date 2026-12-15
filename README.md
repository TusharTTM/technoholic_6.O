# Technoholic 6.0

The site is the student registration bot and nothing else: one screen at the root
(`index.html`), the bot's code in `public/registration-chat.js` and the official
event details it shows.

```bash
npm ci
npm run dev
npm run build
npm test
```

## The site

| Path | What it is |
| --- | --- |
| `index.html` | The whole published site: the registration bot screen. |
| `public/registration-chat.js` | The bot: registration flow, check / edit / cancel, college handling, event information. |
| `public/colleges.js` | The official college list, with locations and the type derived from it. |
| `public/event-rules.js` | The organisers' rulebooks, which back the official event details. |
| `public/google-sheets-config.js` | The deployed Apps Script endpoint the bot saves to. |
| `public/registration-bot.html` | A redirect to the root, so the old chatbot address still works. |
| `google-apps-script/Code.gs` | The registration backend. |

The landing page that used to live here (Home, Events, About, Sponsors, the
navigation and the separate Rulebooks dialog) has been removed. The bot is the
only surface, so `src/` and React are gone and the build is a plain static site.

## What the chat does

Two things, and nothing else:

- **Register for the Fest** — one question at a time, then a summary that is saved
  only after the student confirms.
- **Event Information** — the official details of each event: the live status and
  deadline from the backend, plus the published details from the rulebook.

There is no FAQ and no rulebook browsing in the chat: the rule questions go to the
organising team.

The college dropdown offers the 50 official colleges, with the location next to each
name, plus **Other College**. Choosing Other College opens a text field for the name.
The college type is **derived from the list**, never asked for; typed college names are
recorded as `Other College`. An active registration with the same name, email address
and college cannot be submitted twice, even for different events.

The page opens on the **Visitor** / **Competition Participant** radio choices — they
are the first thing in the chat and under the page heading, with no menu, no other
question and no personal detail before them. Choosing a pass starts the registration
immediately. Visitors provide their details and register as fest attendees; they are
not shown competition or Project Expo questions. Competition participants are asked
for their email first. After their name, they are asked for a contact number. An active
match offers an update option; with no match, or after choosing No, the normal
registration questions continue. Existing registrations can
update their name, email address, contact number, and college through the bot; their event choices are
not changed in this self-service update. Event Information stays reachable by typing it
at that first question. Competition participants select one or more of **Devibes AI**,
**Prompt4Planet**, **EcoHype**, and **Project Expo**, then finish the selection with
`Done` — there is no “No Event” option.

Confirming a registration writes the row and every event row to the spreadsheet, which
can take a few seconds: the chat immediately shows **"Your registration is being
processed — please wait a moment. Do not close this page"**, clears the buttons so the
tap cannot be repeated, and replaces that bubble with the confirmation when the
backend answers.

The textbox only appears while a typed answer is expected: at the pass, event and
Project Expo questions, the college list and the summary it is replaced by the
choices themselves, so a student cannot type an answer that is not accepted.

Project Expo is handled separately with **Yes/No** radio choices. If the participant
answers **Yes**, they are asked whether they are the Team Head. Only a Team Head can
submit the Project Expo team registration; a team member is told to ask their Team
Head to register, and the current registration continues without Project Expo. A
Team Head’s own name is used for the team head field, then the project name, team size
and other member names are collected. Answering **No** ends the Project Expo questions
and continues to the registration summary.

## Registration IDs

Every student gets a short `Registration_ID` of their own, and every event they
enter gets its own ID from that event's own series:

| ID | Who it belongs to |
| --- | --- |
| `V1`, `V2`… | A visitor — attending the fest and no competition event |
| `T1`, `T2`… | A competition participant — one or more events |
| `D1`, `D2`… | Devibes AI |
| `P1`, `P2`… | Prompt4Planet |
| `E1`, `E2`… | EcoHype |
| `H1`, `H2`… | Project Expo |

The `V` and `T` series are counted separately, so the first visitor is `V1` and
the first participant is `T1`, each counting up on its own. The IDs are issued by
the Apps Script backend, never by the chat, and a student can enter several events
in one registration and get one ID per event.

The prefix always matches what the person is doing: `V…` while they have no
competition event, `T…` once they have at least one. If a confirmed student adds
a first event or removes their last one, their `Registration_ID` is reissued from
the next free number of the other series (`V4`, `T29`…) and the old ID is retired
for good — it is never given to another person, and `lookup`, `update` and
`cancel` still accept it. Event IDs are different: they keep their own letter and
number for life, are locked to the student once confirmed, and are never reused
even after an entry is removed. An ID is issued only for a write that is
confirmed and verified; a failed write is rolled back, so it takes no ID and
leaves no row. An hourly Apps Script check (`installRegistrationIdTrigger`)
re-checks the prefix rule across the whole sheet; see
[GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md#registration_id-lifecycle-from-15-december-2026).

There is **no private access code**. The `Registration_ID` is the only key: the
chat prints it to the student, so it is not a secret and it is not treated as a
credential. A student who needs an entry checked, changed or cancelled contacts
the organising team and an organiser makes the change in the sheet.

**Registration is live.** The chat saves to the organisers' spreadsheet
`Technoholic 6.0 — Registrations`, which has the five released tabs with the exact
headers the backend verifies, the optional `Events` tab, and the earlier entries
migrated. `WEB_APP_URL` in `public/google-sheets-config.js` points at the deployed
Apps Script web app.

**The database stays in the organisers' own Google account.**
`mandharetushar338@gmail.com` owns

```
Technoholic 6.0 — Registrations
1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI
```

That sheet is the one the deployment writes to, so the database never has to
move: the same URL keeps serving registrations. It has the six tabs and
headers the API verifies, the four `Events` rows, and every registration with its
event IDs. The API opens the sheet **by ID**
(`SPREADSHEET_ID` in `google-apps-script/Code.gs`), so the same script serves it
from whichever account owns it, and it never falls back to "the sheet this
script happens to be bound to" - this account holds several spreadsheets, and a
registration written into the wrong one is lost to the student.

**Updating the API does not move anything.** Redeploy with **Manage deployments →
edit → Version: New version** in the owning account: the `/exec` URL stays the
same, so `public/google-sheets-config.js` needs no change. `npm run
check:deployment -- <exec-url>` proves with one request that a deployment really
writes to this database in this account.

Two things have to be right in the Apps Script editor, or the deployment answers
but cannot read or write anything:

- **Execute as: Me.** Under "User accessing the web app" the script runs as an
  anonymous visitor with no spreadsheet scope.
- **The manifest.** Paste `google-apps-script/appsscript.json` into the
  `appsscript.json` tab (enable it in **Project Settings**) so the
  `spreadsheets` scope is declared rather than inferred.

The API reports both problems itself: its organiser-only `status` action answers
with `reachable: false` and a plain-language `problem` instead of a bare Google
permission error, and the checker prints that reason.

If the site is ever pointed at a second endpoint, it tries the primary first and
falls back only when the primary cannot be reached. A registration the API
*refuses* is never retried elsewhere, because that could write the same entry
into two databases.

Redeploying or updating that backend is documented in
[DEPLOY_REGISTRATION_API.md](DEPLOY_REGISTRATION_API.md); the database contract, its
failure behaviour and the security limits are in
[GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md). If `WEB_APP_URL` is ever blanked, the
chat fails closed: it collects the details, refuses to save, and never invents an ID.

## Event rulebooks

The organisers' signed rulebooks are transcribed into `public/event-rules.js`: Devibes AI (Vibe Coding Competition), Prompt4Planet (AI Image Generation Competition), EcoHype (Reel Making Competition) and Project Expo (3 Minute Presentation). That one file is the single source of truth: the chat shows each event's published details from it, and the tests check that every rulebook is there.

| Registration event | Rulebook |
| --- | --- |
| `Devibes AI` | Vibe Coding Competition |
| `Prompt4Planet` | AI Image Generation Competition (poster) |
| `EcoHype` | Reel Making Competition |
| `Project Expo` | Project Expo — 3 Minute Presentation |

When a rulebook is revised, edit only `public/event-rules.js` — the chat updates with it. Keep the wording faithful to the issued document.

**The `Registration_ID` is not a credential.** It is printed to the student (`V…` for a visitor, `T…` for a competition participant) and is the key that ties a registration to its event rows, so it is deliberately not secret. Check, edit and cancel are therefore organiser actions: a student contacts the organising team and an organiser makes the change in the sheet. The setup guide describes the privacy, concurrency and deployment limitations. Do not open registration publicly without evaluating them.
