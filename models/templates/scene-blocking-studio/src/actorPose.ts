import * as THREE from 'three'
import type { Vec3 } from './model'
import { characterBoneAliases } from './characters.ts'

const FOOT_BONE_CANDIDATES = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftToe_End', 'RightToe_End']

export type RigRest = {
  local: Map<string, THREE.Quaternion>
  model: Map<string, THREE.Quaternion>
  footBones: string[]
  restFootY: number
}

const poseKeyByBone = new Map(Object.entries(characterBoneAliases).map(([poseKey, boneName]) => [boneName, poseKey]))

function minBoneLocalY(model: THREE.Object3D, boneNames: string[]): number | null {
  if (!boneNames.length) return null
  model.updateMatrixWorld(true)
  const invModel = model.matrixWorld.clone().invert()
  const pos = new THREE.Vector3()
  let minY = Infinity
  for (const name of boneNames) {
    const bone = model.getObjectByName(name)
    if (!bone) continue
    bone.getWorldPosition(pos).applyMatrix4(invModel)
    if (pos.y < minY) minY = pos.y
  }
  return Number.isFinite(minY) ? minY : null
}

/**
 * 采集角色绑定姿势的局部旋转、模型空间旋转以及双脚最低点，用于角色空间姿势计算与自动落地。
 */
export function captureRigRest(model: THREE.Object3D): RigRest {
  const local = new Map<string, THREE.Quaternion>()
  const modelQuats = new Map<string, THREE.Quaternion>()

  function walk(node: THREE.Object3D, parentModelQuat: THREE.Quaternion) {
    const currentQuat = parentModelQuat.clone().multiply(node.quaternion)
    if (node instanceof THREE.Bone) {
      local.set(node.name, node.quaternion.clone())
      modelQuats.set(node.name, currentQuat.clone())
    }
    for (const child of node.children) walk(child, currentQuat)
  }

  for (const child of model.children) walk(child, new THREE.Quaternion())

  const footBones = FOOT_BONE_CANDIDATES.filter(name => !!model.getObjectByName(name))
  const restFootY = minBoneLocalY(model, footBones) ?? 0
  return { local, model: modelQuats, footBones, restFootY }
}

/**
 * 将角色空间姿势（X 前后屈伸，Y 扭转，Z 侧向开合，单位度）应用到模型并自动让双脚贴地。
 * 若传入旧版局部空间姿势（poseSpace !== 'character'），仍按旧算法渲染以保持兼容。
 */
export function applyActorPose(
  model: THREE.Object3D,
  pose: Record<string, Vec3>,
  rest: RigRest,
  poseSpace: 'character' | 'legacy' = 'character',
) {
  const basePosition = model.userData.poseBasePosition as THREE.Vector3 | undefined
  if (!basePosition) model.userData.poseBasePosition = model.position.clone()

  model.traverse(object => {
    if (!(object instanceof THREE.Bone)) return
    const baseLocal = rest.local.get(object.name)
    if (!baseLocal) return
    const poseKey = poseKeyByBone.get(object.name) ?? object.name
    const offset = pose[poseKey] || pose[object.name] || [0, 0, 0]
    const delta = new THREE.Quaternion().setFromEuler(new THREE.Euler(
      THREE.MathUtils.degToRad(offset[0]),
      THREE.MathUtils.degToRad(offset[1]),
      THREE.MathUtils.degToRad(offset[2]),
      'XYZ',
    ))
    if (poseSpace === 'legacy') {
      object.quaternion.copy(baseLocal).multiply(delta)
      return
    }
    const baseModel = rest.model.get(object.name)
    if (!baseModel) {
      object.quaternion.copy(baseLocal).multiply(delta)
      return
    }
    // L' = L * (W^-1 * delta * W)，使骨骼增量在角色自身坐标系下生效
    const localDelta = baseModel.clone().invert().multiply(delta).multiply(baseModel)
    object.quaternion.copy(baseLocal).multiply(localDelta)
  })

  const rootOffset = pose.root_offset || [0, 0, 0]
  let autoGroundY = 0
  if (poseSpace === 'character' && rest.footBones.length > 0) {
    const currentFootY = minBoneLocalY(model, rest.footBones)
    if (currentFootY !== null) autoGroundY = rest.restFootY - currentFootY
  }

  const totalY = autoGroundY + rootOffset[1]
  model.position.copy(model.userData.poseBasePosition as THREE.Vector3).add(new THREE.Vector3(rootOffset[0], totalY, rootOffset[2]))
  model.userData.poseRootOffsetY = totalY
}

/**
 * 视口拖动骨骼后，将其当前旋转回写为角色空间欧拉角（度）。
 */
export function captureActorBonePose(
  model: THREE.Object3D,
  boneKey: string,
  pose: Record<string, Vec3>,
  rest: RigRest,
) {
  const boneName = characterBoneAliases[boneKey as keyof typeof characterBoneAliases] ?? boneKey
  const bone = model.getObjectByName(boneName)
  const baseLocal = rest.local.get(boneName)
  const baseModel = rest.model.get(boneName)
  if (!bone || !baseLocal || !baseModel) return pose
  const localDelta = baseLocal.clone().invert().multiply(bone.quaternion)
  const charDelta = baseModel.clone().multiply(localDelta).multiply(baseModel.clone().invert())
  const angles = new THREE.Euler().setFromQuaternion(charDelta, 'XYZ')
  return {
    ...pose,
    [boneKey]: [angles.x, angles.y, angles.z].map(value => Math.round(THREE.MathUtils.radToDeg(value) * 10) / 10) as Vec3,
  }
}

/**
 * 将旧版局部骨骼欧拉角姿势换算为角色空间姿势，保持每根骨骼的世界旋转不变。
 */
export function convertLegacyPose(pose: Record<string, Vec3>, rest: RigRest): Record<string, Vec3> {
  const converted: Record<string, Vec3> = {}
  for (const [key, offset] of Object.entries(pose)) {
    if (key === 'root_offset') continue
    const boneName = characterBoneAliases[key as keyof typeof characterBoneAliases] ?? key
    const baseModel = rest.model.get(boneName)
    if (!baseModel) {
      converted[key] = [...offset]
      continue
    }
    const localDelta = new THREE.Quaternion().setFromEuler(new THREE.Euler(
      THREE.MathUtils.degToRad(offset[0]),
      THREE.MathUtils.degToRad(offset[1]),
      THREE.MathUtils.degToRad(offset[2]),
      'XYZ',
    ))
    const charDelta = baseModel.clone().multiply(localDelta).multiply(baseModel.clone().invert())
    const angles = new THREE.Euler().setFromQuaternion(charDelta, 'XYZ')
    converted[key] = [angles.x, angles.y, angles.z].map(value => Math.round(THREE.MathUtils.radToDeg(value) * 10) / 10) as Vec3
  }
  return converted
}
