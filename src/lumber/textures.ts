import { fbm2, hash2, mulberry32, smoothstep } from './noise'
import type { SpeciesDef } from './species'

const FACE_W = 4096
const FACE_H = 448
const EDGE_W = 2048
const EDGE_H = 96
const END_W = 256
const END_H = 160

function clamp255(x: number): number {
  return x < 0 ? 0 : x > 255 ? 255 : x
}

export interface FaceCanvases {
  color: HTMLCanvasElement
  /** height for the bump map: saw marks and torn fibres only */
  height: HTMLCanvasElement
}

/**
 * Per-board colour drift: no two boards of a species come off the saw the
 * same shade (the reference Walnut pack ranges from grey-tan to near brown).
 */
function boardTint(seed: number): [number, number, number] {
  const r = mulberry32(seed * 31 + 7)
  const lum = 0.9 + 0.2 * r()
  const warm = (r() - 0.5) * 0.06
  return [lum * (1 + warm), lum, lum * (1 - warm)]
}

/**
 * Rough-sawn surface, shared by faces and edges: band-saw marks running
 * across the board, torn-fibre fuzz, and pale dusty patches. Returns a
 * brightness multiplier and a height value (0..1).
 */
function roughSurface(
  ix: number, iy: number, px: number, py: number,
  seed: number, sawSpacing: number, sawTilt: number, sawPhase: number, sawDepth: number,
): [number, number] {
  // band-saw marks: lines across the width that wander a little, with uneven
  // spacing and depth; some cuts bite hard, others barely show
  const u = (ix + sawTilt * iy) / sawSpacing + sawPhase + 0.6 * fbm2(ix * 0.05, iy * 0.35, seed + 47, 2)
  const cut = Math.floor(u)
  const p = u - cut
  const bite = 0.25 + 0.75 * hash2(cut, 0, seed + 43)
  const zone = smoothstep(0.25, 0.75, fbm2(ix * 0.03, iy * 0.3, seed + 49, 2))
  const groove = smoothstep(0.0, 0.18, p) * (1 - smoothstep(0.18, 0.55, p))
  const lip = smoothstep(0.6, 0.8, p) * (1 - smoothstep(0.8, 1.0, p))
  // a cut skips where the teeth ride over harder fibre
  const skip = smoothstep(0.3, 0.6, fbm2(ix * 0.6, iy * 2.5, seed + 45, 2))
  const mark = (groove - 0.4 * lip) * sawDepth * bite * (0.35 + 0.9 * zone) * (0.25 + 0.75 * skip)

  // torn fibres: fine speckle plus short streaks along the grain
  const speck = hash2(px, py, seed + 51) - 0.5
  const fibre = fbm2(ix * 3.2, iy * 26, seed + 53, 2) - 0.5
  // pale dusty patches where the surface fibres are lifted
  const chalk = smoothstep(0.58, 0.8, fbm2(ix * 0.035, iy * 0.9, seed + 59, 3))

  const bright = 1 - 0.1 * mark + 0.08 * speck + 0.09 * fibre + 0.07 * chalk
  const height = 0.5 - 0.45 * mark + 0.12 * speck + 0.15 * fibre
  return [bright, height]
}

