import type { BoardSpec, Defect } from '../types'

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

/**
 * Re-fit defects after the board's width or length changes, so none is left
 * hanging off the board. Footprints shrink to fit, positions clamp inside the
 * face, and wane stays glued to the edge it was placed on (decided against the
 * *previous* width, since that is the board it was placed on).
 */
export function fitDefects(defects: Defect[], prev: BoardSpec, next: BoardSpec): Defect[] {
  if (prev.widthIn === next.widthIn && prev.lengthFt === next.lengthFt) return defects
  const L = next.lengthFt * 12
  const W = next.widthIn
  return defects.map(d => {
    let l = Math.min(d.l, L)
    let w = Math.min(d.w, W)
    // knots and holes stay round
    if (d.type === 'knot' || d.type === 'hole') l = w = Math.min(l, w)
    const x = clamp(d.x, l / 2, L - l / 2)
    const y = d.type === 'wane'
      ? (d.y < prev.widthIn / 2 ? w / 2 : W - w / 2)
      : clamp(d.y, w / 2, W - w / 2)
    return x === d.x && y === d.y && l === d.l && w === d.w ? d : { ...d, x, y, l, w }
  })
}
