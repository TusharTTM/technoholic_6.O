import { useEffect, useRef, useState } from 'react'

import header from './assets/header.jpg'
import logo from './assets/logo.png'
import poster from './assets/poster.jpg'
import robot from './assets/robot.png'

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
              <a className="nav__link" href="#top">
                Events
              </a>
            </li>
            <li>
              <a className="nav__link" href="#top">
                About
              </a>
            </li>
          </ul>

          <a className="nav__cta" href="#top">
            Register Now <span aria-hidden="true">→</span>
          </a>
        </nav>
      </div>
    </main>
  )
}
