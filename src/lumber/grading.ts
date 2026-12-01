import type { BoardSpec, Defect, DefectType, Face } from '../types'

// A deliberately simplified interpretation of NHLA-style hardwood grading,
// built for teaching. Results are always presented as an *estimate*.

export interface Cutting {
  /** left edge along length, inches */
  x: number
  /** near edge across width, inches */
  y: number
  /** length along the board, inches */
  l: number
  /** width across the board, inches */
  w: number
  /** cutting units = width(in) x length(ft) */
  units: number
}

export type RuleKey = 'FAS' | '1C' | '2A' | '3A'
export type FaceGradeKey = RuleKey | 'BG'

export interface RuleDef {
  key: RuleKey
  name: string
  minBoardW: number
  minBoardLFt: number
  /** required clear fraction, in twelfths of the surface measure */
  twelfths: number
  reqLabel: string
  maxCuts: (sm: number) => number
  minCuttings: { w: number; lFt: number }[]
}

export const RULES: RuleDef[] = [
  {
    key: 'FAS', name: 'FAS', minBoardW: 6, minBoardLFt: 8, twelfths: 10, reqLabel: '83⅓%',
    maxCuts: sm => Math.max(1, Math.floor(sm / 4)),
    minCuttings: [{ w: 4, lFt: 5 }, { w: 3, lFt: 7 }],
  },
  {
    key: '1C', name: 'No.1 Common', minBoardW: 3, minBoardLFt: 4, twelfths: 8, reqLabel: '66⅔%',
    maxCuts: sm => Math.max(1, Math.floor((sm + 1) / 3)),
    minCuttings: [{ w: 4, lFt: 2 }, { w: 3, lFt: 3 }],
  },
  {
    key: '2A', name: 'No.2A Common', minBoardW: 3, minBoardLFt: 4, twelfths: 6, reqLabel: '50%',
    maxCuts: sm => Math.max(1, Math.floor(sm / 2)),
    minCuttings: [{ w: 3, lFt: 2 }],
  },
  {
    key: '3A', name: 'No.3A Common', minBoardW: 3, minBoardLFt: 4, twelfths: 4, reqLabel: '33⅓%',
    maxCuts: () => 12,
    minCuttings: [{ w: 3, lFt: 2 }],
  },
]

export interface Attempt {
  rule: RuleDef
  boardOk: boolean
  unitsOk: boolean
  ok: boolean
  cuttings: Cutting[]
  units: number
  required: number
  allowed: number
}

export interface FaceResult {
  face: Face
  gradeKey: FaceGradeKey
  attempts: Attempt[]
}

export interface Check {
  ok: boolean | null
  text: string
}

export interface WhyStep {
  kind: 'cutting' | 'defect' | 'face' | 'summary'
  caption: string
  /** which face the board should show during this step */
  face: Face
  cutting?: number
  defectId?: string
}

export interface BackFace {
  face: Face
  cuttings: Cutting[]
  name: string
  yieldPct: number
  /** clear cutting units found on the back, and what its grade requires */
  units: number
  required: number
}

export interface GradeResult {
  sm: number
  /** NHLA-style tally: whole board feet, from the rounded SM */
  boardFeet: number
  /** exact decimal footage, shown parenthetically */
  boardFeetExact: number
  finalName: string
  gradedFace: Face
  cuttings: Cutting[]
  /** for FAS 1F / Selects: how the reverse face earned its Common grade */
  back?: BackFace
  yieldPct: number
  checks: Check[]
  steps: WhyStep[]
}

const CELL = 0.25

const RANK: Record<FaceGradeKey, number> = { FAS: 4, '1C': 3, '2A': 2, '3A': 1, BG: 0 }

interface Grid {
  cols: number
  rows: number
  blocked: Uint8Array
}

function faceDefects(defects: Defect[], face: Face): Defect[] {
  // Wane removes wood from the edge, so it blocks both faces.
  return defects.filter(d => d.face === face || d.type === 'wane')
}

/**
 * FAS-family wane allowance (simplified): wane is admitted as long as its
 * aggregate length on an edge is at most half the board length. Per edge.
 */
function waneAllowance(spec: BoardSpec, defects: Defect[]): { near: boolean; far: boolean } {
  const L = spec.lengthFt * 12
  let near = 0
  let far = 0
  for (const d of defects) {
    if (d.type !== 'wane') continue
    if (d.y < spec.widthIn / 2) near += d.l
    else far += d.l
  }
  return { near: near <= L / 2 + 1e-6, far: far <= L / 2 + 1e-6 }
}

