/*
 * Bridge from the classic script in public/event-rules.js to the React app.
 *
 * The rulebooks live in one place (`public/event-rules.js`) because the
 * standalone registration chat and the tests also read them, and the file is
 * copied unchanged into the build. Reading them through this module keeps the
 * rule text identical everywhere it is shown.
 */
const RULES_PATH = 'event-rules.js'

let pending = null

/** The rulebook data if its script has already run, otherwise null. */
export function getLoadedEventRules() {
  if (typeof window === 'undefined') return null
  return window.TECHNOHOLIC_EVENT_RULES || null
}

/** Load the shared rulebook script once and resolve when it is available. */
export function loadEventRules() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (window.TECHNOHOLIC_EVENT_RULES) return Promise.resolve(window.TECHNOHOLIC_EVENT_RULES)
  if (pending) return pending

  pending = new Promise(resolve => {
    const script = document.createElement('script')
    script.src = `${import.meta.env.BASE_URL}${RULES_PATH}`
    script.async = true
    script.onload = () => resolve(window.TECHNOHOLIC_EVENT_RULES || null)
    script.onerror = () => {
      pending = null
      resolve(null)
    }
    document.head.appendChild(script)
  })

  return pending
}

export function searchEventRules(query, limit = 4) {
  if (typeof window === 'undefined') return []
  const search = window.TECHNOHOLIC_RULES_SEARCH
  if (typeof search !== 'function') return []
  return search(query, limit)
}
