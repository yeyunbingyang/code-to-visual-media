import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { applyActorPose, captureActorBonePose, captureRigRest, convertLegacyPose } from '../src/actorPose.ts'
import { characterModels } from '../src/characters.ts'
import { posePresets } from '../src/poses.ts'

const templateRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const charactersRoot = path.resolve(process.env.CHARACTERS_DIR || path.join(templateRoot, '..', '..', 'assets', 'grab3d-characters'))

function modelFileFor(assetPath) {
  const relative = assetPath.replace(/^\/models\/characters\//, '')
  return path.join(charactersRoot, relative)
}

function loadPoseRig(file) {
  const binary = readFileSync(file)
  const jsonLength = binary.readUInt32LE(12)
  const gltf = JSON.parse(binary.toString('utf8', 20, 20 + jsonLength))
  const joints = new Set(gltf.skins.flatMap(skin => skin.joints))
  const nodes = gltf.nodes.map((source, index) => {
    const node = joints.has(index) ? new THREE.Bone() : new THREE.Object3D()
    node.name = source.name ?? `节点-${index}`
    if (source.translation) node.position.fromArray(source.translation)
    if (source.rotation) node.quaternion.fromArray(source.rotation)
    if (source.scale) node.scale.fromArray(source.scale)
    return node
  })
  for (const [index, source] of gltf.nodes.entries()) {
    for (const child of source.children ?? []) nodes[index].add(nodes[child])
  }
  const model = new THREE.Group()
  for (const index of gltf.scenes[gltf.scene ?? 0].nodes) model.add(nodes[index])
  const rest = captureRigRest(model)
  return { model, rest }
}

function worldPosition(model, name) {
  model.updateMatrixWorld(true)
  const node = model.getObjectByName(name)
  assert.ok(node, `缺少骨骼 ${name}`)
  return node.getWorldPosition(new THREE.Vector3())
}

function elbowAngleDeg(shoulder, elbow, hand) {
  const a = shoulder.clone().sub(elbow).normalize()
  const b = hand.clone().sub(elbow).normalize()
  return THREE.MathUtils.radToDeg(a.angleTo(b))
}

const availableModels = characterModels
  .map(item => ({ ...item, file: modelFileFor(item.assetPath) }))
  .filter(item => existsSync(item.file))

test('全部角色模型的 15 个预设满足语义与自动落地约束', { skip: availableModels.length === 0 ? '未检测到本地角色 GLB，请先按 models/assets/grab3d-characters/README.md 准备模型' : false }, () => {
  for (const [poseName, pose] of Object.entries(posePresets)) {
    for (const [bone, angles] of Object.entries(pose)) {
      assert.notEqual(bone, 'root_offset', `预设「${poseName}」不应硬编码 root_offset`)
      assert.ok(angles.every(angle => Math.abs(angle) <= 180), `${poseName}.${bone} 超出骨骼微调范围`)
    }
  }

  for (const item of availableModels) {
    const { model, rest } = loadPoseRig(item.file)
    applyActorPose(model, {}, rest, 'character')
    const restHead = worldPosition(model, 'Head')
    const restHip = worldPosition(model, 'Hips')
    const height = restHead.y - rest.restFootY
    const restHeadQuat = model.getObjectByName('Head').getWorldQuaternion(new THREE.Quaternion())

    let leftPointHand = null
    let rightPointHand = null

    for (const [poseName, pose] of Object.entries(posePresets)) {
      applyActorPose(model, pose, rest, 'character')
      const head = worldPosition(model, 'Head')
      const hip = worldPosition(model, 'Hips')
      const chest = worldPosition(model, 'Spine02')
      const lsh = worldPosition(model, 'LeftArm')
      const rsh = worldPosition(model, 'RightArm')
      const lel = worldPosition(model, 'LeftForeArm')
      const rel = worldPosition(model, 'RightForeArm')
      const lh = worldPosition(model, 'LeftHand')
      const rh = worldPosition(model, 'RightHand')
      const lk = worldPosition(model, 'LeftLeg')
      const rk = worldPosition(model, 'RightLeg')
      const lf = worldPosition(model, 'LeftFoot')
      const rf = worldPosition(model, 'RightFoot')

      const footMinY = Math.min(...rest.footBones.map(name => worldPosition(model, name).y))
      assert.ok(Math.abs(footMinY - rest.restFootY) < 0.02, `${item.name} · ${poseName} 双脚未贴地`)

      if (poseName === '坐姿预演' || poseName === '蹲伏') {
        assert.ok(lk.z - hip.z > 0.1 * height, `${item.name} · ${poseName} 左膝应在髋部前方`)
        assert.ok(rk.z - hip.z > 0.1 * height, `${item.name} · ${poseName} 右膝应在髋部前方`)
        assert.ok(restHip.y - hip.y > 0.1 * height, `${item.name} · ${poseName} 髋部应明显下降`)
      }
      if (poseName === '行走定格' || poseName === '奔跑') {
        assert.ok(lf.z > rf.z && rh.z > lh.z, `${item.name} · ${poseName} 应保持对侧摆臂`)
      }
      if (poseName === '弓步') {
        assert.ok(lk.z - hip.z > 0.1 * height, `${item.name} · 弓步左膝应前弓`)
        assert.ok(Math.abs(lf.y - rf.y) < 0.08 * height, `${item.name} · 弓步双脚应贴近地面`)
      }
      if (poseName === '挥手') {
        assert.ok(rh.y > head.y && rh.x < 0, `${item.name} · 挥手右手应高于头顶且位于右侧`)
      }
      if (poseName === '指向左侧') {
        assert.ok(Math.abs(lh.y - lsh.y) < 0.12 * height, `${item.name} · 指向左侧手应与肩同高`)
        assert.ok(elbowAngleDeg(lsh, lel, lh) >= 145, `${item.name} · 指向左侧肘部应伸直`)
        assert.ok(lh.x > lsh.x + 0.15 * height, `${item.name} · 指向左侧应向左伸展`)
        leftPointHand = lh.clone()
      }
      if (poseName === '指向右侧') {
        assert.ok(Math.abs(rh.y - rsh.y) < 0.12 * height, `${item.name} · 指向右侧手应与肩同高`)
        assert.ok(elbowAngleDeg(rsh, rel, rh) >= 145, `${item.name} · 指向右侧肘部应伸直`)
        assert.ok(rh.x < rsh.x - 0.15 * height, `${item.name} · 指向右侧应向右伸展`)
        rightPointHand = rh.clone()
      }
      if (poseName === '双手举高') {
        assert.ok(lh.y > head.y + 0.05 * height && rh.y > head.y + 0.05 * height, `${item.name} · 双手举高应高于头顶`)
      }
      if (poseName === '抱臂') {
        assert.ok(lh.x <= 0.02 && rh.x >= -0.02, `${item.name} · 抱臂双手应越过中线交叉`)
        assert.ok(lh.z > chest.z && rh.z > chest.z, `${item.name} · 抱臂双手应在胸前`)
      }
      if (poseName === '叉腰') {
        const symErr = Math.hypot(lh.x + rh.x, lh.y - rh.y, lh.z - rh.z)
        assert.ok(symErr < 0.05 * height, `${item.name} · 叉腰左右应镜像对称`)
        assert.ok(lel.x > lh.x + 0.05 * height, `${item.name} · 叉腰肘部应外展`)
      }
      if (poseName === '敬礼') {
        assert.ok(rh.distanceTo(head) < 0.22 * height, `${item.name} · 敬礼右手应在右额附近`)
      }
      if (poseName === '回头') {
        const curQ = model.getObjectByName('Head').getWorldQuaternion(new THREE.Quaternion())
        assert.ok(THREE.MathUtils.radToDeg(restHeadQuat.angleTo(curQ)) > 60, `${item.name} · 回头头部转向应大于 60°`)
      }
      if (poseName === '防御姿态') {
        assert.ok(lh.z > head.z + 0.08 * height && rh.z > head.z + 0.08 * height, `${item.name} · 防御姿态双手应在面部前方`)
        assert.ok(lh.y >= chest.y && rh.y >= chest.y, `${item.name} · 防御姿态双手高度应在胸前以上`)
      }
    }

    assert.ok(leftPointHand && rightPointHand)
    const mirrorErr = Math.hypot(leftPointHand.x + rightPointHand.x, leftPointHand.y - rightPointHand.y, leftPointHand.z - rightPointHand.z)
    assert.ok(mirrorErr < 0.04 * height, `${item.name} · 指向左/右镜像误差过大`)
  }
})

test('视口拖动骨骼后能回写角色空间姿势并重新应用', { skip: availableModels.length === 0 ? '未检测到本地角色 GLB' : false }, () => {
  const { model, rest } = loadPoseRig(availableModels[0].file)
  applyActorPose(model, {}, rest, 'character')
  const arm = model.getObjectByName('LeftArm')
  assert.ok(arm)
  arm.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, -0.35, 0.1, 'XYZ')))
  const pose = captureActorBonePose(model, 'upperarm_l', {}, rest)
  const restored = loadPoseRig(availableModels[0].file)
  applyActorPose(restored.model, pose, restored.rest, 'character')
  assert.ok(restored.model.getObjectByName('LeftArm')?.quaternion.angleTo(arm.quaternion) < 0.005, '拖动后的手臂角度应能保存并重新应用')
})

test('旧版局部姿势换算到角色空间后骨骼旋转保持一致', { skip: availableModels.length === 0 ? '未检测到本地角色 GLB' : false }, () => {
  const legacyPose = {
    upperarm_r: [30, 0, 105],
    lowerarm_r: [60, 0, 105],
    thigh_l: [25, 0, 0],
    head: [0, -35, 0],
  }
  const legacyRig = loadPoseRig(availableModels[0].file)
  applyActorPose(legacyRig.model, legacyPose, legacyRig.rest, 'legacy')

  const modernRig = loadPoseRig(availableModels[0].file)
  const converted = convertLegacyPose(legacyPose, modernRig.rest)
  applyActorPose(modernRig.model, converted, modernRig.rest, 'character')

  for (const boneName of ['RightArm', 'RightForeArm', 'LeftUpLeg', 'Head']) {
    const qOld = legacyRig.model.getObjectByName(boneName).quaternion
    const qNew = modernRig.model.getObjectByName(boneName).quaternion
    assert.ok(qOld.angleTo(qNew) < 0.005, `旧姿势换算后 ${boneName} 偏差过大`)
  }
})
