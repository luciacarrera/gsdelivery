import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { linkClass } from '../Bibliography'
import { BEATS, WORLD, type Item, type Link, type Rect } from './beats'
import { PARCHMENT_BASE, paintParchment } from './parchment'

const IMG_BASE = `${import.meta.env.BASE_URL}presentation/`
// Brush ink on a parchment scroll: sepia ink for the story, vermilion seal ink for the red thread
const SEPIA = '#5b3a1f'
const RED = '#b3301b'
const INK = '#2a1a0e'
const FONT = '"Almendra", Georgia, serif'
const STEP_KEY = 'presentation-step'
// Line pitch of multi-line labels, as in the picture (larger titles open it up)
const LINE = 21

// Timings in seconds
const CAMERA = 1.3
const DRAW = 0.7
const FADE = 0.5
// After a camera move, wait for it to mostly settle before drawing
const AFTER_CAMERA = 0.9

const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'])
const PREV_KEYS = new Set(['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'])

const LAST = BEATS.length - 1

/** Each beat's camera section: the index of the last beat at or before it where the camera moved. */
const SECTION: number[] = BEATS.reduce<number[]>((acc, b, i) => [...acc, b.move || b.overview || i === 0 ? i : acc[i - 1]], [])
// World units of breathing room around a section, and the smallest area a frame may show, so a
// section with a single label isn't blown up to fill the screen
const FRAME_MARGIN = 12
const MIN_FRAME = { w: 420, h: 240 }

// Layers, bottom to top, so a link never runs over a panel's text and pictures sit on panels
const LAYER: Record<Item['kind'] | 'link', number> = { panel: 0, img: 1, link: 2, text: 3 }

type Common = { key: string; beat: number; section: number; layer: number }
type Placed = (Common & { type: 'item'; item: Item }) | (Common & { type: 'link'; link: Link })

const PLACED: Placed[] = BEATS.flatMap((b, beat) => [
  ...(b.links ?? []).map((link, i): Placed => ({
      key: `l${beat}-${i}`,
      beat,
      section: SECTION[beat],
      layer: LAYER.link,
      type: 'link',
      link,
    })),
  ...(b.items ?? []).map(
    (item, i): Placed => ({
      key: `i${beat}-${i}`,
      beat,
      section: SECTION[beat],
      layer: LAYER[item.kind],
      type: 'item',
      item,
    }),
  ),
]).sort((a, b) => a.layer - b.layer)

const IMAGES = BEATS.flatMap((b) => b.items ?? []).flatMap((it) => (it.kind === 'img' ? [IMG_BASE + it.src] : []))

type View = { cx: number; cy: number; s: number }
/** A world rect to show; full frames (the overview) may use the whole window, under the controls. */
type Frame = { rect: Rect; full: boolean }

/** Room for the drawing: slim margins, and a band for the controls at the bottom unless full. */
function viewport(full = false) {
  const w = window.innerWidth
  const h = window.innerHeight
  const pad = full ? 8 : Math.min(24, w * 0.03)
  return { x: pad, y: pad, w: w - 2 * pad, h: h - 2 * pad - (full ? 0 : 52) }
}

/** The view that frames a rect, expressed for apply(), which centres on the standard drawing area. */
function fit({ rect: [x, y, w, h], full }: Frame): View {
  const vp = viewport(full)
  const s = Math.min(vp.w / w, vp.h / h)
  const std = viewport()
  return {
    cx: x + w / 2 - (vp.x + vp.w / 2 - (std.x + std.w / 2)) / s,
    cy: y + h / 2 - (vp.y + vp.h / 2 - (std.y + std.h / 2)) / s,
    s,
  }
}

