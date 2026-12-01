import { useEffect, useRef, useState } from 'react'

import header from './assets/header.jpg'
import logo from './assets/logo.png'
import poster from './assets/poster.jpg'

/*
 * One poster, four snap points.
 *
 * The page is a single sheet: the artwork sits at the top of the document and
 * the poster's own rows divide it into the four bands the artwork already has —
 * title band, events, about, sponsors. CSS scroll-snap anchors land on those
 * rows, so a scroll gesture still arrives on a whole section, but the poster is
 * never cut into floating rectangles and nothing is ever cropped or scaled past
 * its own size.
 *
 *   band   poster rows    what it holds
 *   home      0 ..  596   banner, nav band, Technoholic, countdown
 *   events  596 ..  888   EVENTS and the four event cards
 *   about   888 .. 1121   ABOUT and the video
 *   sponsors 1121 .. 1536 SPONSORS, social handles, footer
 */
const BANDS = [
  { id: 'home', start: 0, end: 596, label: 'Home' },
  { id: 'events', start: 596, end: 888, label: 'Events' },
  { id: 'about', start: 888, end: 1121, label: 'About' },
  { id: 'sponsors', start: 1121, end: 1536, label: 'Sponsors' },
]

const POSTER_H = 1536

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#events', label: 'Events' },
  { href: '#about', label: 'About' },
]

export default function App() {
  const navSentinel = useRef(null)
  const [pinned, setPinned] = useState(false)
  const [active, setActive] = useState('home')

  /*
   * The nav is seated in the poster's dark green band (rows 132..196 of 1536).
   * A 1px marker sits on that band's top edge; once it has scrolled above the
   * viewport the nav pins itself to the top of the screen instead of scrolling
   * away with the artwork.
   */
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

  /* Which band owns the middle of the screen, for the nav highlight. */
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    try {
      const observer = new IntersectionObserver(
        entries => {
          for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id)
        },
        { threshold: 0.5 },
      )
      for (const { id } of BANDS) {
        const el = document.getElementById(id)
        if (el) observer.observe(el)
      }
      return () => observer.disconnect()
    } catch {
      return undefined
    }
  }, [])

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

      <a className="nav__cta" href="#home">
        Register Now <span aria-hidden="true">→</span>
      </a>
    </nav>
  )

  return (
    <main className="page" id="top">
      <div className="sheet">
        <div className="sheet__art">
          <img
            className="sheet__poster"
            src={poster}
            alt="Technoholic 6.0 poster: a robot and a globe ringed with the UN Sustainable Development Goals, on a green field beneath the Karmaveer Bhaurao Patil College banner"
            width="1024"
            height="1536"
            fetchpriority="high"
            decoding="async"
          />

          <img
            className="sheet__banner-ink"
            src={header}
            alt="Adarsh Vikas Mandal — Karmaveer Bhaurao Patil College, Arts & Commerce, Thane. Affiliated to University of Mumbai."
            width="1184"
            height="263"
            decoding="async"
          />

          {/*
            Snap bands sit over the artwork's own rows. They are empty anchors:
            they carry no layout, only a scroll position.
          */}
          {BANDS.map(({ id, start, end }) => (
            <span
              key={id}
              id={id}
              className="band"
              style={{
                top: `${(start / POSTER_H) * 100}%`,
                height: `${((end - start) / POSTER_H) * 100}%`,
              }}
              aria-hidden="true"
            />
          ))}

          <span className="nav__sentinel" ref={navSentinel} aria-hidden="true" />
          {nav}
        </div>
      </div>
    </main>
  )
}
