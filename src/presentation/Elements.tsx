// How each placed connector, word, picture and panel is drawn, shared by the presentation and the
// layout editor.
import { WORLD, type Item, type Link } from './beats'
import { DRAW, IMG_BASE, SEPIA, type Placed, type Reveal } from './scene'

const RED = '#b3301b'
const INK = '#0d0b08'
// Line pitch of multi-line labels, as in the picture (larger titles open it up)
const LINE = 21
const PANEL = '#5a9369'
const FADE = 0.5

/**
 * A brushed, open arrowhead at a path's end, pointing along its last segment (last control point →
 * end): two flicks that swell from the tip, like a quick brush stroke.
 */
function arrowHead(d: string) {
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number)
  const [x, y] = n.slice(-2)
  const [px, py] = n.slice(-4, -2)
  const len = Math.hypot(x - px, y - py) || 1
  const ux = (x - px) / len
  const uy = (y - py) / len
  const L = 10
  const W = 5.5
  const bx = x - ux * L
  const by = y - uy * L
  // Each flick: tip → slightly bowed outward → barb end
  const flick = (side: 1 | -1) => {
    const ex = bx - uy * W * side
    const ey = by + ux * W * side
    const cx = x - ux * L * 0.35 - uy * W * 0.75 * side
    const cy = y - uy * L * 0.35 + ux * W * 0.75 * side
    return `M${x},${y} Q${cx},${cy} ${ex},${ey}`
  }
  return `${flick(1)} ${flick(-1)}`
}

export function Connector({ id, link, linkReveal: { shown, delay } }: { id: string; link: Link; linkReveal: Reveal }) {
  const color = link.red ? RED : SEPIA
  return (
    <g>
      <mask id={id} maskUnits="userSpaceOnUse" x={-100} y={-100} width={WORLD.w + 200} height={WORLD.h + 200}>
        <path
          d={link.d}
          pathLength={1}
          fill="none"
          stroke="#fff"
          strokeWidth={10}
          strokeDasharray="1 1"
          strokeDashoffset={shown ? 0 : 1}
          style={{
            transition: shown ? `stroke-dashoffset ${DRAW}s ease-in-out ${delay}s` : 'stroke-dashoffset 0.2s',
          }}
        />
      </mask>
      <g mask={`url(#${id})`} fill="none" stroke={color} strokeLinecap="round">
        {/* Uneven brush dabs, with a faint wider wash under them where the ink bled into the paper */}
        <path d={link.d} strokeWidth={4.2} strokeOpacity={0.14} strokeDasharray="11 5 4 5" />
        <path d={link.d} strokeWidth={2.2} strokeOpacity={0.9} strokeDasharray="11 5 4 5" data-route />
      </g>
      <path
        d={arrowHead(link.d)}
        data-route="head"
        fill="none"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        opacity={shown ? 0.95 : 0}
        style={{ transition: shown ? `opacity 0.15s linear ${delay + DRAW - 0.1}s` : 'opacity 0.15s' }}
      />
    </g>
  )
}

export function Node({ item, reveal: { shown, delay } }: { item: Item; reveal: Reveal }) {
  const style = {
    opacity: shown ? 1 : 0,
    transition: shown ? `opacity ${FADE}s ease-out ${delay}s` : 'opacity 0.2s',
  }
  switch (item.kind) {
    case 'panel':
      // A thin green rounded outline, as in the picture
      return (
        <rect
          x={item.x}
          y={item.y}
          width={item.w}
          height={item.h}
          rx={14}
          fill="none"
          stroke={PANEL}
          strokeWidth={1.4}
          style={style}
        />
      )
    case 'box3d':
      // Drawn by the presentation's 3D layer; this invisible rect only gives it a size to frame and check
      return <rect x={item.x} y={item.y} width={item.w} height={item.h} fill="none" />
    case 'img':
      return (
        <image
          href={IMG_BASE + item.src}
          x={item.x}
          y={item.y}
          width={item.w}
          height={item.h}
          preserveAspectRatio="xMidYMid meet"
          style={style}
        >
          <title>{item.alt}</title>
        </image>
      )
    case 'text':
      return (
        <text
          x={item.x}
          y={item.y}
          fontSize={item.size}
          fontWeight={700}
          fontStyle="italic"
          fill={INK}
          dominantBaseline="central"
          textAnchor={item.center ? 'middle' : undefined}
          style={{ ...style, fontVariant: item.bold ? 'normal' : 'small-caps' }}
        >
          {item.lines.map((line, i) => (
            <tspan key={i} x={item.x} dy={i === 0 ? 0 : Math.max(LINE, item.size * 1.05)}>
              {line}
            </tspan>
          ))}
        </text>
      )
  }
}

/** One placed element, wrapped so it can be measured, checked and picked by its key. */
export function PlacedElement({ p, reveal }: { p: Placed; reveal: Reveal }) {
  return (
    <g data-key={p.key} data-section={p.section} data-kind={p.type === 'link' ? 'link' : p.item.kind}>
      {p.type === 'link' ? <Connector id={p.key} link={p.link} linkReveal={reveal} /> : <Node item={p.item} reveal={reveal} />}
    </g>
  )
}

