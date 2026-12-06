/* Technoholic 6.0 — Google Sheets connection settings.
 *
 * This file is loaded by public/registration-bot.html before the app runs.
 * WEB_APP_URL is already set to the deployed Apps Script Web App — keep it
 * in sync with the "Technoholic Sheets Receiver" deployment. See
 * GOOGLE_SHEETS_SETUP.md for setup and troubleshooting.
 *
 * Priority order (highest wins):
 *   1. ?sheetsUrl=<web-app-url> in the page URL (handy for testing)
 *   2. URL saved in the admin dashboard ("Save & test" — per-device)
 *   3. WEB_APP_URL below (used by every visitor)
 */
window.TECHNOHOLIC_SHEETS_CONFIG = {
  // Apps Script Web App URL (deployed from google-apps-script/Code.gs).
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbyU2x3fkcGU7N8dPBq26pZcsEdMOfhAry-7_PPLiNnsrldiSde1b4wVmpwDS_sHBcoK/exec',

  // Optional: link to the spreadsheet, shown as "Open spreadsheet" in the
  // admin dashboard. Pre-filled with the Technoholic 6.0 registrations sheet.
  SHEET_URL: 'https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit',

  // Optional shared secret. If set, the Apps Script must have the same value
  // in its SHEETS_SECRET script property (see Code.gs). Keep it empty for
  // the simplest setup — the Web App URL itself is hard to guess.
  SECRET: '',

  // Set to false to turn Sheets sync off without removing the code.
  ENABLED: true,
};
