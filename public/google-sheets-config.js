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
// New Google account (the next live database).
//
// A second spreadsheet has been prepared in the newly connected Google account:
//   "Technoholic 6.0 — Registrations"
//   13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I
//   https://docs.google.com/spreadsheets/d/13bF_R3VZpAAiI0pyltwyAHJKUyBKJOfTfW2Oo7ySp2I/edit
//
// It has the same six tabs, the same exact headers, the same four Events rows and
// every existing registration copied over with its event IDs and private access
// codes intact — so switching over loses nobody.
//
// It becomes live in one step that cannot be done from here: open that new
// spreadsheet, Extensions -> Apps Script, paste google-apps-script/Code.gs, and
// deploy it as a web app (execute as Me, access: Anyone). The new deployment has
// its own /exec URL; put it in WEB_APP_URL and the new spreadsheet's URL in
// SHEET_URL below, then rebuild. See DEPLOY_REGISTRATION_API.md.
//
// Until that is done the URLs below still point at the old sheet, which is what
// the running deployment writes to — so the site keeps working and keeps saving
// real registrations in the meantime.
// ---------------------------------------------------------------------------
window.TECHNOHOLIC_SHEETS_CONFIG = {
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbzPpvvm3QEkw3lRwYfUbdJmiZNFJFB_O7X2ZlJME3lZYqvfuNbJcdmfhwZ3rX5fYr_G/exec',
  SHEET_URL: 'https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit'
};
