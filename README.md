# Technoholic 6.0

React/Vite festival site with a student registration chat at `public/registration-bot.html`.

```bash
npm ci
npm run dev
npm run build
npm test
```

The chat collects student and Project Expo team information, supports review, registration, lookup, correction and cancellation, and uses Google Sheets through the Apps Script API in `google-apps-script/Code.gs`. Team size is at most four including the head. Registration is not available until the official event information is entered and the new Apps Script web app is deployed and configured; see [GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md). The previous local-storage bot and its legacy Sheets sync are not used. No WhatsApp integration is required.

The registration ID is a private bearer credential, not verified identity. The setup guide describes important privacy, concurrency, recovery and deployment limitations. Do not open registration publicly without evaluating them.
