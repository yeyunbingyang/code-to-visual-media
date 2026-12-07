import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js'
import type { ActorState, SceneProject, Shot, Transform, Vec3 } from './model'
import { aspectValue } from './model'
import { characterBoneAliases, characterModelDefaults, getCharacterModel, isCharacterModelId, type CharacterModelId } from './characters'
import { applyActorPose, captureActorBonePose, captureRigRest, convertLegacyPose, type RigRest } from './actorPose'

export type Selection = { kind: 'actor' | 'prop'; id: string } | null
export type ViewportHandle = { exportPng: () => void }

type Props = {
  project: SceneProject
  shot: Shot
  selection: Selection
  mode: 'translate' | 'rotate'
  poseEditBone: string | null
  onSelect: (selection: Selection) => void
  onCameraChange: (position: Vec3, target: Vec3) => void
  onTransformChange: (selection: Exclude<Selection, null>, transform: Transform) => void
  onPoseChange: (actorId: string, pose: Record<string, Vec3>, poseSpace?: 'character') => void
  onModelError: (message: string) => void
}

type Entity = { group: THREE.Group; model: THREE.Object3D; seat: THREE.Group; rest: RigRest; modelId: CharacterModelId; marker: THREE.Sprite | null; markerKey: string; markerHeight: number }
const emptyRest: RigRest = { local: new Map(), model: new Map(), footBones: [], restFootY: 0 }
type Runtime = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  controls: OrbitControls
  transformControls: TransformControls
  room: THREE.Group
  actors: Map<string, Entity>
  props: Map<string, Entity>
  loader: GLTFLoader
  characterModels: Map<CharacterModelId, THREE.Object3D>
  characterLoads: Set<CharacterModelId>
  active: boolean
  shotId: string
}

function applyTransform(object: THREE.Object3D, transform: Transform) {
  object.position.set(...transform.position)
  object.rotation.set(...transform.rotation.map(THREE.MathUtils.degToRad) as Vec3)
  object.scale.set(...transform.scale)
}

function readTransform(object: THREE.Object3D): Transform {
  return {
    position: [object.position.x, object.position.y, object.position.z],
    rotation: [object.rotation.x, object.rotation.y, object.rotation.z].map(THREE.MathUtils.radToDeg) as Vec3,
    scale: [object.scale.x, object.scale.y, object.scale.z],
  }
}

function buildRoom(project: SceneProject, group: THREE.Group) {
  while (group.children.length) {
    const child = group.children[0]
    group.remove(child)
    child.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        if (Array.isArray(object.material)) object.material.forEach(material => material.dispose())
        else object.material.dispose()
      }
    })
  }
  const { width, depth, height, floorColor, wallColor } = project.environment
  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, depth), new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.92 }))
  floor.position.y = -0.08
  floor.receiveShadow = true
  group.add(floor)
  const wallMaterial = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.95, side: THREE.DoubleSide })
  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.1), wallMaterial)
  back.position.set(0, height / 2, -depth / 2)
  back.receiveShadow = true
  group.add(back)
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, height, depth), wallMaterial)
  left.position.set(-width / 2, height / 2, 0)
  left.receiveShadow = true
  group.add(left)
  const grid = new THREE.GridHelper(Math.max(width, depth), Math.max(8, Math.round(Math.max(width, depth) * 2)), 0x867f76, 0xaaa399)
  grid.position.y = 0.002
  group.add(grid)
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x706a62, metalness: 0.25, roughness: 0.72 })
  const window = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshStandardMaterial({ color: 0x9cb5b5, emissive: 0x536a70, emissiveIntensity: 0.28, side: THREE.DoubleSide }))
  window.position.set(-width / 2 + 0.07, 2.15, -0.8)
  window.rotation.y = Math.PI / 2
  group.add(window)
  for (const x of [-0.9, 0, 0.9]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.45, 0.035), frameMaterial)
    bar.position.set(-width / 2 + 0.09, 2.15, -0.8 + x)
    group.add(bar)
  }
}

function actorModelId(actor: ActorState): CharacterModelId {
  return isCharacterModelId(actor.modelId) ? actor.modelId : 'realistic'
}

function makeChair(): THREE.Group {
  const chair = new THREE.Group()
  chair.rotation.y = Math.PI
  const wood = new THREE.MeshStandardMaterial({ color: '#79583c', roughness: 0.78 })
  const cushion = new THREE.MeshStandardMaterial({ color: '#b28b63', roughness: 0.92 })
  const addBox = (size: Vec3, position: Vec3, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
    mesh.position.set(...position)
    mesh.castShadow = true
    mesh.receiveShadow = true
    chair.add(mesh)
  }
  // 椅背位于角色后方（本模型朝向 -Z），座面顶端为 0.72 米。
  addBox([0.54, 0.1, 0.5], [0, 0.67, -0.01], cushion)
  addBox([0.54, 0.58, 0.09], [0, 0.98, 0.24], wood)
  for (const x of [-0.22, 0.22]) {
    for (const z of [-0.2, 0.2]) addBox([0.055, 0.66, 0.055], [x, 0.33, z], wood)
    addBox([0.055, 0.48, 0.055], [x, 0.52, 0.015], wood)
  }
  return chair
}

