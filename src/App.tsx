import { useEffect, useState } from 'react'
import { BoardLab } from './modules/BoardLab'
import { GradeReference } from './modules/GradeReference'
import { VolumeConverter } from './modules/VolumeConverter'
import type { BoardSpec, Defect } from './types'

type ModuleKey = 'lab' | 'grades' | 'convert'

function moduleFromHash(): ModuleKey {
  if (window.location.hash === '#grades') return 'grades'
  if (window.location.hash === '#convert') return 'convert'
  return 'lab'
}

export default function App() {
  const [mod, setMod] = useState<ModuleKey>(moduleFromHash)
  // The board lives here, not in BoardLab, so it survives a trip to another module.
  const [spec, setSpec] = useState<BoardSpec>({ species: 'whiteOak', thicknessIn: 1, widthIn: 8, lengthFt: 10 })
  const [defects, setDefects] = useState<Defect[]>([])

  useEffect(() => {
    const onHash = () => setMod(moduleFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (m: ModuleKey) => {
    window.location.hash = m
    setMod(m)
  }

  return (
    <div className="app">
      <nav className="modnav">
        <span className="brandpill">
          <img src={`${import.meta.env.BASE_URL}tyr-logo-mark.svg`} alt="TYR" />
          Hardwood Lab
        </span>
        <div className="seg">
          <button className={mod === 'lab' ? 'on' : ''} onClick={() => go('lab')}>Board Grader</button>
          <button className={mod === 'grades' ? 'on' : ''} onClick={() => go('grades')}>Grades</button>
          <button className={mod === 'convert' ? 'on' : ''} onClick={() => go('convert')}>Converter</button>
        </div>
      </nav>
      {mod === 'lab' && (
        <BoardLab
          spec={spec}
          setSpec={setSpec}
          defects={defects}
          setDefects={setDefects}
          onOpenFullGuide={() => go('grades')}
        />
      )}
      {mod === 'grades' && <GradeReference onOpenLab={() => go('lab')} />}
      {mod === 'convert' && <VolumeConverter />}
    </div>
  )
}