function waneAdmitted(d: Defect, spec: BoardSpec, adm: { near: boolean; far: boolean }): boolean {
  return d.type === 'wane' && (d.y < spec.widthIn / 2 ? adm.near : adm.far)
}

function buildGrid(spec: BoardSpec, defects: Defect[]): Grid {
  const Lin = spec.lengthFt * 12
  const cols = Math.max(1, Math.round(Lin / CELL))
  const rows = Math.max(1, Math.round(spec.widthIn / CELL))
  const blocked = new Uint8Array(cols * rows)
  for (const d of defects) {
    // a cutting may border a defect exactly; block only the true footprint,
    // rounded outward to the analysis grid
    const x0 = Math.max(0, Math.floor((d.x - d.l / 2) / CELL))
    const x1 = Math.min(cols - 1, Math.ceil((d.x + d.l / 2) / CELL) - 1)
    const y0 = Math.max(0, Math.floor((d.y - d.w / 2) / CELL))
    const y1 = Math.min(rows - 1, Math.ceil((d.y + d.w / 2) / CELL) - 1)
    for (let r = y0; r <= y1; r++) {
      for (let c = x0; c <= x1; c++) blocked[r * cols + c] = 1
    }
  }
  return { cols, rows, blocked }
}

interface RectCells {
  c0: number
  r0: number
  nc: number
  nr: number
}

/**
 * Largest-area clear rectangle that satisfies at least one minimum-cutting
 * size, via the maximal-rectangle histogram sweep.
 */
function bestRect(grid: Grid, minCuttings: { w: number; lFt: number }[]): RectCells | null {
  const { cols, rows, blocked } = grid
  const heights = new Int32Array(cols)
  let best: RectCells | null = null
  let bestArea = 0
  const stackH: number[] = []
  const stackS: number[] = []
  const qualifies = (widIn: number, lenIn: number) =>
    minCuttings.some(mc => widIn >= mc.w - 1e-6 && lenIn >= mc.lFt * 12 - 1e-6)

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      heights[c] = blocked[r * cols + c] ? 0 : heights[c] + 1
    }
    stackH.length = 0
    stackS.length = 0
    for (let c = 0; c <= cols; c++) {
      const h = c < cols ? heights[c] : 0
      let start = c
      while (stackH.length && stackH[stackH.length - 1] > h) {
        const th = stackH.pop()!
        const ts = stackS.pop()!
        const nc = c - ts
        const lenIn = nc * CELL
        const widIn = th * CELL
        const area = lenIn * widIn
        if (area > bestArea && qualifies(widIn, lenIn)) {
          bestArea = area
          best = { c0: ts, r0: r - th + 1, nc, nr: th }
        }
        start = ts
      }
      if (!stackH.length || stackH[stackH.length - 1] < h) {
        stackH.push(h)
        stackS.push(start)
      }
    }
  }
  return best
}

function findCuttings(source: Grid, rule: RuleDef, sm: number): { cuttings: Cutting[]; units: number; allowed: number } {
  const grid: Grid = { cols: source.cols, rows: source.rows, blocked: source.blocked.slice() }
  const allowed = rule.maxCuts(sm)
  const cuttings: Cutting[] = []
  let units = 0
  for (let i = 0; i < allowed; i++) {
    const rect = bestRect(grid, rule.minCuttings)
    if (!rect) break
    for (let r = rect.r0; r < rect.r0 + rect.nr; r++) {
      for (let c = rect.c0; c < rect.c0 + rect.nc; c++) grid.blocked[r * grid.cols + c] = 1
    }
    const l = rect.nc * CELL
    const w = rect.nr * CELL
    const cut: Cutting = { x: rect.c0 * CELL, y: rect.r0 * CELL, l, w, units: (w * l) / 12 }
    units += cut.units
    cuttings.push(cut)
  }
  return { cuttings, units, allowed }
}

