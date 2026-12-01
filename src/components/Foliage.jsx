import { useMemo } from 'react'
import { seeded, range, pick } from '../lib/random.js'

/**
 * A leaf pointing along +x, base at the origin.
 * Two symmetric curves make a soft, slightly cupped leaf silhouette.
 */
function leafPath(len, width) {
  const w = len * width
  return `M0,0 C${(len * 0.16).toFixed(1)},${(-w).toFixed(1)} ${(len * 0.72).toFixed(1)},${(-w * 0.92).toFixed(1)} ${len.toFixed(1)},0 C${(len * 0.72).toFixed(1)},${(w * 0.92).toFixed(1)} ${(len * 0.16).toFixed(1)},${w.toFixed(1)} 0,0Z`
}

const DARK = ['#0b3510', '#104a15', '#145719', '#1a671e', '#217923']
const MID = ['#217923', '#2b8a26', '#37a02c', '#45b335', '#57c443']
const LIGHT = ['#68d24c', '#7ee05a', '#93ea6b', '#a8f27f']

/**
 * A single leafy shrub, generated deterministically from `seed`.
 * Leaves are laid out in rings that grow outward, each ring brighter than the
 * last, which reproduces the lit hedge look of the reference artwork.
 */
export function LeafBush({ seed = 1, size = 240, rings = 'full', style, className, rotate = 0 }) {
  const leaves = useMemo(() => {
    const rand = seeded(seed)
    const half = size / 2
    const out = []

    const rings4 = [
      { r: 0.05, n: 5, len: [0.2, 0.26], colors: DARK },
      { r: 0.15, n: 10, len: [0.17, 0.24], colors: DARK.concat(MID.slice(0, 2)) },
      { r: 0.255, n: 14, len: [0.13, 0.2], colors: MID },
      { r: 0.345, n: 18, len: [0.1, 0.16], colors: MID.concat(LIGHT.slice(0, 2)) },
    ]
    const list = rings === 'front' ? rings4.slice(0, 3) : rings4

    list.forEach((ring, ringIndex) => {
      for (let i = 0; i < ring.n; i++) {
        const baseAngle = (i / ring.n) * Math.PI * 2
        const angle = baseAngle + range(rand, -0.22, 0.22)
        const radius = ring.r * size * range(rand, 0.86, 1.12)
        const len = range(rand, ring.len[0], ring.len[1]) * size
        const x = half + Math.cos(angle) * radius
        const y = half + Math.sin(angle) * radius
        const spin = (angle * 180) / Math.PI + range(rand, -14, 14)
        const fill =
          ringIndex === list.length - 1 && rand() > 0.55
            ? pick(rand, LIGHT)
            : pick(rand, ring.colors)

        out.push({
          key: `${ringIndex}-${i}`,
          d: leafPath(len, range(rand, 0.34, 0.46)),
          x,
          y,
          spin,
          fill,
          opacity: range(rand, 0.92, 1),
          rib: len > size * 0.17,
          len,
        })
      }
    })

    return out
  }, [seed, size, rings])

  return (
    <svg
      className={className}
      viewBox={`0 0 ${size} ${size}`}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      <g transform={`rotate(${rotate} ${size / 2} ${size / 2})`}>
        {/* soft mass under the leaves so the shrub never shows gaps */}
        <ellipse
          cx={size / 2}
          cy={size / 2}
          rx={size * 0.325}
          ry={size * 0.32}
          fill="#0c3a11"
          opacity="0.95"
        />
        {leaves.map((leaf) => (
          <g
            key={leaf.key}
            transform={`translate(${leaf.x.toFixed(1)} ${leaf.y.toFixed(1)}) rotate(${leaf.spin.toFixed(1)})`}
          >
            <path d={leaf.d} fill={leaf.fill} opacity={leaf.opacity} />
            {leaf.rib && (
              <path
                d={`M${(leaf.len * 0.08).toFixed(1)},0 Q${(leaf.len * 0.55).toFixed(1)},${(-leaf.len * 0.05).toFixed(1)} ${(leaf.len * 0.88).toFixed(1)},0`}
                stroke="#0b3510"
                strokeOpacity="0.26"
                strokeWidth="1"
                fill="none"
              />
            )}
          </g>
        ))}
      </g>
    </svg>
  )
}

