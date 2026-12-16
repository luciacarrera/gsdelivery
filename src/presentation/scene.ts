// Shared by the presentation and the layout editor: how beats become placed elements, and the
// layout check. The drawing itself is in Elements.tsx.
import { BEATS, type Beat, type Item, type Link, type Rect } from './beats'

export const IMG_BASE = `${import.meta.env.BASE_URL}presentation/`
// Brush ink on a parchment scroll: sepia ink for the story, vermilion seal ink for the red thread
export const SEPIA = '#5b3a1f'
export const FONT = '"Almendra", Georgia, serif'

/**
 * Resolves once the drawing's font has loaded. Measuring before that (document.fonts.ready alone can
 * resolve before the font is even requested) gives the fallback font's word boxes.
 */
export const fontsLoaded = () =>
  Promise.all([document.fonts.load('italic 700 28px Almendra'), document.fonts.load('italic 400 20px Almendra')]).then(
    () => document.fonts.ready,
  )

// Timings in seconds
export const DRAW = 0.7

/** Each beat's camera section: the index of the last beat at or before it where the camera moved. */
export const SECTION: number[] = BEATS.reduce<number[]>(
  (acc, b, i) => [...acc, b.move || b.overview || i === 0 ? i : acc[i - 1]],
  [],
)

// Layers, bottom to top, so a link never runs over a panel's text and pictures sit on panels
const LAYER: Record<Item['kind'] | 'link', number> = { panel: 0, img: 1, box3d: 1, link: 2, text: 3 }

type Common = { key: string; beat: number; section: number; layer: number }
export type Placed = (Common & { type: 'item'; item: Item }) | (Common & { type: 'link'; link: Link })

export const PLACED: Placed[] = BEATS.flatMap((b: Beat, beat) => [
  ...(b.links ?? []).map(
    (link, i): Placed => ({ key: `l${beat}-${i}`, beat, section: SECTION[beat], layer: LAYER.link, type: 'link', link }),
  ),
  ...(b.items ?? []).map(
    (item, i): Placed => ({ key: `i${beat}-${i}`, beat, section: SECTION[beat], layer: LAYER[item.kind], type: 'item', item }),
  ),
]).sort((a, b) => a.layer - b.layer)

export const pad = ([x, y, w, h]: Rect, m: number): Rect => [x - m, y - m, w + 2 * m, h + 2 * m]

export function union(a: Rect, b: Rect): Rect {
  const x = Math.min(a[0], b[0])
  const y = Math.min(a[1], b[1])
  return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y]
}

export type Reveal = { shown: boolean; delay: number }

export type Issue = { text: string; keys: string[] }

/** A short human label for a placed element. */
export function label(p: Placed): string {
  if (p.type === 'link') return `arrow (click ${p.beat + 1})`
  if (p.item.kind === 'text') return `“${p.item.lines.join(' ')}”`
  if (p.item.kind === 'img') return p.item.alt
  if (p.item.kind === 'box3d') return '3D cardboard box'
  return 'panel'
}

/**
 * Layout problems in the drawing under root: connectors (and their arrowheads) that run over words or
 * a picture, and words or pictures that overlap each other. Pictures are inset to roughly their drawn
 * part; words grow by the ink's half-width plus a hair.
 */
export function findIssues(root: SVGGElement, names: Map<string, string>): Issue[] {
  type Box = { key: string; r: Rect }
  const boxes: Box[] = []
  root.querySelectorAll<SVGGElement>('[data-kind="text"], [data-kind="img"], [data-kind="box3d"]').forEach((el) => {
    const b = el.getBBox()
    const r: Rect =
      el.dataset.kind !== 'text'
        ? // The 3D box's canvas is mostly empty around the box itself
          pad([b.x, b.y, b.width, b.height], -Math.min(b.width, b.height) * (el.dataset.kind === 'box3d' ? 0.2 : 0.1))
        : pad([b.x, b.y, b.width, b.height], 4)
    boxes.push({ key: el.dataset.key!, r })
  })
  const name = (k: string) => names.get(k) ?? k
  const inside = ([x, y, w, h]: Rect, px: number, py: number) => px > x && px < x + w && py > y && py < y + h
  const issues: Issue[] = []
  root.querySelectorAll<SVGPathElement>('path[data-route]').forEach((path) => {
    const key = path.closest<SVGGElement>('[data-key]')!.dataset.key!
    const len = path.getTotalLength()
    const hits = new Set<string>()
    for (let d = 0; d <= len; d += 3) {
      const pt = path.getPointAtLength(d)
      boxes.forEach((b) => inside(b.r, pt.x, pt.y) && hits.add(b.key))
    }
    hits.forEach((hit) =>
      issues.push({
        text: `${path.dataset.route === 'head' ? 'Arrowhead' : 'Arrow'} of ${name(key)} touches ${name(hit)}`,
        keys: [key, hit],
      }),
    )
  })
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => {
      const [ax, ay, aw, ah] = a.r
      const [bx, by, bw, bh] = b.r
      if (ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah)
        issues.push({ text: `${name(a.key)} overlaps ${name(b.key)}`, keys: [a.key, b.key] })
    }),
  )
  return issues
}
