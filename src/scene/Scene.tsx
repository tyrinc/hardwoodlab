import * as THREE from 'three'
import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Board, type BoardProps } from './Board'
import { CameraRig } from './CameraRig'

function StudioEnvironment() {
  const gl = useThree(s => s.gl)
  const scene = useThree(s => s.scene)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const rt = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = rt.texture
    scene.environmentIntensity = 0.5
    return () => {
      scene.environment = null
      rt.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

interface SceneProps extends BoardProps {
  resetNonce: number
  topView: boolean
}

export function Scene(props: SceneProps) {
  const { resetNonce, topView, ...boardProps } = props
  const L = props.spec.lengthFt * 12
  const T = props.spec.thicknessIn
  const W = props.spec.widthIn

  return (
    <>
      <StudioEnvironment />
      <directionalLight
        key={`key-light-${Math.round(L)}`}
        position={[L * 0.55, L * 0.32, L * 0.3]}
        intensity={1.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-L * 0.8}
        shadow-camera-right={L * 0.8}
        shadow-camera-top={L * 0.8}
        shadow-camera-bottom={-L * 0.8}
        shadow-camera-near={1}
        shadow-camera-far={L * 3}
        shadow-normalBias={0.06}
      />
      <directionalLight position={[-L * 0.4, L * 0.3, -L * 0.25]} intensity={0.35} />
      <directionalLight position={[0, L * 0.15, -L * 0.6]} intensity={0.25} />

      <Board {...boardProps} boardSeed={resetNonce} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -(T / 2 + Math.max(2.5, W * 0.35)), 0]} receiveShadow>
        <planeGeometry args={[L * 4, L * 4]} />
        <shadowMaterial transparent opacity={0.16} />
      </mesh>

      <CameraRig lengthIn={L} widthIn={W} resetNonce={resetNonce} topView={topView} />
    </>
  )
}
