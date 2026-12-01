export type SpeciesKey =
  | 'whiteOak' | 'redOak' | 'walnut' | 'hardMaple' | 'softMaple'
  | 'cherry' | 'ash' | 'hickory' | 'poplar'

// 'pith' is the merged linear-separation mark: it stands in for split, check,
// and pith, which the grading engine already treats identically (each just
// blocks its own footprint). One bold, resizable mark for all three.
export type DefectType = 'knot' | 'hole' | 'wane' | 'pith'

export type Face = 1 | 2

export interface BoardSpec {
  species: SpeciesKey
  thicknessIn: number
  widthIn: number
  lengthFt: number
}

/** Position and footprint in face coordinates: x along length, y across width, inches. */
export interface Defect {
  id: string
  type: DefectType
  face: Face
  x: number
  y: number
  /** footprint along the length, inches */
  l: number
  /** footprint across the width, inches */
  w: number
  /** small visual-only rotation, radians */
  rot: number
}

export const DEFECT_LABEL: Record<DefectType, string> = {
  knot: 'Knot',
  hole: 'Hole',
  wane: 'Wane',
  pith: 'Split / Check / Pith',
}

export const DEFECT_BASE_SIZE: Record<DefectType, { w: number; l: number }> = {
  knot: { w: 2.4, l: 2.4 },
  hole: { w: 1.4, l: 1.4 },
  wane: { w: 1.5, l: 26 },
  pith: { w: 0.8, l: 26 },
}