/** Positions bushes along the left/right edges of the poster. */
function SideEdge({ side }) {
  const bushes = useMemo(() => {
    const rand = seeded(side === 'left' ? 2024 : 7151)
    const stops = [4, 15, 27, 39, 51, 63, 75, 87, 97]
    return stops.map((top, i) => ({
      top,
      size: Math.round(range(rand, 210, 320)),
      seed: Math.floor(rand() * 100000),
      rotate: range(rand, -30, 30),
      scale: range(rand, 0.86, 1.1),
      nudge: range(rand, -8, 8),
      i,
    }))
  }, [side])

  return (
    <div className={`foliage-edge foliage-edge--${side}`}>
      {bushes.map((b) => (
        <div
          key={b.i}
          className="foliage-edge__item"
          style={{
            top: `${b.top}%`,
            '--size': `${b.size}px`,
            '--nudge': `${b.nudge}px`,
            transform: `translateY(-50%) scale(${b.scale})`,
          }}
        >
          <LeafBush seed={b.seed} size={b.size} rotate={b.rotate} />
        </div>
      ))}
    </div>
  )
}

/** The four corner clusters that overlap the dark bands. */
function Corners() {
  const cornerSeeds = { tl: 4412, tr: 9917, bl: 3310, br: 8123 }
  return (
    <>
      {Object.entries(cornerSeeds).map(([corner, seed]) => (
        <div key={corner} className={`foliage-corner foliage-corner--${corner}`}>
          <LeafBush seed={seed} size={340} rotate={corner === 'tl' || corner === 'bl' ? 8 : -8} />
          <LeafBush seed={seed + 77} size={210} className="foliage-corner__inner" rotate={22} />
        </div>
      ))}
    </>
  )
}

/** Thin sprigs that reach into the composition from the top edge. */
function TopSprigs() {
  const items = useMemo(() => {
    const rand = seeded(5150)
    return Array.from({ length: 6 }, (_, i) => ({
      i,
      left: 16 + i * 13.6 + range(rand, -2, 2),
      size: range(rand, 110, 175),
      seed: Math.floor(rand() * 90000),
      rotate: range(rand, -40, 40),
    }))
  }, [])

  return (
    <div className="foliage-sprigs" aria-hidden="true">
      {items.map((it) => (
        <span
          key={it.i}
          className="foliage-sprigs__item"
          style={{ left: `${it.left}%`, '--size': `${it.size}px` }}
        >
          <LeafBush seed={it.seed} size={it.size} rotate={it.rotate} rings="front" />
        </span>
      ))}
    </div>
  )
}

export function FoliageFrame() {
  return (
    <div className="foliage-frame" aria-hidden="true">
      <SideEdge side="left" />
      <SideEdge side="right" />
      <Corners />
      <TopSprigs />
    </div>
  )
}

/** A handful of leaves drifting through the field for a little life. */
export function DriftingLeaves() {
  const items = useMemo(() => {
    const rand = seeded(8080)
    return Array.from({ length: 9 }, (_, i) => ({
      i,
      left: range(rand, 8, 92),
      top: range(rand, 10, 86),
      size: range(rand, 16, 34),
      dur: range(rand, 18, 32),
      delay: range(rand, -20, 0),
      drift: range(rand, -50, 50),
    }))
  }, [])

  return (
    <div className="drifting" aria-hidden="true">
      {items.map((it) => (
        <span
          key={it.i}
          className="drifting__leaf"
          style={{
            left: `${it.left}%`,
            top: `${it.top}%`,
            width: it.size,
            height: it.size,
            animationDuration: `${it.dur}s`,
            animationDelay: `${it.delay}s`,
            '--drift': `${it.drift}px`,
          }}
        >
          <LeafBush seed={1000 + it.i * 13} size={it.size} rings="front" />
        </span>
      ))}
    </div>
  )
}
