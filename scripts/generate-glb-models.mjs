import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

// Lightweight FileReader polyfill for Node GLTFExporter binary output
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    result = null
    onloadend = null
    onload = null
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf
        if (this.onloadend) this.onloadend()
        if (this.onload) this.onload({ target: this })
      })
    }
  }
}

const OUT_DIR = path.resolve(import.meta.dirname, '../public/models')
fs.mkdirSync(OUT_DIR, { recursive: true })

function makeMat(name, color, roughness = 0.35, metalness = 0.08) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness })
  mat.name = name
  return mat
}

function createExtrudedRoundedRect(width, height, depth, radius) {
  const x = -width / 2
  const y = -height / 2
  const r = Math.min(radius, width / 2, height / 2)
  const shape = new THREE.Shape()
  shape.moveTo(x + r, y)
  shape.lineTo(x + width - r, y)
  shape.quadraticCurveTo(x + width, y, x + width, y + r)
  shape.lineTo(x + width, y + height - r)
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  shape.lineTo(x + r, y + height)
  shape.quadraticCurveTo(x, y + height, x, y + height - r)
  shape.lineTo(x, y + r)
  shape.quadraticCurveTo(x, y, x + r, y)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 8,
  })
  geo.center()
  return geo
}

function buildMugScene() {
  const scene = new THREE.Scene()
  const bodyMat = makeMat('body_mat', '#faf7f2', 0.2, 0.05)
  const innerMat = makeMat('inner_mat', '#ebe5db', 0.25, 0.02)
  const printMat = makeMat('print_mat', '#ffffff', 0.18, 0.04)

  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.75, 1.75, 36, 1, false), bodyMat)
  outer.name = 'color_body'
  scene.add(outer)

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 12, 36), innerMat)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.87
  rim.name = 'mug_rim'
  scene.add(rim)

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 14, 28, Math.PI), bodyMat)
  handle.position.set(0.76, 0.02, 0)
  handle.rotation.z = -Math.PI / 2
  handle.name = 'color_body_handle'
  scene.add(handle)

  // Printable wrap cylinder with gap around handle (+X -> theta = PI/2)
  const printGeo = new THREE.CylinderGeometry(
    0.792,
    0.762,
    1.36,
    40,
    1,
    true,
    Math.PI / 2 + 0.42,
    Math.PI * 2 - 0.84,
  )
  const printMesh = new THREE.Mesh(printGeo, printMat)
  printMesh.name = 'printable_surface'
  scene.add(printMesh)

  return scene
}

function buildBottleScene() {
  const scene = new THREE.Scene()
  const bodyMat = makeMat('body_mat', '#e5e7eb', 0.24, 0.45)
  const capMat = makeMat('cap_mat', '#1f1d1a', 0.35, 0.2)
  const printMat = makeMat('print_mat', '#ffffff', 0.2, 0.15)

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.52, 1.9, 32), bodyMat)
  body.position.y = -0.15
  body.name = 'color_body'
  scene.add(body)

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 0.35, 32), bodyMat)
  shoulder.position.y = 0.97
  shoulder.name = 'color_body_shoulder'
  scene.add(shoulder)

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.32, 24), capMat)
  cap.position.y = 1.28
  cap.name = 'accent_cap'
  scene.add(cap)

  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 20), capMat)
  loop.position.y = 1.5
  loop.name = 'accent_loop'
  scene.add(loop)

  const printMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.562, 0.535, 1.42, 36, 1, true),
    printMat,
  )
  printMesh.position.y = -0.15
  printMesh.name = 'printable_surface'
  scene.add(printMesh)

  return scene
}

function buildMobileCaseScene() {
  const scene = new THREE.Scene()
  const bodyMat = makeMat('body_mat', '#1f1d1a', 0.42, 0.12)
  const camMat = makeMat('cam_mat', '#111111', 0.25, 0.6)
  const printMat = makeMat('print_mat', '#ffffff', 0.22, 0.05)

  const shell = new THREE.Mesh(createExtrudedRoundedRect(1.02, 2.08, 0.14, 0.14), bodyMat)
  shell.name = 'color_body'
  scene.add(shell)

  const camIsland = new THREE.Mesh(createExtrudedRoundedRect(0.36, 0.38, 0.06, 0.07), camMat)
  camIsland.position.set(-0.24, 0.72, 0.09)
  camIsland.name = 'accent_camera'
  scene.add(camIsland)

  const printPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.98), printMat)
  printPlane.position.set(0, 0, 0.095)
  printPlane.name = 'printable_surface'
  scene.add(printPlane)

  return scene
}

function buildPhotoFrameScene() {
  const scene = new THREE.Scene()
  const frameMat = makeMat('frame_mat', '#c5a059', 0.28, 0.45)
  const backMat = makeMat('back_mat', '#2e2a25', 0.65, 0.05)
  const printMat = makeMat('print_mat', '#ffffff', 0.14, 0.02)

  const frameBack = new THREE.Mesh(createExtrudedRoundedRect(2.1, 1.62, 0.12, 0.04), frameMat)
  frameBack.name = 'color_body'
  scene.add(frameBack)

  const easel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 0.06), backMat)
  easel.position.set(0, -0.18, -0.28)
  easel.rotation.x = 0.42
  easel.name = 'frame_stand'
  scene.add(easel)

  const photoPane = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.32), printMat)
  photoPane.position.set(0, 0, 0.085)
  photoPane.name = 'printable_surface'
  scene.add(photoPane)

  return scene
}

