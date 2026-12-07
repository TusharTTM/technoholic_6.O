# unslop pass

The registration bot screen was reviewed and redesigned with
[unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0.

> The festival landing page this pass originally covered — the four sections
> (`#home`, `#events`, `#about`, `#sponsors`), the navigation and the separate
> Rulebooks dialog — has since been removed from the site, which is now the
> registration bot alone. The direction below describes the screen that
> remains: `index.html`, with its styles inline.

## Direction

- **Product.** The registration desk of a campus green-tech festival and
  competition for Karmaveer Bhaurao Patil College, Thane: one screen where a
  student registers, checks an entry or reads the official event rules.
- **Character.** precise, grounded, optimistic.
- **World.** Campus print and botanical field — crisp typography and quiet dark
  forest cards, with the fest's green as the single accent.
- **Moments.** The registration notice and the chat card that carries the whole
  conversation, from the greeting to the saved event IDs.
- **Signature.** A single centred column (max `1000px`) holding one panel: the
  assistant's identity strip, the transcript, the quick replies and the
  compose row, framed by a `64px` brand bar with the theme switch.

## What the passes changed

1. **Spacing** — The screen sits on a `4px` spacing grid (`4, 8, 12, 16, 20,
   24, 28, 32, 48`); the panel heading uses `24px`, the chat card `12px 16px`,
   the compose row `12px 16px`, and the transcript `24px` (`16px` on mobile).
2. **Color** — One quiet dark forest ramp (`--page` `#000000`, `--surface`
   `#123b17`, `--surface-raised` `#17451c`, `--surface-soft` `#0d220f`, hairline
   `rgba(255, 255, 255, .16)`) paired with one green accent (`--accent`
   `#2f7a25`, `--accent-strong` `#b5df83`), reversed for the light theme
   (`#e9f4e4` page, `#ffffff` surface).
3. **Icons** — The many mismatched baked icons of the landing page are reduced
   to the two the desk needs: a `36px` brand mark, the assistant's `40px`
   avatar, a `40px` send button and the `↻` reset control.
4. **Copy** — The chat speaks in the organisers' words — one question at a
   time, official event names, the real college list — and the surrounding
   copy stays to what a student needs: `Registration assistant`, `Student
   registration`, `Technoholic registration`.
5. **Type** — One family for the whole screen, `IBM Plex Sans` with a
   `Trebuchet MS` / `Segoe UI` / `system-ui` fallback stack, `14px` on a `1.5`
   line height; headings take weight `500` and the small labels `12px`.
6. **Layout** — A continuous single column instead of the old scroll-snapped
   four-section document: the brand bar, then one panel, then the chat card
   with a `440px` transcript (`380px` under `720px`, `360px` under `520px`).
7. **Details** — Nested radii: `16px` panels, `14px` bubbles with a `6px`
   corner on the speaking side, `12px` avatar, `10px` inputs and brand mark,
   `8px` buttons and quick replies.
8. **Visuals** — The painted festival artwork went with the landing page; what
   is left is type, surface and one accent, so nothing competes with the
   conversation.
9. **Motion** — A single easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`), named
   transitions (`background-color`, `border-color`, `color`, `transform`,
   `opacity`), a `scale(0.98)` press on the send button, a short `appear`
   animation on new bubbles, and `prefers-reduced-motion: reduce` support.
