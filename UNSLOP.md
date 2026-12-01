# unslop pass

This screen was reviewed and polished with
[unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0.

## Direction

- **Product.** A green-tech student festival for Karmaveer Bhaurao Patil College,
  Thane, for students who want to enter its competitions.
- **Character.** precise, grounded, optimistic.
- **World.** Campus print. The event's own front door is a poster, so the page
  reads as a poster mounted on paper, not as a green gradient page.
- **Moments.** The poster artwork itself — robot, globe, SDG wheel, event cards,
  video and sponsor board. Everything else stays quiet so the artwork carries
  all the colour and texture.
- **Signature.** The navigation seated directly inside the poster's own green
  band on the first screen, with a single hairline rule separating the brand
  from the links, then pinning to a quiet paper bar as you scroll through the
  four snapped sections.

## What the nine passes changed

1. **Spacing** — one 4px-based rhythm in the bar (`gap: 8px` resting and
   pinned); nav items and CTA share one geometry so their top and bottom edges
   align.
2. **Color** — the eight-stop green gradient backdrop is gone; the page fallback
   is one flat warm paper tone (`#f4f2ec`), and the pinned bar uses that same
   paper (`rgba(244, 242, 236, 0.94)`) with an ink hairline (`rgba(29, 42, 28,
   0.1)`). Removed coloured glows on the active link, logo mark and register
   button; resting text shadows are neutral (`rgba(0, 0, 0, 0.35)` / `0.3`).
3. **Icons** — no emoji in the interface; the logo keeps its own mark; the CTA
   arrow is a 1.5px-stroke SVG line icon sized to `1em`.
4. **Copy** — `TECHNOHOLIC 6.0` became `Technoholic 6.0` in sentence case.
5. **Type** — bundled `IBM Plex Sans` (Latin 500 and 600) to suit the precise
   campus-print character; weights 500/600 only, no 700, no uppercase tracking,
   no italic on the `6.0` version marker.
6. **Layout** — four full-screen snapped sections (`home`, `events`, `about`,
   `sponsors`), each expanding its own slice (`section-1..4.jpg`) directly to
   fill the screen (`100vw × 100svh`, with top clearance for the pinned nav on
   sections 2–4) with no top or bottom blur bands. The nav sits inside the
   first section's green band and all navigation links remain visible at every
   viewport width without a hamburger menu.
7. **Details** — pills became an `8px` control radius; the active item is a
   surface step with an inset hairline instead of a gradient with a glow; the
   register button is one solid green (`#2f7a25`, hover `#276a1f`) with an
   inset top/edge hairline.
8. **Visuals** — each section's artwork is the hero; the college banner blends
   into the top sky strip via `mix-blend-mode: darken` so its white background
   vanishes cleanly against the sky.
9. **Motion** — one easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`); a short
   `320ms` fade on the artwork and `180ms` drop on the pinned bar; subtle
   `scale(0.98)` press feedback on links and CTA; all animations disabled under
   `prefers-reduced-motion: reduce`.
