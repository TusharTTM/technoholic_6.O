import header from './assets/header.jpg'
import poster from './assets/poster.jpg'

/**
 * College banner across the top, poster below it.
 *
 * The banner spans the full page width at its natural 4.5:1 aspect ratio, so
 * the college name is never cropped or squashed. The poster sits underneath
 * and the page scrolls, so the whole artwork stays reachable.
 */
export default function App() {
  return (
    <main className="page">
      <header className="page__header">
        <img
          className="page__header-img"
          src={header}
          alt="Adarsh Vikas Mandal — Karmaveer Bhaurao Patil College, Arts & Commerce, Thane. Affiliated to University of Mumbai."
        />
      </header>

      <img
        className="page__poster"
        src={poster}
        alt="Green-tech landscape poster: a leafy frame around a teal eco-city, wind turbines and a glowing green field, between two dark green bands"
      />
    </main>
  )
}
