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
- **Moments.** The poster artwork itself — robot, globe, SDG wheel. Everything
  else stays quiet so it is the only thing with colour and texture.
- **Signature.** One hairline rule at the same lime tone as the artwork's band
  rim, used only to separate groups in the bar.

## What the pass changed

1. **Spacing** — one 4px-based rhythm in the bar; single gap scale; nav items
   share one geometry so their edges align.
2. **Color** — the eight-stop green gradient backdrop is gone; the page is one
   flat warm paper tone, so the artwork is the only coloured surface. Removed the
   coloured glows on the active link and the register button.
3. **Icons** — no emoji in the interface; the logo keeps its own mark.
4. **Copy** — `TECHNOHOLIC 6.0` became `Technoholic 6.0` in sentence case.
5. **Type** — weights 500/600 only, no 700, no uppercase tracking, no italic on
   the version marker.
6. **Layout** — the nav is back inside the artwork and lands exactly on the
   poster's band. The structural change: the poster is shown whole again instead
   of being cut into four full-screen slices, because the slices were scaled past
   native width and cropped the fourth event card and the footer line.
7. **Details** — pills became an 8px control radius; the active item is a
   surface step with a hairline instead of a gradient with a glow; the register
   button is one solid tone.
8. **Visuals** — the artwork is the hero, with a soft edge mask so it sits in
   the paper instead of being pasted on.
9. **Motion** — one short fade on the artwork and one on the pinned bar; no
   loops, no bounces, layout properties never animated.

## Fixed bug

`padding-inline: calc(4.6% * var(--home-art) / 100)` multiplied a percentage by
a length, which CSS forbids, so the whole declaration was discarded. The nav's
padding computed to `0px` and the brand and Register button sat outside the
artwork on every wide screen. Now expressed as a length token
(`--home-gutter: calc(var(--home-art) * 0.046)`), measured at 47px.
