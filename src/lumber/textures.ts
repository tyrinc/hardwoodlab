import { fbm2, mulberry32, smoothstep } from './noise'
import type { SpeciesDef } from './species'

const FACE_W = 2048
const FACE_H = 448
const EDGE_W = 1024
const EDGE_H = 96
const END_W = 256
const END_H = 160

function clamp255(x: number): number {
  return x < 0 ? 0 : x > 255 ? 255 : x
}

/** Flat-sawn face: cathedral arches, broken latewood lines, pores, patchiness. */
export function makeFaceCanvas(sp: SpeciesDef, lengthIn: number, widthIn: number, seed: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = FACE_W
  c.height = FACE_H
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(FACE_W, FACE_H)
  const d = img.data
  const rnd = mulberry32(seed)
  const apexX = lengthIn * (0.25 + 0.5 * rnd())
  const slope = (rnd() - 0.5) * 0.6
  const warpRings = (sp.warp * 3) / sp.ringSpacing

  let i = 0
  for (let py = 0; py < FACE_H; py++) {
    const iy = (py / FACE_H) * widthIn
    for (let px = 0; px < FACE_W; px++) {
      const ix = (px / FACE_W) * lengthIn
      const rel = (ix - apexX) / lengthIn
      let t = iy / sp.ringSpacing
        + (sp.cathedral * rel * rel * 5) / sp.ringSpacing
        + (slope * ix) / lengthIn / sp.ringSpacing
        + warpRings * (fbm2(ix * 0.02, iy * 0.15, seed, 3) - 0.5) * 2
        + 0.08 * (fbm2(ix * 0.5, iy * 2.2, seed + 3, 2) - 0.5)
      const ring = t - Math.floor(t)
      // broad earlywood-to-latewood gradient, then a crisp boundary line
      const band = smoothstep(0.15, 0.75, ring) * (1 - smoothstep(0.8, 1.0, ring))
      const line = smoothstep(0.78, 0.88, ring) * (1 - smoothstep(0.92, 0.99, ring))
      const breakup = 0.55 + 0.8 * fbm2(ix * 0.35, iy * 2, seed + 7, 2)
      const late = (band * 0.5 + line * 0.75) * sp.ringContrast * breakup

      const lum = 1 + sp.patch * (fbm2(ix * 0.025, iy * 0.12, seed + 13, 3) - 0.5) * 2
      const streak = 1 + 0.05 * (fbm2(ix * 0.3, iy * 4.5, seed + 19, 2) - 0.5) * 2
      const pv = fbm2(ix * sp.poreScale[0] * 0.7, iy * sp.poreScale[1] * 0.4, seed + 29, 2)
      const pore = pv > 0.68 ? (pv - 0.68) * sp.poreStrength * 5 : 0
      const curl = sp.curl
        ? 1 + sp.curl * Math.sin(ix * 0.55 + fbm2(ix * 0.06, iy * 0.06, seed + 41, 2) * 8)
        : 1

      const f = lum * streak * curl
      d[i++] = clamp255((sp.early[0] + (sp.late[0] - sp.early[0]) * late) * f - pore * 90)
      d[i++] = clamp255((sp.early[1] + (sp.late[1] - sp.early[1]) * late) * f - pore * 80)
      d[i++] = clamp255((sp.early[2] + (sp.late[2] - sp.early[2]) * late) * f - pore * 70)
      d[i++] = 255
    }
  }
  ctx.putImageData(img, 0, 0)

  if (sp.flecks > 0) {
    ctx.fillStyle = 'rgba(58, 30, 22, 0.5)'
    for (let k = 0; k < sp.flecks; k++) {
      ctx.fillRect(rnd() * FACE_W, rnd() * FACE_H, 2 + rnd() * 6, 1 + rnd() * 1.5)
    }
  }
  return c
}

/** Edge grain: tight, nearly straight lines running the length. */
export function makeEdgeCanvas(sp: SpeciesDef, lengthIn: number, thicknessIn: number, seed: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = EDGE_W
  c.height = EDGE_H
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(EDGE_W, EDGE_H)
  const d = img.data
  const rnd = mulberry32(seed)
  const slope = (rnd() - 0.5) * 0.8
  const spacing = sp.ringSpacing * 0.3

  let i = 0
  for (let py = 0; py < EDGE_H; py++) {
    const iy = (py / EDGE_H) * thicknessIn
    for (let px = 0; px < EDGE_W; px++) {
      const ix = (px / EDGE_W) * lengthIn
      let t = iy / spacing
        + (slope * ix) / spacing / lengthIn * 6
        + 0.3 * (fbm2(ix * 0.1, iy * 2, seed, 2) - 0.5)
      const ring = t - Math.floor(t)
      let late = smoothstep(0.5, 0.72, ring) * (1 - smoothstep(0.82, 0.98, ring))
      late *= (0.6 + 0.7 * fbm2(ix * 0.8, iy * 4, seed + 7, 2)) * sp.ringContrast
      const lum = 0.92 * (1 + sp.patch * (fbm2(ix * 0.03, iy * 0.3, seed + 13, 2) - 0.5) * 1.4)
      d[i++] = clamp255((sp.early[0] + (sp.late[0] - sp.early[0]) * late) * lum)
      d[i++] = clamp255((sp.early[1] + (sp.late[1] - sp.early[1]) * late) * lum)
      d[i++] = clamp255((sp.early[2] + (sp.late[2] - sp.early[2]) * late) * lum)
      d[i++] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/** End grain: growth-ring arcs from a tree center below the board. */
export function makeEndCanvas(sp: SpeciesDef, widthIn: number, thicknessIn: number, seed: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = END_W
  c.height = END_H
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(END_W, END_H)
  const d = img.data
  const rnd = mulberry32(seed)
  const cx = widthIn * (0.2 + 0.6 * rnd())
  const cy = -widthIn * (0.5 + 0.7 * rnd())
  const spacing = sp.ringSpacing * 0.45

  let i = 0
  for (let py = 0; py < END_H; py++) {
    const iy = (py / END_H) * thicknessIn
    for (let px = 0; px < END_W; px++) {
      const ix = (px / END_W) * widthIn
      const dist = Math.hypot(ix - cx, iy - cy)
      let t = dist / spacing + 0.5 * (fbm2(ix * 0.8, iy * 0.8, seed, 2) - 0.5)
      const ring = t - Math.floor(t)
      let late = smoothstep(0.5, 0.72, ring) * (1 - smoothstep(0.82, 0.98, ring))
      late *= Math.min(1, sp.ringContrast * 1.25)
      const lum = 0.78 * (1 + 0.12 * (fbm2(ix * 1.4, iy * 1.4, seed + 13, 2) - 0.5) * 2)
      d[i++] = clamp255((sp.early[0] + (sp.late[0] - sp.early[0]) * late) * lum)
      d[i++] = clamp255((sp.early[1] + (sp.late[1] - sp.early[1]) * late) * lum)
      d[i++] = clamp255((sp.early[2] + (sp.late[2] - sp.early[2]) * late) * lum)
      d[i++] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}
