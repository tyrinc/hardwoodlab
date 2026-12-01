import { describe, expect, it } from 'vitest'
import { gradeBoard, fmtCut, fmtIn, fmtLenFt, RULES, type Cutting } from './grading'
import { mulberry32 } from './noise'
import type { BoardSpec, Defect, DefectType, Face } from '../types'

const board = (widthIn: number, lengthFt: number, thicknessIn = 1): BoardSpec =>
  ({ species: 'whiteOak', thicknessIn, widthIn, lengthFt })

let seq = 0
/** a defect by its footprint: x0..x1 along the length, y0..y1 across the width, inches */
const defect = (type: DefectType, face: Face, x0: number, x1: number, y0: number, y1: number): Defect =>
  ({ id: `d${seq++}`, type, face, x: (x0 + x1) / 2, y: (y0 + y1) / 2, l: x1 - x0, w: y1 - y0, rot: 0 })
const bothFaces = (type: DefectType, x0: number, x1: number, y0: number, y1: number) =>
  [defect(type, 1, x0, x1, y0, y1), defect(type, 2, x0, x1, y0, y1)]

const overlaps = (a: { x: number; y: number; l: number; w: number }, b: typeof a) =>
  a.x < b.x + b.l - 1e-9 && b.x < a.x + a.l - 1e-9 && a.y < b.y + b.w - 1e-9 && b.y < a.y + a.w - 1e-9
const footprint = (d: Defect) => ({ x: d.x - d.l / 2, y: d.y - d.w / 2, l: d.l, w: d.w })

describe('measurements', () => {
  it('rounds Surface Measure to a whole foot and tallies board feet from it', () => {
    const g = gradeBoard(board(8, 10), [])
    expect(g.sm).toBe(7) // 6.67 rounds up
    expect(g.boardFeet).toBe(7)
    expect(g.boardFeetExact).toBeCloseTo(6.667, 3)
  })

  it('multiplies the rounded SM by thickness for thicker stock', () => {
    expect(gradeBoard(board(8, 10, 1.25), []).boardFeet).toBe(9) // 7 x 1.25 = 8.75
    expect(gradeBoard(board(8, 10, 2), []).boardFeet).toBe(14)
  })
})

describe('board size limits', () => {
  it('grades a clear full-size board FAS', () => {
    expect(gradeBoard(board(8, 10), []).finalName).toBe('FAS')
    expect(gradeBoard(board(6, 8), []).finalName).toBe('FAS')
  })

  it('drops a clear board under 6" x 8\' to Selects', () => {
    expect(gradeBoard(board(5, 8), []).finalName).toBe('Selects')
    expect(gradeBoard(board(8, 6), []).finalName).toBe('Selects')
  })

  it('drops a clear board under 4" x 6\' to #1C', () => {
    expect(gradeBoard(board(3.5, 8), []).finalName).toBe('#1C')
    expect(gradeBoard(board(8, 5), []).finalName).toBe('#1C')
  })
})

describe('faces', () => {
  it('grades FAS1F when only the back carries defects', () => {
    const g = gradeBoard(board(8, 10), [defect('knot', 2, 28.5, 31.5, 2.5, 5.5), defect('knot', 2, 78.5, 81.5, 2.5, 5.5)])
    expect(g.finalName).toBe('FAS1F')
    expect(g.gradedFace).toBe(1)
    expect(g.back?.face).toBe(2)
    expect(g.back?.name).toBe('#1C')
  })

  it('judges Common grades on the poorer face', () => {
    // face 1 is riddled, face 2 is clear: the back is too poor for FAS1F
    const knots = Array.from({ length: 9 }, (_, i) => defect('knot', 1, 6 + i * 12, 9 + i * 12, 2.5, 5.5))
    const g = gradeBoard(board(8, 10), knots)
    expect(g.gradedFace).toBe(1)
    expect(['#2AC', '#3AC', 'Below Grade']).toContain(g.finalName)
  })

  it('falls below grade when almost nothing is clear', () => {
    const knots = Array.from({ length: 8 }, (_, i) => defect('knot', 1, 2 + i * 6, 4 + i * 6, 0, 4))
    expect(gradeBoard(board(4, 4), knots).finalName).toBe('Below Grade')
  })
})

