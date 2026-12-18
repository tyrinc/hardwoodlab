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
  /** colour of the band along one edge: pale sapwood, or brown heart in Maple */
  sap: [number, number, number]
  /** chance (0..1) a face shows that band */
  sapChance: number
}

export const SPECIES: Record<SpeciesKey, SpeciesDef> = {
  whiteOak: {
    key: 'whiteOak', name: 'White Oak',
    early: [176, 152, 116], late: [124, 102, 74],
    ringSpacing: 1.0, ringContrast: 0.7, cathedral: 3.2, warp: 0.5,
    poreStrength: 0.35, poreScale: [2.2, 16], patch: 0.1, curl: 0, flecks: 0,
    sap: [204, 186, 154], sapChance: 0.3,
  },
  redOak: {
    key: 'redOak', name: 'Red Oak',
    early: [196, 162, 136], late: [146, 110, 86],
    ringSpacing: 0.9, ringContrast: 0.8, cathedral: 3.6, warp: 0.55,
    poreStrength: 0.5, poreScale: [2.6, 18], patch: 0.09, curl: 0, flecks: 0,
    sap: [214, 192, 160], sapChance: 0.3,
  },
  walnut: {
    key: 'walnut', name: 'Walnut',
    early: [156, 130, 110], late: [104, 82, 66],
    ringSpacing: 0.78, ringContrast: 0.45, cathedral: 2.8, warp: 0.6,
    poreStrength: 0.22, poreScale: [1.8, 12], patch: 0.16, curl: 0, flecks: 0,
    sap: [180, 154, 128], sapChance: 0.6,
  },
  hardMaple: {
    key: 'hardMaple', name: 'Hard Maple',
    early: [226, 210, 180], late: [200, 180, 146],
    ringSpacing: 1.15, ringContrast: 0.4, cathedral: 2.2, warp: 0.4,
    poreStrength: 0.08, poreScale: [1.5, 10], patch: 0.06, curl: 0.05, flecks: 0,
    sap: [170, 132, 98], sapChance: 0.4,
  },
  softMaple: {
    key: 'softMaple', name: 'Soft Maple',
    early: [218, 202, 176], late: [184, 164, 138],
    ringSpacing: 1.3, ringContrast: 0.45, cathedral: 2.4, warp: 0.5,
    poreStrength: 0.1, poreScale: [1.5, 10], patch: 0.12, curl: 0.02, flecks: 0,
    sap: [166, 136, 108], sapChance: 0.3,
  },
  cherry: {
    key: 'cherry', name: 'Cherry',
    early: [196, 146, 114], late: [156, 106, 80],
    ringSpacing: 0.85, ringContrast: 0.5, cathedral: 2.6, warp: 0.45,
    poreStrength: 0.12, poreScale: [2, 12], patch: 0.1, curl: 0, flecks: 70,
    sap: [214, 190, 152], sapChance: 0.6,
  },
  ash: {
    key: 'ash', name: 'Ash',
    early: [210, 192, 154], late: [152, 130, 92],
    ringSpacing: 1.05, ringContrast: 0.75, cathedral: 3.4, warp: 0.5,
    poreStrength: 0.42, poreScale: [2.4, 16], patch: 0.08, curl: 0, flecks: 0,
    sap: [222, 208, 178], sapChance: 0,
  },
  hickory: {
    key: 'hickory', name: 'Hickory',
    early: [204, 176, 138], late: [142, 104, 74],
    ringSpacing: 0.95, ringContrast: 0.7, cathedral: 3.0, warp: 0.55,
    poreStrength: 0.36, poreScale: [2.2, 14], patch: 0.2, curl: 0, flecks: 0,
    sap: [226, 212, 180], sapChance: 0.7,
  },
  poplar: {
    key: 'poplar', name: 'Poplar',
    early: [210, 206, 170], late: [172, 172, 130],
    ringSpacing: 1.25, ringContrast: 0.35, cathedral: 2.3, warp: 0.45,
    poreStrength: 0.05, poreScale: [1.5, 10], patch: 0.2, curl: 0, flecks: 0,
    sap: [228, 222, 194], sapChance: 0.6,
  },
}

export const SPECIES_LIST = Object.values(SPECIES)
