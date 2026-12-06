// Google Sheets registration backend (Apps Script web app).
//
// The bot and its Apps Script API were rebuilt for the organisers' instructions
// (five tabs, per-event IDs D/P/E, multi-event registration). The previous
// deployment URL implemented the OLD API, so pointing the new chat at it would
// write wrong-shaped rows and show wrong IDs.
//
// Leave WEB_APP_URL empty until the new google-apps-script/Code.gs is deployed
// (see DEPLOY_REGISTRATION_API.md). The spreadsheet itself is already configured.
// While it is empty the chat stays honest:
// - registration collects the details but refuses to save and never invents an ID;
// - "Event Information" shows only the uploaded rulebooks;
// - check/edit/cancel report that the service is not connected.
// Never put secrets or service-account keys in this file.
window.TECHNOHOLIC_SHEETS_CONFIG = {
  WEB_APP_URL: '',
  SHEET_URL: 'https://docs.google.com/spreadsheets/d/1_abSi2wf46QK5CVKIgc9iM4hI29Ysf9DT5mDrLS9kpI/edit'
};
