import { FoliageFrame, DriftingLeaves } from './Foliage.jsx'
import { Sky, Skyline, Hills, TreeLine, Turbine } from './Landscape.jsx'

/**
 * The reference poster — nothing more.
 *
 *   ┌ blank dark-green chamfered band ─────────────┐
 *   │ leafy hedge · sky · teal city · turbines     │
 *   │            luminous green field              │
 *   │ leafy hedge · hills · treeline · city        │
 *   └ blank dark-green chamfered band ─────────────┘
 *
 * Every layer is anchored to an edge of the viewport, so the artwork keeps the
 * poster's composition at any screen shape. All of it is generated with
 * React + SVG + CSS from a fixed seed — no raster assets, no copy.
 */
export default function PosterFrame() {
  return (
    <div className="poster" role="img" aria-label="Green-tech landscape: a leafy frame around a teal eco-city, wind turbines and a glowing green field between two dark green bands.">
      {/* ================= background artwork ================= */}
      <div className="poster__art" aria-hidden="true">
        {/* 1 — the glowing field fills everything behind the horizons */}
        <div className="poster__field">
          <div className="poster__field-ripple poster__field-ripple--a" />
          <div className="poster__field-ripple poster__field-ripple--b" />
        </div>

        {/* 2 — sky, clouds and sun */}
        <Sky />

        {/* 3 — the far horizon, pinned to the top edge */}
        <div className="horizon horizon--top">
          <div className="horizon__skyline horizon__skyline--far">
            <Skyline seed={11} width={1440} height={210} opacity={0.5} />
          </div>
          <div className="horizon__turbines">
            <svg viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax meet">
              <Turbine x={1092} y={250} height={205} speed={13} delay={-2} />
              <Turbine x={1186} y={252} height={168} speed={17} delay={-7} />
              <Turbine x={1268} y={250} height={140} speed={15} delay={-4} />
              <Turbine x={986} y={250} height={120} speed={19} delay={-9} />
              <Turbine x={1352} y={252} height={112} speed={16} delay={-1} />
              <Turbine x={60} y={252} height={118} speed={18} delay={-11} className="turbine--faint" />
            </svg>
          </div>
          <div className="horizon__skyline horizon__skyline--near">
            <Skyline seed={29} width={1440} height={190} opacity={0.92} />
          </div>
          <div className="horizon__hills horizon__hills--top">
            <Hills variant="bottom" />
          </div>
          <div className="horizon__fade" />
        </div>

        {/* 4 — the near horizon, pinned to the bottom edge */}
        <div className="horizon horizon--bottom">
          <div className="horizon__skyline horizon__skyline--near">
            <Skyline seed={53} width={1440} height={190} opacity={0.88} />
          </div>
          <div className="horizon__turbines horizon__turbines--bottom">
            <svg viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax meet">
              <Turbine x={96} y={250} height={150} speed={15} delay={-5} />
              <Turbine x={188} y={252} height={118} speed={19} delay={-3} />
              <Turbine x={1258} y={250} height={158} speed={14} delay={-8} />
              <Turbine x={1350} y={252} height={124} speed={17} delay={-2} />
            </svg>
          </div>
          <div className="horizon__treeline">
            <TreeLine seed={44} height={120} density={44} tone="mid" />
          </div>
          <div className="horizon__hills">
            <Hills variant="bottom" />
          </div>
        </div>

        <DriftingLeaves />
      </div>

      {/* ================= blank dark green bands ================= */}
      <div className="band band--top">
        <div className="band__inner" />
      </div>

      <div className="band band--bottom">
        <div className="band__inner" />
      </div>

      {/* ================= leafy frame ================= */}
      <FoliageFrame />
    </div>
  )
}
