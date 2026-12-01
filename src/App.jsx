import header from './assets/header.jpg'
import poster from './assets/poster.jpg'

/**
 * College banner inside the poster's top sky strip.
 *
 * The strip runs from the top of the poster down to the dark green band
 * (~7.7% of the poster's height). The banner is absolutely positioned inside
 * that strip so it sits on the pale sky, never overlapping the band, and
 * scales with the poster at every screen width.
 */
export default function App() {
  return (
    <main className="page">
      <div className="page__poster-wrap">
        <img
          className="page__poster"
          src={poster}
          alt="Green-tech landscape poster: a leafy frame around a teal eco-city, wind turbines and a glowing green field, between two dark green bands"
        />

        {/* placed within the sky strip above the top band */}
        <div className="page__banner">
          <img
            className="page__banner-img"
            src={header}
            alt="Adarsh Vikas Mandal — Karmaveer Bhaurao Patil College, Arts & Commerce, Thane. Affiliated to University of Mumbai."
          />
        </div>
      </div>
    </main>
  )
}