describe('wane', () => {
  it('admits wane up to half the edge for FAS', () => {
    const g = gradeBoard(board(8, 10), [defect('wane', 1, 0, 60, 0, 1.5)])
    expect(g.finalName).toBe('FAS')
    expect(g.checks.some(c => c.text.includes('Wane within the FAS allowance'))).toBe(true)
  })

  it('counts wane longer than half the edge against the cuttings, on both faces', () => {
    const g = gradeBoard(board(6, 10), [defect('wane', 1, 0, 90, 0, 2)])
    expect(g.finalName).not.toBe('FAS')
    expect(g.finalName).not.toBe('FAS1F')
  })
})

describe('wane on the other face', () => {
  it('blocks the same physical edge, which is the far edge as seen from the back', () => {
    // 2" of wane the full length of Face 1's near edge, plus a knot on Face 2 so
    // Face 2 is the poorer face and its cuttings are the ones reported
    const g = gradeBoard(board(8, 10), [defect('wane', 1, 0, 120, 0, 2), defect('knot', 2, 58, 62, 1, 5)])
    expect(g.gradedFace).toBe(2)
    expect(g.cuttings.length).toBeGreaterThan(0)
    for (const c of g.cuttings) expect(c.y + c.w).toBeLessThanOrEqual(6)
  })

  it('totals wane per physical edge across both faces', () => {
    // 40" on Face 1's near edge and 40" on Face 2's far edge are the same edge:
    // 80" of a 120" board, over the half-length allowance
    const g = gradeBoard(board(8, 10), [defect('wane', 1, 0, 40, 0, 1.5), defect('wane', 2, 80, 120, 6.5, 8)])
    expect(g.checks.some(c => c.text.includes('Wane within the FAS allowance'))).toBe(false)
    // on opposite edges, each is within the allowance
    const h = gradeBoard(board(8, 10), [defect('wane', 1, 0, 40, 0, 1.5), defect('wane', 2, 80, 120, 0, 1.5)])
    expect(h.checks.some(c => c.text.includes('Wane within the FAS allowance'))).toBe(true)
  })
})

describe('cuttings allowed', () => {
  it('caps the count at 4 for FAS, 5 for #1C and 7 for #2AC on large boards', () => {
    const sm19 = (rule: string) => RULES.find(r => r.name === rule)!.maxCuts(19)
    expect(sm19('FAS')).toBe(4)
    expect(sm19('#1C')).toBe(5) // (19 + 1) / 3 would allow 6
    expect(sm19('#2AC')).toBe(7) // 19 / 2 would allow 9
    expect(RULES.find(r => r.name === '#1C')!.maxCuts(8)).toBe(3)
  })
})

describe('yield wording', () => {
  // 6.5" x 8' is SM 4.33, rounded to 4: FAS needs 40 units of a 52-unit face.
  // A 20" end defect leaves 41.2 units, which passes at only 79% of the face.
  const g = gradeBoard(board(6.5, 8), bothFaces('knot', 76, 96, 0, 6.5))

  it('passes on units against the rounded-SM requirement', () => {
    expect(g.finalName).toBe('FAS')
    expect(g.yieldPct).toBeLessThan(83)
  })

  it('states that requirement in units, so the text never contradicts the grade', () => {
    const line = g.checks.find(c => c.text.includes('clear cutting units'))!
    expect(line.ok).toBe(true)
    expect(line.text).toContain('41.2 clear cutting units')
    expect(line.text).toContain('FAS needs 40 (83⅓% of SM 4)')
    expect(g.steps.at(-1)!.caption).not.toContain('comfortably')
  })
})

