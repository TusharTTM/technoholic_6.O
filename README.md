# Technoholic 6.0

A single-page React + Vite site that displays the Technoholic 6.0 poster
(`src/assets/poster.jpg`).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview  # serve the built bundle
```

## Deploy to GitHub Pages

Deployment is automated by `.github/workflows/deploy.yml`. Every push to `main`
builds the site and publishes `dist/` to Pages.

### One-time setup

1. Go to the repo on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.

That's it. No branch folders, no `gh-pages` branch, no build artifacts in git.

## Registration chatbot

The **Register now** button opens the Technoholic chat and starts registration. The chat supports event questions and the registration flow already defined in the API. Website messages use a separate endpoint and cannot request admin Excel exports.

Run the API from `api/` with Python, then run the React site with `npm run dev`. The development site connects to `http://127.0.0.1:8000` by default. See [`api/README.md`](api/README.md) for setup and online hosting requirements.

GitHub Pages does not run the Python API. To make registration work on the published site, deploy the API separately with persistent storage and set the repository variable `VITE_CHATBOT_API_URL` to its public URL. The deployment workflow passes that value into the site build.

### Publishing your changes

The workflow only runs on `main`, so merge your branch into `main`:

```bash
git checkout main
git pull
git merge arena/a0a02302-technoholic-6-o
git push origin main
```

Or merge the pull request on GitHub — either way the deploy starts automatically.

Watch it under the repo's **Actions** tab. When the run finishes, the site is live at:

```
https://TusharTTM.github.io/technoholic_6.O/
```

### Why `base: './'` matters

`vite.config.js` sets `base: './'`, so the built `index.html` references
`./assets/...` instead of `/assets/...`. Absolute paths break on project Pages
sites, which are served from a `/technoholic_6.O/` subdirectory. Relative paths
work there and on a custom domain, with no per-repo config.

### If the deploy fails

| Symptom | Cause |
| --- | --- |
| Blank page, 404s on `/assets/*` | `base` was overridden — keep it `'./'` |
| Workflow never starts | Pages Source is still "Deploy from a branch" |
| `Resource not accessible` error | Settings → Actions → General → Workflow permissions → set to *Read and write* |

