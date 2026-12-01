import header from './assets/header.jpg'
import poster from './assets/poster.jpg'

/**
 * College banner at the top, then the poster beneath it.
 *
 * Both images run the full width of the column at their natural aspect ratio
 * and the page scrolls, so nothing is cropped, squashed or letterboxed.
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
