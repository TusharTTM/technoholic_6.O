# Technoholic chatbot API

This FastAPI service powers the website chat widget and saves confirmed registrations to an Excel workbook.

## Run locally

From this `api` folder, create and activate a Python virtual environment, install `requirements.txt`, then run:

```powershell
py -m uvicorn app:app --reload --port 8000
```

The workbook is written to `OneDrive\Technoholic\registrations.xlsx` when the OneDrive environment variable exists. Otherwise it is written to `api/data/registrations.xlsx`. Set `TECHNOHOLIC_DATA_DIR` to choose another folder.

The React development site defaults to `http://127.0.0.1:8000`, so the API and site can be tried locally together.

## Connect the published site

GitHub Pages can only host the React files; it cannot run this Python API. Deploy this `api` folder to a Python host with persistent storage, then configure:

- `TECHNOHOLIC_ALLOWED_ORIGINS=https://tusharttm.github.io`
- `TECHNOHOLIC_DATA_DIR` to the host's persistent storage directory
- GitHub repository variable `VITE_CHATBOT_API_URL` to the public API origin, for example `https://api.example.com`

The Pages workflow reads `VITE_CHATBOT_API_URL` during its build. Until an API URL is configured and deployed, the registration button opens the chat panel and explains that online registration is not connected.

## Admin exports

Website chat cannot request admin exports. The local `/message` endpoint requires an `X-Technoholic-Admin-Token` header for export commands, plus the optional `TECHNOHOLIC_ADMIN_NUMBERS` allowlist. Keep `TECHNOHOLIC_ADMIN_API_TOKEN` secret and never place it in the React app or GitHub Pages variables.

