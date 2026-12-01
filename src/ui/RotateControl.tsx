import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { orbitState } from '../scene/interaction'

// Drag sensitivity — identical to the canvas drag in CameraRig, so turning the
// ball rotates the board exactly as much as dragging it with the mouse would.
const THETA_PER_PX = 0.005
const PHI_PER_PX = 0.004
// keyboard nudge per arrow press (radians)
const KEY_STEP = 0.14

/** The board-in-a-marble that spins to mirror the live camera orientation. */
function OrientationBall() {
  const grp = useRef<THREE.Group>(null)

  useFrame(() => {
    const g = grp.current
    if (!g) return
    // mirror the board's apparent orientation: azimuth about Y, tilt about X
    g.rotation.y = orbitState.theta
    g.rotation.x = Math.PI / 2 - orbitState.phi
  })

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[2, 3, 4]} intensity={1.1} />
      <group ref={grp}>
        {/* the little board — the thing you're turning */}
        <mesh castShadow>
          <boxGeometry args={[2.1, 0.12, 0.36]} />
          <meshStandardMaterial color="#c8a271" roughness={0.55} metalness={0} />
        </mesh>
        {/* accent equator ring for a gyroscope feel + "grab me" cue */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1, 0.018, 12, 64]} />
          <meshStandardMaterial color="#2d7363" roughness={0.4} />
        </mesh>
        {/* frosted glass shell, drawn last and non-occluding so the board reads through it */}
        <mesh>
          <sphereGeometry args={[1, 48, 48]} />
          <meshStandardMaterial
            color="#f3f1ec"
            roughness={0.25}
            metalness={0}
            transparent
            opacity={0.16}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  )
}

/**
 * Visible handle for rotating the board: a 3D marble you grab and turn. Drag in
 * any direction — left/right spins, up/down tilts — feeding the same orbit
 * deltas a mouse drag produces, and the marble turns live to match.
 */
export function RotateControl() {
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.classList.add('grabbing')
  }

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    d.x = e.clientX
    d.y = e.clientY
    // rotate by the raw pointer delta — matches a mouse drag pixel-for-pixel
    orbitState.dTheta += -dx * THETA_PER_PX
    orbitState.dPhi += dy * PHI_PER_PX
  }

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    e.currentTarget.classList.remove('grabbing')
  }

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    switch (e.key) {
      case 'ArrowLeft': orbitState.dTheta += KEY_STEP; break
      case 'ArrowRight': orbitState.dTheta -= KEY_STEP; break
      case 'ArrowUp': orbitState.dPhi -= KEY_STEP; break
      case 'ArrowDown': orbitState.dPhi += KEY_STEP; break
      default: return
    }
    e.preventDefault()
  }

  return (
    <div
      className="rotate-pad"
      role="application"
      aria-label="Rotate the board: drag, or use the arrow keys"
      tabIndex={0}
      title="Drag to rotate the board"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
    >
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ fov: 30, near: 0.1, far: 20, position: [0, 0, 5] }}
      >
        <OrientationBall />
      </Canvas>
    </div>
  )
}
