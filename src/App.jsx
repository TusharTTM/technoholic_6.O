import poster from './assets/poster.jpg'

/**
 * The image is a 2:3 portrait poster, so a wide screen can never show it
 * full-bleed without cropping the composition. Instead the exact image is
 * centred and shown in full, and the space either side is filled with a
 * blurred copy of the same image — so the screen is always covered, the
 * artwork is never cropped, and no black bars appear.
 */
export default function App() {
  return (
    <main className="page">
      <div
        className="page__backdrop"
        style={{ backgroundImage: `url(${poster})` }}
        aria-hidden="true"
      />
      <img
        className="page__poster"
        src={poster}
        alt="Green-tech landscape poster: a leafy frame around a teal eco-city, wind turbines and a glowing green field, between two dark green bands"
      />
    </main>
  )
}
