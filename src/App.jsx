import { useEffect, useRef, useState } from 'react'

import header from './assets/header.jpg'
import logo from './assets/logo.png'
import sdgRing from './assets/sdg-ring.png'
import s1 from './assets/section-1.jpg'
import s2 from './assets/section-2.jpg'
import s3 from './assets/section-3.jpg'
import s4 from './assets/section-4.jpg'
import stage from './assets/stage.jpg'
import ChatWidget from './components/ChatWidget.jsx'
import Rulebook from './components/Rulebook.jsx'

const SECTIONS = [
  {
    id: 'home',
    src: s1,
    width: 1024,
    height: 596,
    alt: 'Green-tech campus festival landscape with the robot mascot, SDG globe, city skyline and wind turbines',
  },
  {
    id: 'events',
    src: s2,
    width: 1024,
    height: 346,
    alt: 'Sunlit green meadow framed by campus foliage',
  },
  {
    id: 'about',
    src: s3,
    width: 1024,
    height: 327,
    alt: 'Botanical green field with soft daylight',
  },
  {
    id: 'sponsors',
    src: s4,
    width: 1024,
    height: 353,
    alt: 'Eco-city valley with wind turbines and rolling green hills',
  },
]

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#events', label: 'Events' },
  { href: '#about', label: 'About' },
  { href: '#sponsors', label: 'Sponsors' },
]

const EVENTS = [
  {
    id: 'devibes-ai',
    title: 'Devibes AI',
    ruleId: 'devibes-ai',
    tagline: 'Individual · 1 hour · Google Gemini',
    description: 'Official details will be announced by the organisers.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m16 18 6-6-6-6" />
        <path d="m8 6-6 6 6 6" />
        <path d="m14.5 4-5 16" />
      </svg>
    ),
  },
  {
    id: 'prompt4planet',
    title: 'Prompt4Planet',
    ruleId: 'prompt4planet',
    tagline: 'AI image · 3:4 portrait',
    description: 'Official details will be announced by the organisers.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
    ),
  },
  {
    id: 'ecohype',
    title: 'EcoHype',
    ruleId: 'ecohype',
    tagline: 'Reel making · 30–50 sec',
    description: 'Official details will be announced by the organisers.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z" />
        <path d="m6.2 5.3 3.1 3.9" />
        <path d="m12.4 3.4 3.1 4" />
        <path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      </svg>
    ),
  },
  {
    id: 'project-expo',
    title: 'Project Expo',
    ruleId: '',
    tagline: 'Build · Showcase · Innovate',
    description: 'Official details will be announced by the organisers.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    ),
  },
]

const SPONSOR_SLOTS = [
  { id: '01', role: 'Title partner', note: 'Sponsorship open' },
  { id: '02', role: 'Associate partner', note: 'Sponsorship open' },
  { id: '03', role: 'Technology partner', note: 'Sponsorship open' },
  { id: '04', role: 'Campus partner', note: 'Sponsorship open' },
]

const SOCIAL_LINKS = [
  {
    label: 'Instagram',
    href: '#sponsors',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: '#sponsors',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    label: 'YouTube',
    href: '#sponsors',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
        <path d="m10 15 5-3-5-3z" />
      </svg>
    ),
  },
]

const ArrowIcon = () => (
  <svg className="icon-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
)

function formatEventValue(value, kind) {
  // Apps Script returns Sheets dates as ISO timestamps; leave other text as entered.
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const options = kind === 'date'
    ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }
    : { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }
  return new Intl.DateTimeFormat('en-IN', options).format(date)
}