/** Flat-sawn rough face: cathedral arches, broken latewood lines, sapwood, saw marks. */
export function makeFaceCanvas(sp: SpeciesDef, lengthIn: number, widthIn: number, seed: number): FaceCanvases {
  const c = document.createElement('canvas')
  c.width = FACE_W
  c.height = FACE_H
  const h = document.createElement('canvas')
  h.width = FACE_W
  h.height = FACE_H
  const img = c.getContext('2d')!.createImageData(FACE_W, FACE_H)
  const himg = h.getContext('2d')!.createImageData(FACE_W, FACE_H)
  const d = img.data
  const hd = himg.data
  const rnd = mulberry32(seed)
  // The face is a flat cut through a cone of growth rings. Where the cut
  // climbs away from the pith along the length, rings exit the face and
  // draw nested cathedral arches; toward the edges they bunch into straight grain.
  const ringW = sp.ringSpacing * 0.24
  const pithY = widthIn * (0.15 + 0.7 * rnd())
  const h0 = 1.2 + 4 * rnd()
  const taper = (rnd() < 0.5 ? -1 : 1) * (0.006 + 0.012 * rnd()) * sp.cathedral
  const wob = 0.25 + 0.6 * rnd()
  const warpRings = (sp.warp * 0.8) / ringW
  const tint = boardTint(seed)
  const cutH = new Float32Array(FACE_W)

  // sapwood band along one edge, with a wavy boundary
  const hasSap = rnd() < sp.sapChance
  const sapSide = rnd() < 0.5 ? 0 : 1
  const sapBase = widthIn * (0.12 + 0.22 * rnd())
  const sapEdge = new Float32Array(FACE_W)

  // saw marks: per-column spacing wander and depth, computed once
  const sawSpacing = 0.22 + 0.08 * rnd()
  const sawTilt = (rnd() - 0.5) * 0.16
  const sawPhase = new Float32Array(FACE_W)
  const sawDepth = new Float32Array(FACE_W)
  for (let px = 0; px < FACE_W; px++) {
    const ix = (px / FACE_W) * lengthIn
    sawPhase[px] = 1.5 * fbm2(ix * 0.05, 0.5, seed + 61, 2)
    sawDepth[px] = 0.35 + 0.9 * fbm2(ix * 0.04, 1.5, seed + 67, 2)
    sapEdge[px] = sapBase * (0.6 + 0.8 * fbm2(ix * 0.03, 2.5, seed + 71, 3))
    const climb = h0 + taper * (ix - lengthIn / 2) + wob * (fbm2(ix * 0.02, 3.5, seed + 73, 3) - 0.5) * 4
    cutH[px] = Math.max(0.3, Math.abs(climb))
  }

  let i = 0
  for (let py = 0; py < FACE_H; py++) {
    const iy = (py / FACE_H) * widthIn
    const fromSapEdge = sapSide === 0 ? iy : widthIn - iy
    for (let px = 0; px < FACE_W; px++) {
      const ix = (px / FACE_W) * lengthIn
      const dy = iy - pithY
      const radius = Math.sqrt(dy * dy + cutH[px] * cutH[px])
      let t = radius / ringW
        + warpRings * (fbm2(ix * 0.02, iy * 0.15, seed, 3) - 0.5) * 2
        + 0.08 * (fbm2(ix * 0.5, iy * 2.2, seed + 3, 2) - 0.5)
      // growth years differ: uneven ring widths
      t += 1.4 * fbm2(t * 0.22, 0.5, seed + 5, 2)
      const ring = t - Math.floor(t)
      // broad earlywood-to-latewood gradient, then a crisp boundary line
      const band = smoothstep(0.15, 0.75, ring) * (1 - smoothstep(0.8, 1.0, ring))
      const line = smoothstep(0.78, 0.88, ring) * (1 - smoothstep(0.92, 0.99, ring))
      const breakup = 0.55 + 0.8 * fbm2(ix * 0.35, iy * 2, seed + 7, 2)
      const late = (band * 0.55 + line * 0.5) * sp.ringContrast * breakup

      const lum = 1 + sp.patch * (fbm2(ix * 0.025, iy * 0.12, seed + 13, 3) - 0.5) * 2
      const pv = fbm2(ix * sp.poreScale[0] * 0.7, iy * sp.poreScale[1] * 0.4, seed + 29, 2)
      const pore = pv > 0.68 ? (pv - 0.68) * sp.poreStrength * 2.5 : 0
      const curl = sp.curl
        ? 1 + sp.curl * Math.sin(ix * 0.55 + fbm2(ix * 0.06, iy * 0.06, seed + 41, 2) * 8)
        : 1
      const [bright, height] = roughSurface(ix, iy, px, py, seed, sawSpacing, sawTilt, sawPhase[px], sawDepth[px])

      let r = sp.early[0] + (sp.late[0] - sp.early[0]) * late
      let g = sp.early[1] + (sp.late[1] - sp.early[1]) * late
      let b = sp.early[2] + (sp.late[2] - sp.early[2]) * late
      if (hasSap) {
        const s = 1 - smoothstep(sapEdge[px] - 0.6, sapEdge[px] + 0.6, fromSapEdge)
        r += (sp.sap[0] - r) * s
        g += (sp.sap[1] - g) * s
        b += (sp.sap[2] - b) * s
      }

      const f = lum * curl * bright
      d[i] = clamp255(r * f * tint[0] - pore * 90)
      d[i + 1] = clamp255(g * f * tint[1] - pore * 80)
      d[i + 2] = clamp255(b * f * tint[2] - pore * 70)
      d[i + 3] = 255
      const hv = clamp255(height * 255)
      hd[i] = hv
      hd[i + 1] = hv
      hd[i + 2] = hv
      hd[i + 3] = 255
      i += 4
    }
  }
  c.getContext('2d')!.putImageData(img, 0, 0)
  h.getContext('2d')!.putImageData(himg, 0, 0)

  if (sp.flecks > 0) {
    const ctx = c.getContext('2d')!
    ctx.fillStyle = 'rgba(58, 30, 22, 0.45)'
    for (let k = 0; k < sp.flecks; k++) {
      ctx.fillRect(rnd() * FACE_W, rnd() * FACE_H, 3 + rnd() * 10, 1 + rnd() * 1.5)
    }
  }
  return { color: c, height: h }
}

/** Rough edge: tight grain lines running the length, with edger saw marks. */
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
  const tint = boardTint(seed - 211)
  const sawSpacing = 0.24 + 0.06 * rnd()

  let i = 0
  for (let py = 0; py < EDGE_H; py++) {
    const iy = (py / EDGE_H) * thicknessIn
    for (let px = 0; px < EDGE_W; px++) {
      const ix = (px / EDGE_W) * lengthIn
      const t = iy / spacing
        + (slope * ix) / spacing / lengthIn * 6
        + 0.3 * (fbm2(ix * 0.1, iy * 2, seed, 2) - 0.5)
      const ring = t - Math.floor(t)
      let late = smoothstep(0.5, 0.72, ring) * (1 - smoothstep(0.82, 0.98, ring))
      late *= (0.6 + 0.7 * fbm2(ix * 0.8, iy * 4, seed + 7, 2)) * sp.ringContrast
      const lum = 0.92 * (1 + sp.patch * (fbm2(ix * 0.03, iy * 0.3, seed + 13, 2) - 0.5) * 1.4)
      const [bright] = roughSurface(ix, iy, px, py, seed, sawSpacing, 0, 0, 0.8)
      const f = lum * bright
      d[i++] = clamp255((sp.early[0] + (sp.late[0] - sp.early[0]) * late) * f * tint[0])
      d[i++] = clamp255((sp.early[1] + (sp.late[1] - sp.early[1]) * late) * f * tint[1])
      d[i++] = clamp255((sp.early[2] + (sp.late[2] - sp.early[2]) * late) * f * tint[2])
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
      const t = dist / spacing + 0.5 * (fbm2(ix * 0.8, iy * 0.8, seed, 2) - 0.5)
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
