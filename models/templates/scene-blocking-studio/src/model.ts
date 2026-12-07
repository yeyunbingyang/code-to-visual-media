import type { CharacterModelId } from './characters'

export type Vec3 = [number, number, number]

export type Transform = {
  position: Vec3
  rotation: Vec3
  scale: Vec3
}

export type CameraState = {
  position: Vec3
  target: Vec3
  fov: number
}

export type ActorState = {
  id: string
  name: string
  modelId?: CharacterModelId
  skinColor?: string
  outfitColor?: string
  hairColor?: string
  accentColor?: string
  markerLabel?: string
  markerColor?: string
  seat?: 'chair'
  poseSpace?: 'character'
  transform: Transform
  pose: Record<string, Vec3>
}

export type Prop = {
  id: string
  name: string
  assetPath: string
  transform: Transform
}

export type Shot = {
  id: string
  name: string
  aspect: '16:9' | '9:16' | '1:1' | '4:3' | '2.39:1'
  camera: CameraState
  actors: ActorState[]
}

export type SceneProject = {
  version: 1
  id: string
  name: string
  environment: {
    width: number
    depth: number
    height: number
    floorColor: string
    wallColor: string
    props: Prop[]
  }
  shots: Shot[]
}

export function newId() {
  return crypto.randomUUID()
}

export function cloneTransform(transform: Transform): Transform {
  return {
    position: [...transform.position],
    rotation: [...transform.rotation],
    scale: [...transform.scale],
  }
}

export function createProject(): SceneProject {
  return {
    version: 1,
    id: newId(),
    name: '未命名场景',
    environment: {
      width: 9,
      depth: 7,
      height: 3.8,
      floorColor: '#aaa398',
      wallColor: '#d4cec2',
      props: [],
    },
    shots: [{
      id: newId(),
      name: '镜头 01',
      aspect: '16:9',
      camera: { position: [5, 2.6, 5], target: [0, 1.1, 0], fov: 38 },
      actors: [{
        id: newId(),
        name: '演员 A',
        modelId: 'realistic',
        skinColor: '#ffffff',
        outfitColor: '#ffffff',
        hairColor: '#ffffff',
        accentColor: '#c39760',
        markerColor: '#c39760',
        transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        poseSpace: 'character',
        pose: {},
      }],
    }],
  }
}

export function duplicateShot(source: Shot, number: number): Shot {
  return {
    ...source,
    id: newId(),
    name: `镜头 ${String(number).padStart(2, '0')}`,
    camera: { ...source.camera, position: [...source.camera.position], target: [...source.camera.target] },
    actors: source.actors.map(actor => ({
      ...actor,
      transform: cloneTransform(actor.transform),
      pose: Object.fromEntries(Object.entries(actor.pose).map(([bone, angles]) => [bone, [...angles]])),
    })),
  }
}

export function aspectValue(aspect: Shot['aspect']) {
  const [width, height] = aspect.split(':').map(Number)
  return width / height
}

export function isSceneProject(value: unknown): value is SceneProject {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<SceneProject>
  return data.version === 1 && typeof data.id === 'string' && typeof data.name === 'string'
    && !!data.environment && Array.isArray(data.shots) && data.shots.length > 0
}
