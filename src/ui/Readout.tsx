import type { GradeResult } from '../lumber/grading'

interface Props {
  grade: GradeResult
  whyActive: boolean
  onWhy: () => void
  onCloseWhy: () => void
  onGuide: () => void
}

export function Readout({ grade, whyActive, onWhy, onCloseWhy, onGuide }: Props) {
  return (
    <>
      <div className="readout">
        <div className="stat">
          <div className="v">
            {grade.boardFeet}
            {Math.abs(grade.boardFeetExact - grade.boardFeet) > 0.05 && (
              <span className="exact"> ({grade.boardFeetExact.toFixed(1)})</span>
            )}
          </div>
          <div className="l">Board Feet</div>
        </div>
        <div className="stat">
          <div className="v">{grade.sm}</div>
          <div className="l">Surface Measure · sq ft</div>
        </div>
        <div className="vdiv" />
        <div className="stat grade">
          <div className="v" aria-live="polite">{grade.finalName}</div>
          <div className="l">Estimated Grade</div>
          <div className="grade-links">
            <button className="why-btn" onClick={whyActive ? onCloseWhy : onWhy}>
              {whyActive ? 'Hide the cuttings' : 'Show me why'}
            </button>
            <span className="dotsep">·</span>
            <button className="why-btn" onClick={onGuide}>Grade guide</button>
          </div>
        </div>
      </div>
      <div className="checks">
        {grade.checks.map((c, i) => (
          <div key={i}>
            <span className={c.ok === true ? 'ok' : c.ok === false ? 'no' : 'info'}>
              {c.ok === true ? '✓' : c.ok === false ? '✕' : '·'}
            </span>
            {c.text}
          </div>
        ))}
      </div>
    </>
  )
}