function gradeFace(spec: BoardSpec, defects: Defect[], face: Face, sm: number): FaceResult {
  const all = faceDefects(defects, face)
  const adm = waneAllowance(spec, defects)
  // FAS admits wane within the allowance, so it doesn't block those cuttings
  const gridFas = buildGrid(spec, all.filter(d => !waneAdmitted(d, spec, adm)))
  const gridCommon = buildGrid(spec, all)
  const attempts: Attempt[] = RULES.map(rule => {
    const { cuttings, units, allowed } = findCuttings(rule.key === 'FAS' ? gridFas : gridCommon, rule, sm)
    const required = sm * rule.twelfths
    const boardOk = spec.widthIn >= rule.minBoardW && spec.lengthFt >= rule.minBoardLFt
    const unitsOk = units >= required - 1e-6
    return { rule, boardOk, unitsOk, ok: boardOk && unitsOk, cuttings, units, required, allowed }
  })
  const winner = attempts.find(a => a.ok)
  return { face, gradeKey: winner ? winner.rule.key : 'BG', attempts }
}

function attemptOf(fr: FaceResult, key: RuleKey): Attempt {
  return fr.attempts.find(a => a.rule.key === key)!
}

/** inches to the nearest quarter: 5.75 -> 5¾, 0.25 -> ¼ */
export function fmtIn(x: number): string {
  const q = Math.round(x * 4)
  const whole = Math.floor(q / 4)
  const frac = ['', '¼', '½', '¾'][q % 4]
  if (!frac) return `${whole}`
  return whole === 0 ? frac : `${whole}${frac}`
}

/** length in inches -> trade-style feet and inches: 96 -> 8′, 58.5 -> 4′ 10½″ */
export function fmtLenFt(lIn: number): string {
  const q = Math.round(lIn * 4)
  const ft = Math.floor(q / 48)
  const remIn = (q % 48) / 4
  if (remIn === 0) return `${ft}′`
  if (ft === 0) return `${fmtIn(remIn)}″`
  return `${ft}′ ${fmtIn(remIn)}″`
}

/** cutting size in guide convention: width(in) × length(ft) */
export function fmtCut(c: Cutting): string {
  return `${fmtIn(c.w)}″ × ${fmtLenFt(c.l)}`
}

const DEFECT_CAPTION: Record<DefectType, string> = {
  knot: 'This knot interrupts the clear face — every cutting has to go around it.',
  hole: 'This hole is an unsound defect. No clear cutting may include it.',
  wane: 'Wane along the edge trims the usable width of the face.',
  pith: 'A split, check, or pith line — clear cuttings have to stay clear of it, so it shortens the usable wood alongside.',
}

