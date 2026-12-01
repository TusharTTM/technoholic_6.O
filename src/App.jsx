import { useEffect, useRef, useState } from 'react'

import header from './assets/header.jpg'
import logo from './assets/logo.png'
import s1 from './assets/section-1.jpg'
import s2 from './assets/section-2.jpg'
import s3 from './assets/section-3.jpg'
import s4 from './assets/section-4.jpg'

/*
 * The poster is delivered as four slices, cut on rows where the artwork has no
 * content at all, so no glyph or glow is ever split:
 *
 *   slice          poster rows   contains
 *   section-1        0 ..  595   banner + nav band + Technoholic + countdown
 *   section-2      596 ..  887   EVENTS heading + the four event cards
 *   section-3      888 .. 1120   ABOUT + the video
 *   section-4     1121 .. 1535   SPONSORS + social handles + footer
 *
 * Each slice is tall enough for its own content, so the fan-out scales every
 * slice by the same factor and each section exactly fills the screen.
 */
const SECTIONS = [
  {
    id: 'home',
    src: s1,
    width: 1024,
    height: 596,
    alt: 'Technoholic 6.0 title with the Karmaveer Bhaurao Patil College banner, the site navigation and the countdown to the event',
  },
  {
    id: 'events',
    src: s2,
    width: 1024,
    height: 292,
    alt: 'Events: Vibe Coding, Poster, Reel Making and Project Expo, each with a details link',
  },
  {
    id: 'about',
    src: s3,
    width: 1024,
    height: 233,
    alt: 'About Technoholic and a video player for the previous edition',
  },
  {
    id: 'sponsors',
    src: s4,
    width: 1024,
    height: 415,
    alt: 'Sponsor placeholders, the Instagram, LinkedIn and YouTube handles, and the college footer',
  },
]

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#events', label: 'Events' },
  { href: '#about', label: 'About' },
]

/**
 * One screen per section. The banner, nav, event name and countdown share the
 * first screen; scrolling snaps to the next section so each arrives framed on
 * its own.
 *
 * The nav is part of the first slice, so it scrolls away with the artwork.
 * Once that slice has left the viewport the nav pins itself to the top of the
 * screen instead, so the links and the Register button never go out of reach.
 */
export default function App() {
  const navSentinel = useRef(null)
  const [pinned, setPinned] = useState(false)
  const [active, setActive] = useState('home')

  /*
   * The nav is seated in the first section's green band. A 1px sentinel sits at
   * the band's top edge; as soon as that edge scrolls above the viewport the
   * nav pins itself to the top of the screen, and drops back into the band when
   * you scroll up again.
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

  /*
   * Tracks which section owns the screen so the matching nav oval lights up.
   * The observer is fed from the same scroll snapping the browser does, so the
   * highlight always agrees with the section you are looking at.
   */
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    try {
      const observer = new IntersectionObserver(
        entries => {
          for (const entry of entries) {
            if (entry.isIntersecting) setActive(entry.target.id)
          }
        },
        { threshold: 0.5 },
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
   * The nav lives INSIDE the first section, not beside it.
   *
   * A `position: absolute` element is placed against its nearest positioned
   * ancestor. With the nav as a sibling of the sections that ancestor is the
   * bare <main>, so `top` was measured against the whole four-screen document
   * and the bar landed nowhere near the artwork's band. Inside `.screen` — which
   * is `position: relative` — it anchors to the first screen correctly.
   *
   * When it pins, `position: fixed` takes it out of that box anyway and `top`
   * resolves against the viewport, which is exactly what pinning needs.
   */
  const nav = (
    <nav className={pinned ? 'nav nav--pinned' : 'nav'} aria-label="Main">
      <a className="nav__brand" href="#home">
        <img className="nav__logo" src={logo} alt="" aria-hidden="true" width="420" height="360" />
        <span className="nav__title">
          TECHNOHOLIC <em>6.0</em>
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
      {SECTIONS.map(({ id, src, width, height, alt }) => (
        <section className={`screen screen--${id}`} id={id} key={id}>
          <div className="screen__stage">
            <img
              className="screen__art"
              src={src}
              alt={alt}
              width={width}
              height={height}
              loading={id === 'home' ? 'eager' : 'lazy'}
              fetchpriority={id === 'home' ? 'high' : 'auto'}
              decoding="async"
            />

            {/*
              The banner is part of the first slice, so it only needs its blend
              layer on the home screen. See .screen__banner-ink.
            */}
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
          </div>

          {id === 'home' && (
            <>
              <span className="nav__sentinel" ref={navSentinel} aria-hidden="true" />
              {nav}
            </>
          )}
        </section>
      ))}
    </main>
  )
}
