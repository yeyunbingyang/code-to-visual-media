# 人物模型来源、许可与骨骼

以下模型由 Grab3D 发布，模型页标注 CC0 1.0；每个文件夹内随模型保存了对应的 `LICENSE.txt` 和 `manifest.json`。上游说明模型为 AI-assisted 内容。运行时骨骼映射由 `src/characters.ts` 维护，姿势角度相对于各模型的绑定姿势。

| 工作台角色 | GLB 文件 | 来源模型页 | 许可 | 骨架映射 |
| --- | --- | --- | --- | --- |
| 休闲男性 | `man/man.glb` | [Casual Man](https://grab3d.com/models/characters/man/) | [CC0 1.0](https://grab3d.com/dl/man-rigged/LICENSE.txt) | Hips、Spine、Spine01/02、neck、Head、Left/RightShoulder、Arm、ForeArm、Hand、UpLeg、Leg、Foot |
| 休闲女性 | `woman/woman.glb` | [Casual Woman](https://grab3d.com/models/characters/woman/) | [CC0 1.0](https://grab3d.com/dl/woman-rigged/LICENSE.txt) | 同上 |
| 消防员 | `firefighter/firefighter.glb` | [Firefighter](https://grab3d.com/models/characters/firefighter/) | [CC0 1.0](https://grab3d.com/dl/firefighter-rigged/LICENSE.txt) | 同上 |
| 儿童 | `child/child.glb` | [Child](https://grab3d.com/models/characters/child/) | [CC0 1.0](https://grab3d.com/dl/child-rigged/LICENSE.txt) | 同上 |
| 长者 | `elderly-man/elderly-man.glb` | [Elderly Man](https://grab3d.com/models/characters/elderly-man/) | [CC0 1.0](https://grab3d.com/dl/elderly-man-rigged/LICENSE.txt) | 同上 |
| 医生 | `doctor/doctor.glb` | [Doctor](https://grab3d.com/models/characters/doctor/) | [CC0 1.0](https://grab3d.com/dl/doctor-rigged/LICENSE.txt) | 同上 |
| 农夫 | `farmer/farmer.glb` | [Farmer](https://grab3d.com/models/characters/farmer/) | [CC0 1.0](https://grab3d.com/dl/farmer-rigged/LICENSE.txt) | 同上 |
| 厨师 | `chef/chef.glb` | [Chef](https://grab3d.com/models/characters/chef/) | [CC0 1.0](https://grab3d.com/dl/chef-rigged/LICENSE.txt) | 同上 |
| 护士 | `nurse/nurse.glb` | [Nurse](https://grab3d.com/models/characters/nurse/) | [CC0 1.0](https://grab3d.com/dl/nurse-rigged/LICENSE.txt) | 同上 |
| 商务人士 | `businessman/businessman.glb` | [Businessman](https://grab3d.com/models/characters/businessman/) | [CC0 1.0](https://grab3d.com/dl/businessman-rigged/LICENSE.txt) | 同上 |

语义名到骨骼名的对应关系：`head`→`Head`，`neck_01`→`neck`，`spine_01/02/03`→`Spine/Spine01/Spine02`；左右 `clavicle`→`Left/RightShoulder`，`upperarm`→`Left/RightArm`，`lowerarm`→`Left/RightForeArm`，`hand`→`Left/RightHand`，`thigh`→`Left/RightUpLeg`，`calf`→`Left/RightLeg`，`foot`→`Left/RightFoot`。

素材来源方将模型标注为 stylized（游戏化具象风格），不是照片级扫描。模型是独立完整的人物网格、带服装贴图和蒙皮骨架；清单不代表其肖像对应真实人物。
