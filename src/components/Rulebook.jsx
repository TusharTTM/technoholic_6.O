import { useEffect, useMemo, useRef, useState } from 'react'

import { getLoadedEventRules, loadEventRules, searchEventRules } from '../eventRules.js'

const QUESTION_HINTS = [
  'How long should the reel be?',
  'Which tools are allowed?',
  'What is the file name?',
  'Is team participation allowed?',
]

function ResultLine({ result, onJump }) {
  return (
    <li className="rulebook-result">
      <button className="rulebook-result__hit" type="button" onClick={() => onJump(result)}>
        <span className="rulebook-result__meta">
          <span className="rulebook-result__event">{result.eventName}</span>
          <span className="rulebook-result__section">{result.sectionTitle}</span>
        </span>
        <span className="rulebook-result__line">{result.line}</span>
      </button>
    </li>
  )
}

export default function Rulebook({ open, onOpenChange, initialEvent }) {
  const [rulebook, setRulebook] = useState(getLoadedEventRules)
  const [activeId, setActiveId] = useState(initialEvent || 'devibes-ai')
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState('')
  const closeRef = useRef(null)
  const panelRef = useRef(null)

  const events = rulebook?.events || []
  const activeEvent = events.find(event => event.id === activeId) || events[0] || null

  useEffect(() => {
    if (!open || rulebook) return
    let cancelled = false
    loadEventRules().then(rules => {
      if (rules && !cancelled) setRulebook(rules)
    })
    return () => {
      cancelled = true
    }
  }, [open, rulebook])

  useEffect(() => {
    if (!open) return
    if (initialEvent) setActiveId(initialEvent)
  }, [open, initialEvent])

  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    closeRef.current?.focus()
    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onOpenChange(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [open, onOpenChange])

  const results = useMemo(() => {
    if (!rulebook || query.trim().length < 2) return []
    return searchEventRules(query.trim(), 5)
  }, [rulebook, query])

  function jumpTo(result) {
    setActiveId(result.eventId)
    setQuery('')
    setHighlight(result.sectionId)
    window.requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector(`[data-section="${result.sectionId}"]`)
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
  }

  if (!open) return null

  return (
    <div className="rulebook-overlay" onClick={event => event.target === event.currentTarget && onOpenChange(false)}>
      <section
        className="rulebook"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rulebook-title"
        ref={panelRef}
      >
        <header className="rulebook__head">
          <div>
            <p className="rulebook__eyebrow">Technoholic 6.0 · official rules</p>
            <h2 className="rulebook__title" id="rulebook-title">Rulebooks</h2>
            <p className="rulebook__intro">
              {rulebook
                ? `${rulebook.theme.name} — “${rulebook.theme.tagline}” Read the rules for your event, or ask a question below.`
                : 'Loading the official rules…'}
            </p>
          </div>
          <button className="rulebook__close" type="button" onClick={() => onOpenChange(false)} aria-label="Close rulebooks" ref={closeRef}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="rulebook__search">
          <label className="rulebook__search-label" htmlFor="rulebook-search">Ask about a rule</label>
          <input
            id="rulebook-search"
            type="search"
            value={query}
            placeholder="For example: how long should the reel be?"
            autoComplete="off"
            onChange={event => {
              setQuery(event.target.value)
              setHighlight('')
            }}
          />
          {!query && (
            <div className="rulebook__hints">
              {QUESTION_HINTS.map(hint => (
                <button key={hint} type="button" className="rulebook__hint" onClick={() => setQuery(hint)}>
                  {hint}
                </button>
              ))}
            </div>
          )}
        </div>

        {query.trim().length > 1 && (
          <div className="rulebook__answers" aria-live="polite">
            {results.length ? (
              <ul className="rulebook__results">
                {results.map(result => (
                  <ResultLine key={`${result.eventId}-${result.sectionId}-${result.line}`} result={result} onJump={jumpTo} />
                ))}
              </ul>
            ) : (
              <p className="rulebook__empty">
                No rule uses those words. Try another word, or open the event’s rulebook below.
              </p>
            )}
          </div>
        )}

        <div className="rulebook__tabs" role="tablist" aria-label="Choose an event">
          {events.map(event => (
            <button
              key={event.id}
              type="button"
              role="tab"
              id={`rulebook-tab-${event.id}`}
              aria-selected={activeEvent?.id === event.id}
              aria-controls={`rulebook-panel-${event.id}`}
              className={activeEvent?.id === event.id ? 'rulebook__tab is-active' : 'rulebook__tab'}
              onClick={() => {
                setActiveId(event.id)
                setHighlight('')
              }}
            >
              <span className="rulebook__tab-name">{event.name}</span>
              <span className="rulebook__tab-event">{event.shortName || event.rulesTitle}</span>
            </button>
          ))}
        </div>

        {!activeEvent && <p className="rulebook__empty">The rulebooks could not be loaded. Please refresh the page.</p>}

        {activeEvent && (
          <div
            className="rulebook__body"
            role="tabpanel"
            id={`rulebook-panel-${activeEvent.id}`}
            aria-labelledby={`rulebook-tab-${activeEvent.id}`}
          >
            <p className="rulebook__summary">{activeEvent.summary}</p>

            <dl className="rulebook__meta">
              {activeEvent.meta.map(item => (
                <div className="rulebook__meta-item" key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>

            {activeEvent.sections.map((section, index) => (
              <section
                className={highlight === section.id ? 'rulebook__section is-highlighted' : 'rulebook__section'}
                key={section.id}
                data-section={section.id}
              >
                <h3 className="rulebook__section-title">
                  <span className="rulebook__section-number">{String(index + 1).padStart(2, '0')}</span>
                  {section.title}
                </h3>
                <ul className="rulebook__list">
                  {section.lines.map(line => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </section>
            ))}

            {activeEvent.notes?.length > 0 && (
              <div className="rulebook__notes">
                {activeEvent.notes.map(note => (
                  <p key={note}>{note}</p>
                ))}
              </div>
            )}
          </div>
        )}

        <footer className="rulebook__foot">
          <span>Transcribed from the signed rulebooks issued by the organisers. The organisers’ decision is final.</span>
        </footer>
      </section>
    </div>
  )
}
