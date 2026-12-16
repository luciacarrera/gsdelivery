import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { linkClass } from '../Bibliography'
import { BEATS, type Rect } from './beats'
import { PARCHMENT_BASE, paintParchment } from './parchment'
import { PlacedElement } from './Elements'
import { DRAW, FONT, IMG_BASE, fontsLoaded, PLACED, SECTION, findIssues, label, pad, union, type Placed, type Reveal } from './scene'

const STEP_KEY = 'presentation-step'

// Timings in seconds
const CAMERA = 1.3
// After a camera move, wait for it to mostly settle before drawing
const AFTER_CAMERA = 0.9

const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'])
const PREV_KEYS = new Set(['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'])

const LAST = BEATS.length - 1

// World units of breathing room around a section, and the smallest area a frame may show, so a
// section with a single label isn't blown up to fill the screen
const FRAME_MARGIN = 12
const MIN_FRAME = { w: 420, h: 240 }

// The 3D box (three.js) loads only as the talk nears it, so the opening slides stay light
const CardboardScene = lazy(() => import('../CardboardScene'))
const BOX = PLACED.find((p) => p.type === 'item' && p.item.kind === 'box3d')
const BOX_RECT = BOX?.type === 'item' && BOX.item.kind === 'box3d' ? BOX.item : null
const BOX_PRELOAD = 3 // clicks ahead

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
      // Not full: the 3D box sits in the map's bottom-right corner, where the controls would cover it
      if (b.overview) frame = { rect: pad(all, FRAME_MARGIN), full: false }
      else {
        const area = b.include ? union(bounds.get(sec) ?? b.include, b.include) : (bounds.get(sec) ?? all)
        frame = { rect: atLeast(pad(area, FRAME_MARGIN), MIN_FRAME), full: false }
      }
      frames.set(sec, frame)
    }
    return frame
  })
}

/** Grow a rect about its centre to at least the given size. */
function atLeast([x, y, w, h]: Rect, min: { w: number; h: number }): Rect {
  const W = Math.max(w, min.w)
  const H = Math.max(h, min.h)
  return [x - (W - w) / 2, y - (H - h) / 2, W, H]
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Pans and zooms the world group towards a frame; long hops zoom out on the way so both ends stay in sight. */
function useCamera(target: Frame | undefined, onView: (tx: number, ty: number, s: number) => void) {
  const group = useRef<SVGGElement>(null)
  const view = useRef<View | null>(null)
  const from = useRef<Frame | undefined>(target)

  const apply = useCallback((v: View) => {
    view.current = v
    const vp = viewport()
    const tx = vp.x + vp.w / 2 - v.cx * v.s
    const ty = vp.y + vp.h / 2 - v.cy * v.s
    group.current?.setAttribute('transform', `translate(${tx} ${ty}) scale(${v.s})`)
    onView(tx, ty, v.s)
  }, [onView])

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
  // The 3D box's layer follows the camera; it renders only while some of it is on screen
  const boxLayer = useRef<HTMLDivElement | null>(null)
  const lastView = useRef<[number, number, number] | null>(null)
  const [boxOnScreen, setBoxOnScreen] = useState(false)
  const placeBox = useCallback((tx: number, ty: number, s: number) => {
    lastView.current = [tx, ty, s]
    const el = boxLayer.current
    if (!el || !BOX_RECT) return
    const x = tx + BOX_RECT.x * s
    const y = ty + BOX_RECT.y * s
    const w = BOX_RECT.w * s
    const h = BOX_RECT.h * s
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
    setBoxOnScreen(x < window.innerWidth && y < window.innerHeight && x + w > 0 && y + h > 0)
  }, [])
  const group = useCamera(frames?.[beat], placeBox)
  // The layer mounts a few clicks early, usually without a camera move: place it from the last view
  const boxLayerRef = useCallback(
    (el: HTMLDivElement | null) => {
      boxLayer.current = el
      if (el && lastView.current) placeBox(...lastView.current)
    },
    [placeBox],
  )
  useEffect(() => {
    let live = true
    fontsLoaded().then(() => {
      if (!live || !group.current) return
      setFrames(measureFrames(group.current))
      // ?check lists layout problems (arrows over words or pictures, overlaps) in the corner
      if (new URLSearchParams(window.location.search).has('check')) {
        const issues = findIssues(group.current, new Map(PLACED.map((p) => [p.key, label(p)])))
        setCheck(issues.map((i) => i.text).join('\n') || 'OK')
      }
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

  const boxReveal = BOX ? reveal(BOX) : null
  const boxShown = !!boxReveal?.shown && !!frames
  const boxDelay = boxReveal?.delay ?? 0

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
            <PlacedElement key={p.key} p={p} reveal={reveal(p)} />
          ))}
        </g>
      </svg>

      {BOX && BOX_RECT && beat >= BOX.beat - BOX_PRELOAD && (
        <div
          ref={boxLayerRef}
          className="absolute cursor-grab active:cursor-grabbing"
          style={{
            opacity: boxShown ? 1 : 0,
            pointerEvents: boxShown ? 'auto' : 'none',
            transition: boxShown ? `opacity ${0.6}s ease-out ${boxDelay}s` : 'opacity 0.2s',
          }}
          title="Drag to turn the box"
        >
          <Suspense fallback={null}>
            <CardboardScene flat={false} resetKey={0} active={boxShown && boxOnScreen} closer={0.68} />
          </Suspense>
        </div>
      )}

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
