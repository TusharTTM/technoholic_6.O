import { useEffect, useRef, useState } from 'react'

import header from './assets/header.jpg'
import logo from './assets/logo.png'
import s1 from './assets/bg-home.jpg'
import s2 from './assets/bg-events.jpg'
import s3 from './assets/bg-about.jpg'
import s4 from './assets/bg-sponsors.jpg'

/*
 * The poster is delivered as four slices, cut on rows where the artwork has no
 * content at all, so no glyph, glow or card is ever split:
 *
 *   slice        poster rows   contains
 *   section-1      0 ..  595   banner + nav band + Technoholic + countdown
 *   section-2    596 ..  887   EVENTS heading + the four event cards
 *   section-3    888 .. 1120   ABOUT + the video
 *   section-4   1121 .. 1535   SPONSORS + social handles + footer
 *
 * Each slice is centred on a 1024x2560 canvas with its own edge colours
 * extended above and below, so the artwork fills the whole window without
 * cropping the slice or repeating its shapes. One screen per section, and the
 * page snaps between them.
 */
const SECTIONS = [
  {
    id: 'home',
    src: s1,
    width: 1024,
    height: 2560,
    alt: 'Technoholic 6.0 title with the Karmaveer Bhaurao Patil College banner, the site navigation and the countdown to the event',
  },
  {
    id: 'events',
    src: s2,
    width: 1024,
    height: 2560,
    alt: 'Events: Vibe Coding, Poster, Reel Making and Project Expo, each with a details link',
  },
  {
    id: 'about',
    src: s3,
    width: 1024,
    height: 2560,
    alt: 'About Technoholic and a video player for the previous edition',
  },
  {
    id: 'sponsors',
    src: s4,
    width: 1024,
    height: 2560,
    alt: 'Sponsor placeholders, the Instagram, LinkedIn and YouTube handles, and the college footer',
  },
]

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#events', label: 'Events' },
  { href: '#about', label: 'About' },
]

/**
 * One screen per section, snapped. The banner, nav, event name and countdown
 * share the first screen; a scroll gesture lands on the next whole section.
 */
export default function App() {
  const navSentinel = useRef(null)
  const [pinned, setPinned] = useState(false)
  const [active, setActive] = useState('home')

  /*
   * The nav is seated in the first section's green band. A 1px marker sits on
   * the band's top edge; once that edge scrolls above the viewport the nav pins
   * itself to the top of the screen instead of scrolling away with the artwork.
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

  /*
   * Which section owns the screen, for the nav highlight.
   *
   * `threshold: 0.25` rather than 0.5 because the first section is taller than
   * the viewport: at 50% it never counted as intersecting on load, so nothing
   * was ever marked current and Home had no selected state.
   */
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    try {
      const observer = new IntersectionObserver(
        entries => {
          for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id)
        },
        { threshold: 0.25 },
      )
      for (const { id } of SECTIONS) {
        const el = document.getElementById(id)
        if (el) observer.observe(el)
      }
      return () => observer.disconnect()
    } catch {
      return undefined
    }
  }, [])

  /*
   * The nav lives INSIDE the first section so `position: absolute` resolves
   * against that section rather than against the whole document.
   */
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
        Register Now
        <svg className="nav__cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </a>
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
              <img
                className="screen__banner-ink"
                src={header}
                alt="Adarsh Vikas Mandal — Karmaveer Bhaurao Patil College, Arts & Commerce, Thane. Affiliated to University of Mumbai."
                width="1184"
                height="263"
                decoding="async"
              />
            )}

            {id === 'home' && (
              <>
                <span className="nav__sentinel" ref={navSentinel} aria-hidden="true" />
                {nav}
              </>
            )}
          </div>
        </section>
      ))}
    </main>
  )
}
