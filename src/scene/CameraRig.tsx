import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { orbitState, pointerState } from './interaction'

const HOME = { theta: 0.55, phi: 1.08 }
const TOP = { theta: 0.001, phi: 0.16 }

interface Props {
  lengthIn: number
  widthIn: number
  resetNonce: number
  topView: boolean
}

/**
 * Deliberately simple camera: drag rotates, scroll/pinch zooms,
 * double-click resets. No pan, no CAD controls.
 */
export function CameraRig({ lengthIn, widthIn, resetNonce, topView }: Props) {
  const camera = useThree(s => s.camera)
  const gl = useThree(s => s.gl)
  const size = useThree(s => s.size)

  const fitRadius = useMemo(() => {
    const vFov = (32 * Math.PI) / 180
    const aspect = Math.max(0.4, size.width / Math.max(1, size.height))
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)
    const rL = (lengthIn * 0.62) / Math.tan(hFov / 2)
    const rW = (widthIn * 1.7) / Math.tan(vFov / 2)
    return Math.max(rL, rW, 24)
  }, [lengthIn, widthIn, size.width, size.height])
  const fitRef = useRef(fitRadius)
  fitRef.current = fitRadius

  const cur = useRef({ theta: HOME.theta, phi: HOME.phi, radius: fitRadius })
  const tgt = useRef({ theta: HOME.theta, phi: HOME.phi })
  const zoom = useRef(1)
  const saved = useRef<{ theta: number; phi: number; zoom: number } | null>(null)
  const topRef = useRef(topView)

  useEffect(() => {
    if (topView) {
      saved.current = { ...tgt.current, zoom: zoom.current }
      tgt.current = { ...TOP }
      zoom.current = 0.92
    } else if (saved.current) {
      tgt.current = { theta: saved.current.theta, phi: saved.current.phi }
      zoom.current = saved.current.zoom
      saved.current = null
    }
    topRef.current = topView
  }, [topView])

  useEffect(() => {
    if (resetNonce > 0 && !topRef.current) {
      tgt.current = { ...HOME }
      zoom.current = 1
    }
  }, [resetNonce])

  useEffect(() => {
    const el = gl.domElement
    const pointers = new Map<number, { x: number; y: number }>()
    let pinchDist = 0

    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      pointerState.downX = e.clientX
      pointerState.downY = e.clientY
      pointerState.moved = false
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y)
      }
    }
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId)
      if (!prev) return
      const dx = e.clientX - prev.x
      const dy = e.clientY - prev.y
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (Math.hypot(e.clientX - pointerState.downX, e.clientY - pointerState.downY) > 4) {
        pointerState.moved = true
      }
      if (pointerState.locked) return
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinchDist > 0) {
          zoom.current = clamp(zoom.current * (pinchDist / dist), 0.35, 3)
        }
        pinchDist = dist
        return
      }
      tgt.current.theta -= dx * 0.005
      tgt.current.phi = clamp(tgt.current.phi + dy * 0.004, 0.12, 1.52)
    }
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      pinchDist = 0
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom.current = clamp(zoom.current * (1 + e.deltaY * 0.0012), 0.35, 3)
    }
    const onDbl = () => {
      if (topRef.current) return
      tgt.current = { ...HOME }
      zoom.current = 1
    }

    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('dblclick', onDbl)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('dblclick', onDbl)
    }
  }, [gl])

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-6 * Math.min(dt, 0.05))
    const c = cur.current
    const t = tgt.current
    // apply orbit deltas from the on-screen Rotate puck (same mapping as a mouse drag)
    if (orbitState.dTheta !== 0 || orbitState.dPhi !== 0) {
      if (!topRef.current) {
        t.theta += orbitState.dTheta
        t.phi = clamp(t.phi + orbitState.dPhi, 0.12, 1.52)
      }
      orbitState.dTheta = 0
      orbitState.dPhi = 0
    }
    c.theta += (t.theta - c.theta) * k
    c.phi += (t.phi - c.phi) * k
    c.radius += (fitRef.current * zoom.current - c.radius) * k
    // publish the live orientation so the Rotate ball can mirror the board
    orbitState.theta = c.theta
    orbitState.phi = c.phi
    const sinPhi = Math.sin(c.phi)
    camera.position.set(
      c.radius * sinPhi * Math.sin(c.theta),
      c.radius * Math.cos(c.phi),
      c.radius * sinPhi * Math.cos(c.theta),
    )
    camera.lookAt(0, 0, 0)
  })

  return null
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}
