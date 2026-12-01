import header from './assets/header.jpg'
import poster from './assets/poster.jpg'

/**
 * College banner blended into the poster's top sky strip.
 *
 * The banner is NOT recoloured. It is composited with `darken`, which was
 * measured against the artwork as the best of the blend modes: the banner's
 * white (77% of its pixels) becomes exactly the sky behind it, so only the
 * crest and lettering remain, while the ink keeps its own colour to within a
 * rounding error. See the notes on `.page__banner-ink` in the stylesheet.
 */
export default function App() {
  return (
    <main className="page">
      {/*
        `isolation: isolate` on the wrap is essential. It makes the wrap a
        blending group so the banner's blend mode composites against the poster
        artwork. Without it the banner's own z-index would create a separate
        stacking context and the blend would apply to the banner alone.
      */}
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
      </div>
    </main>
  )
}
