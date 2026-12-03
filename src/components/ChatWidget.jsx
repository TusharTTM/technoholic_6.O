import { useCallback, useEffect, useRef, useState } from 'react'

const API_BASE = (
  import.meta.env.VITE_CHATBOT_API_URL ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '')
).replace(/\/+$/, '')

function createId() {
  return window.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.floor(Math.random() * 16)
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16)
  })
}

function getSessionId() {
  const key = 'technoholic-chat-session'
  try {
    const existing = window.sessionStorage.getItem(key)
    if (existing) return existing

    const id = createId()
    window.sessionStorage.setItem(key, id)
    return id
  } catch {
    return createId()
  }
}

const initialMessages = [
  {
    id: 'welcome',
    role: 'assistant',
    text: 'Hi! Welcome to Technoholic 6.0. Ask about the event or start your registration here.',
  },
]

export default function ChatWidget({ open, onOpenChange, registrationRequest }) {
  const [messages, setMessages] = useState(initialMessages)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef(null)
  const sessionId = useRef(null)
  if (!sessionId.current) sessionId.current = getSessionId()
  const handledRegistrationRequest = useRef(0)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, open])

  const sendMessage = useCallback(async (rawText) => {
    const text = rawText.trim()
    if (!text || sending || !API_BASE) return

    setSending(true)
    setMessages(current => [...current, { id: createId(), role: 'user', text }])
    setDraft('')

    try {
      const response = await fetch(`${API_BASE}/web-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId.current, text }),
      })
      if (!response.ok) throw new Error('The chat server returned an error.')

      const result = await response.json()
      if (typeof result.reply !== 'string') throw new Error('The chat server returned an invalid reply.')
      setMessages(current => [...current, { id: createId(), role: 'assistant', text: result.reply }])
    } catch {
      setMessages(current => [
        ...current,
        {
          id: createId(),
          role: 'assistant',
          text: 'I can’t reach the registration service right now. Please try again in a moment.',
        },
      ])
    } finally {
      setSending(false)
    }
  }, [sending])

  useEffect(() => {
    if (!registrationRequest || handledRegistrationRequest.current === registrationRequest) return
    handledRegistrationRequest.current = registrationRequest
    onOpenChange(true)

    if (API_BASE) {
      void sendMessage('REGISTER')
      return
    }

    setMessages(current => [
      ...current,
      {
        id: `connection-${registrationRequest}`,
        role: 'assistant',
        text: 'The registration chat is ready, but its online service has not been connected yet. Your details are not being sent.',
      },
    ])
  }, [registrationRequest, onOpenChange, sendMessage])

  function handleSubmit(event) {
    event.preventDefault()
    void sendMessage(draft)
  }

  return (
    <div className="chat-widget">
      {open && (
        <section className="chat-panel" aria-label="Technoholic registration chat">
          <header className="chat-panel__header">
            <span className="chat-panel__mark" aria-hidden="true">T</span>
            <div className="chat-panel__heading">
              <h2>Technoholic assistant</h2>
              <p>Event questions and registration</p>
            </div>
            <button
              className="chat-panel__close"
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close chat"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          {!API_BASE && (
            <p className="chat-panel__notice" role="status">
              Online chat is not connected yet. Messages will not be sent.
            </p>
          )}

          <div className="chat-panel__messages" aria-live="polite" aria-relevant="additions text">
            {messages.map(message => (
              <p className={`chat-message chat-message--${message.role}`} key={message.id}>
                {message.text}
              </p>
            ))}
            {sending && <p className="chat-message chat-message--assistant chat-message--typing">Thinking…</p>}
            <div ref={messagesEndRef} />
          </div>

          {API_BASE && (
            <div className="chat-panel__shortcuts">
              <button type="button" onClick={() => void sendMessage('REGISTER')} disabled={sending}>
                Register for an event
              </button>
              <button type="button" onClick={() => void sendMessage('What events are available?')} disabled={sending}>
                View event options
              </button>
            </div>
          )}

          <form className="chat-panel__composer" onSubmit={handleSubmit}>
            <input
              aria-label="Your message"
              autoComplete="off"
              value={draft}
              onChange={event => setDraft(event.target.value)}
              placeholder={API_BASE ? 'Ask a question or type a reply…' : 'Chat service not connected'}
              disabled={!API_BASE || sending}
            />
            <button type="submit" aria-label="Send message" disabled={!API_BASE || sending || !draft.trim()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12 20 4l-5.4 16-3.2-6.8L4 12Z" />
                <path d="m11.4 13.2 4.2-4.1" />
              </svg>
            </button>
          </form>
          <p className="chat-panel__footnote">Technoholic 6.0 · 19 December 2026</p>
        </section>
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