function makeActorEntity(actor: ActorState, template: THREE.Object3D, scene: THREE.Scene): Entity {
  const modelId = actorModelId(actor)
  const group = new THREE.Group()
  const model = cloneSkeleton(template)
  const rest = captureRigRest(model)
  model.traverse(object => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true
      object.receiveShadow = true
      const cloneMaterial = (source: THREE.Material) => source.clone()
      object.material = Array.isArray(object.material) ? object.material.map(cloneMaterial) : cloneMaterial(object.material)
    }
  })
  group.add(model)
  const seat = makeChair()
  seat.visible = actor.seat === 'chair'
  group.add(seat)
  scene.add(group)
  const bounds = new THREE.Box3().setFromObject(model)
  const markerHeight = bounds.isEmpty() ? 2 : bounds.max.y + 0.18
  return { group, model, seat, rest, modelId, marker: null, markerKey: '', markerHeight }
}

function disposeEntity(entity: Entity, scene: THREE.Scene) {
  scene.remove(entity.group)
  entity.marker?.material.map?.dispose()
  entity.marker?.material.dispose()
  entity.group.traverse(object => {
    if (object instanceof THREE.Mesh) {
      if (Array.isArray(object.material)) object.material.forEach(material => material.dispose())
      else object.material.dispose()
    }
  })
}

function updateActorColors(entity: Entity, actor: ActorState) {
  const color = actor.outfitColor || characterModelDefaults[entity.modelId].outfit
  entity.model.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      if ('color' in material && material.color instanceof THREE.Color) material.color.set(color)
    }
  })
}

function updateHeadMarker(entity: Entity, actor: ActorState) {
  const label = actor.markerLabel ?? actor.name
  if (!label.trim()) {
    if (entity.marker) entity.marker.visible = false
    return
  }
  const color = actor.markerColor || '#c39760'
  const key = `${label}|${color}`
  const markerHeight = entity.markerHeight + Number(entity.model.userData.poseRootOffsetY || 0)
  if (key === entity.markerKey && entity.marker) { entity.marker.visible = true; entity.marker.position.y = markerHeight; return }
  entity.marker?.material.map?.dispose()
  entity.marker?.material.dispose()
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return
  context.fillStyle = `${color}e8`
  context.beginPath()
  context.roundRect(8, 8, 496, 112, 28)
  context.fill()
  context.strokeStyle = '#ffffffcc'
  context.lineWidth = 5
  context.stroke()
  context.fillStyle = '#ffffff'
  context.font = 'bold 52px system-ui, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  const display = label.length > 12 ? `${label.slice(0, 11)}…` : label
  context.fillText(display, 256, 66, 460)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }))
  sprite.position.y = markerHeight
  sprite.scale.set(Math.max(0.62, Math.min(1.5, display.length * 0.09 + 0.32)), 0.25, 1)
  sprite.renderOrder = 5
  if (entity.marker) entity.group.remove(entity.marker)
  entity.group.add(sprite)
  entity.marker = sprite
  entity.markerKey = key
}

