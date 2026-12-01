# Technoholic 6.0

The poster, as a web page — **just the artwork**, nothing else.

Built with **React + Vite**. Every layer is generated at runtime in SVG and CSS from a
fixed seed, so there are no image files and it stays razor-sharp at any screen size.

## What's in the frame

- Blank **dark-green chamfered bands** top and bottom, with a glowing lime rim
- A **leafy hedge** hugging all four edges, densest at the corners
- A **teal eco-city skyline** with spires, antennas and lit windows
- **Wind turbines** on both horizons, rotors turning
- **Rolling green hills**, a tree line, and a luminous field glowing in the middle
- A pale **cyan sky** with drifting clouds and a soft sun

The artwork is anchored to the viewport edges, so the composition holds its shape
from a phone in portrait to an ultrawide monitor. The page fills the screen and never
scrolls.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview  # serve the built bundle
```

## Where things live

| Layer | File |
| --- | --- |
| Page assembly & layer order | `src/components/PosterFrame.jsx` |
| Leaves, hedges, corner clumps | `src/components/Foliage.jsx` |
| Skyline, turbines, hills, tree line | `src/components/Landscape.jsx` |
| Seeded randomness | `src/lib/random.js` |
| All styling & gradients | `src/index.css` |

To change the look of the artwork, edit `src/index.css` — the `:root` block at the top
controls the band height (`--band-h`), hedge width (`--edge-w`) and horizon height
(`--art-h`). Rotor and cloud motion is disabled automatically under
`prefers-reduced-motion`.
