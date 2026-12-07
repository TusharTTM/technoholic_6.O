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

Three things, and nothing else:

- **Register for the Fest** — one question at a time, then a summary that is saved
  only after the student confirms.
- **Event Information** — the official details of each event: the live status and
  deadline from the backend, plus the published details from the rulebook.
- **Check my registration** — look up an entry with the private access code, then
  edit or cancel it.

There is no FAQ and no rulebook browsing in the chat: the rule questions go to the
organising team.

The college list is one dropdown of the 50 official colleges, with the location next
to each name. The college type is **derived from the list**, never asked for. A
student whose college is not on the list types the name, which is recorded exactly as
entered and counted as `Other College`.

A student picks their events by tapping the chips — **several events in one
registration** — and finishes with `Done`. "No Event — Attending the fest only" is
the alternative. For Project Expo the chat asks for the **name of the Team Head**
(their own name or another member's), the project name, the team size and the rest of
the team.

## Registration IDs

Every event has its own letter, and a student who is only attending the fest gets a
`T` ID of their own, so there are five IDs in all:

| ID | Who it belongs to |
| --- | --- |
| `D1`, `D2`… | Devibes AI |
| `P1`, `P2`… | Prompt4Planet |
| `E1`, `E2`… | EcoHype |
| `H1`, `H2`… | Project Expo |
| `T1`, `T2`… | Attending the fest only, no event |

The IDs are issued by the Apps Script backend, never by the chat, and a student can
enter several events in one registration and get one ID per event.

**Registration is live.** The chat saves to the organisers' spreadsheet
`Technoholic 6.0 — Registrations`
(`1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI`), which has the five released tabs with
the exact headers the backend verifies and the earlier entries migrated. `WEB_APP_URL` in
`public/google-sheets-config.js` points at the deployed Apps Script web app.

A **second copy of the same database** now exists in the newly connected Google
account (`13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I`): same six tabs, same headers,
same Events rows, and all eight registrations copied over with their event IDs and
private access codes intact. The API opens that sheet **by ID**
(`SPREADSHEET_ID` in `google-apps-script/Code.gs`), so the same script serves it
from whichever account owns it. It becomes the live database once an Apps Script
deployment is made in that account and its `/exec` URL is pasted into
`WEB_APP_URL` — see [DEPLOY_REGISTRATION_API.md](DEPLOY_REGISTRATION_API.md).
Until then the site keeps writing to the current spreadsheet, which is what the
running deployment is bound to. During the cutover the site tries the new
deployment first and falls back to the old one, so it never stops saving.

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

**The private access code is never shown to students.** Each registration row is keyed by a 64-character code that lives only in the spreadsheet; the backend does not return it and the chat never displays it. Students are told their IDs and to contact the organising team for changes, and organisers hand the code over (or make the edit) on request. The setup guide describes the bearer-credential, privacy, concurrency and deployment limitations. Do not open registration publicly without evaluating them.
