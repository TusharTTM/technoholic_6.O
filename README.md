# Technoholic 6.0

React and Vite site for the Technoholic festival, with the registration bot at
`public/registration-bot.html`.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`, or preview it with
`npm run preview`.

## Registration bot

The floating chat button and **Register now** open the registration bot. It
collects a student's name, phone, email, college, and event, then assigns an
event ID: Project Expo (`T6001`), Reel Making (`R6001`), Agent (`A6001`), or
Poster (`P6001`).

College names come from the supplied PR college list. Names, email addresses,
college choices, and event selections are checked before a registration is
saved. Phone numbers must be 10 digits and start with 6–9. Project Expo is a
team event: the registrant is recorded as team leader, then enters the other
member names. The remaining events are individual registrations. Team details
are shown in the admin list and included in CSV exports.

Registration records are encrypted and saved in the browser's local storage.
To open the admin dashboard, type `/admin` in the chat and enter the admin
credentials. The credentials are not stored in this repository.

### Google Sheets sync

Every registration is also appended as a row in a Google Sheet, so
organisers see all registrations in one place even though each visitor's
browser stores its own encrypted copy. The site is fully static, so the
browser pushes records to a Google Apps Script Web App that writes them to
the sheet (see [`GOOGLE_SHEETS_SETUP.md`](GOOGLE_SHEETS_SETUP.md) for the
5-minute deploy — the sheet is already created and linked).

- Sheets: **Technoholic 6.0 — Registrations**
  <https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit>
- The script lives in [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
- Connect by pasting the Web App URL into **Google Sheets sync** in the admin
  dashboard, or set `WEB_APP_URL` in
  [`public/google-sheets-config.js`](public/google-sheets-config.js) for every
  visitor.
- Sends happen automatically; failed sends are queued on the device and
  retried on the next visit. Rows are de-duplicated by Registration ID, so
  retries never create duplicates. Local storage, CSV export, and deletion
  keep working as before — the sheet is an additional copy.

## Deployment

The GitHub Actions workflow builds and publishes the site to GitHub Pages when
changes reach `main`. Vercel deployments follow the branch configured in the
Vercel project.

`vite.config.js` uses `base: './'` so asset paths work on GitHub Pages project
sites as well as custom domains.
