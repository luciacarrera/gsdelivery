// The backdrop of images/myc3234.png: light, smooth parchment that warms toward the edges and darkens
// most in the corners, with a fine paper grain. Painted once onto a canvas (seeded, so it looks the same on every load) and used as
// an image, which costs nothing per frame while the camera moves, unlike a live SVG noise filter.

const W = 1600
const H = 1000
export const PARCHMENT_BASE = '#ebd6aa'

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

  // One elliptical wash from the light centre to the warm corners (colours sampled from the picture)
  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.scale(1, H / W)
  const R = (W / 2) * Math.SQRT2
  const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, R)
  wash.addColorStop(0, '#f6e8c9')
  wash.addColorStop(0.5, '#eedab1')
  wash.addColorStop(0.72, '#e5cda2')
  wash.addColorStop(1, '#cfa772')
  ctx.fillStyle = wash
  ctx.fillRect(-R, -R, 2 * R, 2 * R)
  ctx.restore()

  // A few faint paper fibres
  for (let i = 0; i < 400; i++) {
    const x = rand() * W
    const y = rand() * H
    const len = 6 + rand() * 24
    const a = rand() * Math.PI
    ctx.strokeStyle = `rgba(140, 100, 50, ${0.015 + rand() * 0.025})`
    ctx.lineWidth = 0.6 + rand() * 0.6
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
    ctx.stroke()
  }

  // Fine grain
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 16
    d[i] += n
    d[i + 1] += n * 0.9
    d[i + 2] += n * 0.7
  }
  ctx.putImageData(img, 0, 0)

  return canvas.toDataURL('image/jpeg', 0.9)
}
