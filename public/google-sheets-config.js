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
window.TECHNOHOLIC_SHEETS_CONFIG = {
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbzPpvvm3QEkw3lRwYfUbdJmiZNFJFB_O7X2ZlJME3lZYqvfuNbJcdmfhwZ3rX5fYr_G/exec',
  SHEET_URL: 'https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit'
};
