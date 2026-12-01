import { useEffect, useRef, useState } from 'react'

import globe from './assets/globe.png'
import header from './assets/header.jpg'
import logo from './assets/logo.png'
import poster from './assets/poster.jpg'
import robot from './assets/robot.png'
import sdgRing from './assets/sdg-ring.png'

const events = [
  {
    title: 'Robotics Arena',
    tag: 'Hardware',
    blurb: 'Build, wire and drive a bot through an obstacle course against the clock.',
  },
  {
    title: 'Code Sprint',
    tag: 'Software',
    blurb: 'Three hours, five problems, one leaderboard. Any language you like.',
  },
  {
    title: 'Circuit Lab',
    tag: 'Electronics',
    blurb: 'Read a schematic, solder the board, and light it up before the buzzer.',
  },
  {
    title: 'AI/ML Challenge',
    tag: 'Data',
    blurb: 'Train a model on a hidden dataset and pitch your accuracy to the judges.',
  },
]

/**
 * College banner in the sky strip, poster below, and a nav bar seated in the
 * poster's dark green band. Once the band scrolls off the top of the screen the
 * nav pins itself there, so the links and the Register button never move out of
 * reach.
 *
 * Blending notes for the banner are on `.page__banner-ink` in the stylesheet.
 */
export default function App() {
  const navSentinel = useRef(null)
  const [pinned, setPinned] = useState(false)

  /*
   * The nav is seated in the poster's green band. A 1px sentinel sits at the
   * band's top edge; as soon as that edge scrolls above the viewport the nav
   * pins itself to the top of the screen instead of scrolling away, and drops
   * back into the band when you scroll up again.
   */
  useEffect(() => {
    const sentinel = navSentinel.current
    if (!sentinel || typeof IntersectionObserver === 'undefined') return

    /*
     * Wrapped because this effect runs on mount: if the observer threw, React
     * would tear down the whole tree and the page would go blank. Failing here
     * just leaves the nav resting in the band, which is the correct fallback.
     */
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

  return (
    <main className="page" id="top">
      <div className="page__poster-wrap">
        <img
          className="page__poster"
          src={poster}
          alt="Green-tech landscape poster: a leafy frame around a teal eco-city, wind turbines and a glowing green field, between two dark green bands"
          width="1024"
          height="1536"
          fetchpriority="high"
          decoding="async"
        />

        {/*
          The mascot is a separate layer rather than baked into the poster, so
          it stays sharp and can be nudged without re-encoding the artwork.
        */}
        <img
          className="page__robot"
          src={robot}
          alt=""
          aria-hidden="true"
          width="235"
          height="280"
          decoding="async"
        />

        <img
          className="page__banner-ink"
          src={header}
          alt="Adarsh Vikas Mandal — Karmaveer Bhaurao Patil College, Arts & Commerce, Thane. Affiliated to University of Mumbai."
          width="1184"
          height="263"
          decoding="async"
        />

        {/*
          Nav sits on the poster's dark green band (rows 132..196 of 1536, i.e.
          8.59% to 12.76% of the poster height), so it reads as part of the
          artwork rather than a separate chrome bar.
        */}
        <span className="nav__sentinel" ref={navSentinel} aria-hidden="true" />

        <nav className={pinned ? 'nav nav--pinned' : 'nav'} aria-label="Main">
          <a className="nav__brand" href="#top">
            <img className="nav__logo" src={logo} alt="" aria-hidden="true" width="420" height="360" />
            <span className="nav__title">
              TECHNOHOLIC <em>6.0</em>
            </span>
          </a>

          <span className="nav__divider" aria-hidden="true" />

          <ul className="nav__links">
            <li>
              <a className="nav__link nav__link--active" href="#top" aria-current="page">
                Home
              </a>
            </li>
            <li>
              <a className="nav__link" href="#events">
                Events
              </a>
            </li>
            <li>
              <a className="nav__link" href="#about">
                About
              </a>
            </li>
          </ul>

          <a className="nav__cta" href="#register">
            Register Now <span aria-hidden="true">→</span>
          </a>
        </nav>
      </div>

      {/*
        The poster fades into this section, so the page continues below the
        artwork instead of stopping at a hard edge.
      */}
      <section className="events" id="about">
        <div className="events__deck">
          <img className="events__globe" src={globe} alt="" aria-hidden="true" width="510" height="340" />
          <p className="events__eyebrow">
            <img className="events__ring" src={sdgRing} alt="" aria-hidden="true" width="592" height="592" />
            Technoholic 6.0
          </p>
          <h2 className="events__title">What happens at Technoholic</h2>
          <p className="events__lead">
            One day of builds, demos and late-stage debugging on the Karmaveer Bhaurao
            Patil College campus.
          </p>
        </div>

        <ul className="events__grid" id="events">
          {events.map((event) => (
            <li className="events__card" key={event.title}>
              <span className="events__tag">{event.tag}</span>
              <h3 className="events__name">{event.title}</h3>
              <p className="events__blurb">{event.blurb}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="join" id="register">
        <div className="join__inner">
          <img className="join__ring" src={sdgRing} alt="" aria-hidden="true" width="592" height="592" />
          <h2 className="join__title">Register now</h2>
          <p className="join__lead">Entries are open — pick your events when you sign up.</p>
          <a className="join__cta" href="#top">
            Register Now <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>
    </main>
  )
}
