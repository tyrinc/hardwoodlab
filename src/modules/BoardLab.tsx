import * as THREE from 'three'
import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { Canvas } from '@react-three/fiber'
import { Scene } from '../scene/Scene'
import { gradeBoard } from '../lumber/grading'
import { fitDefects } from '../lumber/defects'
import type { BoardSpec, Defect, DefectType, Face } from '../types'
import { DEFECT_BASE_SIZE, DEFECT_LABEL } from '../types'
import { Controls } from '../ui/Controls'
import { Readout } from '../ui/Readout'
import { DefectBar } from '../ui/DefectBar'
import { RotateControl } from '../ui/RotateControl'
import { WhyCard } from '../ui/WhyCard'
import { GradeGuide } from '../ui/GradeGuide'

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

interface Props {
  spec: BoardSpec
  setSpec: Dispatch<SetStateAction<BoardSpec>>
  defects: Defect[]
  setDefects: Dispatch<SetStateAction<Defect[]>>
  onOpenFullGuide?: () => void
}

export function BoardLab({ spec, setSpec, defects, setDefects, onOpenFullGuide }: Props) {
  const [activeFace, setActiveFace] = useState<Face>(1)
  const [armed, setArmed] = useState<DefectType | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [why, setWhy] = useState({ active: false, step: 0 })
  const [guideOpen, setGuideOpen] = useState(false)
  const [resetNonce, setResetNonce] = useState(0)

  const grade = useMemo(() => gradeBoard(spec, defects), [spec, defects])
  const whyStep = why.active ? grade.steps[Math.min(why.step, grade.steps.length - 1)] : null

  const overlays = useMemo(() => {
    const list = [{ face: grade.gradedFace, cuttings: grade.cuttings }]
    if (grade.back) list.push({ face: grade.back.face, cuttings: grade.back.cuttings })
    return list
  }, [grade])

  // during the walkthrough, show whichever face the current step talks about
  useEffect(() => {
    if (whyStep) setActiveFace(whyStep.face)
  }, [whyStep])

  const closeWhy = useCallback(() => setWhy({ active: false, step: 0 }), [])

  const startWhy = () => {
    setArmed(null)
    setSelectedId(null)
    setActiveFace(grade.gradedFace)
    setWhy({ active: true, step: 0 })
  }

  const placeDefect = useCallback((u: number, v: number) => {
    if (!armed) return
    const L = spec.lengthFt * 12
    const W = spec.widthIn
    const base = DEFECT_BASE_SIZE[armed]
    const jitter = (s: number) => s * (0.85 + Math.random() * 0.35)
    const round = armed === 'knot' || armed === 'hole'
    let w = Math.min(jitter(base.w), W * 0.9)
    let l = round ? w : Math.min(jitter(base.l), L * 0.9)
    if (round) l = w = Math.min(w, l)
    const x = clamp(u, l / 2, L - l / 2)
    let y = clamp(v, w / 2, W - w / 2)
    if (armed === 'wane') y = v < W / 2 ? w / 2 : W - w / 2
    const d: Defect = {
      id: crypto.randomUUID(),
      type: armed,
      face: activeFace,
      x, y, l, w,
      rot: round ? (Math.random() - 0.5) * 0.4 : 0,
    }
    setDefects(ds => [...ds, d])
    setArmed(null)
  }, [armed, spec.lengthFt, spec.widthIn, activeFace, setDefects])

  const moveDefect = useCallback((id: string, x: number, y: number) => {
    setDefects(ds => ds.map(d => (d.id === id ? { ...d, x, y } : d)))
  }, [setDefects])

  const resizeDefect = useCallback((id: string, patch: Partial<{ x: number; l: number; y: number; w: number }>) => {
    setDefects(ds => ds.map(d => (d.id === id ? { ...d, ...patch } : d)))
  }, [setDefects])

  const removeSelected = useCallback(() => {
    if (!selectedId) return
    setDefects(ds => ds.filter(d => d.id !== selectedId))
    setSelectedId(null)
  }, [selectedId, setDefects])

  const resetAll = () => {
    setDefects([])
    setArmed(null)
    setSelectedId(null)
    setActiveFace(1)
    closeWhy()
    setResetNonce(n => n + 1)
  }

  const switchFace = (f: Face) => setActiveFace(f)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (guideOpen) setGuideOpen(false)
        else if (why.active) closeWhy()
        else if (armed) setArmed(null)
        else setSelectedId(null)
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault()
        removeSelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [guideOpen, why.active, armed, selectedId, closeWhy, removeSelected])

  return (
    <>
      <div className="stage" style={armed ? { cursor: 'crosshair' } : undefined}>
        <Canvas
          shadows="soft"
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          camera={{ fov: 32, near: 1, far: 4000, position: [70, 45, 120] }}
          onCreated={({ gl }) => {
            // Neutral keeps wood hues true; ACES pushed browns orange and flat
            gl.toneMapping = THREE.NeutralToneMapping
            gl.toneMappingExposure = 1.0
          }}
          onPointerMissed={() => setSelectedId(null)}
        >
          <Scene
            spec={spec}
            defects={defects}
            activeFace={activeFace}
            armedTool={armed}
            selectedId={selectedId}
            whyActive={why.active}
            whyStep={whyStep}
            overlays={overlays}
            onPlace={placeDefect}
            onSelect={setSelectedId}
            onMove={moveDefect}
            onResize={resizeDefect}
            resetNonce={resetNonce}
            topView={why.active}
          />
        </Canvas>

        <div className="hud hud-tr">
          <div className="seg">
            <button className={activeFace === 1 ? 'on' : ''} aria-pressed={activeFace === 1} onClick={() => switchFace(1)}>Face 1</button>
            <button className={activeFace === 2 ? 'on' : ''} aria-pressed={activeFace === 2} onClick={() => switchFace(2)}>Face 2</button>
          </div>
          <button className="ghostbtn" onClick={resetAll}>Reset</button>
        </div>

        {armed && !why.active && (
          <div className="hint" role="status">Click the board to place a {DEFECT_LABEL[armed].toLowerCase()}</div>
        )}

        {!why.active && (
          <div className="hud hud-bl">
            <RotateControl />
          </div>
        )}

        <div className="dock">
          {why.active ? (
            <WhyCard
              steps={grade.steps}
              step={why.step}
              onStep={i => setWhy({ active: true, step: i })}
              onClose={closeWhy}
            />
          ) : (
            <DefectBar
              armed={armed}
              hasSelection={!!selectedId}
              onArm={t => {
                setSelectedId(null)
                setArmed(a => (a === t ? null : t))
              }}
              onRemove={removeSelected}
            />
          )}
        </div>
      </div>

      <div className="panel">
        <Controls
          spec={spec}
          onChange={s => {
            setSpec(s)
            setDefects(ds => fitDefects(ds, spec, s))
            closeWhy()
          }}
        />
        <Readout
          grade={grade}
          whyActive={why.active}
          onWhy={startWhy}
          onCloseWhy={closeWhy}
          onGuide={() => setGuideOpen(true)}
        />
      </div>

      {guideOpen && (
        <GradeGuide
          current={grade.finalName}
          onClose={() => setGuideOpen(false)}
          onOpenFull={onOpenFullGuide && (() => {
            setGuideOpen(false)
            onOpenFullGuide()
          })}
        />
      )}
    </>
  )
}
