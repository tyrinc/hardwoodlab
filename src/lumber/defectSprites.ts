import * as THREE from 'three'
import type { DefectType } from '../types'
import { mulberry32 } from './noise'

function makeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function knotCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const rnd = mulberry32(7001)
  const cx = 128
  const cy = 128

  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 122)
  halo.addColorStop(0, 'rgba(74, 48, 28, 0.5)')
  halo.addColorStop(0.55, 'rgba(90, 60, 34, 0.28)')
  halo.addColorStop(1, 'rgba(90, 60, 34, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 256, 256)

  // distorted growth rings swirling around the knot
  for (let ring = 0; ring < 7; ring++) {
    const base = 34 + ring * 13
    ctx.beginPath()
    for (let a = 0; a <= 42; a++) {
      const ang = (a / 42) * Math.PI * 2
      const r = base + Math.sin(ang * 3 + ring * 1.7) * 4 + rnd() * 3
      const x = cx + Math.cos(ang) * r
      const y = cy + Math.sin(ang) * r * 0.92
      if (a === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.strokeStyle = `rgba(62, 40, 24, ${0.5 - ring * 0.055})`
    ctx.lineWidth = 2.2
    ctx.stroke()
  }

  // dark core
  const core = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 30)
  core.addColorStop(0, '#1c1008')
  core.addColorStop(0.7, '#3a2313')
  core.addColorStop(1, '#4c3018')
  ctx.beginPath()
  for (let a = 0; a <= 40; a++) {
    const ang = (a / 40) * Math.PI * 2
    const r = 27 + Math.sin(ang * 4) * 3 + rnd() * 2.5
    const x = cx + Math.cos(ang) * r
    const y = cy + Math.sin(ang) * r * 0.9
    if (a === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = core
  ctx.fill()

  // fine crack across the core
  ctx.strokeStyle = 'rgba(8, 4, 2, 0.8)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(cx - 22, cy - 4)
  ctx.quadraticCurveTo(cx, cy + 3, cx + 20, cy - 6)
  ctx.stroke()

  // soften the outer boundary
  const fade = ctx.createRadialGradient(cx, cy, 96, cx, cy, 126)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 256, 256)
  ctx.globalCompositeOperation = 'source-over'
  return c
}

function holeCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const cx = 128
  const cy = 128

  const rim = ctx.createRadialGradient(cx, cy, 60, cx, cy, 105)
  rim.addColorStop(0, 'rgba(40, 24, 12, 0.9)')
  rim.addColorStop(0.6, 'rgba(52, 32, 18, 0.5)')
  rim.addColorStop(1, 'rgba(52, 32, 18, 0)')
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, 256, 256)

  const depth = ctx.createRadialGradient(cx, cy + 14, 6, cx, cy, 84)
  depth.addColorStop(0, '#050302')
  depth.addColorStop(0.75, '#0d0805')
  depth.addColorStop(1, '#1c110a')
  ctx.beginPath()
  ctx.ellipse(cx, cy, 84, 80, 0, 0, Math.PI * 2)
  ctx.fillStyle = depth
  ctx.fill()

  // faint light catching the upper inside wall
  ctx.beginPath()
  ctx.ellipse(cx, cy - 8, 70, 62, 0, Math.PI * 1.1, Math.PI * 1.9)
  ctx.strokeStyle = 'rgba(255, 226, 180, 0.10)'
  ctx.lineWidth = 8
  ctx.stroke()
  return c
}

function pithCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 56
  const ctx = c.getContext('2d')!
  const rnd = mulberry32(9001)
  const mid = 28

  // darker heartwood streaks flanking the pith
  ctx.shadowColor = 'rgba(52, 30, 16, 0.9)'
  ctx.shadowBlur = 11
  ctx.strokeStyle = 'rgba(64, 38, 20, 0.5)'
  ctx.lineWidth = 18
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(10, mid)
  for (let x = 42; x <= 502; x += 32) ctx.lineTo(x, mid + (rnd() - 0.5) * 8)
  ctx.stroke()
  ctx.shadowBlur = 0

  // the pith itself: a dark corky rope
  ctx.strokeStyle = 'rgba(24, 12, 6, 0.95)'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(10, mid)
  for (let x = 34; x <= 502; x += 24) ctx.lineTo(x, mid + (rnd() - 0.5) * 7)
  ctx.stroke()

  // corky broken texture along the rope
  for (let x = 16; x < 500; x += 10 + rnd() * 8) {
    const light = rnd() > 0.55
    ctx.fillStyle = light ? 'rgba(120, 78, 44, 0.55)' : 'rgba(8, 4, 2, 0.7)'
    ctx.fillRect(x, mid - 4 + rnd() * 4, 3 + rnd() * 5, 3 + rnd() * 5)
  }

  // small radial checks crossing the pith
  for (let k = 0; k < 6; k++) {
    const x = 30 + rnd() * 450
    ctx.strokeStyle = 'rgba(14, 7, 3, 0.75)'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(x, mid - 9 - rnd() * 7)
    ctx.lineTo(x + (rnd() - 0.5) * 6, mid + 9 + rnd() * 7)
    ctx.stroke()
  }
  return c
}

function waneCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 96
  const ctx = c.getContext('2d')!
  const rnd = mulberry32(11001)

  // bark band along the top edge with an irregular inner boundary
  const boundary: [number, number][] = []
  for (let x = 512; x >= 0; x -= 24) {
    boundary.push([x, 34 + rnd() * 24])
  }
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(512, 0)
  boundary.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  ctx.fillStyle = '#20120a'
  ctx.fill()

  // bark ridge striations across the band
  for (let x = 3; x < 512; x += 5 + rnd() * 6) {
    const light = rnd() > 0.5
    ctx.strokeStyle = light ? 'rgba(104, 68, 38, 0.55)' : 'rgba(6, 3, 1, 0.6)'
    ctx.lineWidth = 2 + rnd() * 2
    ctx.beginPath()
    ctx.moveTo(x, 2 + rnd() * 5)
    ctx.lineTo(x + (rnd() - 0.5) * 6, 26 + rnd() * 22)
    ctx.stroke()
  }

  // hard broken-edge contour where the bark meets sound wood
  ctx.beginPath()
  boundary.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.strokeStyle = 'rgba(8, 4, 2, 0.9)'
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.stroke()

  // shadow falling from the broken edge onto the face
  const grad = ctx.createLinearGradient(0, 40, 0, 84)
  grad.addColorStop(0, 'rgba(30, 17, 9, 0.5)')
  grad.addColorStop(1, 'rgba(30, 17, 9, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 40, 512, 44)

  // fade the strip ends
  const fadeL = ctx.createLinearGradient(0, 0, 40, 0)
  fadeL.addColorStop(0, 'rgba(0,0,0,1)')
  fadeL.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fadeL
  ctx.fillRect(0, 0, 40, 96)
  const fadeR = ctx.createLinearGradient(512, 0, 472, 0)
  fadeR.addColorStop(0, 'rgba(0,0,0,1)')
  fadeR.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = fadeR
  ctx.fillRect(472, 0, 40, 96)
  ctx.globalCompositeOperation = 'source-over'
  return c
}

let sprites: Record<DefectType, THREE.CanvasTexture> | null = null

export function getDefectSprites(): Record<DefectType, THREE.CanvasTexture> {
  if (!sprites) {
    sprites = {
      knot: makeTexture(knotCanvas()),
      hole: makeTexture(holeCanvas()),
      wane: makeTexture(waneCanvas()),
      pith: makeTexture(pithCanvas()),
    }
  }
  return sprites
}

/**
 * Rounded-rectangle outline texture used for cutting overlays and
 * selection/emphasis rings, generated to match the target aspect ratio.
 * An optional label (e.g. the cutting's measurements) is drawn centered.
 */
export function makeHighlightTexture(
  color: string,
  aspect: number,
  fillAlpha: number,
  strokeAlpha: number,
  label?: string,
  size = 512,
  square = false,
): THREE.CanvasTexture {
  const w = size
  const h = Math.round(Math.min(size, Math.max(size * 0.075, size / Math.max(0.2, aspect))))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const lw = size * 0.014
  const r = square ? 0 : Math.min(size * 0.043, h * 0.28)
  const inset = square ? lw / 2 : size * 0.014
  ctx.beginPath()
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, r)
  ctx.fillStyle = hexWithAlpha(color, fillAlpha)
  ctx.fill()
  ctx.strokeStyle = hexWithAlpha(color, strokeAlpha)
  ctx.lineWidth = lw
  ctx.stroke()
  if (label) {
    const fs = Math.min(h * 0.42, size * 0.09)
    // when the canvas height is clamped, the board stretches the texture
    // horizontally — pre-compress the text so it reads undistorted
    const stretch = Math.max(1, aspect / (w / h))
    ctx.font = `600 ${fs}px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(20, 40, 24, 0.45)'
    ctx.shadowBlur = fs * 0.16
    ctx.fillStyle = 'rgba(255, 255, 255, 0.97)'
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.scale(1 / stretch, 1)
    ctx.fillText(label, 0, 0)
    ctx.restore()
    ctx.shadowBlur = 0
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function hexWithAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}
