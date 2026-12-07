export const characterModels = [
  { id: 'realistic', name: '休闲男性', assetPath: '/models/characters/man/man.glb' },
  { id: 'female', name: '休闲女性', assetPath: '/models/characters/woman/woman.glb' },
  { id: 'athlete', name: '消防员', assetPath: '/models/characters/firefighter/firefighter.glb' },
  { id: 'child', name: '儿童', assetPath: '/models/characters/child/child.glb' },
  { id: 'elder', name: '长者', assetPath: '/models/characters/elderly-man/elderly-man.glb' },
  { id: 'astronaut', name: '医生', assetPath: '/models/characters/doctor/doctor.glb' },
  { id: 'knight', name: '农夫', assetPath: '/models/characters/farmer/farmer.glb' },
  { id: 'mechanic', name: '厨师', assetPath: '/models/characters/chef/chef.glb' },
  { id: 'mage', name: '护士', assetPath: '/models/characters/nurse/nurse.glb' },
  { id: 'android', name: '商务人士', assetPath: '/models/characters/businessman/businessman.glb' },
] as const

export type CharacterModelId = typeof characterModels[number]['id']

export const characterModelDefaults: Record<CharacterModelId, { skin: string; outfit: string; hair: string; accent: string }> = {
  realistic: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  female: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  athlete: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  child: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  elder: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  astronaut: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  knight: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  mechanic: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  mage: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
  android: { skin: '#ffffff', outfit: '#ffffff', hair: '#ffffff', accent: '#ffffff' },
}

// 姿势数据继续使用工作台中的语义骨骼名，再映射到资产内的骨骼名。
export const characterBoneAliases: Record<string, string> = {
  hips: 'Hips',
  spine_01: 'Spine',
  spine_02: 'Spine01',
  spine_03: 'Spine02',
  neck_01: 'neck',
  head: 'Head',
  clavicle_l: 'LeftShoulder',
  upperarm_l: 'LeftArm',
  lowerarm_l: 'LeftForeArm',
  hand_l: 'LeftHand',
  thigh_l: 'LeftUpLeg',
  calf_l: 'LeftLeg',
  foot_l: 'LeftFoot',
  clavicle_r: 'RightShoulder',
  upperarm_r: 'RightArm',
  lowerarm_r: 'RightForeArm',
  hand_r: 'RightHand',
  thigh_r: 'RightUpLeg',
  calf_r: 'RightLeg',
  foot_r: 'RightFoot',
}

export function isCharacterModelId(value: unknown): value is CharacterModelId {
  return characterModels.some(model => model.id === value)
}

export function getCharacterModel(modelId: CharacterModelId) {
  return characterModels.find(model => model.id === modelId) ?? characterModels[0]
}
