import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import type { BoardSpec, Defect, DefectType, Face } from '../types'
import { DEFECT_BASE_SIZE } from '../types'
import { fmtCut, type Cutting, type WhyStep } from '../lumber/grading'
import { SPECIES } from '../lumber/species'
import { createBoardGeometry } from './boardGeometry'
import { useBoardTextures } from './useBoardTextures'
import { getDefectSprites, makeHighlightTexture } from '../lumber/defectSprites'
import { pointerState } from './interaction'

const LIFT = 0.03
const noRaycast: THREE.Mesh['raycast'] = () => undefined
const noop = () => undefined

export interface BoardProps {
  spec: BoardSpec
  /** changes on Reset, so each reset brings a fresh-looking board */
  boardSeed?: number
  defects: Defect[]
  activeFace: Face
  armedTool: DefectType | null
  selectedId: string | null
  whyActive: boolean
  whyStep: WhyStep | null
  overlays: { face: Face; cuttings: Cutting[] }[]
  onPlace: (u: number, v: number) => void
  onSelect: (id: string | null) => void
  onMove: (id: string, u: number, v: number) => void
  onResize: (id: string, patch: Partial<{ x: number; l: number; y: number; w: number }>) => void
}

/** a resize handle: an end (length) or the inner edge of a wane (depth) */
type ResizeHandle = { axis: 'len'; sign: 1 | -1 } | { axis: 'depth' }

/** defect types that expose length end-handles for drag-to-resize */
const RESIZABLE: DefectType[] = ['pith', 'wane']
const MIN_LEN = 1
const MIN_DEPTH = 0.5

/** Face coordinates (u along length, v across width) to board-local space. */
function faceToLocal(face: Face, u: number, v: number, L: number, T: number, W: number, lift: number): [number, number, number] {
  return face === 1
    ? [u - L / 2, T / 2 + lift, v - W / 2]
    : [u - L / 2, -T / 2 - lift, W / 2 - v]
}

