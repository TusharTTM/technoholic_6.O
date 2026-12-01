import { useState } from 'react'
import PosterFrame from './components/PosterFrame.jsx'

const ICONS = {
  leaf: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 4 13V9a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1a9 9 0 0 1-9 9Z" />
      <path d="M4 20 20 4" />
    </svg>
  ),
  bolt: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" />
    </svg>
  ),
  code: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="m8 6-6 6 6 6M16 6l6 6-6 6" />
    </svg>
  ),
  globe: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z" />
    </svg>
  ),
}

const pillars = [
  {
    icon: ICONS.leaf,
    title: 'Sustainable Systems',
    copy: 'Design compute, hardware and cities that give back more than they take — measured, not marketed.',
    meta: 'Tracks 01–04',
  },
  {
    icon: ICONS.bolt,
    title: 'Clean Energy Tech',
    copy: 'From micro-grids to perovskite cells: build storage, harvesting and distribution that actually ships.',
    meta: 'Tracks 05–08',
  },
  {
    icon: ICONS.code,
    title: 'Open Source Planet',
    copy: 'Ship tooling the whole climate movement can fork. Licenses, datasets and SDKs included.',
    meta: 'Tracks 09–12',
  },
  {
    icon: ICONS.globe,
    title: 'Circular Economy',
    copy: 'Material passports, repair loops and reverse logistics for products that refuse to become waste.',
    meta: 'Tracks 13–16',
  },
]

const schedule = [
  { day: '01', title: 'Kickoff & Keynotes', copy: 'Opening ceremony, challenge reveal, and the state of green tech.', tag: 'Dec 12 · 09:00' },
  { day: '02', title: 'Build Day', copy: '36 hours of building with mentors on the floor and hardware in the lab.', tag: 'Dec 13 · All day' },
  { day: '03', title: 'Demos & Awards', copy: 'Live demos to the jury, climate investors and the community.', tag: 'Dec 14 · 16:00' },
]

const speakers = [
  { name: 'Aarav Menon', role: 'Grid Architect' },
  { name: 'Ishita Rao', role: 'Materials Lead' },
  { name: 'Kabir Shah', role: 'Climate VC' },
  { name: 'Nadia Fernandes', role: 'Open Source' },
]

const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

export default function App() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setStatus('error')
      return
    }
    setStatus('ok')
    setEmail('')
  }

  return (
    <PosterFrame topBand="Technoholic 6.0 · Green Tech Festival" bottomBand="Build a cooler planet · Mumbai · December 2026">
      {/* ---------------- hero ---------------- */}
      <header className="hero" id="top">
        <span className="hero__badge">
          <span className="hero__badge-dot" />
          Registrations open
        </span>

        <h1 className="hero__title">
          <em>Technoholic</em>
          <span className="hero__six">6.0</span>
        </h1>

        <p className="hero__lede">
          Three days where builders, designers and dreamers prototype a cleaner,
          smarter planet — in the middle of a field, under a very bright sky.
        </p>

        <div className="hero__cta">
          <a className="btn btn--primary" href="#register">
            Claim your pass
            <ArrowIcon />
          </a>
          <a className="btn btn--ghost" href="#schedule">
            See the schedule
          </a>
        </div>

        <div className="hero__stats">
          <div className="stat">
            <div className="stat__value">2,400+</div>
            <div className="stat__label">Builders</div>
          </div>
          <div className="stat">
            <div className="stat__value">36h</div>
            <div className="stat__label">Sprint</div>
          </div>
          <div className="stat">
            <div className="stat__value">18</div>
            <div className="stat__label">Tracks</div>
          </div>
        </div>
      </header>

      {/* ---------------- pillars ---------------- */}
      <section className="section" id="tracks" aria-labelledby="tracks-title">
        <span className="section__eyebrow">What we build</span>
        <h2 className="section__title" id="tracks-title">
          Four tracks, one planet-sized brief
        </h2>
        <p className="section__lede">
          Every track ships something real by Sunday — a prototype, a dataset, or an
          open standard. No slide decks.
        </p>

        <div className="pillars">
          {pillars.map((pillar) => (
            <article className="pillar" key={pillar.title}>
              <div className="pillar__icon">{pillar.icon}</div>
              <h3 className="pillar__title">{pillar.title}</h3>
              <p className="pillar__copy">{pillar.copy}</p>
              <div className="pillar__meta">{pillar.meta}</div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------------- schedule ---------------- */}
      <section className="section" id="schedule" aria-labelledby="schedule-title">
        <span className="section__eyebrow">The weekend</span>
        <h2 className="section__title" id="schedule-title">
          Three days in the field
        </h2>

        <div className="schedule">
          {schedule.map((item) => (
            <article className="day" key={item.day}>
              <div className="day__num">{item.day}</div>
              <div className="day__body">
                <h4>{item.title}</h4>
                <p>{item.copy}</p>
              </div>
              <span className="day__tag">{item.tag}</span>
            </article>
          ))}
        </div>
      </section>

      {/* ---------------- speakers ---------------- */}
      <section className="section section--center" id="speakers" aria-labelledby="speakers-title">
        <span className="section__eyebrow">On stage</span>
        <h2 className="section__title" id="speakers-title">
          People worth the walk uphill
        </h2>

        <div className="speakers">
          {speakers.map((person) => (
            <article className="speaker" key={person.name}>
              <div className="speaker__avatar" aria-hidden="true">
                {person.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')}
              </div>
              <div className="speaker__name">{person.name}</div>
              <div className="speaker__role">{person.role}</div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------------- register ---------------- */}
      <section className="section" id="register" aria-labelledby="register-title">
        <span className="section__eyebrow">Register</span>
        <h2 className="section__title" id="register-title">
          Get on the list before the grass grows back
        </h2>

        <div className="cta-card">
          <div>
            <h3 className="cta-card__title">Passes are free for students.</h3>
            <p className="cta-card__copy">
              Drop your email and we&apos;ll send the invitation, the build guide and the
              travel notes for the site.
            </p>
          </div>

          <div>
            <form className="cta-card__form" onSubmit={handleSubmit} noValidate>
              <label className="sr-only" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@buildwith.us"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (status) setStatus('')
                }}
                autoComplete="email"
              />
              <button className="btn btn--primary" type="submit">
                Join
                <ArrowIcon />
              </button>
            </form>
            <p className="form-note" role="status">
              {status === 'ok' && <span className="form-note--ok">You&apos;re in — check your inbox soon.</span>}
              {status === 'error' && 'Please enter a valid email address.'}
            </p>
          </div>
        </div>
      </section>

      <footer className="poster-foot">
        <span>© {new Date().getFullYear()} Technoholic 6.0 — a green-tech gathering.</span>
        <nav className="poster-foot__links" aria-label="Footer">
          <a href="#tracks">Tracks</a>
          <a href="#schedule">Schedule</a>
          <a href="#speakers">Speakers</a>
          <a href="#register">Register</a>
        </nav>
      </footer>
    </PosterFrame>
  )
}
