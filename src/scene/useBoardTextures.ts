import * as THREE from 'three'
import { useEffect, useRef, useState } from 'react'
import type { BoardSpec } from '../types'
import { SPECIES, SPECIES_LIST } from '../lumber/species'
import { makeEdgeCanvas, makeEndCanvas, makeFaceCanvas } from '../lumber/textures'

export interface BoardTextures {
  face1: THREE.CanvasTexture
  face2: THREE.CanvasTexture
  face1Height: THREE.CanvasTexture
  face2Height: THREE.CanvasTexture
  edge: THREE.CanvasTexture
  end: THREE.CanvasTexture
}

function toTexture(canvas: HTMLCanvasElement, color = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  if (color) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  return tex
}

type Slot = keyof BoardTextures
const SLOTS: Slot[] = ['face1', 'face2', 'face1Height', 'face2Height', 'edge', 'end']

interface Built {
  tex: BoardTextures
  /** what each texture was generated from, to tell when it can be reused */
  keys: Record<Slot, string>
}

/**
 * Build the textures for a spec, reusing any of `prev` whose inputs are
 * unchanged. The faces are the expensive ones and don't depend on thickness,
 * so a thickness change only redraws the edge and end grain.
 */
function generate(spec: BoardSpec, boardSeed: number, prev: Built | null): Built {
  const sp = SPECIES[spec.species]
  const Lin = spec.lengthFt * 12
  // seeds stay put on resize so the grain doesn't reshuffle; Reset brings a new board
  const base = 1000 + SPECIES_LIST.indexOf(sp) * 97 + boardSeed * 7919
  const face = `${sp.key}|${Lin}|${spec.widthIn}|${boardSeed}`
  const keys: Record<Slot, string> = {
    face1: face,
    face2: face,
    face1Height: face,
    face2Height: face,
    edge: `${sp.key}|${Lin}|${spec.thicknessIn}|${boardSeed}`,
    end: `${sp.key}|${spec.widthIn}|${spec.thicknessIn}|${boardSeed}`,
  }
  const reuse = (s: Slot) => !!prev && prev.keys[s] === keys[s]
  const tex = {} as BoardTextures
  for (const [color, height, seed] of [['face1', 'face1Height', base + 1], ['face2', 'face2Height', base + 137]] as const) {
    if (prev && reuse(color) && reuse(height)) {
      tex[color] = prev.tex[color]
      tex[height] = prev.tex[height]
    } else {
      const f = makeFaceCanvas(sp, Lin, spec.widthIn, seed)
      tex[color] = toTexture(f.color)
      tex[height] = toTexture(f.height, false)
    }
  }
  tex.edge = prev && reuse('edge') ? prev.tex.edge : toTexture(makeEdgeCanvas(sp, Lin, spec.thicknessIn, base + 211))
  tex.end = prev && reuse('end') ? prev.tex.end : toTexture(makeEndCanvas(sp, spec.widthIn, spec.thicknessIn, base + 307))
  return { tex, keys }
}

/** dispose the textures of `old` that `keep` doesn't carry forward */
function disposeUnused(old: Built, keep: Built | null) {
  for (const s of SLOTS) if (!keep || keep.tex[s] !== old.tex[s]) old.tex[s].dispose()
}

/**
 * Generates the four wood textures off the critical path: null on first
 * paint (the material falls back to a flat wood tone), then debounced
 * regeneration whenever species or dimensions settle.
 */
export function useBoardTextures(spec: BoardSpec, boardSeed = 0): BoardTextures | null {
  const [tex, setTex] = useState<BoardTextures | null>(null)
  const built = useRef<Built | null>(null)

  useEffect(() => {
    const handle = setTimeout(() => {
      const prev = built.current
      const next = generate(spec, boardSeed, prev)
      if (prev) disposeUnused(prev, next)
      built.current = next
      setTex(next.tex)
    }, built.current ? 180 : 0)
    return () => clearTimeout(handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.species, spec.widthIn, spec.lengthFt, spec.thicknessIn, boardSeed])

  return tex
}
