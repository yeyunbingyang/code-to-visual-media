---
name: scene-blocking-studio
description: 在 models/templates/scene-blocking-studio 3D 分镜站位工作台中修改房间、多镜头、角色姿势、骨骼微调或本地服务时使用。
---

# 3D 分镜站位工作台开发指引

收到功能需求后，先把需求映射到数据、视口、界面和本地服务中的最小修改点，再实施修改。延续现有 React 19、Three.js 0.186 与 Node 内置 HTTP 架构。

## 数据与姿势约定

- 数据契约在 `models/templates/scene-blocking-studio/src/model.ts`。`SceneProject.environment` 是所有镜头共享的房间与道具；`Shot.camera` 与 `Shot.actors` 按镜头独立保存，新增镜头必须深拷贝。
- 姿势数据在 `src/poses.ts` 与 `src/actorPose.ts`，采用**角色空间欧拉角**（X 前后、Y 扭转、Z 开合，单位度）并自动计算双脚落地，不得在预设中硬编码 `root_offset`。
- 角色 GLB 统一放在 `models/assets/grab3d-characters/`（由 `models/assets/.gitignore` 忽略二进制），服务端将 `/models/characters/*` 映射到该目录（支持 `CHARACTERS_DIR` 覆盖）。

## 验证命令

```powershell
cd models/templates/scene-blocking-studio
.\scripts\start.bat check
npm test
npm run build
npm run lint
```

修改姿势或视口后，需运行 `npm test` 验证全部角色模型的语义断言与自动落地，并用 Google Chrome 在常规与较窄桌面窗口检查实际渲染效果。
