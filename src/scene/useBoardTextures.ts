import * as THREE from 'three'
import { useEffect, useRef, useState } from 'react'
import type { BoardSpec } from '../types'
import { SPECIES, SPECIES_LIST } from '../lumber/species'
import { makeEdgeCanvas, makeEndCanvas, makeFaceCanvas } from '../lumber/textures'

export interface BoardTextures {
  face1: THREE.CanvasTexture
  face2: THREE.CanvasTexture
  edge: THREE.CanvasTexture
  end: THREE.CanvasTexture
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  return tex
}

type Slot = keyof BoardTextures
const SLOTS: Slot[] = ['face1', 'face2', 'edge', 'end']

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
function generate(spec: BoardSpec, prev: Built | null): Built {
  const sp = SPECIES[spec.species]
  const Lin = spec.lengthFt * 12
  // seeds are stable per species so the grain doesn't reshuffle on resize
  const base = 1000 + SPECIES_LIST.indexOf(sp) * 97
  const face = `${sp.key}|${Lin}|${spec.widthIn}`
  const keys: Record<Slot, string> = {
    face1: face,
    face2: face,
    edge: `${sp.key}|${Lin}|${spec.thicknessIn}`,
    end: `${sp.key}|${spec.widthIn}|${spec.thicknessIn}`,
  }
  const make: Record<Slot, () => HTMLCanvasElement> = {
    face1: () => makeFaceCanvas(sp, Lin, spec.widthIn, base + 1),
    face2: () => makeFaceCanvas(sp, Lin, spec.widthIn, base + 137),
    edge: () => makeEdgeCanvas(sp, Lin, spec.thicknessIn, base + 211),
    end: () => makeEndCanvas(sp, spec.widthIn, spec.thicknessIn, base + 307),
  }
  const tex = {} as BoardTextures
  for (const s of SLOTS) tex[s] = prev && prev.keys[s] === keys[s] ? prev.tex[s] : toTexture(make[s]())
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
export function useBoardTextures(spec: BoardSpec): BoardTextures | null {
  const [tex, setTex] = useState<BoardTextures | null>(null)
  const built = useRef<Built | null>(null)

  useEffect(() => {
    const handle = setTimeout(() => {
      const prev = built.current
      const next = generate(spec, prev)
      if (prev) disposeUnused(prev, next)
      built.current = next
      setTex(next.tex)
    }, built.current ? 180 : 0)
    return () => clearTimeout(handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.species, spec.widthIn, spec.lengthFt, spec.thicknessIn])

  return tex
}
