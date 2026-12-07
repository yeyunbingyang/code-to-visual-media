# 3D 分镜站位工作台（Scene Blocking Studio）

用于视频生成与三维场景制作前期确定**演员站位、机位、画幅比例与动作姿势**的本地 Three.js 工作台。支持在同一房间内规划多个独立镜头、切换 10 套带骨骼角色模型、应用 15 种角色空间姿势预设、在视口或滑块微调骨骼，以及导出 1920 像素级参考 PNG。

## 快速启动

需要 Node.js 20.19+、22.12+ 或 24+。先按 [Grab3D 角色共享素材库](../../assets/grab3d-characters/README.md) 准备好本地 GLB 模型，再在当前模板目录运行：

```powershell
.\scripts\start.bat check
.\scripts\start.bat setup
.\scripts\start.bat
```

- `setup` 会要求输入 `INSTALL` 确认安装依赖；日常运行 `scripts\start.bat` 不会隐式安装或更新依赖。
- 默认预览地址为 `http://127.0.0.1:8773/`，可通过 `PORT` 环境变量修改端口，通过 `CHARACTERS_DIR` 覆盖角色素材目录。
- 也可直接运行 `npm run dev`（开发模式）或 `npm run build && npm run start`（生产模式）。

## 核心功能

1. **多镜头规划**：左侧新建镜头会自动深拷贝当前机位与演员状态，之后每个镜头的相机位置/注视点/FOV/画幅比例、演员位置/朝向/姿势独立保存；房间尺寸与配色在所有镜头间共享。
2. **角色与姿势**：内置 10 种本地带骨骼角色（CC0 1.0），按需加载；支持整体染色、头顶标记、15 种姿势预设（角色空间定义 + 自动双脚落地），以及骨骼滑块（前后 / 扭转 / 开合）与视口圆环直接拖拽。
3. **项目保存与参考图导出**：项目保存在本地 `projects/<项目 ID>/scene.json`（不入库）；点击「导出 PNG」可按当前画幅输出 1920 像素级参考图。旧版局部空间姿势的项目文件打开时会自动换算为角色空间，画面保持一致。

## 目录结构

- `src/model.ts`：`SceneProject`、`Shot`、`ActorState` 数据契约。
- `src/characters.ts`：角色清单与语义骨骼映射。
- `src/actorPose.ts`：角色空间姿势应用、自动落地、视口拖拽回写与旧数据换算。
- `src/poses.ts`：15 种角色空间姿势预设与左右镜像工具。
- `src/SceneViewport.tsx`：Three.js 房间、角色、座椅适配、相机控制、骨骼拖拽与 PNG 导出。
- `src/App.tsx` / `src/App.css`：顶栏、镜头列表、场景与角色检查器。
- `server/index.mjs`：本地 HTTP 服务、项目读写 API 与 `/models/characters/*` 共享素材库映射。
- `docs/`：[姿势坐标约定](docs/POSES.md)、[视觉设计规范](docs/DESIGN.md)、[组件规范](docs/COMPONENTS.md)。

## 验证命令

```powershell
npm test        # 10 模型 × 15 预设语义与落地测试 + 拖拽往返 + 旧数据换算 + 模型单元测试
npm run build   # TypeScript 与 Vite 生产构建
npm run lint    # oxlint 静态检查
```
