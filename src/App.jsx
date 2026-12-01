import header from './assets/header.jpg'
import poster from './assets/poster.jpg'

/**
 * College banner set into the poster's top sky strip.
 *
 * The strip is the pale band above the dark green bar — the top 8.59% of the
 * poster (measured from the artwork: the band starts at y=132 of 1536).
 * The banner spans the full width of that strip, so it reads as part of the
 * poster rather than as a separate header.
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

        <img
          className="page__banner"
          src={header}
          alt="Adarsh Vikas Mandal — Karmaveer Bhaurao Patil College, Arts & Commerce, Thane. Affiliated to University of Mumbai."
        />
      </div>
    </main>
  )
}
