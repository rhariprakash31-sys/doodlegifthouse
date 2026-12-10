import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { VIEWING_ANGLE_POSITIONS, type ViewingAngle } from '@/components/three/viewerConstants'
import type { Model3DType } from '@/types'

interface GlbModelMeshProps {
  modelType: Model3DType
  bodyColor: string
  textureCanvas?: HTMLCanvasElement | null
}

function GlbModelMesh({
  modelType,
  bodyColor,
  textureCanvas,
}: GlbModelMeshProps) {
  const gltf = useGLTF(`/models/${modelType}.glb`)
  const { invalidate } = useThree()
  const activeTextureRef = useRef<THREE.Texture | null>(null)

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true)
    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone())
        } else if (mesh.material) {
          mesh.material = mesh.material.clone()
        }
      }
    })
    return clone
  }, [gltf.scene])

  // Dispose cloned materials cleanly (keep shared cached useGLTF BufferGeometries intact across StrictMode/navigation)
  useEffect(() => {
    return () => {
      clonedScene.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const mesh = node as THREE.Mesh
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose())
          } else {
            mesh.material?.dispose()
          }
        }
      })
    }
  }, [clonedScene])

  // Apply body colour variation
  useEffect(() => {
    clonedScene.traverse((node) => {
      if ((node as THREE.Mesh).isMesh && node.name.startsWith('color_body')) {
        const mat = (node as THREE.Mesh).material as THREE.MeshStandardMaterial
        if (mat?.color) {
          mat.color.set(bodyColor)
          mat.needsUpdate = true
        }
      }
    })
    invalidate()
  }, [clonedScene, bodyColor, invalidate])

  // Apply & dispose customer canvas texture cleanly
  useEffect(() => {
    const previous = activeTextureRef.current

    let nextTex: THREE.CanvasTexture | null = null
    if (textureCanvas) {
      nextTex = new THREE.CanvasTexture(textureCanvas)
      nextTex.colorSpace = THREE.SRGBColorSpace
      nextTex.anisotropy = 4
      nextTex.needsUpdate = true
    }

    clonedScene.traverse((node) => {
      if ((node as THREE.Mesh).isMesh && node.name === 'printable_surface') {
        const mat = (node as THREE.Mesh).material as THREE.MeshStandardMaterial
        if (mat) {
          mat.map = nextTex
          mat.color.set(nextTex ? '#ffffff' : '#f5efe6')
          mat.needsUpdate = true
        }
      }
    })

    activeTextureRef.current = nextTex
    if (previous && previous !== nextTex) {
      previous.dispose()
    }
    invalidate()
  }, [clonedScene, textureCanvas, invalidate])

  // Dispose active texture on unmount
  useEffect(() => {
    return () => {
      if (activeTextureRef.current) {
        activeTextureRef.current.dispose()
        activeTextureRef.current = null
      }
    }
  }, [])

  return <primitive object={clonedScene} />
}

interface CameraRigProps {
  angle: ViewingAngle
  angleTrigger: number
  zoomDelta: number
  zoomTrigger: number
  autoRotate: boolean
}

function CameraRig({ angle, angleTrigger, zoomDelta, zoomTrigger, autoRotate }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { camera, invalidate } = useThree()

  useEffect(() => {
    const targetPos = VIEWING_ANGLE_POSITIONS[angle]
    camera.position.set(targetPos[0], targetPos[1], targetPos[2])
    controlsRef.current?.target.set(0, 0, 0)
    controlsRef.current?.update()
    invalidate()
  }, [angle, angleTrigger, camera, invalidate])

  useEffect(() => {
    if (zoomTrigger === 0 || zoomDelta === 0) return
    const dir = new THREE.Vector3().copy(camera.position).normalize()
    const currentDist = camera.position.length()
    const nextDist = Math.max(2.2, Math.min(6.4, currentDist + zoomDelta))
    camera.position.copy(dir.multiplyScalar(nextDist))
    controlsRef.current?.update()
    invalidate()
  }, [zoomDelta, zoomTrigger, camera, invalidate])

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableZoom
      minDistance={2.4}
      maxDistance={7.6}
      autoRotate={autoRotate}
      autoRotateSpeed={0.95}
      enableDamping
      dampingFactor={0.08}
    />
  )
}

export interface GlbProductStageProps {
  modelType: Model3DType
  bodyColor: string
  textureCanvas?: HTMLCanvasElement | null
  viewingAngle: ViewingAngle
  angleTrigger: number
  zoomDelta: number
  zoomTrigger: number
  autoRotate: boolean
}

export default function GlbProductStage({
  modelType,
  bodyColor,
  textureCanvas,
  viewingAngle,
  angleTrigger,
  zoomDelta,
  zoomTrigger,
  autoRotate,
}: GlbProductStageProps) {
  return (
    <Canvas
      shadows
      frameloop={autoRotate ? 'always' : 'demand'}
      camera={{ position: VIEWING_ANGLE_POSITIONS.studio, fov: 38 }}
      dpr={[1, 2]}
    >
      <color attach="background" args={['#221f1b']} />
      <ambientLight intensity={0.75} />
      <directionalLight
        castShadow
        position={[3.5, 5.5, 4]}
        intensity={1.6}
        color="#fff9ef"
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 2, -3]} intensity={0.55} color="#dbe6d6" />
      <pointLight position={[0, -1, 3]} intensity={0.35} color="#f5d89e" />

      <GlbModelMesh
        modelType={modelType}
        bodyColor={bodyColor}
        textureCanvas={textureCanvas}
      />

      <ContactShadows position={[0, -1.22, 0]} opacity={0.45} scale={5.5} blur={2.3} far={2.8} />

      <CameraRig
        angle={viewingAngle}
        angleTrigger={angleTrigger}
        zoomDelta={zoomDelta}
        zoomTrigger={zoomTrigger}
        autoRotate={autoRotate}
      />
    </Canvas>
  )
}
