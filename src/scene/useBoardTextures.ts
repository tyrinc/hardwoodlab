import * as THREE from 'three'
import { useEffect, useState } from 'react'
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

function generate(spec: BoardSpec): BoardTextures {
  const sp = SPECIES[spec.species]
  const Lin = spec.lengthFt * 12
  // seeds are stable per species so the grain doesn't reshuffle on resize
  const base = 1000 + SPECIES_LIST.indexOf(sp) * 97
  return {
    face1: toTexture(makeFaceCanvas(sp, Lin, spec.widthIn, base + 1)),
    face2: toTexture(makeFaceCanvas(sp, Lin, spec.widthIn, base + 137)),
    edge: toTexture(makeEdgeCanvas(sp, Lin, spec.thicknessIn, base + 211)),
    end: toTexture(makeEndCanvas(sp, spec.widthIn, spec.thicknessIn, base + 307)),
  }
}

/**
 * Generates the four wood textures off the critical path: null on first
 * paint (the material falls back to a flat wood tone), then debounced
 * regeneration whenever species or dimensions settle.
 */
export function useBoardTextures(spec: BoardSpec): BoardTextures | null {
  const [tex, setTex] = useState<BoardTextures | null>(null)

  useEffect(() => {
    let cancelled = false
    const handle = setTimeout(() => {
      const next = generate(spec)
      if (cancelled) {
        Object.values(next).forEach(t => t.dispose())
        return
      }
      setTex(prev => {
        if (prev) Object.values(prev).forEach(t => t.dispose())
        return next
      })
    }, tex ? 180 : 0)
    return () => {
      cancelled = true
      clearTimeout(handle)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.species, spec.widthIn, spec.lengthFt, spec.thicknessIn])

  return tex
}
