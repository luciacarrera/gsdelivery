// A painted-scroll backdrop: warm parchment with soft tea stains, paper fibre grain and scorched,
// darkened edges. Painted once onto a canvas (seeded, so it looks the same on every load) and used as
// an image, which costs nothing per frame while the camera moves, unlike a live SVG noise filter.

const W = 1600
const H = 1000
export const PARCHMENT_BASE = '#e7d1a1'

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function paintParchment(): string {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const rand = rng(7)

  ctx.fillStyle = PARCHMENT_BASE
  ctx.fillRect(0, 0, W, H)

  // Large, soft tonal patches: some lighter (sun-bleached), some darker (tea stains)
  for (let i = 0; i < 70; i++) {
    const x = rand() * W
    const y = rand() * H
    const r = 60 + rand() * 260
    const dark = rand() < 0.6
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, dark ? `rgba(150, 100, 45, ${0.05 + rand() * 0.07})` : `rgba(250, 238, 205, ${0.08 + rand() * 0.1})`)
    g.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }

  // Long paper fibres
  for (let i = 0; i < 900; i++) {
    const x = rand() * W
    const y = rand() * H
    const len = 6 + rand() * 30
    const a = rand() * Math.PI
    ctx.strokeStyle = `rgba(110, 70, 30, ${0.03 + rand() * 0.05})`
    ctx.lineWidth = 0.6 + rand() * 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + rand() * 4, y + Math.sin(a) * len * 0.5 + rand() * 4, x + Math.cos(a) * len, y + Math.sin(a) * len)
    ctx.stroke()
  }

  // Fine grain
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 22
    d[i] += n
    d[i + 1] += n * 0.9
    d[i + 2] += n * 0.7
  }
  ctx.putImageData(img, 0, 0)

  // Scorched edges: a darkening vignette, then an uneven burnt rim
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2)
  v.addColorStop(0, 'rgba(0, 0, 0, 0)')
  v.addColorStop(0.75, 'rgba(120, 70, 25, 0.12)')
  v.addColorStop(1, 'rgba(70, 35, 10, 0.4)')
  ctx.fillStyle = v
  ctx.fillRect(0, 0, W, H)
  // Many small, faint scorch marks hugging the rim, so the edge darkens unevenly rather than in spots
  for (let i = 0; i < 700; i++) {
    const side = Math.floor(rand() * 4)
    const t = rand()
    const r = 10 + rand() * 34
    const out = r * (0.2 + rand() * 0.5)
    const x = side === 0 ? t * W : side === 1 ? W + out : side === 2 ? t * W : -out
    const y = side === 0 ? -out : side === 1 ? t * H : side === 2 ? H + out : t * H
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(70, 35, 10, ${0.08 + rand() * 0.14})`)
    g.addColorStop(1, 'rgba(70, 35, 10, 0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }

  return canvas.toDataURL('image/jpeg', 0.9)
}