export function gradeBoard(spec: BoardSpec, defects: Defect[]): GradeResult {
  const W = spec.widthIn
  const Lft = spec.lengthFt
  const smExact = (W * Lft) / 12
  const sm = Math.max(1, Math.round(smExact))
  const boardFeetExact = (Math.max(1, spec.thicknessIn) * W * Lft) / 12
  const boardFeet = Math.max(1, Math.round(sm * Math.max(1, spec.thicknessIn)))

  const f1 = gradeFace(spec, defects, 1, sm)
  const f2 = gradeFace(spec, defects, 2, sm)
  const faces: Record<Face, FaceResult> = { 1: f1, 2: f2 }

  const fasQ1 = attemptOf(f1, 'FAS').unitsOk
  const fasQ2 = attemptOf(f2, 'FAS').unitsOk
  const bigEnoughFas = W >= 6 && Lft >= 8

  let finalName: string
  let gradedFace: Face
  let decisive: Attempt
  let extraCheck: Check | null = null
  let back: BackFace | undefined

  if (fasQ1 && fasQ2 && bigEnoughFas) {
    finalName = 'FAS'
    gradedFace = attemptOf(f1, 'FAS').units <= attemptOf(f2, 'FAS').units ? 1 : 2
    decisive = attemptOf(faces[gradedFace], 'FAS')
    extraCheck = { ok: true, text: 'Both faces meet the FAS cutting requirement' }
  } else if ((fasQ1 || fasQ2) && W >= 4 && Lft >= 6 &&
    RANK[(fasQ1 ? f2 : f1).gradeKey] >= RANK['1C']) {
    const best: Face = fasQ1 ? 1 : 2
    const poor: Face = best === 1 ? 2 : 1
    finalName = bigEnoughFas ? 'FAS 1F' : 'Selects'
    gradedFace = best
    decisive = attemptOf(faces[best], 'FAS')
    const pf = faces[poor]
    const pKey = (pf.gradeKey === 'BG' ? '3A' : pf.gradeKey) as RuleKey
    const pAttempt = attemptOf(pf, pKey)
    back = {
      face: poor,
      cuttings: pAttempt.cuttings,
      name: RULES.find(r => r.key === pKey)!.name,
      yieldPct: Math.min(100, (pAttempt.units / (smExact * 12)) * 100),
      units: pAttempt.units,
      required: pAttempt.required,
    }
    extraCheck = {
      ok: true,
      text: `Face ${best} grades FAS; the back is ${back.name} (${fmtUnits(back.units)} units, needs ${back.required})`,
    }
  } else {
    const poor: Face = RANK[f1.gradeKey] === RANK[f2.gradeKey]
      ? (attemptOf(f1, '3A').units <= attemptOf(f2, '3A').units ? 1 : 2)
      : (RANK[f1.gradeKey] < RANK[f2.gradeKey] ? 1 : 2)
    gradedFace = poor
    const fr = faces[poor]
    if (fr.gradeKey === 'BG') {
      finalName = 'Below Grade'
      decisive = attemptOf(fr, '3A')
    } else {
      finalName = RULES.find(r => r.key === fr.gradeKey)!.name
      decisive = attemptOf(fr, fr.gradeKey as RuleKey)
    }
    if (RANK[f1.gradeKey] !== RANK[f2.gradeKey]) {
      extraCheck = { ok: null, text: `Common grades are judged on the poorer face (Face ${poor})` }
    }
  }

  const rule = decisive.rule
  const yieldPct = Math.min(100, (decisive.units / (smExact * 12)) * 100)
  const adm = waneAllowance(spec, defects)

  const minW = finalName === 'Selects' ? 4 : rule.minBoardW
  const minL = finalName === 'Selects' ? 6 : rule.minBoardLFt
  const checks: Check[] = [
    { ok: W >= minW, text: `Width ${fmtIn(W)}″ — needs ${minW}″ for ${shortName(finalName)}` },
    { ok: Lft >= minL, text: `Length ${Lft}′ — needs ${minL}′ for ${shortName(finalName)}` },
    {
      ok: decisive.cuttings.length > 0,
      text: `${decisive.cuttings.length} clear cutting${decisive.cuttings.length === 1 ? '' : 's'} of ${decisive.allowed} allowed`,
    },
    {
      ok: decisive.unitsOk,
      text: `${fmtUnits(decisive.units)} clear cutting units (${yieldPct.toFixed(0)}% of the face). ${reqText(rule, sm)}`,
    },
  ]
  if (extraCheck) checks.push(extraCheck)
  if (rule.key === 'FAS' && defects.some(d => waneAdmitted(d, spec, adm))) {
    checks.push({ ok: true, text: 'Wane within the FAS allowance (≤ half the edge) — admitted' })
  }

  // name the concrete reason the next grade up was missed
  let nextMiss: string | null = null
  if (finalName !== 'FAS' && finalName !== 'FAS 1F' && finalName !== 'Selects' && finalName !== 'Below Grade') {
    const next = RULES[RULES.findIndex(r => r.key === rule.key) - 1]
    if (next) {
      const att = attemptOf(faces[gradedFace], next.key)
      if (W < next.minBoardW) {
        nextMiss = `${next.name} needs a ${next.minBoardW}″-wide board — this one is ${fmtIn(W)}″`
      } else if (Lft < next.minBoardLFt) {
        nextMiss = `${next.name} needs ${next.minBoardLFt}′ of length — this board is ${Lft}′`
      } else if (att.allowed < decisive.cuttings.length) {
        nextMiss = `${next.name} allows only ${att.allowed} cutting${att.allowed === 1 ? '' : 's'} at this size — the best ${att.allowed === 1 ? 'one reaches' : `${att.cuttings.length} reach`} ${fmtUnits(att.units)} units, short of the ${att.required} required`
      } else {
        nextMiss = `${next.name} needs ${att.required} units (${next.reqLabel} of SM ${sm}) and this face reaches ${fmtUnits(att.units)}`
      }
      checks.push({ ok: false, text: nextMiss })
    }
  }

  const steps: WhyStep[] = []
  decisive.cuttings.forEach((c, i) => {
    steps.push({
      kind: 'cutting',
      face: gradedFace,
      cutting: i,
      caption: `Cutting ${i + 1}: ${fmtCut(c)} of clear wood — ${c.units.toFixed(1)} cutting units${i === 0 ? ' (width in inches × length in feet)' : ''}.`,
    })
  })
  for (const d of faceDefects(defects, gradedFace)) {
    const caption = rule.key === 'FAS' && waneAdmitted(d, spec, adm)
      ? 'Light wane — within the FAS allowance of half the edge, so it doesn\'t block the cuttings.'
      : DEFECT_CAPTION[d.type]
    steps.push({ kind: 'defect', face: gradedFace, defectId: d.id, caption })
  }
  if (back) {
    steps.push({
      kind: 'face',
      face: back.face,
      caption: `Now the back — Face ${back.face}. ${finalName} needs No.1 Common or better here: 66⅔% clear in smaller cuttings.`,
    })
    back.cuttings.forEach((c, i) => {
      steps.push({
        kind: 'cutting',
        face: back.face,
        cutting: i,
        caption: `Back cutting ${i + 1}: ${fmtCut(c)} — ${c.units.toFixed(1)} cutting units.`,
      })
    })
    for (const d of faceDefects(defects, back.face)) {
      steps.push({ kind: 'defect', face: back.face, defectId: d.id, caption: DEFECT_CAPTION[d.type] })
    }
  }
  steps.push({
    kind: 'summary',
    face: gradedFace,
    caption: summaryCaption(finalName, yieldPct, decisive, rule, gradedFace, back, nextMiss, sm),
  })

  return {
    sm,
    boardFeet,
    boardFeetExact,
    finalName,
    gradedFace,
    cuttings: decisive.cuttings,
    back,
    yieldPct,
    checks,
    steps,
  }
}

