import { describe, expect, it } from 'vitest'
import { fitDefects } from './defects'
import type { BoardSpec, Defect, DefectType } from '../types'

const board = (widthIn: number, lengthFt: number): BoardSpec => ({ species: 'whiteOak', thicknessIn: 1, widthIn, lengthFt })
const d = (type: DefectType, x: number, y: number, l: number, w: number): Defect =>
  ({ id: `${type}-${x}-${y}`, type, face: 1, x, y, l, w, rot: 0 })

describe('fitDefects', () => {
  it('returns the same array when width and length are unchanged', () => {
    const ds = [d('knot', 50, 4, 2.4, 2.4)]
    expect(fitDefects(ds, board(8, 10), { ...board(8, 10), species: 'walnut', thicknessIn: 2 })).toBe(ds)
  })

  it('pulls defects back onto a shorter, narrower board', () => {
    const [knot, pith] = fitDefects([d('knot', 180, 12, 2.4, 2.4), d('pith', 170, 7, 30, 0.8)], board(14, 16), board(6, 8))
    expect(knot).toMatchObject({ x: 96 - 1.2, y: 6 - 1.2, l: 2.4, w: 2.4 })
    expect(pith).toMatchObject({ x: 96 - 15, y: 6 - 0.4, l: 30 })
  })

  it('shrinks a footprint that no longer fits, keeping knots round', () => {
    const [pith, knot] = fitDefects([d('pith', 60, 4, 110, 0.8), d('knot', 40, 3, 5, 5)], board(8, 10), board(4, 8))
    expect(pith).toMatchObject({ l: 96, x: 48 })
    expect(knot).toMatchObject({ l: 4, w: 4, y: 2 })
  })

  it('keeps wane on the edge it was placed on', () => {
    const near = d('wane', 40, 0.75, 26, 1.5)
    const far = d('wane', 40, 5.25, 26, 1.5) // far edge of a 6" board
    const wider = fitDefects([near, far], board(6, 8), board(14, 8))
    expect(wider[0].y).toBe(0.75)
    expect(wider[1].y).toBe(14 - 0.75)
    const narrower = fitDefects(wider, board(14, 8), board(4, 8))
    expect(narrower[0].y).toBe(0.75)
    expect(narrower[1].y).toBe(4 - 0.75)
  })

  it('leaves defects that still fit untouched', () => {
    const knot = d('knot', 20, 3, 2.4, 2.4)
    expect(fitDefects([knot], board(8, 10), board(8, 12))[0]).toBe(knot)
  })
})
