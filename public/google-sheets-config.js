// Google Sheets registration backend (Apps Script web app).
//
// Points at the deployment of google-apps-script/Code.gs bound to the live
// "Technoholic 6.0 — Registrations" spreadsheet: five tabs, per-event IDs
// (D/P/E), multi-event registration, private access codes for check/edit/cancel that
// stay in the spreadsheet and are never sent to a browser.
//
// This URL is public by design (it is shipped to the browser), so it carries no
// secret. All access control lives in the spreadsheet. Never put credentials,
// service-account keys or student data in this file.
//
// If WEB_APP_URL is ever blanked again the chat fails closed: it collects the
// details but refuses to save, never invents an ID, and says so on every step.
//
// ---------------------------------------------------------------------------
// The registration database has moved to the organisers' Google account.
//
//   "Technoholic 6.0 — Registrations"
//   1hGz-eTqhUq9bJc7CpWsrSzfwGU8wHdCkA5ParK9W8
//   owner: kbp.technoholic@gmail.com
//
// That spreadsheet is owned by kbp.technoholic@gmail.com (confirmed through
// its Drive owner metadata) and holds the same six tabs, the same exact
// headers, the same four Events rows, and every existing registration copied
// over with its event IDs and private access codes intact. The access-code
// columns are protected ranges that only that account can edit.
//
// The API opens that sheet by ID (see SPREADSHEET_ID in google-apps-script/
// Code.gs), so the deployment that runs in that account writes to it whether
// the script was opened from the sheet or is a standalone project.
//
// WEB_APP_URL below still points at the deployment in the OLD account, because
// that is the one that is running today and the site must keep saving real
// registrations. Switch it to the new deployment's /exec URL once that
// deployment exists - see DEPLOY_REGISTRATION_API.md, "Moving the database to
// the new Google account", then run `npm run check:deployment -- <url>` to
// confirm the new deployment really talks to this database.
//
// The two URLs are tried in order, so the site keeps working across the
// cutover: FALLBACK_WEB_APP_URL is only used if the first one cannot be
// reached. A registration the API refuses (a full event, a duplicate email) is
// never retried on the fallback, because that could write the same entry to two
// databases. Leave FALLBACK_WEB_APP_URL blank to use the primary URL alone.
//
// SHEET_URL is deliberately empty. This file is shipped to every visitor's
// browser, and the spreadsheet holds the students' private access codes, so the
// database's address does not belong here - it is in GOOGLE_SHEETS_SETUP.md for
// the organisers. The sheet must also never be shared as "anyone with the
// link": the access codes are bearer credentials, and anyone holding one can
// look up, edit or cancel that registration.
// ---------------------------------------------------------------------------
window.TECHNOHOLIC_SHEETS_CONFIG = {
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbzPpvvm3QEkw3lRwYfUbdJmiZNFJFB_O7X2ZlJME3lZYqvfuNbJcdmfhwZ3rX5fYr_G/exec',
  FALLBACK_WEB_APP_URL: '',
  SHEET_URL: ''
};
