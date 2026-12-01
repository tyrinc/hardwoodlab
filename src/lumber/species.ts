import type { SpeciesKey } from '../types'

export interface SpeciesDef {
  key: SpeciesKey
  name: string
  /** earlywood RGB */
  early: [number, number, number]
  /** latewood RGB */
  late: [number, number, number]
  /** apparent ring spacing across a flat-sawn face, inches */
  ringSpacing: number
  /** 0..1 strength of latewood lines */
  ringContrast: number
  /** strength of cathedral arching along the face */
  cathedral: number
  /** ring waviness, inches */
  warp: number
  /** open-pore darkening strength */
  poreStrength: number
  /** pore noise frequency [along length, across width] */
  poreScale: [number, number]
  /** low-frequency color patchiness */
  patch: number
  /** maple-style curl shimmer */
  curl: number
  /** cherry pitch flecks per face */
  flecks: number
}

export const SPECIES: Record<SpeciesKey, SpeciesDef> = {
  whiteOak: {
    key: 'whiteOak', name: 'White Oak',
    early: [186, 152, 106], late: [116, 86, 54],
    ringSpacing: 1.0, ringContrast: 0.7, cathedral: 3.2, warp: 0.5,
    poreStrength: 0.35, poreScale: [2.2, 16], patch: 0.1, curl: 0, flecks: 0,
  },
  redOak: {
    key: 'redOak', name: 'Red Oak',
    early: [211, 163, 130], late: [152, 99, 70],
    ringSpacing: 0.9, ringContrast: 0.8, cathedral: 3.6, warp: 0.55,
    poreStrength: 0.5, poreScale: [2.6, 18], patch: 0.09, curl: 0, flecks: 0,
  },
  walnut: {
    key: 'walnut', name: 'Walnut',
    early: [97, 72, 57], late: [61, 44, 35],
    ringSpacing: 0.78, ringContrast: 0.55, cathedral: 2.8, warp: 0.6,
    poreStrength: 0.22, poreScale: [1.8, 12], patch: 0.14, curl: 0, flecks: 0,
  },
  hardMaple: {
    key: 'hardMaple', name: 'Hard Maple',
    early: [233, 217, 186], late: [208, 185, 149],
    ringSpacing: 1.15, ringContrast: 0.4, cathedral: 2.2, warp: 0.4,
    poreStrength: 0.08, poreScale: [1.5, 10], patch: 0.06, curl: 0.05, flecks: 0,
  },
  softMaple: {
    key: 'softMaple', name: 'Soft Maple',
    early: [224, 208, 184], late: [190, 170, 146],
    ringSpacing: 1.3, ringContrast: 0.45, cathedral: 2.4, warp: 0.5,
    poreStrength: 0.1, poreScale: [1.5, 10], patch: 0.12, curl: 0.02, flecks: 0,
  },
  cherry: {
    key: 'cherry', name: 'Cherry',
    early: [186, 122, 88], late: [148, 88, 62],
    ringSpacing: 0.85, ringContrast: 0.5, cathedral: 2.6, warp: 0.45,
    poreStrength: 0.12, poreScale: [2, 12], patch: 0.1, curl: 0, flecks: 70,
  },
  ash: {
    key: 'ash', name: 'Ash',
    early: [212, 186, 140], late: [150, 120, 80],
    ringSpacing: 1.05, ringContrast: 0.75, cathedral: 3.4, warp: 0.5,
    poreStrength: 0.42, poreScale: [2.4, 16], patch: 0.08, curl: 0, flecks: 0,
  },
  hickory: {
    key: 'hickory', name: 'Hickory',
    early: [214, 184, 142], late: [146, 104, 70],
    ringSpacing: 0.95, ringContrast: 0.7, cathedral: 3.0, warp: 0.55,
    poreStrength: 0.36, poreScale: [2.2, 14], patch: 0.2, curl: 0, flecks: 0,
  },
  poplar: {
    key: 'poplar', name: 'Poplar',
    early: [222, 216, 176], late: [178, 180, 132],
    ringSpacing: 1.25, ringContrast: 0.35, cathedral: 2.3, warp: 0.45,
    poreStrength: 0.05, poreScale: [1.5, 10], patch: 0.2, curl: 0, flecks: 0,
  },
}

export const SPECIES_LIST = Object.values(SPECIES)
