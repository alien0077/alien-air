// Procedural seamless PBR texture sets (albedo, bump, roughness) for hero landmarks.
// Generated once on demand and cached so all landmarks stay single-pass 60 FPS.
import * as T from 'three'

const cache = new Map()
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
function hash2(x, y, seed) {
  let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
}
function vnoise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed)
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, y, seed, oct = 4) {
  let sum = 0, amp = 0.5, freq = 1
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(x * freq, y * freq, seed + i * 19)
    freq *= 2.02; amp *= 0.5
  }
  return sum
}
function makeCanvas(size = 512) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return [c, c.getContext('2d')]
}
function tex(c, srgb = false, repeat = 1) {
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = 8
  if (srgb) t.colorSpace = T.SRGBColorSpace
  return t
}

export function pbrMaps(kind, repeat = 2) {
  const key = kind + ':' + repeat
  if (cache.has(key)) return cache.get(key)
  const size = 512
  const [ac, ax] = makeCanvas(size)
  const [bc, bx] = makeCanvas(size)
  const [rc, rx] = makeCanvas(size)
  const ai = ax.createImageData(size, size)
  const bi = bx.createImageData(size, size)
  const ri = rx.createImageData(size, size)
  const R = rng(kind === 'limestone' ? 101 : kind === 'copper' ? 202 : kind === 'granite' ? 303 : 404)

  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const idx = (y * size + x) * 4
      let ar = 210, ag = 185, ab = 145, h = 0.5, rough = 0.88

      if (kind === 'limestone') {
        // Real Giza sedimentary limestone: horizontal strata, wind erosion pits, warm honey/ochre variation
        const warp = fbm(u * 6, v * 6, 11, 3) * 0.08
        const s1 = Math.sin((v + warp) * Math.PI * 16) * 0.5 + 0.5
        const s2 = Math.sin((v + warp * 0.6) * Math.PI * 44) * 0.5 + 0.5
        const grit = fbm(u * 28, v * 28, 37, 4)
        const pits = fbm(u * 64, v * 64, 71, 2)
        const streak = fbm(u * 14, v * 2.5, 93, 3)
        const pitDark = pits < 0.34 ? (0.34 - pits) * 1.65 : 0
        h = Math.max(0, Math.min(1, 0.35 * s1 + 0.2 * s2 + 0.35 * grit - pitDark * 0.5))
        // Keep albedo luminance near white (~0.92) so it multiplies cleanly with sculpted vertex colors!
        const shade = Math.min(1.06, Math.max(0.45, 0.86 + 0.16 * s1 + 0.10 * s2 + 0.14 * (grit - 0.5) - 0.10 * (streak - 0.5) - pitDark * 0.35))
        ar = 252 * shade
        ag = 242 * shade
        ab = 222 * shade
        rough = Math.min(1, 0.84 + 0.14 * (1 - s1) + pitDark * 0.12)
      } else if (kind === 'granite') {
        // Chiselled ashlar granite blocks with mortar seams, mineral speckle, rainwater darkening
        const rows = 8, cols = 4
        const row = Math.floor(v * rows)
        const off = (row % 2) * 0.5
        const bu = (u * cols + off) % 1
        const bv = (v * rows) % 1
        const edge = Math.min(bu, 1 - bu, bv * 0.7, (1 - bv) * 0.7)
        const mortar = edge < 0.032 ? 1 : 0
        const blockTint = 0.88 + 0.22 * hash2(Math.floor(u * cols + off), row, 5)
        const speck = fbm(u * 70, v * 70, 29, 3)
        const rain = fbm(u * 9, v * 2.2, 61, 3)
        h = mortar ? 0.12 : 0.45 + 0.4 * speck + 0.15 * Math.min(1, edge * 10)
        const shade = Math.min(1.08, (mortar ? 0.56 : blockTint * (0.86 + 0.22 * speck)) * (0.90 + 0.18 * rain))
        ar = 244 * shade; ag = 238 * shade; ab = 228 * shade
        rough = mortar ? 0.98 : 0.76 + 0.2 * (1 - speck)
      } else if (kind === 'copper') {
        // Hammered Statue of Liberty patina copper plates with riveted seams & verdigris rainwater streaks
        const rows = 10, cols = 6
        const bu = (u * cols) % 1, bv = (v * rows) % 1
        const seam = bu < 0.025 || bv < 0.025 ? 1 : 0
        const streak = fbm(u * 18, v * 3.0, 41, 4)
        const ox = fbm(u * 26, v * 26, 83, 3)
        const tint = Math.min(1.08, Math.max(0.55, 0.92 + 0.24 * ox - 0.14 * streak - (seam ? 0.28 : 0)))
        h = seam ? 0.18 : 0.48 + 0.3 * ox + 0.12 * streak
        ar = 225 * tint
        ag = 248 * tint
        ab = 238 * tint
        rough = Math.min(1, 0.54 + 0.26 * streak + (seam ? 0.25 : 0))
      } else if (kind === 'ceramic') {
        // Sydney Opera House glazed chevron tile panels (matte cream vs satin white)
        const tileU = (u * 28) % 1, tileV = (v * 28) % 1
        const seam = tileU < 0.04 || tileV < 0.04 ? 1 : 0
        const n = fbm(u * 22, v * 22, 13, 2)
        const isGlaze = ((Math.floor(u * 14) + Math.floor(v * 14)) % 2) === 0
        const shade = seam ? 0.68 : (isGlaze ? 1.0 : 0.93) * (0.94 + 0.08 * n)
        h = seam ? 0.18 : isGlaze ? 0.78 : 0.62
        ar = 248 * shade; ag = 243 * shade; ab = 230 * shade
        rough = seam ? 0.92 : isGlaze ? 0.22 : 0.52
      } else {
        const g = fbm(u * 24, v * 24, 17, 4)
        h = g; ar = ag = ab = 200 * (0.8 + 0.3 * g); rough = 0.85
      }
      const micro = (R() - 0.5) * 8
      ai.data[idx] = Math.min(255, Math.max(0, ar + micro))
      ai.data[idx + 1] = Math.min(255, Math.max(0, ag + micro))
      ai.data[idx + 2] = Math.min(255, Math.max(0, ab + micro))
      ai.data[idx + 3] = 255
      const bh = Math.round(Math.max(0, Math.min(255, h * 255)))
      bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = bh; bi.data[idx + 3] = 255
      const rv = Math.round(Math.max(0, Math.min(255, rough * 255)))
      ri.data[idx] = ri.data[idx + 1] = ri.data[idx + 2] = rv; ri.data[idx + 3] = 255
    }
  }
  ax.putImageData(ai, 0, 0)
  bx.putImageData(bi, 0, 0)
  rx.putImageData(ri, 0, 0)
  const out = { map: tex(ac, true, repeat), bumpMap: tex(bc, false, repeat), roughnessMap: tex(rc, false, repeat) }
  cache.set(key, out)
  return out
}
