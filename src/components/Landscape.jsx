import { useMemo } from 'react'
import { seeded, range } from '../lib/random.js'

/* ------------------------------------------------------------------ *
 * Wind turbine — three slim blades on a tapering mast, spinning.
 * ------------------------------------------------------------------ */
export function Turbine({ x, y, height = 160, delay = 0, speed = 12, className = '' }) {
  const hubY = y - height
  const blades = [0, 120, 240]

  return (
    <g className={`turbine ${className}`} aria-hidden="true">
      {/* mast */}
      <path
        d={`M${x - 2.4},${y} L${x - 1.1},${hubY} L${x + 1.1},${hubY} L${x + 2.4},${y}Z`}
        fill="url(#turbineMast)"
      />
      <ellipse cx={x} cy={y} rx={5} ry={1.6} fill="#1f6f52" opacity="0.45" />

      {/* rotor */}
      <g transform={`translate(${x} ${hubY})`}>
        <g
          className="turbine__rotor"
          style={{ animationDuration: `${speed}s`, animationDelay: `${delay}s` }}
        >
          {blades.map((angle) => (
            <path
              key={angle}
              d="M0,0 C3.2,-6 3.4,-14 2.1,-26 C1.6,-31 1.1,-34 0,-37 C-1.1,-34 -1.6,-31 -2.1,-26 C-3.4,-14 -3.2,-6 0,0Z"
              fill="url(#turbineBlade)"
              transform={`rotate(${angle})`}
            />
          ))}
          <circle r="3.4" fill="#eaf7f7" />
          <circle r="1.5" fill="#7fc4c9" />
        </g>
      </g>
    </g>
  )
}

/* ------------------------------------------------------------------ *
 * City skyline strip — clustered towers with spires and antennas.
 * ------------------------------------------------------------------ */