/** Measure each camera section's drawn extent (fonts must be loaded) into a frame per beat. */
function measureFrames(root: SVGGElement): Frame[] {
  const bounds = new Map<number, Rect>()
  root.querySelectorAll<SVGGElement>('[data-section]').forEach((el) => {
    const b = el.getBBox()
    if (!b.width && !b.height) return
    const sec = Number(el.dataset.section)
    const r: Rect = [b.x, b.y, b.width, b.height]
    const prev = bounds.get(sec)
    bounds.set(sec, prev ? union(prev, r) : r)
  })
  const all = [...bounds.values()].reduce(union)
  const frames = new Map<number, Frame>()
  return BEATS.map((_, i) => {
    const sec = SECTION[i]
    let frame = frames.get(sec)
    if (!frame) {
      const b = BEATS[sec]
      if (b.overview) frame = { rect: pad(all, FRAME_MARGIN), full: true }
      else {
        const area = b.include ? union(bounds.get(sec) ?? b.include, b.include) : (bounds.get(sec) ?? all)
        frame = { rect: atLeast(pad(area, FRAME_MARGIN), MIN_FRAME), full: false }
      }
      frames.set(sec, frame)
    }
    return frame
  })
}

/**
 * Layout check (open with ?check): lists every connector that runs over words or a picture, and
 * words that overlap other words or pictures, into a <pre id="layout-check">. Pictures are inset to
 * roughly their drawn part, since their files carry transparent margins.
 */
function checkLayout(root: SVGGElement): string {
  type Box = { key: string; r: Rect }
  const boxes: Box[] = []
  root.querySelectorAll<SVGGElement>('[data-kind="text"], [data-kind="img"]').forEach((el) => {
    const b = el.getBBox()
    // Pictures shrink to roughly their drawn part; words grow by the ink's half-width plus a hair
    const r: Rect = el.dataset.kind === 'img' ? pad([b.x, b.y, b.width, b.height], -Math.min(b.width, b.height) * 0.1) : pad([b.x, b.y, b.width, b.height], 4)
    boxes.push({ key: (el.textContent || el.querySelector('title')?.textContent || '?').slice(0, 28), r })
  })
  const inside = ([x, y, w, h]: Rect, px: number, py: number) => px > x && px < x + w && py > y && py < y + h
  const out: string[] = []
  root.querySelectorAll<SVGPathElement>('path[data-route]').forEach((path) => {
    const len = path.getTotalLength()
    const hits = new Set<string>()
    for (let d = 0; d <= len; d += 3) {
      const p = path.getPointAtLength(d)
      boxes.forEach((b) => inside(b.r, p.x, p.y) && hits.add(`${b.key} [${b.r.map(Math.round).join(",")}]`))
    }
    if (hits.size) out.push(`ARROW ${path.dataset.route || ''}${path.getAttribute('d')?.slice(0, 22)} crosses: ${[...hits].join(' | ')}`)
  })
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => {
      const [ax, ay, aw, ah] = a.r
      const [bx, by, bw, bh] = b.r
      if (ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah) out.push(`OVERLAP ${a.key} | ${b.key}`)
    }),
  )
  return out.join('\n') || 'OK'
}

const pad = ([x, y, w, h]: Rect, m: number): Rect => [x - m, y - m, w + 2 * m, h + 2 * m]

/** Grow a rect about its centre to at least the given size. */
function atLeast([x, y, w, h]: Rect, min: { w: number; h: number }): Rect {
  const W = Math.max(w, min.w)
  const H = Math.max(h, min.h)
  return [x - (W - w) / 2, y - (H - h) / 2, W, H]
}