function shortName(name: string): string {
  return name === 'Below Grade' ? 'No.3A Common' : name
}

/** cutting units to one decimal, without a trailing .0 */
function fmtUnits(u: number): string {
  return u.toFixed(1).replace(/\.0$/, '')
}

/**
 * The requirement as the engine tests it. A grade's yield is a share of the
 * *rounded* SM (SM x 12 units), so it is quoted in units: comparing the face's
 * exact percentage with the grade's nominal percentage can disagree with the
 * verdict whenever SM rounds.
 */
function reqText(rule: RuleDef, sm: number): string {
  return `${rule.name} needs ${sm * rule.twelfths} (${rule.reqLabel} of SM ${sm})`
}

const FAS_TWELFTHS = RULES.find(r => r.key === 'FAS')!.twelfths

/**
 * Explain how the reverse face earned only a Common grade. When the back's
 * yield already clears FAS's 83⅓%, the thing holding it back isn't yield —
 * it's cutting size: the clear wood only comes off in pieces below the FAS
 * minimum (4″×5′ or 3″×7′). That distinction is the whole reason a board is
 * FAS 1F and not FAS, so spell it out rather than letting the high yield read
 * as if it were a Common-grade number.
 */
function backGradeClause(back: BackFace, sm: number): string {
  const units = fmtUnits(back.units)
  if (back.units >= sm * FAS_TWELFTHS - 1e-6) {
    return `The back has ${units} clear units too — an FAS yield on its own — but that clear wood only comes off in cuttings below the FAS minimum (4″×5′ or 3″×7′), so the back grades ${back.name}.`
  }
  return `The back reaches ${units} units, good for ${back.name} (needs ${back.required}).`
}

function summaryCaption(
  finalName: string,
  yieldPct: number,
  decisive: Attempt,
  rule: RuleDef,
  gradedFace: Face,
  back: BackFace | undefined,
  nextMiss: string | null,
  sm: number,
): string {
  const pct = yieldPct.toFixed(0)
  const n = decisive.cuttings.length
  const cutTxt = `${n} cutting${n === 1 ? '' : 's'}`
  const units = fmtUnits(decisive.units)
  const found = `${units} clear cutting units in ${cutTxt} (${pct}% of the face)`
  switch (finalName) {
    case 'FAS':
      return `${found}. ${reqText(rule, sm)}, and both faces make it.`
    case 'FAS 1F':
      return `Face ${gradedFace} has ${found}: FAS quality. ${backGradeClause(back!, sm)} One FAS face over a Common back: estimated FAS 1F.`
    case 'Selects':
      return `Face ${gradedFace} has ${found}: FAS quality. ${backGradeClause(back!, sm)} On a board this size that's estimated Selects.`
    case 'Below Grade':
      return `Only ${found}. ${reqText(rule, sm)}.`
    default:
      return `${found}. ${reqText(rule, sm)}.${nextMiss ? ` ${nextMiss}.` : ''}`
  }
}