export default function App() {
  const navSentinel = useRef(null)
  const [pinned, setPinned] = useState(false)
  const [active, setActive] = useState('home')
  const [officialEvents, setOfficialEvents] = useState([])
  const [chatOpen, setChatOpen] = useState(false)
  const [registrationRequest, setRegistrationRequest] = useState(0)
  const [rulebookOpen, setRulebookOpen] = useState(false)
  const [rulebookEvent, setRulebookEvent] = useState('devibes-ai')

  useEffect(() => {
    const url = window.TECHNOHOLIC_SHEETS_CONFIG?.WEB_APP_URL
    if (!url) return undefined
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Event information unavailable')
        return response.json()
      })
      .then(result => {
        if (result.ok && Array.isArray(result.events)) setOfficialEvents(result.events)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const sentinel = navSentinel.current
    if (!sentinel || typeof IntersectionObserver === 'undefined') return

    try {
      const observer = new IntersectionObserver(
        ([entry]) => setPinned(!entry.isIntersecting && entry.boundingClientRect.top < 0),
        { threshold: 0 },
      )
      observer.observe(sentinel)
      return () => observer.disconnect()
    } catch {
      return undefined
    }
  }, [])

  useEffect(() => {
    const updateActive = () => {
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 8
      if (atBottom) {
        setActive(SECTIONS[SECTIONS.length - 1].id)
        return
      }
      let current = SECTIONS[0].id
      for (const { id } of SECTIONS) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 140) {
          current = id
        }
      }
      setActive(current)
    }
    updateActive()
    window.addEventListener('scroll', updateActive, { passive: true })
    window.addEventListener('resize', updateActive, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateActive)
      window.removeEventListener('resize', updateActive)
    }
  }, [])

  const startRegistration = () => {
    setChatOpen(true)
    setRegistrationRequest(request => request + 1)
  }

  const openRulebook = (eventId) => {
    if (eventId) setRulebookEvent(eventId)
    setRulebookOpen(true)
  }

  const nav = (
    <nav className={pinned ? 'nav nav--pinned' : 'nav'} aria-label="Main">
      <a className="nav__brand" href="#home">
        <img className="nav__logo" src={logo} alt="" aria-hidden="true" width="420" height="360" />
        <span className="nav__title">
          Technoholic <em>6.0</em>
        </span>
      </a>

      <span className="nav__divider" aria-hidden="true" />

      <ul className="nav__links">
        {NAV_LINKS.map(({ href, label }) => (
          <li key={href}>
            <a
              className={active === href.slice(1) ? 'nav__link nav__link--active' : 'nav__link'}
              href={href}
              aria-current={active === href.slice(1) ? 'true' : undefined}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>

      <button className="nav__cta nav__cta--ghost" type="button" onClick={() => openRulebook()}>
        Rulebooks
      </button>
      <button className="nav__cta" type="button" onClick={startRegistration}>
        Register now
        <ArrowIcon />
      </button>
    </nav>
  )

  return (
    <main className="page" id="top">
      {SECTIONS.map(({ id, src, width, height, alt }) => (
        <section className={`screen screen--${id}`} id={id} key={id}>
          <div className="screen__art">
            <img
              className="screen__img"
              src={src}
              alt={alt}
              width={width}
              height={height}
              loading={id === 'home' ? 'eager' : 'lazy'}
              fetchpriority={id === 'home' ? 'high' : 'auto'}
              decoding="async"
            />

            {id === 'home' && (
              <>
                <img
                  className="screen__banner-ink"
                  src={header}
                  alt="Adarsh Vikas Mandal — Karmaveer Bhaurao Patil College, Arts & Commerce, Thane. Affiliated to University of Mumbai."
                  width="1184"
                  height="263"
                  decoding="async"
                />
                <span className="nav__sentinel" ref={navSentinel} aria-hidden="true" />
                {nav}

                <div className="hero">
                  <div className="hero__copy">
                    <p className="hero__eyebrow">
                      <span className="hero__rule" aria-hidden="true" />
                      <span>Presents</span>
                      <span className="hero__rule" aria-hidden="true" />
                    </p>
                    <h1 className="hero__title">Technoholic 6.0</h1>
                    <p className="hero__subtitle">Where knowledge meets innovation</p>
                    <p className="hero__meta">Powered by SDGs — innovating for a better tomorrow</p>
                  </div>

                  <div className="hero-notice">
                    <span className="hero-notice__label">Student registration</span>
                    <strong>Four events. One registration chat.</strong>
                    <span>Check the events below for official details and availability.</span>
                    <button type="button" onClick={startRegistration}>Open registration chat <ArrowIcon /></button>
                  </div>
                </div>
              </>
            )}

            {id === 'events' && (
              <div className="section-shell">
                <header className="section-head">
                  <span className="section-head__rule" aria-hidden="true" />
                  <h2 className="section-head__title">Events</h2>
                  <span className="section-head__rule" aria-hidden="true" />
                </header>

                <div className="events-grid">
                  {EVENTS.map(({ id: eventId, title, ruleId, tagline, description, icon }) => {
                    const info = officialEvents.find(event => event.name === title)
                    return (
                      <article className="event-card" key={eventId}>
                        <div className="event-card__icon">{icon}</div>
                        <h3 className="event-card__title">{title}</h3>
                        <p className="event-card__tagline">{tagline}</p>
                        <p className="event-card__desc">{info?.description || description}</p>
                        {eventId === 'project-expo' && (
                          <p className="event-card__team">Team Head registers the whole team · Maximum 4 members, including the Team Head.</p>
                        )}
                        {info && (info.date || info.time || info.venue || info.status) && (
                          <div className="event-card__details">
                            {info.date && <span>Date: {formatEventValue(info.date, 'date')}</span>}
                            {info.time && <span>Time: {formatEventValue(info.time, 'time')}</span>}
                            {info.venue && <span>Venue: {info.venue}</span>}
                            {info.status && <span>Registration: {info.status}</span>}
                          </div>
                        )}
                        <div className="event-card__actions">
                          {ruleId && (
                            <button className="event-card__btn event-card__btn--rules" type="button" onClick={() => openRulebook(ruleId)}>
                              Rules
                            </button>
                          )}
                          <button className="event-card__btn" type="button" onClick={startRegistration}>
                            Open chat <ArrowIcon />
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            )}

            {id === 'about' && (
              <div className="section-shell">
                <div className="about-split">
                  <div className="about-copy">
                    <h2 className="about-copy__title">About Technoholic</h2>
                    <p className="about-copy__body">
                      Technoholic is more than just an event — it is a celebration of creativity,
                      technology and talent. Join us for an exciting lineup of competitions,
                      and Project Expo. Explore the four events and use the registration chat
                      to register, check, update or cancel your entry. Project Expo teams are
                      registered by their Team Head, with up to four members in total.
                    </p>
                    <div className="about-copy__actions">
                      <button className="about-copy__btn" type="button" onClick={() => openRulebook()}>
                        Read the rulebooks
                        <ArrowIcon />
                      </button>
                      <a className="about-copy__btn about-copy__btn--ghost" href="#sponsors">
                        Know more
                        <ArrowIcon />
                      </a>
                    </div>
                  </div>

                  <a className="video-card" href="#home" aria-label="Watch previous edition of Technoholic">
                    <div className="video-card__frame">
                      <img
                        className="video-card__img"
                        src={stage}
                        alt="Technoholic stage from the previous edition with audience and speakers"
                        width="460"
                        height="190"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="video-card__bar">
                        <span className="video-card__play" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="6 3 20 12 6 21 6 3" fill="currentColor" />
                          </svg>
                        </span>
                        <span className="video-card__caption">Watch previous edition</span>
                      </div>
                    </div>
                  </a>
                </div>
              </div>
            )}

            {id === 'sponsors' && (
              <>
                <div className="sponsors-stage">
                  <div className="sponsors-block">
                    <header className="section-head section-head--dark">
                      <span className="section-head__rule" aria-hidden="true" />
                      <h2 className="section-head__title">Sponsors</h2>
                      <span className="section-head__rule" aria-hidden="true" />
                    </header>

                    <div className="sponsors-grid">
                      {SPONSOR_SLOTS.map(({ id: slotId, role, note }) => (
                        <div className="sponsor-card" key={slotId}>
                          <span className="sponsor-card__icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </span>
                          <div className="sponsor-card__text">
                            <span className="sponsor-card__role">{role}</span>
                            <span className="sponsor-card__note">{note}</span>
                          </div>
                          <span className="sponsor-card__num">{slotId}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="socials-block">
                    <header className="section-head section-head--dark">
                      <span className="section-head__rule" aria-hidden="true" />
                      <h3 className="section-head__subtitle">Social media handles</h3>
                      <span className="section-head__rule" aria-hidden="true" />
                    </header>

                    <div className="socials-row">
                      {SOCIAL_LINKS.map(({ label, href, icon }) => (
                        <a className="social-pill" href={href} key={label}>
                          <span className="social-pill__icon">{icon}</span>
                          <span className="social-pill__label">{label}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <footer className="footer-band">
                  <div className="footer-band__sdg">
                    <img className="footer-band__wheel" src={sdgRing} alt="" aria-hidden="true" width="592" height="592" />
                    <span className="footer-band__sdg-text">17 SDGs</span>
                  </div>

                  <p className="footer-band__center">
                    <span>Karmaveer Bhaurao Patil College</span>
                    <span className="footer-band__sep" aria-hidden="true" />
                    <span>Technoholic — Where knowledge meets innovation</span>
                  </p>

                  <p className="footer-band__right">
                    <span>Together for a better tomorrow</span>
                    <svg className="footer-band__leaf" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                    </svg>
                  </p>
                </footer>
              </>
            )}
          </div>
        </section>
      ))}
      <ChatWidget
        open={chatOpen}
        onOpenChange={setChatOpen}
        registrationRequest={registrationRequest}
      />
      <Rulebook
        open={rulebookOpen}
        onOpenChange={setRulebookOpen}
        initialEvent={rulebookEvent}
      />
    </main>
  )
}