function union(a: Rect, b: Rect): Rect {
  const x = Math.min(a[0], b[0])
  const y = Math.min(a[1], b[1])
  return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y]
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Pans and zooms the world group towards a frame; long hops zoom out on the way so both ends stay in sight. */
function useCamera(target: Frame | undefined) {
  const group = useRef<SVGGElement>(null)
  const view = useRef<View | null>(null)
  const from = useRef<Frame | undefined>(target)

  const apply = useCallback((v: View) => {
    view.current = v
    const vp = viewport()
    const tx = vp.x + vp.w / 2 - v.cx * v.s
    const ty = vp.y + vp.h / 2 - v.cy * v.s
    group.current?.setAttribute('transform', `translate(${tx} ${ty}) scale(${v.s})`)
  }, [])

  useLayoutEffect(() => {
    if (!target) return
    const start = view.current
    const end = fit(target)
    const prev = from.current ?? target
    from.current = target
    if (!start || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply(end)
      return
    }
    const l0 = Math.log(start.s)
    const l1 = Math.log(end.s)
    // Zoom out mid-flight to the scale that fits both rects, if that is wider than either end
    const lMid = Math.log(fit({ rect: union(prev.rect, target.rect), full: false }).s)
    const dip = lMid < Math.min(l0, l1) ? 2 * lMid - (l0 + l1) / 2 : (l0 + l1) / 2
    let frame = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / (CAMERA * 1000))
      const e = ease(t)
      const ls = (1 - e) ** 2 * l0 + 2 * e * (1 - e) * dip + e * e * l1
      apply({ cx: start.cx + (end.cx - start.cx) * e, cy: start.cy + (end.cy - start.cy) * e, s: Math.exp(ls) })
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, apply])

  // Refit whenever the drawing surface changes size (window resize, full screen, or a page that was
  // laid out before its window reached its final size)
  useEffect(() => {
    const svg = group.current?.ownerSVGElement
    if (!svg) return
    const observer = new ResizeObserver(() => from.current && apply(fit(from.current)))
    observer.observe(svg)
    return () => observer.disconnect()
  }, [apply])

  return group
}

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

type Reveal = { shown: boolean; delay: number }

