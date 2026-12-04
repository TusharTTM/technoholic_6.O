import { useEffect, useRef, useState } from 'react'

const REGISTRATION_PORTAL_URL = `${import.meta.env.BASE_URL}registration-bot.html`

export default function ChatWidget({ open, onOpenChange, registrationRequest = 0 }) {
  const [startRequest, setStartRequest] = useState(0)
  const lastStartedRequest = useRef(0)

  useEffect(() => {
    if (registrationRequest > lastStartedRequest.current) {
      lastStartedRequest.current = registrationRequest
      setStartRequest(registrationRequest)
    }
  }, [registrationRequest])

  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = event => {
      if (event.key === 'Escape') onOpenChange(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onOpenChange])

  const frameUrl = startRequest
    ? `${REGISTRATION_PORTAL_URL}?start=1&request=${startRequest}`
    : REGISTRATION_PORTAL_URL

  function closeChat() {
    onOpenChange(false)
    setStartRequest(0)
  }

  return (
    <div className="chat-widget">
      {open && (
        <div className="chat-widget__overlay">
          <section
            className="chat-portal"
            role="dialog"
            aria-modal="true"
            aria-label="Technoholic registration portal"
          >
            <header className="chat-portal__header">
              <span className="chat-portal__mark" aria-hidden="true">T</span>
              <div className="chat-portal__heading">
                <h2>Technoholic 6.O</h2>
                <p>Registration desk</p>
              </div>
              <button className="chat-portal__close" type="button" onClick={closeChat} aria-label="Close registration portal">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </header>
            <iframe
              key={frameUrl}
              className="chat-portal__frame"
              src={frameUrl}
              title="Technoholic registration chatbot and admin dashboard"
              loading="eager"
              referrerPolicy="no-referrer"
            />
          </section>
        </div>
      )}

      {!open && (
        <button
          className="chat-launcher"
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open Technoholic chat"
          aria-expanded={open}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.2-3A7.5 7.5 0 1 1 20 11.5Z" />
            <path d="M8.5 11.5h7M8.5 14.5h4" />
          </svg>
          <span>Chat with us</span>
        </button>
      )}
    </div>
  )
}