describe('cutting search', () => {
  it('prefers two full-width cuttings over one long strip', () => {
    // 8" x 12', SM 8: FAS allows 2 cuttings and needs 80 units. A split at one
    // end and a knot mid-board. The single largest rectangle is a 4"-wide strip
    // the full length past the split, which strands the rest; two full-width
    // cuttings either side of the knot make FAS.
    const g = gradeBoard(board(8, 12), [...bothFaces('pith', 0, 14, 2.5, 3.5), ...bothFaces('knot', 78.75, 81.25, 4.25, 6.75)])
    expect(g.finalName).toBe('FAS')
    expect(g.cuttings).toHaveLength(2)
    expect(g.cuttings.every(c => c.w === 8)).toBe(true)
  })

  it('finds the three-strip FAS layout on a wide board', () => {
    // 14" x 12', SM 14: 3 cuttings, 140 units. Largest-first reaches only 127.
    const g = gradeBoard(board(14, 12), [
      defect('pith', 2, 30.75, 49.5, 3, 4.25),
      defect('knot', 2, 112, 115.25, 10.5, 13.75),
      defect('knot', 1, 100.5, 103.5, 4.5, 7.5),
    ])
    expect(g.finalName).toBe('FAS')
  })

  it('never lays a cutting over a defect, another cutting, or the board edge', () => {
    const rnd = mulberry32(7)
    const base: Record<DefectType, [number, number]> = { knot: [2.4, 2.4], hole: [1.4, 1.4], wane: [26, 1.5], pith: [26, 0.8] }
    const types: DefectType[] = ['knot', 'hole', 'wane', 'pith']
    for (let n = 0; n < 300; n++) {
      const W = 3 + Math.floor(rnd() * 23) * 0.5
      const Lft = 4 + Math.floor(rnd() * 13)
      const L = Lft * 12
      const defects: Defect[] = Array.from({ length: Math.floor(rnd() * 9) }, () => {
        const type = types[Math.floor(rnd() * 4)]
        let l = Math.min(base[type][0] * (0.6 + rnd()), L * 0.9)
        let w = Math.min(base[type][1] * (0.6 + rnd()), W * 0.9)
        if (type === 'knot' || type === 'hole') l = w = Math.min(l, w)
        const x0 = rnd() * (L - l)
        const y0 = type === 'wane' ? (rnd() < 0.5 ? 0 : W - w) : rnd() * (W - w)
        return defect(type, rnd() < 0.5 ? 1 : 2, x0, x0 + l, y0, y0 + w)
      })
      const g = gradeBoard(board(W, Lft), defects)
      const sets: { face: Face; cuts: Cutting[]; fas: boolean }[] = [
        { face: g.gradedFace, cuts: g.cuttings, fas: ['FAS', 'FAS1F', 'Selects'].includes(g.finalName) },
      ]
      if (g.back) sets.push({ face: g.back.face, cuts: g.back.cuttings, fas: false })
      for (const { face, cuts, fas } of sets) {
        cuts.forEach((c, i) => {
          expect(c.x).toBeGreaterThanOrEqual(0)
          expect(c.y).toBeGreaterThanOrEqual(0)
          expect(c.x + c.l).toBeLessThanOrEqual(L + 1e-9)
          expect(c.y + c.w).toBeLessThanOrEqual(W + 1e-9)
          expect(c.w).toBeGreaterThanOrEqual(3)
          expect(c.l).toBeGreaterThanOrEqual(24)
          for (const other of cuts.slice(i + 1)) expect(overlaps(c, other)).toBe(false)
          for (const d of defects) {
            // FAS cuttings may run through wane that is within the allowance;
            // on the face it wasn't placed on, wane sits mirrored across the width
            const blocks = d.type === 'wane' ? !fas : d.face === face
            const fp = footprint(d)
            if (d.type === 'wane' && d.face !== face) fp.y = W - fp.y - fp.w
            if (blocks) expect(overlaps(c, fp)).toBe(false)
          }
        })
      }
    }
  })
})

describe('formatting', () => {
  it('writes inches to the quarter and lengths in feet and inches', () => {
    expect(fmtIn(5.75)).toBe('5¾')
    expect(fmtIn(0.25)).toBe('¼')
    expect(fmtLenFt(96)).toBe('8′')
    expect(fmtLenFt(58.5)).toBe('4′ 10½″')
    expect(fmtCut({ x: 0, y: 0, l: 64, w: 8, units: 0 })).toBe('8″ × 5′ 4″')
  })
})
