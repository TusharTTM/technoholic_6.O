# unslop pass

This screen was reviewed and redesigned with
[unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0.

## Direction

- **Product.** Campus green-tech festival and competition portal for Karmaveer
  Bhaurao Patil College, Thane, for students entering its events.
- **Character.** precise, grounded, optimistic.
- **World.** Campus print and botanical field — crisp typography and quiet dark
  forest cards set over the festival's painted green-tech landscape.
- **Moments.** The first-screen festival scene (college banner, nav band, robot
  mascot and SDG globe) and the previous-edition stage preview in About.
- **Signature.** The navigation seated directly inside the first section's
  chamfered green band with a `1px` hairline rule, pinning to a warm paper bar
  as you scroll continuously through the four seamless sections (`#home`,
  `#events`, `#about`, `#sponsors`), mirrored by the full-width footer band at
  the bottom of `#sponsors`.

## What the nine passes changed across all four sections

1. **Spacing** — Every section sits on a `4px` spacing grid (`4, 8, 12, 16, 20,
   24, 28, 32, 40`). The navigation bar uses one `8px` gap in both resting and
   pinned states; all four event cards share one height, `24px` padding and
   `20px` gap; countdown cells share `16px 20px` padding separated by `1px`
   vertical hairlines; sponsor cards share `16px 20px` padding and `16px` gap.
2. **Color** — Two coordinated neutral ramps: a warm paper ramp (`#f4f2ec`,
   `#eae7de`, ink `#172316`, secondary `#3d4b3c`, hairline `rgba(23, 35, 22,
   0.1)`) for the pinned bar and sky copy, and a quiet dark forest ramp
   (`rgba(13, 34, 15, 0.86)`, raised `rgba(21, 50, 23, 0.92)`, hairline
   `rgba(255, 255, 255, 0.12)`) for cards seated on the green field, paired
   with one green accent (`#2f7a25`). Removed all neon lime outer glows,
   colored drop-shadows and baked glowing pills.
3. **Icons** — Replaced the mismatched multi-color baked event icons, raster
   social circles and Unicode arrows with one `1.5px`-stroke SVG line icon set
   (`Code`, `Image`, `Clapperboard`, `Box`, `Instagram`, `LinkedIn`, `YouTube`,
   `Leaf`, `Play`, and `ArrowRight`) in fixed icon boxes (`40px` on event
   cards, `36px` on sponsor cards, `18px` on social pills).
4. **Copy** — Extracted all baked-in image text into real HTML and converted
   shouting uppercase labels (`EVENTS`, `VIBE CODING`, `POSTER`, `REEL MAKING`,
   `PROJECT EXPO`, `DETAILS`, `ABOUT`, `SPONSORS`, `SOCIAL MEDIA HANDLES`) to
   sentence case without trailing periods on short labels. Replaced the fake
   baked `69 Days | 88 Hours | 88 Minutes | 88 Seconds` values with a real live
   countdown (`69 Days, 14 Hours, 38 Minutes, 24 Seconds` ticking down every
   second) and replaced `YOUR LOGO HERE` placeholders with numbered partner
   slots (`Title partner`, `Associate partner`, `Technology partner`, `Campus
   partner` — `Sponsorship open`).
5. **Type** — Bundled `IBM Plex Sans` (Latin `400`, `500`, `600`) for the whole
   page; headings use weight `500` (`600` only on the hero display title and
   primary CTA), body uses `400`, and countdown figures and slot numbers use
   `font-variant-numeric: tabular-nums`.
6. **Layout** — Replaced the stretched `100svh` mandatory scroll-snap lock and
   `object-fit: fill` distortion with a continuous, smoothly scrollable
   four-section document (`#home`, `#events`, `#about`, `#sponsors`) with zero
   white spaces between or around sections. Section 1 (`#home`, `1024×596`)
   renders at its exact `1024:596` native aspect ratio (`1.000×`) so the
   college banner, chamfered green nav band, robot mascot and SDG globe never
   stretch; sections 2–4 (`1024×346`, `1024×327`, `1024×353`) size naturally in
   normal document flow with generous `72px` vertical padding (`48px` on mobile)
   over contiguous painted landscape slices (`object-fit: cover`), giving full
   breathing room to the 4-column Events grid, the asymmetric About + `16:9`
   video split, the 4 Sponsor cards + Social handle pills, and the full-width
   Footer band.
7. **Details** — Nested radii across every component: `16px` cards (`--r-card`),
   `12px` panels (`--r-panel`), and `8px` inner controls (`--r-control`, e.g.
   `16px` video card with `8px` padding and `8px` inner frame). Active and
   hover states use surface steps and `1px` hairlines.
8. **Visuals** — Seamless Laplace-blended first-screen artwork (`section-1.jpg`)
   keeps the painted robot mascot and SDG globe on the sides with calm open sky
   in the center for the headline; the college banner blends into the top sky
   strip via `mix-blend-mode: darken`; the previous-edition stage photo
   (`stage.jpg`) sits in an unstretched `16:9` frame in `#about`.
9. **Motion** — Single easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`), named
   transitions (`background-color`, `border-color`, `color`, `transform`,
   `opacity`), subtle `scale(0.98)` press feedback on interactive controls, and
   `prefers-reduced-motion: reduce` support.
