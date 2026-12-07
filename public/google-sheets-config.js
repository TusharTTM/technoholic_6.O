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
// The registration database.
//
// The database lives in the organisers' own Google account. Its spreadsheet ID
// and owner address are deliberately NOT written here: this file is served to
// every visitor's browser, and the spreadsheet holds the students' private
// access codes. Both are in GOOGLE_SHEETS_SETUP.md for the organisers, and the
// API resolves the sheet from SPREADSHEET_ID in google-apps-script/Code.gs,
// which is never shipped to the browser.
//
// The database has six tabs, the exact headers the API verifies, the four
// Events rows, and every registration with its event IDs and private access
// codes. The columns that hold the private access codes are protected ranges
// that only the owner account can edit.
//
// WEB_APP_URL below points at the deployment in that account. Updating the API
// does not change this URL: redeploy with "Manage deployments -> edit ->
// Version: New version" and the same /exec URL keeps working. See
// DEPLOY_REGISTRATION_API.md.
//
// The two URLs are tried in order, so the site keeps working if the primary
// cannot be reached: FALLBACK_WEB_APP_URL is only used for that. A
// registration the API refuses (a full event, a duplicate email) is never
// retried on the fallback, because that could write the same entry to two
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
