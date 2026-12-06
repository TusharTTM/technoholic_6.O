# Technoholic 6.0

React/Vite festival site with a student registration chat at `public/registration-bot.html` and the official event rulebooks built in.

```bash
npm ci
npm run dev
npm run build
npm test
```

## Event rulebooks

The organisers' signed rulebooks are transcribed into `public/event-rules.js`: Devibes AI (Vibe Coding Competition), Prompt4Planet (AI Image Generation Competition) and EcoHype (Reel Making Competition). That one file is the single source of truth, and it is shared by:

- the site's **Rulebooks** dialog (`src/components/Rulebook.jsx`, opened from the nav, from each event card and from About), which shows the full rulebook for each event and answers plain-language questions such as "how long should the reel be?";
- the registration chat (`public/registration-bot.html` → `Rules help`), which quotes the same rules and links them from `Event information`.

The bot's event ⇄ rulebook config sits at the top of that file (`TECHNOHOLIC_EVENT_RULES.config`), one row per competition:

| Registration event | Rulebook | Chat label |
| --- | --- | --- |
| `Devibes AI` | Vibe Coding Competition | `Devibes AI · Vibe coding` |
| `Prompt4Planet` | AI Image Generation Competition (poster) | `Prompt4Planet · Poster` |
| `EcoHype` | Reel Making Competition | `EcoHype · Reel` |

The chat accepts the event name, the plain-language name in either column or the chat label, so "vibe coding", "poster" and "reel" all resolve to the right rulebook. Add a row here (and the matching rulebook in `EVENTS`) when another event gets published rules.

When a rulebook is revised, edit only `public/event-rules.js` — the dialog and the chat update together. Keep the wording faithful to the issued document; the search tool (`window.TECHNOHOLIC_RULES_SEARCH`) only quotes existing rule lines and never invents a rule. `npm test` checks that every rulebook is present and that common questions resolve to the right line.

The chat collects student and Project Expo team information, supports review, registration, lookup, correction and cancellation, and uses Google Sheets through the Apps Script API in `google-apps-script/Code.gs`. Team size is at most four including the head. Registration is not available until the official event information is entered and the new Apps Script web app is deployed and configured; see [GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md). The previous local-storage bot and its legacy Sheets sync are not used. No WhatsApp integration is required.

The registration ID is a private bearer credential, not verified identity. The setup guide describes important privacy, concurrency, recovery and deployment limitations. Do not open registration publicly without evaluating them.