function buildCushionScene() {
  const scene = new THREE.Scene()
  const bodyMat = makeMat('body_mat', '#f5efe6', 0.85, 0.02)
  const printMat = makeMat('print_mat', '#ffffff', 0.78, 0.02)

  // Sculpted plump pillow body using subdivided box pushed outward smoothly
  const bodyGeo = new THREE.BoxGeometry(1.85, 1.85, 0.56, 14, 14, 4)
  const pos = bodyGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 0.925
    const y = pos.getY(i) / 0.925
    const z = pos.getZ(i)
    const bulge = Math.max(0, 1 - (x * x * 0.45 + y * y * 0.45))
    pos.setZ(i, z * (0.45 + bulge * 0.75))
  }
  bodyGeo.computeVertexNormals()
  const body = new THREE.Mesh(bodyGeo, bodyMat)
  body.name = 'color_body'
  scene.add(body)

  // Matching curved front printable surface
  const printGeo = new THREE.PlaneGeometry(1.62, 1.62, 14, 14)
  const pPos = printGeo.attributes.position
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i) / 0.925
    const y = pPos.getY(i) / 0.925
    const bulge = Math.max(0, 1 - (x * x * 0.45 + y * y * 0.45))
    pPos.setZ(i, 0.28 * (0.45 + bulge * 0.75) + 0.02)
  }
  printGeo.computeVertexNormals()
  const printMesh = new THREE.Mesh(printGeo, printMat)
  printMesh.name = 'printable_surface'
  scene.add(printMesh)

  return scene
}

function buildKeychainScene() {
  const scene = new THREE.Scene()
  const metalMat = makeMat('metal_mat', '#d1d5db', 0.2, 0.85)
  const bodyMat = makeMat('body_mat', '#c5a059', 0.28, 0.5)
  const printMat = makeMat('print_mat', '#ffffff', 0.18, 0.05)

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 12, 28), metalMat)
  ring.position.set(0, 1.05, 0)
  ring.name = 'accent_metal'
  scene.add(ring)

  const link = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 18), metalMat)
  link.position.set(0, 0.72, 0)
  link.rotation.y = Math.PI / 2
  link.name = 'accent_link'
  scene.add(link)

  const tag = new THREE.Mesh(createExtrudedRoundedRect(1.18, 1.18, 0.1, 0.16), bodyMat)
  tag.position.set(0, -0.02, 0)
  tag.name = 'color_body'
  scene.add(tag)

  const printFace = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), printMat)
  printFace.position.set(0, -0.02, 0.075)
  printFace.name = 'printable_surface'
  scene.add(printFace)

  return scene
}

function buildTshirtScene() {
  const scene = new THREE.Scene()
  const fabricMat = makeMat('fabric_mat', '#1f1d1a', 0.88, 0.02)
  const printMat = makeMat('print_mat', '#ffffff', 0.82, 0.02)

  // Torso
  const torso = new THREE.Mesh(createExtrudedRoundedRect(1.42, 1.95, 0.34, 0.08), fabricMat)
  torso.position.set(0, -0.1, 0)
  torso.name = 'color_body'
  scene.add(torso)

  // Sleeves
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.72, 18), fabricMat)
  leftSleeve.position.set(-0.92, 0.56, 0)
  leftSleeve.rotation.z = 0.85
  leftSleeve.name = 'color_body_sleeve_l'
  scene.add(leftSleeve)

  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.72, 18), fabricMat)
  rightSleeve.position.set(0.92, 0.56, 0)
  rightSleeve.rotation.z = -0.85
  rightSleeve.name = 'color_body_sleeve_r'
  scene.add(rightSleeve)

  // Collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 10, 24), fabricMat)
  collar.rotation.x = Math.PI / 2.2
  collar.position.set(0, 0.86, 0.02)
  collar.name = 'color_body_collar'
  scene.add(collar)

  // Chest Printable Plane
  const printChest = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.15), printMat)
  printChest.position.set(0, 0.12, 0.195)
  printChest.name = 'printable_surface'
  scene.add(printChest)

  return scene
}

function buildLedLampScene() {
  const scene = new THREE.Scene()
  const baseMat = makeMat('base_mat', '#1f1d1a', 0.32, 0.15)
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  })
  glowMat.name = 'glow_mat'
  const printMat = makeMat('print_mat', '#ffffff', 0.12, 0.08)

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.38, 32), baseMat)
  base.position.y = -0.88
  base.name = 'color_body'
  scene.add(base)

  const ledSlot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.12), glowMat)
  ledSlot.position.y = -0.68
  ledSlot.name = 'accent_glow'
  scene.add(ledSlot)

  const acrylicPlate = new THREE.Mesh(createExtrudedRoundedRect(1.52, 1.48, 0.04, 0.08), printMat)
  acrylicPlate.position.set(0, 0.12, 0)
  acrylicPlate.name = 'printable_surface_backing'
  scene.add(acrylicPlate)

  const printFace = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.38), printMat)
  printFace.position.set(0, 0.12, 0.045)
  printFace.name = 'printable_surface'
  scene.add(printFace)

  return scene
}

const builders = [
  ['mug.glb', buildMugScene],
  ['bottle.glb', buildBottleScene],
  ['mobile-case.glb', buildMobileCaseScene],
  ['photo-frame.glb', buildPhotoFrameScene],
  ['cushion.glb', buildCushionScene],
  ['keychain.glb', buildKeychainScene],
  ['tshirt.glb', buildTshirtScene],
  ['led-lamp.glb', buildLedLampScene],
]

const exporter = new GLTFExporter()

for (const [filename, buildFn] of builders) {
  const scene = buildFn()
  const glb = await exporter.parseAsync(scene, { binary: true })
  const outPath = path.join(OUT_DIR, filename)
  fs.writeFileSync(outPath, Buffer.from(glb))
  const sizeKb = (glb.byteLength / 1024).toFixed(1)
  console.log(`Generated ${filename}: ${sizeKb} KB`)
}
