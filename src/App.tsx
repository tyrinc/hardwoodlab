import { lazy, Suspense, useEffect, useState } from 'react'
import { GradeReference } from './modules/GradeReference'
import { VolumeConverter } from './modules/VolumeConverter'
import type { BoardSpec, Defect } from './types'

// The lab pulls in three.js; load it only when the lab is opened, so the
// Grades and Converter pages stay light.
const BoardLab = lazy(() => import('./modules/BoardLab').then(m => ({ default: m.BoardLab })))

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
      <nav className="modnav" aria-label="Modules">
        <span className="brandpill">
          <img src={`${import.meta.env.BASE_URL}TYR-logo-mark.svg`} alt="TYR" />
          Hardwood Lab
        </span>
        <div className="seg">
          <button className={mod === 'lab' ? 'on' : ''} aria-current={mod === 'lab' ? 'page' : undefined} onClick={() => go('lab')}>Board Grader</button>
          <button className={mod === 'grades' ? 'on' : ''} aria-current={mod === 'grades' ? 'page' : undefined} onClick={() => go('grades')}>Grades</button>
          <button className={mod === 'convert' ? 'on' : ''} aria-current={mod === 'convert' ? 'page' : undefined} onClick={() => go('convert')}>Converter</button>
        </div>
      </nav>
      {mod === 'lab' && (
        <Suspense fallback={<div className="stage" role="status" aria-label="Loading the Board Grader" />}>
        <BoardLab
          spec={spec}
          setSpec={setSpec}
          defects={defects}
          setDefects={setDefects}
          onOpenFullGuide={() => go('grades')}
        />
        </Suspense>
      )}
      {mod === 'grades' && <GradeReference onOpenLab={() => go('lab')} />}
      {mod === 'convert' && <VolumeConverter />}
    </div>
  )
}
