import type { BoardSpec, SpeciesKey } from '../types'
import { SPECIES_LIST } from '../lumber/species'
import { fmtIn } from '../lumber/grading'

const THICKNESSES = [
  { label: '4/4', value: 1 },
  { label: '5/4', value: 1.25 },
  { label: '6/4', value: 1.5 },
  { label: '8/4', value: 2 },
]

interface Props {
  spec: BoardSpec
  onChange: (spec: BoardSpec) => void
}

export function Controls({ spec, onChange }: Props) {
  return (
    <div className="controls">
      <div className="ctl">
        <label htmlFor="species">Species</label>
        <select
          id="species"
          value={spec.species}
          onChange={e => onChange({ ...spec, species: e.target.value as SpeciesKey })}
        >
          {SPECIES_LIST.map(s => (
            <option key={s.key} value={s.key}>{s.name}</option>
          ))}
        </select>
      </div>

      <div className="ctl">
        <label htmlFor="thickness">Thickness</label>
        <select
          id="thickness"
          value={spec.thicknessIn}
          onChange={e => onChange({ ...spec, thicknessIn: Number(e.target.value) })}
        >
          {THICKNESSES.map(t => (
            <option key={t.label} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <Stepper
        label="Width"
        display={`${fmtIn(spec.widthIn)}″`}
        onStep={dir => {
          const next = Math.min(14, Math.max(3, spec.widthIn + dir * 0.5))
          onChange({ ...spec, widthIn: next })
        }}
      />

      <Stepper
        label="Length"
        display={`${spec.lengthFt}′`}
        onStep={dir => {
          const next = Math.min(16, Math.max(4, spec.lengthFt + dir))
          onChange({ ...spec, lengthFt: next })
        }}
      />
    </div>
  )
}

function Stepper({ label, display, onStep }: { label: string; display: string; onStep: (dir: 1 | -1) => void }) {
  return (
    <div className="ctl" role="group" aria-label={label}>
      <label aria-hidden="true">{label}</label>
      <div className="stepper">
        <button aria-label={`Decrease ${label}`} onClick={() => onStep(-1)}>−</button>
        <span className="val" aria-live="polite">{display}</span>
        <button aria-label={`Increase ${label}`} onClick={() => onStep(1)}>+</button>
      </div>
    </div>
  )
}
