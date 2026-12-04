# Optional Technoholic chatbot API

This FastAPI service can save registrations to an Excel workbook. The current website widget in `public/registration-bot.html` does not call this API; it stores encrypted records in each browser's local storage. Deploying this service alone does not create shared registrations or connect the website dashboard.

## Run locally

From this `api` folder, create and activate a Python virtual environment, install `requirements.txt`, then run:

```powershell
py -m uvicorn app:app --reload --port 8000
```

The workbook is written to `OneDrive\Technoholic\registrations.xlsx` when the OneDrive environment variable exists. Otherwise it is written to `api/data/registrations.xlsx`. Set `TECHNOHOLIC_DATA_DIR` to choose another folder.

The service listens at `http://127.0.0.1:8000`. It can be exercised independently while developing server-backed registration features.

## Connect the published site

GitHub Pages and Vercel can only host the React files; they cannot run this Python API. To move to shared registration storage, deploy this `api` folder to a Python host with persistent storage, then build a server-backed website flow and admin dashboard. Configure:

- `TECHNOHOLIC_ALLOWED_ORIGINS=https://tusharttm.github.io`
- `TECHNOHOLIC_DATA_DIR` to the host's persistent storage directory
- `TECHNOHOLIC_ADMIN_API_TOKEN` as a server-side secret; never add it to the React app or GitHub variables exposed to the browser.

## Admin exports

Website sessions on `/web-message` cannot request admin exports. The `/message` endpoint requires an `X-Technoholic-Admin-Token` header for export commands, plus the optional `TECHNOHOLIC_ADMIN_NUMBERS` allowlist. Keep all admin credentials on the server.

