import { RULES } from '../lumber/grading'
import { useDialog } from './useDialog'

interface Row {
  name: string
  note?: string
  board: string
  cutting: string
  clear: string
  cuts: string
}

const CUTS_LABEL: Record<string, string> = {
  FAS: 'SM ÷ 4 (max 4)',
  '1C': '(SM + 1) ÷ 3 (max 5)',
  '2A': 'SM ÷ 2 (max 7)',
  '3A': 'No limit',
}

function cuttingLabel(minCuttings: { w: number; lFt: number }[]): string {
  return minCuttings.map(mc => `${mc.w}″ × ${mc.lFt}′`).join(' or ')
}

function buildRows(): Row[] {
  const byKey = Object.fromEntries(RULES.map(r => [r.key, r]))
  const fas = byKey.FAS
  return [
    {
      name: 'FAS',
      board: `${fas.minBoardW}″ × ${fas.minBoardLFt}′`,
      cutting: cuttingLabel(fas.minCuttings),
      clear: fas.reqLabel,
      cuts: CUTS_LABEL.FAS,
    },
    {
      name: 'FAS1F',
      note: 'back ≥ #1C',
      board: '6″ × 8′',
      cutting: 'FAS on the best face',
      clear: '83⅓%',
      cuts: CUTS_LABEL.FAS,
    },
    {
      name: 'Selects',
      note: 'back ≥ #1C',
      board: '4″ × 6′',
      cutting: 'FAS on the best face',
      clear: '83⅓%',
      cuts: CUTS_LABEL.FAS,
    },
    ...RULES.filter(r => r.key !== 'FAS').map(r => ({
      name: r.name,
      board: `${r.minBoardW}″ × ${r.minBoardLFt}′`,
      cutting: cuttingLabel(r.minCuttings),
      clear: r.reqLabel,
      cuts: CUTS_LABEL[r.key],
    })),
  ]
}

const ROWS = buildRows()

interface Props {
  current: string
  onClose: () => void
  onOpenFull?: () => void
}

export function GradeGuide({ current, onClose, onOpenFull }: Props) {
  const ref = useDialog<HTMLDivElement>(onClose)
  return (
    <div className="guide-backdrop" onClick={onClose}>
      <div
        className="guide"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
      >
        <h2 id="guide-title">The grades at a glance</h2>
        <p className="guide-intro">
          A board is graded by how much clear wood its poorer face yields in a few
          rectangular cuttings. Clear wood is counted in cutting units — a cutting's
          width in inches times its length in feet — and every square foot of board
          surface (its Surface Measure, SM) contains 12 of them.
        </p>
        <p className="guide-intro">
          The Clear wood column is the share of those units each grade requires:
          FAS's 83⅓% means 10 of every 12 must land inside the cuttings.
        </p>
        <table>
          <thead>
            <tr>
              <th>Grade</th>
              <th>Min board</th>
              <th>Smallest cutting</th>
              <th>Clear wood</th>
              <th>Cuttings allowed</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(r => (
              <tr key={r.name} className={r.name === current ? 'now' : ''}>
                <td>
                  {r.name}
                  {r.note && <div className="note">{r.note}</div>}
                </td>
                <td>{r.board}</td>
                <td>{r.cutting}</td>
                <td>{r.clear}</td>
                <td>{r.cuts}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={`guide-below ${current === 'Below Grade' ? 'now' : ''}`}>
          Anything under 33⅓% clear falls below grade.
        </p>
        <p className="guide-below">
          FAS-family grades admit light wane — up to half the length of each edge.
        </p>
        {onOpenFull && (
          <button className="why-btn" onClick={onOpenFull}>Open the full grade guide →</button>
        )}
        <p className="fineprint">
          Simplified NHLA-style summary for learning — not the official rule book.
        </p>
        <button className="pill primary" onClick={onClose}>Done</button>
      </div>
    </div>
  )
}
