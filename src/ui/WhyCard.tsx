import type { WhyStep } from '../lumber/grading'

interface Props {
  steps: WhyStep[]
  step: number
  onStep: (i: number) => void
  onClose: () => void
}

export function WhyCard({ steps, step, onStep, onClose }: Props) {
  const s = steps[Math.min(step, steps.length - 1)]
  const last = step >= steps.length - 1
  return (
    <div className="whycard">
      <p>{s.caption}</p>
      <div className="dots">
        {steps.map((_, i) => (
          <i key={i} className={i === step ? 'on' : ''} />
        ))}
      </div>
      <div className="row">
        {step > 0 && (
          <button className="pill plain" onClick={() => onStep(step - 1)}>Back</button>
        )}
        {last ? (
          <button className="pill primary" onClick={onClose}>Done</button>
        ) : (
          <button className="pill primary" onClick={() => onStep(step + 1)}>Next</button>
        )}
      </div>
    </div>
  )
}
