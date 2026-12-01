import poster from './assets/poster.jpg'

/**
 * The poster is a tall 2:3 image. It runs the full width of the screen and the
 * page scrolls vertically, so the whole artwork is reachable — nothing is
 * cropped, squashed, or hidden behind bars.
 */
export default function App() {
  return (
    <main className="page">
      <img
        className="page__poster"
        src={poster}
        alt="Green-tech landscape poster: a leafy frame around a teal eco-city, wind turbines and a glowing green field, between two dark green bands"
      />
    </main>
  )
}