function localToFace(face: Face, p: THREE.Vector3, L: number, W: number): { u: number; v: number } {
  return { u: p.x + L / 2, v: face === 1 ? p.z + W / 2 : W / 2 - p.z }
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

function stableOffset(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
  return (Math.abs(h) % 8) * 0.004
}

export function Board(props: BoardProps) {
  const { spec, defects, activeFace, armedTool, selectedId, whyActive, whyStep, overlays, onPlace, onSelect, onMove, onResize } = props
  const L = spec.lengthFt * 12
  const T = spec.thicknessIn
  const W = spec.widthIn
  // clear-yield denominator: the face's actual cutting-unit capacity (width″ × length′),
  // i.e. exact SM × 12 — not the rounded SM, so a fully clear board reads 100%
  const faceUnits = Math.max(1, W * spec.lengthFt)

  const camera = useThree(s => s.camera)
  const gl = useThree(s => s.gl)

  const groupRef = useRef<THREE.Group>(null)
  const ghostRef = useRef<THREE.Mesh>(null)
  type Drag =
    | { mode: 'move'; id: string; face: Face; w: number; l: number; type: DefectType; waneV: number }
    | { mode: 'resize'; axis: 'len'; id: string; face: Face; uFixed: number; dir: 1 | -1 }
    | { mode: 'resize'; axis: 'depth'; id: string; face: Face; nearEdge: boolean }
  const dragging = useRef<Drag | null>(null)

  const geometry = useMemo(() => createBoardGeometry(L, T, W), [L, T, W])
  useEffect(() => () => geometry.dispose(), [geometry])

  const textures = useBoardTextures(spec, props.boardSeed ?? 0)
  const materials = useMemo(() => {
    const sp = SPECIES[spec.species]
    const fallback = `rgb(${sp.early[0]}, ${sp.early[1]}, ${sp.early[2]})`
    // rough-sawn lumber is matte; the face bump map carries the saw marks
    const mk = (map: THREE.Texture | null, bump: THREE.Texture | null, bumpScale: number) =>
      new THREE.MeshStandardMaterial({
        map,
        color: map ? '#ffffff' : fallback,
        roughness: 0.88,
        metalness: 0,
        bumpMap: bumpScale > 0 ? bump ?? undefined : undefined,
        bumpScale,
      })
    return [
      mk(textures?.face1 ?? null, textures?.face1Height ?? null, 0.6),
      mk(textures?.face2 ?? null, textures?.face2Height ?? null, 0.6),
      mk(textures?.edge ?? null, textures?.edge ?? null, 0.3),
      mk(textures?.end ?? null, textures?.end ?? null, 0.025),
    ]
  }, [textures, spec.species])
  useEffect(() => () => materials.forEach(m => m.dispose()), [materials])

  // flip animation between Face 1 and Face 2
  useFrame((_, dt) => {
    const g = groupRef.current
    if (!g) return
    const target = activeFace === 1 ? 0 : Math.PI
    const k = 1 - Math.exp(-7 * Math.min(dt, 0.05))
    g.rotation.x += (target - g.rotation.x) * k
  })

  const sprites = getDefectSprites()

  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const dragPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -T / 2), [T])

  useEffect(() => {
    const el = gl.domElement
    const hit = new THREE.Vector3()
    const ndc = new THREE.Vector2()
    const onPointerMove = (ev: PointerEvent) => {
      const drag = dragging.current
      const group = groupRef.current
      if (!drag || !group) return
      const rect = el.getBoundingClientRect()
      ndc.set(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      if (!raycaster.ray.intersectPlane(dragPlane, hit)) return
      const p = group.worldToLocal(hit.clone())
      const { u, v } = localToFace(drag.face, p, L, W)
      if (drag.mode === 'resize') {
        if (drag.axis === 'len') {
          // one end stays pinned; the grabbed end follows the pointer along the length
          const uEnd = clamp(u, 0, L)
          const maxLen = drag.dir > 0 ? L - drag.uFixed : drag.uFixed
          const newL = clamp(Math.abs(uEnd - drag.uFixed), MIN_LEN, Math.max(MIN_LEN, maxLen))
          const newEnd = drag.uFixed + drag.dir * newL
          onResize(drag.id, { x: (drag.uFixed + newEnd) / 2, l: newL })
        } else {
          // wane depth: outer edge stays pinned to the board edge, inner edge follows
          const newW = clamp(drag.nearEdge ? v : W - v, MIN_DEPTH, W)
          onResize(drag.id, { w: newW, y: drag.nearEdge ? newW / 2 : W - newW / 2 })
        }
        return
      }
      const uu = clamp(u, drag.l / 2, L - drag.l / 2)
      const vv = drag.type === 'wane' ? drag.waneV : clamp(v, drag.w / 2, W - drag.w / 2)
      onMove(drag.id, uu, vv)
    }
    const onPointerUp = () => {
      if (!dragging.current) return
      dragging.current = null
      pointerState.locked = false
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [gl, camera, raycaster, dragPlane, L, W, onMove, onResize])

  const isActiveSide = (p: THREE.Vector3) => (activeFace === 1 ? p.y > T * 0.4 : p.y < -T * 0.4)

  const handleBoardUp = (e: ThreeEvent<PointerEvent>) => {
    if (pointerState.moved || whyActive) return
    if (!armedTool) {
      onSelect(null)
      return
    }
    const group = groupRef.current
    if (!group) return
    const p = group.worldToLocal(e.point.clone())
    if (!isActiveSide(p)) return
    e.stopPropagation()
    const { u, v } = localToFace(activeFace, p, L, W)
    onPlace(u, v)
  }

  const handleBoardMove = (e: ThreeEvent<PointerEvent>) => {
    const g = ghostRef.current
    const group = groupRef.current
    if (!g || !group || !armedTool || whyActive) return
    const p = group.worldToLocal(e.point.clone())
    if (!isActiveSide(p)) {
      g.visible = false
      return
    }
    const size = DEFECT_BASE_SIZE[armedTool]
    const { u, v } = localToFace(activeFace, p, L, W)
    const uu = clamp(u, size.l / 2, L - size.l / 2)
    const vv = armedTool === 'wane'
      ? (v < W / 2 ? size.w / 2 : W - size.w / 2)
      : clamp(v, size.w / 2, W - size.w / 2)
    const [x, y, z] = faceToLocal(activeFace, uu, vv, L, T, W, LIFT + 0.03)
    g.position.set(x, y, z)
    const rotZ = armedTool === 'wane' && vv > W / 2 ? Math.PI : 0
    g.rotation.set(activeFace === 1 ? -Math.PI / 2 : Math.PI / 2, 0, rotZ)
    g.visible = true
  }

  const startDrag = (d: Defect) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onSelect(d.id)
    if (whyActive) return
    dragging.current = { mode: 'move', id: d.id, face: d.face, w: d.w, l: d.l, type: d.type, waneV: d.y }
    pointerState.locked = true
  }

  const startResize = (d: Defect) => (h: ResizeHandle, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onSelect(d.id)
    if (whyActive) return
    if (h.axis === 'len') {
      // wane on the far edge is drawn flipped, so its local +x end faces −u
      const flip = d.type === 'wane' && d.y >= W / 2
      const dir = ((flip ? -1 : 1) * h.sign) as 1 | -1
      dragging.current = { mode: 'resize', axis: 'len', id: d.id, face: d.face, uFixed: d.x - dir * d.l / 2, dir }
    } else {
      dragging.current = { mode: 'resize', axis: 'depth', id: d.id, face: d.face, nearEdge: d.y < W / 2 }
    }
    pointerState.locked = true
  }

  const emphasizedId = whyStep?.kind === 'defect' ? whyStep.defectId : undefined

  return (
    <group ref={groupRef}>
      <mesh
        name="board"
        geometry={geometry}
        material={materials}
        castShadow
        onPointerUp={handleBoardUp}
        onPointerMove={handleBoardMove}
        onPointerOut={() => {
          if (ghostRef.current) ghostRef.current.visible = false
        }}
      />

      {defects.map(d => (
        <DefectDecal
          key={d.id}
          d={d}
          dims={[L, T, W]}
          texture={sprites[d.type]}
          selected={d.id === selectedId && !whyActive}
          emphasized={d.id === emphasizedId}
          interactive={d.face === activeFace}
          resizable={RESIZABLE.includes(d.type)}
          activeFace={activeFace}
          onDown={startDrag(d)}
          onResizeStart={startResize(d)}
        />
      ))}

      {/* Wane removes wood from the edge, so it shows on the other face too:
          mirrored across the width (same physical edge), view-only there. */}
      {defects.filter(d => d.type === 'wane').map(d => (
        <DefectDecal
          key={`${d.id}-back`}
          d={{ ...d, face: d.face === 1 ? 2 : 1, y: W - d.y }}
          dims={[L, T, W]}
          texture={sprites.wane}
          selected={false}
          emphasized={d.id === emphasizedId}
          interactive={false}
          resizable={false}
          activeFace={activeFace}
          onDown={noop}
          onResizeStart={noop}
        />
      ))}

      {whyActive && overlays.map(o => o.cuttings.map((c, i) => (
        <CuttingOverlay
          key={`cut-${o.face}-${i}-${c.x}-${c.y}`}
          c={c}
          face={o.face}
          dims={[L, T, W]}
          hot={
            whyStep?.kind === 'summary' ||
            (whyStep?.kind === 'cutting' && whyStep.face === o.face && whyStep.cutting === i)
          }
          pct={Math.round((c.units / faceUnits) * 100)}
        />
      )))}

      {armedTool && (
        <mesh ref={ghostRef} visible={false} raycast={noRaycast} renderOrder={5}>
          <planeGeometry args={[DEFECT_BASE_SIZE[armedTool].l, DEFECT_BASE_SIZE[armedTool].w]} />
          <meshBasicMaterial map={sprites[armedTool]} transparent opacity={0.55} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

interface DecalProps {
  d: Defect
  dims: [number, number, number]
  texture: THREE.Texture
  selected: boolean
  emphasized: boolean
  interactive: boolean
  resizable: boolean
  activeFace: Face
  onDown: (e: ThreeEvent<PointerEvent>) => void
  onResizeStart: (h: ResizeHandle, e: ThreeEvent<PointerEvent>) => void
}

function DefectDecal({ d, dims, texture, selected, emphasized, interactive, resizable, onDown, onResizeStart }: DecalProps) {
  const [L, T, W] = dims
  const meshRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)

  const position = faceToLocal(d.face, d.x, d.y, L, T, W, LIFT + stableOffset(d.id))
  const rotZ = d.type === 'wane' ? (d.y < W / 2 ? 0 : Math.PI) : d.rot
  const rotation: [number, number, number] = d.face === 1 ? [-Math.PI / 2, 0, rotZ] : [Math.PI / 2, 0, rotZ]

  const ringColor = emphasized ? '#A23226' : '#35617A'
  const showRing = selected || emphasized
  const ringTex = useMemo(
    () => (showRing ? makeHighlightTexture(ringColor, (d.l + 1) / (d.w + 1), 0, 0.95) : null),
    [showRing, ringColor, d.l, d.w],
  )
  useEffect(() => () => ringTex?.dispose(), [ringTex])

  useFrame(({ clock }) => {
    const ring = ringRef.current
    if (ring && emphasized) {
      const s = 1 + 0.06 * Math.sin(clock.elapsedTime * 5)
      ring.scale.set(s, s, 1)
    } else if (ring) {
      ring.scale.set(1, 1, 1)
    }
  })

  return (
    <group position={position} rotation={rotation}>
      <mesh ref={meshRef} renderOrder={2} raycast={noRaycast}>
        <planeGeometry args={[d.l, d.w]} />
        <meshStandardMaterial map={texture} transparent depthWrite={false} roughness={0.85} />
      </mesh>
      {/* invisible, generously sized pick target so a thin mark is easy to grab */}
      <mesh
        raycast={interactive ? THREE.Mesh.prototype.raycast : noRaycast}
        onPointerDown={onDown}
        onPointerUp={e => e.stopPropagation()}
      >
        <planeGeometry args={[Math.max(d.l, 2.5), Math.max(d.w, 2.5)]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} />
      </mesh>
      {showRing && ringTex && (
        <mesh ref={ringRef} renderOrder={3} raycast={noRaycast}>
          <planeGeometry args={[d.l + 1, d.w + 1]} />
          <meshBasicMaterial map={ringTex} transparent depthWrite={false} />
        </mesh>
      )}
      {selected && resizable && interactive && (
        <>
          {/* end handles resize length */}
          {([1, -1] as const).map(sign => (
            <ResizeDot key={`len${sign}`} pos={[sign * d.l / 2, 0, 0.12]} onDown={e => onResizeStart({ axis: 'len', sign }, e)} />
          ))}
          {/* inner-edge handle resizes how deep the wane bites into the face */}
          {d.type === 'wane' && (
            <ResizeDot pos={[0, -d.w / 2, 0.12]} onDown={e => onResizeStart({ axis: 'depth' }, e)} />
          )}
        </>
      )}
    </group>
  )
}

/** A grab dot for a resize handle: invisible large hit disc + white halo + accent core. */
function ResizeDot({ pos, onDown }: { pos: [number, number, number]; onDown: (e: ThreeEvent<PointerEvent>) => void }) {
  return (
    <group position={pos}>
      <mesh onPointerDown={onDown}>
        <circleGeometry args={[1.4, 24]} />
        <meshBasicMaterial transparent opacity={0} depthTest={false} depthWrite={false} />
      </mesh>
      <mesh renderOrder={6} raycast={noRaycast}>
        <circleGeometry args={[0.72, 24]} />
        <meshBasicMaterial color="#ffffff" transparent depthTest={false} depthWrite={false} />
      </mesh>
      <mesh renderOrder={7} raycast={noRaycast}>
        <circleGeometry args={[0.5, 24]} />
        <meshBasicMaterial color="#2D7363" transparent depthTest={false} depthWrite={false} />
      </mesh>
    </group>
  )
}

interface OverlayProps {
  c: Cutting
  face: Face
  dims: [number, number, number]
  hot: boolean
  /** this cutting's share of the face, in percent of the clear yield */
  pct: number
}

function CuttingOverlay({ c, face, dims, hot, pct }: OverlayProps) {
  const [L, T, W] = dims
  const matRef = useRef<THREE.MeshBasicMaterial>(null)
  const tex = useMemo(
    () => makeHighlightTexture('#2D7363', c.l / c.w, 0.15, 0.9, `${fmtCut(c)} · ${pct}%`, 1024, true),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [c.l, c.w, pct],
  )
  useEffect(() => () => tex.dispose(), [tex])

  useFrame((_, dt) => {
    const m = matRef.current
    if (!m) return
    const target = hot ? 0.95 : 0.3
    m.opacity += (target - m.opacity) * Math.min(1, dt * 8)
  })

  const position = faceToLocal(face, c.x + c.l / 2, c.y + c.w / 2, L, T, W, LIFT + 0.06)
  const rotation: [number, number, number] = face === 1 ? [-Math.PI / 2, 0, 0] : [Math.PI / 2, 0, 0]

  return (
    <mesh position={position} rotation={rotation} renderOrder={4} raycast={noRaycast}>
      <planeGeometry args={[c.l, c.w]} />
      <meshBasicMaterial ref={matRef} map={tex} transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}
