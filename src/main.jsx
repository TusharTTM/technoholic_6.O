import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

/*
 * Dev-only watchdog.
 *
 * If the dev server is restarted while this page is open, its hot-reload socket
 * dies and the tab keeps showing the DOM it already has — edits stop appearing
 * and the page looks frozen on an old version. Vite drops the socket (rather
 * than retrying) on a server restart, so this listens for that and reloads once
 * the server answers again.
 *
 * `import.meta.hot` only exists in dev; the production build strips this entire
 * block, so it costs the deployed site nothing.
 */
if (import.meta.hot) {
  import.meta.hot.on('vite:ws:disconnect', (payload) => {
    // 1000/1001 are clean/normal closures; a restart reports a code like 1006
    const code = payload?.webSocket?.code
    if (code === 1000 || code === 1001) return

    let attempts = 0
    const retry = () => {
      attempts += 1
      fetch(`${import.meta.env.BASE_URL}index.html`, { cache: 'no-store' })
        .then((res) => {
          if (!res.ok) throw new Error(String(res.status))
          window.location.reload()
        })
        .catch(() => {
          // server still coming back up — keep trying, but give up after ~30s
          if (attempts < 30) setTimeout(retry, 1000)
        })
    }
    setTimeout(retry, 800)
  })
}