export const SceneViewport = forwardRef<ViewportHandle, Props>(function SceneViewport(props, ref) {
  const { project, shot, selection, mode, poseEditBone } = props
  const mountRef = useRef<HTMLDivElement>(null)
  const runtimeRef = useRef<Runtime | null>(null)
  const propsRef = useRef(props)
  propsRef.current = props

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.35
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xd9d8d1)
    const camera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.05, 100)
    camera.position.set(5, 2.6, 5)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 1.1, 0)
    controls.enableDamping = true
    controls.minDistance = 1
    controls.maxDistance = 25
    controls.maxPolarAngle = Math.PI * 0.9
    let cameraStart = camera.position.clone()
    let targetStart = controls.target.clone()
    controls.addEventListener('start', () => {
      cameraStart = camera.position.clone()
      targetStart = controls.target.clone()
    })
    controls.addEventListener('end', () => {
      if (camera.position.distanceToSquared(cameraStart) < 0.000001 && controls.target.distanceToSquared(targetStart) < 0.000001) return
      propsRef.current.onCameraChange(
        [camera.position.x, camera.position.y, camera.position.z],
        [controls.target.x, controls.target.y, controls.target.z],
      )
    })
    scene.add(new THREE.HemisphereLight(0xeaf5ff, 0x9c8774, 2.15))
    const sunlight = new THREE.DirectionalLight(0xffefd6, 3)
    sunlight.position.set(3, 7, 5)
    sunlight.castShadow = true
    sunlight.shadow.mapSize.set(2048, 2048)
    sunlight.shadow.camera.left = -10
    sunlight.shadow.camera.right = 10
    sunlight.shadow.camera.top = 10
    sunlight.shadow.camera.bottom = -10
    scene.add(sunlight)
    const fill = new THREE.DirectionalLight(0xdce9ff, 1.1)
    fill.position.set(-4, 3, -1)
    scene.add(fill)

    const room = new THREE.Group()
    scene.add(room)
    const transformControls = new TransformControls(camera, renderer.domElement)
    scene.add(transformControls.getHelper())
    transformControls.addEventListener('dragging-changed', event => { controls.enabled = !event.value })
    transformControls.addEventListener('mouseUp', () => {
      const current = propsRef.current
      const selection = current.selection
      if (!selection) return
      const runtime = runtimeRef.current
      const entity = selection.kind === 'actor' ? runtime?.actors.get(selection.id) : runtime?.props.get(selection.id)
      if (entity && selection.kind === 'actor' && current.poseEditBone) {
        const actorState = current.shot.actors.find(item => item.id === selection.id)
        if (actorState) current.onPoseChange(selection.id, captureActorBonePose(entity.model, current.poseEditBone, actorState.pose, entity.rest), 'character')
        return
      }
      if (entity) propsRef.current.onTransformChange(selection, readTransform(entity.group))
    })

    const runtime: Runtime = { renderer, scene, camera, controls, transformControls, room, actors: new Map(), props: new Map(), loader: new GLTFLoader(), characterModels: new Map(), characterLoads: new Set(), active: true, shotId: '' }
    runtimeRef.current = runtime

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const onPointerDown = (event: PointerEvent) => {
      if (transformControls.dragging) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const entities: { kind: 'actor' | 'prop'; id: string; entity: Entity }[] = [
        ...[...runtime.actors.entries()].map(([id, entity]) => ({ kind: 'actor' as const, id, entity })),
        ...[...runtime.props.entries()].map(([id, entity]) => ({ kind: 'prop' as const, id, entity })),
      ]
      const hits = raycaster.intersectObjects(entities.map(item => item.entity.group), true)
      const hit = hits.find(item => entities.some(candidate => candidate.entity.group === item.object || candidate.entity.group.children.some(child => child === item.object || child.getObjectById(item.object.id))))
      if (!hit) return
      const target = entities.find(item => {
        let node: THREE.Object3D | null = hit.object
        while (node) {
          if (node === item.entity.group) return true
          node = node.parent
        }
        return false
      })
      if (target) propsRef.current.onSelect({ kind: target.kind, id: target.id })
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    const observer = new ResizeObserver(() => {
      if (!mount.clientWidth || !mount.clientHeight) return
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    })
    observer.observe(mount)
    renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera) })

    function syncEntities() {
      const current = propsRef.current
      const activeShot = current.shot
      for (const [id, entity] of runtime.actors) {
        if (!activeShot.actors.some(actor => actor.id === id)) { disposeEntity(entity, scene); runtime.actors.delete(id) }
      }
      for (const actor of activeShot.actors) {
        let entity = runtime.actors.get(actor.id)
        const modelId = actorModelId(actor)
        if (entity && entity.modelId !== modelId) {
          disposeEntity(entity, scene)
          runtime.actors.delete(actor.id)
          entity = undefined
        }
        if (!entity) {
          let template = runtime.characterModels.get(modelId)
          if (!template && !runtime.characterLoads.has(modelId)) {
            runtime.characterLoads.add(modelId)
            const model = getCharacterModel(modelId)
            runtime.loader.loadAsync(model.assetPath).then(gltf => {
              if (!runtime.active) return
              runtime.characterModels.set(modelId, gltf.scene)
              runtime.characterLoads.delete(modelId)
              syncEntities()
            }).catch(error => {
              runtime.characterLoads.delete(modelId)
              if (runtime.active) propsRef.current.onModelError(`角色「${model.name}」模型加载失败：${String(error)}`)
            })
          }
          if (template) {
            entity = makeActorEntity(actor, template, scene)
            runtime.actors.set(actor.id, entity)
          }
        }
        if (entity) {
          applyTransform(entity.group, actor.transform)
          updateActorColors(entity, actor)
          const space = actor.poseSpace === 'character' || Object.keys(actor.pose).length === 0 ? 'character' : 'legacy'
          applyActorPose(entity.model, actor.pose, entity.rest, space)
          if (space === 'legacy') {
            const converted = convertLegacyPose(actor.pose, entity.rest)
            queueMicrotask(() => { if (runtime.active) propsRef.current.onPoseChange(actor.id, converted, 'character') })
          }
          entity.seat.visible = actor.seat === 'chair'
          if (entity.seat.visible) {
            const hips = entity.model.getObjectByName('Hips')
            if (hips) {
              entity.group.updateMatrixWorld(true)
              const hipsLocal = hips.getWorldPosition(new THREE.Vector3()).applyMatrix4(entity.group.matrixWorld.clone().invert())
              const chairScale = Math.max(0.4, Math.min(1.05, (hipsLocal.y - 0.05) / 0.72))
              entity.seat.scale.set(chairScale, chairScale, chairScale)
            }
          }
          updateHeadMarker(entity, actor)
        }
      }
      for (const [id, entity] of runtime.props) {
        if (!current.project.environment.props.some(prop => prop.id === id)) { scene.remove(entity.group); runtime.props.delete(id) }
      }
      for (const prop of current.project.environment.props) {
        let entity = runtime.props.get(prop.id)
        if (!entity) {
          const group = new THREE.Group()
          scene.add(group)
          entity = { group, model: group, seat: new THREE.Group(), rest: emptyRest, modelId: 'realistic', marker: null, markerKey: '', markerHeight: 0 }
          runtime.props.set(prop.id, entity)
          runtime.loader.loadAsync(prop.assetPath).then(gltf => {
            if (runtime.props.get(prop.id)?.group !== group) return
            gltf.scene.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = true; object.receiveShadow = true } })
            group.add(gltf.scene)
          }).catch(error => propsRef.current.onModelError(`道具「${prop.name}」加载失败：${String(error)}`))
        }
        applyTransform(entity.group, prop.transform)
      }
      const selected = current.selection
      const entity = selected ? (selected.kind === 'actor' ? runtime.actors.get(selected.id) : runtime.props.get(selected.id)) : null
      if (entity && selected?.kind === 'actor' && current.poseEditBone) {
        const boneName = characterBoneAliases[current.poseEditBone as keyof typeof characterBoneAliases] ?? current.poseEditBone
        const targetBone = entity.model.getObjectByName(boneName)
        if (targetBone) {
          transformControls.attach(targetBone)
          transformControls.setMode('rotate')
          transformControls.setSpace('local')
        } else transformControls.detach()
      } else if (entity) {
        transformControls.attach(entity.group)
        transformControls.setMode(current.mode)
        transformControls.setSpace('world')
      }
      else transformControls.detach()
    }
    ;(runtime as Runtime & { syncEntities: () => void }).syncEntities = syncEntities
    buildRoom(propsRef.current.project, room)
    syncEntities()

    return () => {
      runtime.active = false
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.setAnimationLoop(null)
      transformControls.dispose()
      controls.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
      runtimeRef.current = null
    }
  }, [])

  useEffect(() => {
    const runtime = runtimeRef.current
    if (!runtime) return
    buildRoom(project, runtime.room)
  }, [project.environment.width, project.environment.depth, project.environment.height, project.environment.floorColor, project.environment.wallColor])

  useEffect(() => {
    const runtime = runtimeRef.current as (Runtime & { syncEntities?: () => void }) | null
    runtime?.syncEntities?.()
  }, [project, shot, selection, mode, poseEditBone])

  useEffect(() => {
    const runtime = runtimeRef.current
    if (!runtime) return
    runtime.camera.position.set(...shot.camera.position)
    runtime.camera.fov = shot.camera.fov
    runtime.camera.updateProjectionMatrix()
    runtime.controls.target.set(...shot.camera.target)
    runtime.controls.update()
    runtime.shotId = shot.id
  }, [shot.id, shot.camera])

  useImperativeHandle(ref, () => ({
    exportPng: () => {
      const runtime = runtimeRef.current
      if (!runtime) return
      const { renderer, camera, scene } = runtime
      const parent = mountRef.current
      if (!parent) return
      const ratio = aspectValue(propsRef.current.shot.aspect)
      const width = ratio >= 1 ? 1920 : Math.round(1920 * ratio)
      const height = Math.round(width / ratio)
      const pixelRatio = renderer.getPixelRatio()
      renderer.setPixelRatio(1)
      renderer.setSize(width, height, false)
      camera.aspect = ratio
      camera.updateProjectionMatrix()
      runtime.transformControls.getHelper().visible = false
      renderer.render(scene, camera)
      const link = document.createElement('a')
      link.href = renderer.domElement.toDataURL('image/png')
      link.download = `${propsRef.current.project.name}-${propsRef.current.shot.name}.png`
      link.click()
      runtime.transformControls.getHelper().visible = true
      renderer.setPixelRatio(pixelRatio)
      renderer.setSize(parent.clientWidth, parent.clientHeight)
      camera.aspect = parent.clientWidth / parent.clientHeight
      camera.updateProjectionMatrix()
    },
  }), [])

  return <div ref={mountRef} className="viewport-canvas" aria-label="三维场景视口" />
})