export function Skyline({ seed = 12, width = 1200, height = 230, opacity = 1, variant = 'far' }) {
  const towers = useMemo(() => {
    const rand = seeded(seed)
    const out = []

    // Cluster density is highest toward the outer edges of the frame.
    let x = 0
    while (x < width) {
      const edge = Math.min(x, width - x) / width // 0 at edges, 0.5 at centre
      const inCluster = edge < 0.16 || rand() > 0.55
      if (!inCluster) {
        x += range(rand, 22, 60)
        continue
      }

      const w = range(rand, 14, 46)
      const h = range(rand, height * 0.26, height * 0.92)
      const isGlass = rand() > 0.55
      const winRows = Math.max(2, Math.floor(h / 17))
      const winCols = Math.max(2, Math.floor(w / 9))

      out.push({
        key: `t-${x.toFixed(0)}`,
        x,
        w,
        h,
        isGlass,
        wins: Array.from({ length: winRows * winCols }, (_, i) => i),
        winRows,
        winCols,
        top: pickTop(rand),
        antenna: rand() > 0.62,
        spireH: range(rand, 16, 42),
      })

      x += w + range(rand, -3, 12)
    }
    return out
  }, [seed, width, height])

  const base = height

  return (
    <svg
      className="skyline"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax slice"
      style={{ opacity }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`glass-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b8e7e6" />
          <stop offset="48%" stopColor="#7cc9cd" />
          <stop offset="100%" stopColor="#3f9ea8" />
        </linearGradient>
        <linearGradient id={`solid-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6fc0c4" />
          <stop offset="100%" stopColor="#2e8b96" />
        </linearGradient>
      </defs>

      {towers.map((t) => {
        const top = base - t.h
        return (
          <g key={t.key}>
            {/* body */}
            <rect
              x={t.x}
              y={top}
              width={t.w}
              height={t.h}
              rx={t.isGlass ? 2.5 : 1.5}
              fill={t.isGlass ? `url(#glass-${seed})` : `url(#solid-${seed})`}
            />
            {/* crown */}
            {t.top === 'flat' && (
              <rect x={t.x + t.w * 0.18} y={top - 4} width={t.w * 0.64} height={4} rx="1" fill="#8ed3d4" opacity="0.9" />
            )}
            {t.top === 'peak' && (
              <path
                d={`M${t.x},${top} L${t.x + t.w / 2},${top - t.spireH * 0.55} L${t.x + t.w},${top}Z`}
                fill="#a3e0de"
                opacity="0.92"
              />
            )}
            {t.top === 'round' && (
              <path
                d={`M${t.x},${top} Q${t.x + t.w / 2},${top - t.w * 0.62} ${t.x + t.w},${top}Z`}
                fill="#9adcda"
                opacity="0.9"
              />
            )}
            {/* windows */}
            <g fill="#eaf9f4" opacity={t.isGlass ? 0.55 : 0.42}>
              {t.wins.map((i) => {
                const row = Math.floor(i / t.winCols)
                const col = i % t.winCols
                if ((row * 7 + col * 3) % 4 === 0) return null
                return (
                  <rect
                    key={i}
                    x={t.x + 4 + col * 9}
                    y={top + 7 + row * 17}
                    width={4.4}
                    height={6}
                    rx="0.8"
                  />
                )
              })}
            </g>
            {/* antenna / spire */}
            {t.antenna && (
              <g stroke="#b7e6e3" strokeWidth="1.6" opacity="0.95">
                <line x1={t.x + t.w / 2} y1={top} x2={t.x + t.w / 2} y2={top - t.spireH} />
                <line
                  x1={t.x + t.w / 2 - 5}
                  y1={top - t.spireH * 0.62}
                  x2={t.x + t.w / 2 + 5}
                  y2={top - t.spireH * 0.62}
                  strokeWidth="1.1"
                />
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function pickTop(rand) {
  const r = rand()
  if (r > 0.72) return 'peak'
  if (r > 0.5) return 'round'
  return 'flat'
}

/* ------------------------------------------------------------------ *
 * Rolling green hills — layered organic curves with a light rim.
 * ------------------------------------------------------------------ */
export function Hills({ variant = 'bottom' }) {
  const paths = useMemo(() => {
    if (variant === 'bottom') {
      return [
        {
          key: 'far',
          d: 'M0,300 C140,262 260,246 420,258 C560,268 700,300 860,286 C1010,273 1130,238 1280,250 C1360,256 1420,268 1440,274 L1440,420 L0,420Z',
          fill: 'url(#hillFar)',
          opacity: 1,
        },
        {
          key: 'mid',
          d: 'M0,352 C130,318 250,306 400,318 C560,331 660,362 820,352 C980,342 1080,306 1220,312 C1330,317 1400,332 1440,340 L1440,420 L0,420Z',
          fill: 'url(#hillMid)',
          opacity: 1,
        },
        {
          key: 'near',
          d: 'M0,392 C160,362 300,352 460,364 C620,376 760,404 920,392 C1080,380 1240,344 1440,356 L1440,420 L0,420Z',
          fill: 'url(#hillNear)',
          opacity: 1,
        },
      ]
    }
    return []
  }, [variant])

  return (
    <svg
      className={`hills hills--${variant}`}
      viewBox="0 0 1440 420"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7fd35c" />
          <stop offset="100%" stopColor="#3f9e2c" />
        </linearGradient>
        <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9ae667" />
          <stop offset="100%" stopColor="#54b634" />
        </linearGradient>
        <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b6f486" />
          <stop offset="100%" stopColor="#6ac93f" />
        </linearGradient>
      </defs>
      {paths.map((p, i) => (
        <g key={p.key}>
          <path d={p.d} fill={p.fill} opacity={p.opacity} />
          <path
            d={p.d}
            fill="none"
            stroke="#d9ffb4"
            strokeOpacity={0.35 - i * 0.06}
            strokeWidth="2.2"
          />
        </g>
      ))}
    </svg>
  )
}

/* ------------------------------------------------------------------ *
 * Tree line — rounded canopies of varying size along the horizon.
 * ------------------------------------------------------------------ */
export function TreeLine({ seed = 44, width = 1440, height = 120, density = 34, tone = 'mid' }) {
  const trees = useMemo(() => {
    const rand = seeded(seed)
    return Array.from({ length: density }, (_, i) => {
      const x = (i / density) * width + range(rand, -12, 12)
      const r = range(rand, 9, 26)
      const y = height - range(rand, 4, 30)
      return { i, x, r, y, trunk: range(rand, 6, 20) }
    })
  }, [seed, width, height, density])

  const palette =
    tone === 'far'
      ? ['#4aa832', '#5cbd3a', '#3f9a2b']
      : tone === 'light'
        ? ['#8fe05c', '#a5ef6c', '#79d24c']
        : ['#3f9e2c', '#54b634', '#2f8d23']

  return (
    <svg
      className="tree-line"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {trees.map((t) => (
        <g key={t.i}>
          <rect x={t.x - 1.2} y={t.y} width="2.4" height={t.trunk} fill="#1f6b1d" opacity="0.65" />
          <circle cx={t.x} cy={t.y - t.r * 0.5} r={t.r} fill={palette[t.i % palette.length]} />
          <circle
            cx={t.x + t.r * 0.55}
            cy={t.y - t.r * 0.2}
            r={t.r * 0.62}
            fill={palette[(t.i + 1) % palette.length]}
            opacity="0.9"
          />
        </g>
      ))}
    </svg>
  )
}

/** Sky gradient + drifting clouds + warm sun glow. */
export function Sky() {
  const clouds = useMemo(() => {
    const rand = seeded(31337)
    return Array.from({ length: 7 }, (_, i) => ({
      i,
      top: range(rand, 4, 40),
      left: range(rand, -8, 92),
      scale: range(rand, 0.6, 1.5),
      dur: range(rand, 90, 190),
      delay: range(rand, -120, 0),
      opacity: range(rand, 0.45, 0.9),
    }))
  }, [])

  return (
    <>
      <div className="sky" aria-hidden="true">
        <div className="sky__glow" />
        <div className="sky__sun" />
        {clouds.map((c) => (
          <span
            key={c.i}
            className="cloud"
            style={{
              top: `${c.top}%`,
              left: `${c.left}%`,
              transform: `scale(${c.scale})`,
              opacity: c.opacity,
              animationDuration: `${c.dur}s`,
              animationDelay: `${c.delay}s`,
            }}
          />
        ))}
      </div>
      <svg className="turbine-defs" aria-hidden="true" width="0" height="0">
        <defs>
          <linearGradient id="turbineMast" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#dff5f4" />
            <stop offset="100%" stopColor="#9fd6d7" />
          </linearGradient>
          <linearGradient id="turbineBlade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cfeef0" />
          </linearGradient>
        </defs>
      </svg>
    </>
  )
}
