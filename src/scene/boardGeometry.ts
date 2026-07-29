import * as THREE from 'three'

/**
 * A board with softly rounded long edges and crisp fresh-cut ends, built by
 * extruding a rounded-rectangle cross-section along the length. Four material
 * slots: 0 = face 1 (+Y), 1 = face 2 (-Y), 2 = edges (±Z), 3 = end grain (±X).
 * Length runs along X, thickness along Y, width along Z. Units are inches.
 *
 * (three's RoundedBoxGeometry is not usable here: it derives normals by
 * normalizing vertex positions, which collapses on extreme aspect ratios.)
 */
export function createBoardGeometry(lengthIn: number, thicknessIn: number, widthIn: number): THREE.BufferGeometry {
  const r = Math.min(0.12, thicknessIn * 0.3, widthIn * 0.2)
  const hw = widthIn / 2
  const ht = thicknessIn / 2

  const shape = new THREE.Shape()
  shape.moveTo(-hw + r, -ht)
  shape.lineTo(hw - r, -ht)
  shape.absarc(hw - r, -ht + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(hw, ht - r)
  shape.absarc(hw - r, ht - r, r, 0, Math.PI / 2, false)
  shape.lineTo(-hw + r, ht)
  shape.absarc(-hw + r, ht - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-hw, -ht + r)
  shape.absarc(-hw + r, -ht + r, r, Math.PI, Math.PI * 1.5, false)

  const src = new THREE.ExtrudeGeometry(shape, { depth: lengthIn, bevelEnabled: false, curveSegments: 5 })
  src.translate(0, 0, -lengthIn / 2)
  src.rotateY(Math.PI / 2) // extrude axis -> X (length), shape x -> Z (width)

  const geo = src.index ? src.toNonIndexed() : src
  const pos = geo.attributes.position as THREE.BufferAttribute
  const nor = geo.attributes.normal as THREE.BufferAttribute
  const triCount = pos.count / 3

  const groupOf = new Uint8Array(triCount)
  for (let t = 0; t < triCount; t++) {
    let nx = 0
    let ny = 0
    let nz = 0
    for (let v = 0; v < 3; v++) {
      nx += nor.getX(t * 3 + v)
      ny += nor.getY(t * 3 + v)
      nz += nor.getZ(t * 3 + v)
    }
    const ax = Math.abs(nx)
    const ay = Math.abs(ny)
    const az = Math.abs(nz)
    groupOf[t] = ay >= ax && ay >= az ? (ny > 0 ? 0 : 1) : az >= ax ? 2 : 3
  }

  const order = Array.from({ length: triCount }, (_, i) => i).sort((a, b) => groupOf[a] - groupOf[b])
  const p = new Float32Array(pos.count * 3)
  const n = new Float32Array(pos.count * 3)
  const uv = new Float32Array(pos.count * 2)
  const counts = [0, 0, 0, 0]

  let vi = 0
  for (const t of order) {
    const g = groupOf[t]
    counts[g]++
    for (let v = 0; v < 3; v++) {
      const i = t * 3 + v
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      p[vi * 3] = x
      p[vi * 3 + 1] = y
      p[vi * 3 + 2] = z
      n[vi * 3] = nor.getX(i)
      n[vi * 3 + 1] = nor.getY(i)
      n[vi * 3 + 2] = nor.getZ(i)
      let u: number
      let vv: number
      if (g === 0) {
        u = x / lengthIn + 0.5
        vv = z / widthIn + 0.5
      } else if (g === 1) {
        u = x / lengthIn + 0.5
        vv = 0.5 - z / widthIn
      } else if (g === 2) {
        u = x / lengthIn + 0.5
        vv = y / thicknessIn + 0.5
      } else {
        u = z / widthIn + 0.5
        vv = y / thicknessIn + 0.5
      }
      uv[vi * 2] = u
      uv[vi * 2 + 1] = vv
      vi++
    }
  }
  if (geo !== src) src.dispose()
  geo.dispose()

  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(p, 3))
  out.setAttribute('normal', new THREE.BufferAttribute(n, 3))
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  let start = 0
  for (let g = 0; g < 4; g++) {
    out.addGroup(start, counts[g] * 3, g)
    start += counts[g] * 3
  }
  return out
}
