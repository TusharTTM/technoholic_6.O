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
// The registration database has moved to a new Google account.
//
//   "Technoholic 6.0 — Registrations"
//   13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I
//
// The new spreadsheet has the same six tabs, the same exact headers, the same
// four Events rows, and every existing registration copied over with its event
// IDs and private access codes intact.
//
// The API opens that sheet by ID (see SPREADSHEET_ID in google-apps-script/
// Code.gs), so the deployment that runs in the new account writes to it
// whether the script was opened from the sheet or is a standalone project.
//
// WEB_APP_URL below still points at the deployment in the OLD account, because
// that is the one that is running today and the site must keep saving real
// registrations. Switch it to the new deployment's /exec URL once that
// deployment exists - see DEPLOY_REGISTRATION_API.md, "Moving the database to
// the new Google account".
//
// The two URLs are tried in order, so the site keeps working across the
// cutover: FALLBACK_WEB_APP_URL is only used if the first one cannot be
// reached. Leave FALLBACK_WEB_APP_URL blank to use the primary URL alone.
// ---------------------------------------------------------------------------
window.TECHNOHOLIC_SHEETS_CONFIG = {
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbzPpvvm3QEkw3lRwYfUbdJmiZNFJFB_O7X2ZlJME3lZYqvfuNbJcdmfhwZ3rX5fYr_G/exec',
  FALLBACK_WEB_APP_URL: '',
  SHEET_URL: 'https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit'
};