function Connector({ id, link, linkReveal: { shown, delay } }: { id: string; link: Link; linkReveal: Reveal }) {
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
        data-route="head "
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

function Node({ item, reveal: { shown, delay } }: { item: Item; reveal: Reveal }) {
  const style = {
    opacity: shown ? 1 : 0,
    transition: shown ? `opacity ${FADE}s ease-out ${delay}s` : 'opacity 0.2s',
  }
  switch (item.kind) {
    case 'panel':
      // A darker wash of the parchment, edged in thin ink like a scroll's inset panel
      return (
        <rect
          x={item.x}
          y={item.y}
          width={item.w}
          height={item.h}
          rx={14}
          fill="#8a5a2b"
          fillOpacity={0.13}
          stroke={SEPIA}
          strokeOpacity={0.45}
          strokeWidth={1.6}
          strokeDasharray="60 4 18 3"
          style={style}
        />
      )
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

type Nav = { beat: number; dir: 'forward' | 'back' | 'jump' }

/** ?step=N (1-based, as the counter shows) opens at that click; otherwise resume where this tab left off. */
function initialBeat() {
  const param = new URLSearchParams(window.location.search).get('step')
  const beat = param !== null ? Number(param) - 1 : Number(sessionStorage.getItem(STEP_KEY))
  return Number.isInteger(beat) && beat >= 0 && beat <= LAST ? beat : 0
}

const iconProps = {
  viewBox: '0 0 24 24',
  className: 'h-5 w-5',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

// Light paper backing so the controls stay legible over the scroll's scorched edge
const pill = 'rounded-full bg-[#f1e4c3]/85 shadow-sm ring-1 ring-[#5b3a1f]/15'

const controlButton =
  'flex h-10 w-10 items-center justify-center rounded-full text-bark-muted transition-colors duration-300 hover:bg-bark/5 hover:text-bark disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bark'

export default function Presentation() {
  const [nav, setNav] = useState<Nav>(() => ({ beat: initialBeat(), dir: 'jump' }))
  const { beat, dir } = nav
  const [fullscreen, setFullscreen] = useState(false)
  const [paper] = useState(paintParchment)
  // Frames are measured from the drawing once its fonts have loaded; until then nothing is shown
  const [frames, setFrames] = useState<Frame[] | null>(null)
  const [check, setCheck] = useState<string | null>(null)
  const group = useCamera(frames?.[beat])
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => {
      if (!live || !group.current) return
      setFrames(measureFrames(group.current))
      if (new URLSearchParams(window.location.search).has('check')) setCheck(checkLayout(group.current))
    })
    return () => {
      live = false
    }
  }, [group])

  const go = useCallback((to: number) => {
    setNav((n) => {
      const beat = Math.max(0, Math.min(LAST, to))
      if (beat === n.beat) return n
      return { beat, dir: beat === n.beat + 1 ? 'forward' : beat === n.beat - 1 ? 'back' : 'jump' }
    })
  }, [])
  const next = useCallback(() => go(nav.beat + 1), [go, nav.beat])
  const prev = useCallback(() => go(nav.beat - 1), [go, nav.beat])

  useEffect(() => sessionStorage.setItem(STEP_KEY, String(beat)), [beat])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Let Space and Enter press a focused control instead of advancing twice
      if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof Element && e.target.closest('a, button')) return
      if (NEXT_KEYS.has(e.key)) next()
      else if (PREV_KEYS.has(e.key)) prev()
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(LAST)
      else if (e.key === 'f' || e.key === 'F') toggleFullscreen()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, go])

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Load every picture up front so none pops in late during the talk
  useEffect(() => {
    IMAGES.forEach((src) => {
      new Image().src = src
    })
  }, [])

  // Only the beat just stepped into animates in sequence; anything revealed by a jump appears at once
  const reveal = useMemo(() => {
    const animate = dir === 'forward'
    const base = animate && SECTION[beat] !== SECTION[beat - 1] ? AFTER_CAMERA : 0
    const hasLinks = (BEATS[beat].links?.length ?? 0) > 0
    return (p: Placed): Reveal => {
      const shown = p.beat <= beat
      if (!shown || !animate || p.beat !== beat) return { shown, delay: 0 }
      return { shown, delay: p.type === 'link' ? base : base + (hasLinks ? DRAW - 0.1 : 0) }
    }
  }, [beat, dir])

  return (
    <div className="fixed inset-0 select-none overflow-hidden font-sans text-bark" style={{ backgroundColor: PARCHMENT_BASE }}>
      <svg
        className="absolute inset-0 h-full w-full cursor-pointer"
        onClick={next}
        role="img"
        aria-label="Corrugated mycobolism: from temporary structures to mycelium. Click to advance."
      >
        {/* Screen-fixed parchment */}
        <image href={paper} x={0} y={0} width="100%" height="100%" preserveAspectRatio="none" />
        <g ref={group} fontFamily={FONT} opacity={frames ? 1 : 0}>
          {PLACED.map((p) => (
            <g key={p.key} data-section={p.section} data-kind={p.type === 'link' ? 'link' : p.item.kind}>
              {p.type === 'link' ? (
                <Connector id={p.key} link={p.link} linkReveal={reveal(p)} />
              ) : (
                <Node item={p.item} reveal={reveal(p)} />
              )}
            </g>
          ))}
        </g>
      </svg>

      {check && (
        <pre id="layout-check" className="absolute top-2 left-2 max-h-[90vh] overflow-auto bg-white/90 p-2 text-[10px]">
          {check}
        </pre>
      )}

      <p
        aria-hidden={beat !== 0}
        className={`pointer-events-none absolute inset-x-0 bottom-20 text-center text-sm text-bark-muted transition-opacity duration-700 ${
          beat === 0 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        Click or press → to continue
      </p>

      <div className="absolute inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-4 text-sm sm:inset-x-8">
        <a href="#bibliography" className={`${pill} px-4 py-2 ${linkClass}`}>
          Bibliography
        </a>
        <div className={`${pill} flex items-center gap-1 px-1`}>
          <button type="button" onClick={prev} disabled={beat === 0} aria-label="Previous" title="Previous" className={controlButton}>
            {/* Lucide chevron-left */}
            <svg {...iconProps}>
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <span className="w-16 text-center tabular-nums text-bark-muted" aria-live="polite">
            {beat + 1} / {LAST + 1}
          </span>
          <button type="button" onClick={next} disabled={beat === LAST} aria-label="Next" title="Next" className={controlButton}>
            {/* Lucide chevron-right */}
            <svg {...iconProps}>
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
            title={fullscreen ? 'Exit full screen (F)' : 'Full screen (F)'}
            className={`${controlButton} ml-2`}
          >
            {fullscreen ? (
              // Lucide minimize
              <svg {...iconProps}>
                <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </svg>
            ) : (
              // Lucide maximize
              <svg {...iconProps}>
                <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen?.()
}
