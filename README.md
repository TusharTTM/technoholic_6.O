# Technoholic 6.0

A green-tech festival landing page built with **React + Vite**.

The whole page is framed like the reference poster: dark-green chamfered bands at the
top and bottom, a leafy hedge hugging all four edges, a teal eco-skyline with spinning
wind turbines, rolling hills and a luminous green field in the middle.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview  # serve the built bundle
```

## Notes on the artwork

Every piece of the poster is generated at runtime — there are no image assets:

| Element | Where it lives |
| --- | --- |
| Leafy shrubs & corner clusters | `src/components/Foliage.jsx` (`LeafBush`, deterministic via `src/lib/random.js`) |
| Chamfered dark bands & layering | `src/components/PosterFrame.jsx` + `.band` rules in `src/index.css` |
| Skyline, turbines, hills, tree line | `src/components/Landscape.jsx` (SVG generators) |
| Gradient sky, clouds, glowing field | `src/index.css` |

Generation is seeded, so the layout is identical on every render and reload.

## Content

`src/App.jsx` holds the copy: hero, four build tracks, a three-day schedule, speakers and
the registration form. Edit the `pillars`, `schedule` and `speakers` arrays to swap content.

Motion (drifting leaves, clouds, rotors) is disabled automatically under
`prefers-reduced-motion`.
