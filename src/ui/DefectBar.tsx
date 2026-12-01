import type { DefectType } from '../types'
import { DEFECT_LABEL } from '../types'

const TYPES: DefectType[] = ['knot', 'hole', 'pith', 'wane']

interface Props {
  armed: DefectType | null
  hasSelection: boolean
  onArm: (t: DefectType) => void
  onRemove: () => void
}

export function DefectBar({ armed, hasSelection, onArm, onRemove }: Props) {
  return (
    <div className="chips" role="group" aria-label="Add a defect">
      {TYPES.map(t => (
        <button key={t} className={armed === t ? 'armed' : ''} aria-pressed={armed === t} onClick={() => onArm(t)}>
          {DEFECT_LABEL[t]}
        </button>
      ))}
      {hasSelection && (
        <>
          <div className="sep" />
          <button className="danger" onClick={onRemove}>Remove</button>
        </>
      )}
    </div>
  )
}
