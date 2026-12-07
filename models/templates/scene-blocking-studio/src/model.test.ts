import { describe, expect, it } from 'vitest'
import { createProject, duplicateShot, type SceneProject } from './model'
import { posePresets } from './poses'
import { characterBoneAliases, characterModelDefaults, characterModels } from './characters'

describe('场景项目', () => {
  it('提供至少十种角色造型，并保留演员外观与头顶标记', () => {
    const project = createProject()
    const actor = project.shots[0].actors[0]
    actor.modelId = 'female'
    actor.skinColor = '#e0a184'
    actor.outfitColor = '#a84f65'
    actor.markerLabel = '林'
    actor.seat = 'chair'
    const second = duplicateShot(project.shots[0], 2)
    project.shots.push(second)
    const reopened = JSON.parse(JSON.stringify(project)) as SceneProject
    expect(characterModels.length).toBeGreaterThanOrEqual(10)
    expect(reopened.shots[1].actors[0].modelId).toBe('female')
    expect(reopened.shots[1].actors[0].skinColor).toBe('#e0a184')
    expect(reopened.shots[1].actors[0].markerLabel).toBe('林')
    expect(reopened.shots[1].actors[0].seat).toBe('chair')
    expect(reopened.shots[1].actors[0].pose).toEqual({})
  })

  it('十个独立模型都配置了本地资源路径和姿势骨骼映射', () => {
    expect(new Set(characterModels.map(model => model.assetPath)).size).toBeGreaterThanOrEqual(10)
    for (const model of characterModels) {
      expect(model.assetPath).toMatch(/^\/models\/characters\/.+\/.+\.glb$/)
      expect(Object.keys(characterModelDefaults)).toContain(model.id)
    }
    expect(new Set(Object.values(characterBoneAliases)).size).toBe(Object.keys(characterBoneAliases).length)
    expect(characterBoneAliases).toMatchObject({ head: 'Head', upperarm_l: 'LeftArm', upperarm_r: 'RightArm', thigh_l: 'LeftUpLeg', thigh_r: 'RightUpLeg' })
  })

  it('复制镜头后，机位、演员位置和姿势彼此独立，且房间共享', () => {
    const project = createProject()
    project.shots[0].actors[0].pose = structuredClone(posePresets.挥手)
    const second = duplicateShot(project.shots[0], 2)
    project.shots.push(second)
    second.camera.position[0] = 8
    second.actors[0].transform.position[0] = 3
    second.actors[0].pose.upperarm_r[2] = -20
    project.environment.floorColor = '#123456'
    expect(project.shots[0].camera.position[0]).toBe(5)
    expect(project.shots[0].actors[0].transform.position[0]).toBe(0)
    expect(project.shots[0].actors[0].pose.upperarm_r[2]).toBe(posePresets.挥手.upperarm_r[2])
    expect(project.environment.floorColor).toBe('#123456')
  })

  it('项目 JSON 往返保留共享环境和每个镜头状态', () => {
    const project = createProject()
    project.shots[0].actors[0].pose = structuredClone(posePresets.坐姿预演)
    project.shots.push(duplicateShot(project.shots[0], 2))
    project.shots[1].camera.fov = 58
    project.environment.props.push({ id: 'prop-1', name: '道具', assetPath: '/api/assets/demo/mesh.glb', transform: { position: [1, 2, 3], rotation: [0, 45, 0], scale: [1, 1, 1] } })
    const reopened = JSON.parse(JSON.stringify(project)) as SceneProject
    expect(reopened).toEqual(project)
    expect(reopened.shots[1].camera.fov).toBe(58)
    expect(reopened.environment.props[0].transform.rotation[1]).toBe(45)
  })
})
