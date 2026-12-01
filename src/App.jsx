import header from './assets/header.jpg'
import logo from './assets/logo.png'
import poster from './assets/poster.jpg'

/**
 * College banner in the sky strip, poster below, and a nav bar seated in the
 * poster's dark green band.
 *
 * Blending notes for the banner are on `.page__banner-ink` in the stylesheet.
 */
export default function App() {
  return (
    <main className="page">
      <div className="page__poster-wrap">
        <img
          className="page__poster"
          src={poster}
          alt="Green-tech landscape poster: a leafy frame around a teal eco-city, wind turbines and a glowing green field, between two dark green bands"
          width="1024"
          height="1536"
          fetchPriority="high"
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
        <nav className="nav" aria-label="Main">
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
    </main>
  )
}
