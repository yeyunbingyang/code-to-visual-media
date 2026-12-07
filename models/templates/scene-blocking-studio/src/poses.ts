import type { Vec3 } from './model'

export type PoseName = '自然站立' | '挥手' | '指向左侧' | '坐姿预演' | '行走定格' | '双手举高' | '抱臂' | '叉腰' | '蹲伏' | '奔跑' | '敬礼' | '指向右侧' | '回头' | '防御姿态' | '弓步'

export const poseNames: PoseName[] = ['自然站立', '挥手', '指向左侧', '坐姿预演', '行走定格', '双手举高', '抱臂', '叉腰', '蹲伏', '奔跑', '敬礼', '指向右侧', '回头', '防御姿态', '弓步']

/** 左右镜像工具：角色面对 +Z、左侧为 +X，镜像时保留前后屈伸 X，反转扭转 Y 与侧向开合 Z。 */
export function mirrorVec3([x, y, z]: Vec3): Vec3 {
  return [x === 0 ? 0 : x, y === 0 ? 0 : -y, z === 0 ? 0 : -z]
}

function pair(left: Record<string, Vec3>): Record<string, Vec3> {
  const out: Record<string, Vec3> = {}
  for (const [key, value] of Object.entries(left)) {
    out[key] = value
    if (key.endsWith('_l')) out[`${key.slice(0, -2)}_r`] = mirrorVec3(value)
    else if (key.endsWith('_r')) out[`${key.slice(0, -2)}_l`] = mirrorVec3(value)
  }
  return out
}

const pointLeft: Record<string, Vec3> = {
  upperarm_l: [0, 0, 56],
  lowerarm_l: [0, 0, 0],
  head: [0, 22, 0],
}

/**
 * 所有姿势预设均在角色空间中定义（单位：度）：
 * - X：前后屈伸（四肢负值向前抬，脊柱/头部正值前倾低头）
 * - Y：绕竖轴扭转（正值转向角色左侧 +X）
 * - Z：侧向开合（左臂正值向外上方抬起，右臂负值向外上方抬起）
 * 落地高度由 applyActorPose 根据双脚最低点自动计算，不再硬编码 root_offset。
 */
export const posePresets: Record<PoseName, Record<string, Vec3>> = {
  自然站立: {},
  挥手: {
    upperarm_r: [-18, 0, -108],
    lowerarm_r: [-12, 0, -24],
    hand_r: [0, 0, -10],
    head: [0, -8, 4],
  },
  指向左侧: pointLeft,
  指向右侧: {
    upperarm_r: mirrorVec3(pointLeft.upperarm_l),
    lowerarm_r: mirrorVec3(pointLeft.lowerarm_l),
    head: mirrorVec3(pointLeft.head),
  },
  坐姿预演: {
    ...pair({
      thigh_l: [-84, 0, 0],
      calf_l: [84, 0, 0],
      upperarm_l: [-24, 0, -16],
      lowerarm_l: [-42, 0, -12],
    }),
    spine_01: [6, 0, 0],
  },
  行走定格: {
    // 左脚在前、右脚在后；对侧摆臂（右臂向前、左臂向后）
    thigh_l: [-24, 0, 0],
    calf_l: [12, 0, 0],
    thigh_r: [22, 0, 0],
    calf_r: [16, 0, 0],
    upperarm_l: [22, 0, -14],
    lowerarm_l: [-18, 0, 0],
    upperarm_r: [-26, 0, 14],
    lowerarm_r: [-30, 0, 0],
    spine_01: [4, -6, 0],
  },
  双手举高: pair({
    upperarm_l: [-10, 0, 125],
    lowerarm_l: [0, 0, 10],
  }),
  抱臂: {
    clavicle_l: [0, -14, 0],
    clavicle_r: [0, 14, 0],
    upperarm_l: [-44, -56, -32],
    lowerarm_l: [-16, -116, 26],
    upperarm_r: [-44, 56, 32],
    lowerarm_r: [-10, 116, -26],
  },
  叉腰: pair({
    upperarm_l: [-4, 0, 28],
    lowerarm_l: [-6, -18, -98],
    hand_l: [0, 0, -12],
  }),
  蹲伏: {
    ...pair({
      thigh_l: [-96, 0, 8],
      calf_l: [108, 0, 0],
      upperarm_l: [-46, 0, -10],
      lowerarm_l: [-38, -22, 0],
    }),
    spine_01: [18, 0, 0],
    spine_02: [10, 0, 0],
    head: [-16, 0, 0],
  },
  奔跑: {
    // 左腿大步前迈、右腿后蹬；对侧摆臂（右臂前屈、左臂后摆）
    thigh_l: [-46, 0, 0],
    calf_l: [36, 0, 0],
    thigh_r: [34, 0, 0],
    calf_r: [46, 0, 0],
    upperarm_l: [42, 0, -16],
    lowerarm_l: [-62, 0, 0],
    upperarm_r: [-44, 0, 16],
    lowerarm_r: [-72, 0, 0],
    spine_01: [14, -10, 0],
    head: [-10, 8, 0],
  },
  敬礼: {
    upperarm_r: [-12, 42, -74],
    lowerarm_r: [12, 24, -118],
    hand_r: [0, 0, 16],
    head: [0, 0, 0],
  },
  回头: {
    spine_01: [0, 18, 0],
    spine_02: [0, 16, 0],
    neck_01: [0, 16, 0],
    head: [0, 32, 0],
  },
  防御姿态: {
    thigh_l: [-18, 0, 6],
    calf_l: [18, 0, 0],
    thigh_r: [18, 0, -6],
    calf_r: [16, 0, 0],
    spine_01: [8, -8, 0],
    upperarm_l: [-62, -26, -24],
    lowerarm_l: [-78, -20, -18],
    upperarm_r: [-72, 26, 24],
    lowerarm_r: [-80, 20, 18],
    head: [6, 8, 0],
  },
  弓步: {
    // 左腿前弓、右腿后伸，双脚同时着地
    thigh_l: [-48, 0, 0],
    calf_l: [48, 0, 0],
    thigh_r: [36, 0, 0],
    calf_r: [6, 0, 0],
    spine_01: [10, 0, 0],
    upperarm_l: [18, 0, -14],
    lowerarm_l: [-38, 0, 0],
    upperarm_r: [-36, 0, 14],
    lowerarm_r: [-54, 0, 0],
  },
}

export const editableBones = [
  ['头部', 'head'], ['颈部', 'neck_01'], ['胸腔', 'spine_03'], ['腰部', 'spine_01'],
  ['左锁骨', 'clavicle_l'], ['左上臂', 'upperarm_l'], ['左前臂', 'lowerarm_l'], ['左手', 'hand_l'],
  ['右锁骨', 'clavicle_r'], ['右上臂', 'upperarm_r'], ['右前臂', 'lowerarm_r'], ['右手', 'hand_r'],
  ['左大腿', 'thigh_l'], ['左小腿', 'calf_l'], ['左脚', 'foot_l'],
  ['右大腿', 'thigh_r'], ['右小腿', 'calf_r'], ['右脚', 'foot_r'],
] as const
