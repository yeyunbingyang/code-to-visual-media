# 模型与动作共享素材库（`models/assets/`）

本目录用于存放跨模型模板复用的本地三维模型与动作文件。

## 目录约定

默认本地 MMD 模型库放在 `mmd-library/` 下：

```text
models/assets/mmd-library/
├── catalog.json                # 角色清单，如 [{"character":"示例角色","version":"原版","pmx":"示例角色/原版/角色.pmx"}]
├── <角色名>/                   # PMX 文件与贴图
└── motions/
    ├── catalog.json            # 动作清单（无动作时填 []）
    └── *.vmd                   # VMD 动作文件
```

## 版本控制说明

本目录的 `.gitignore` 默认忽略 `mmd-library/` 及常见大体积模型/纹理二进制文件（包括 `*.glb`），避免将几百 MB 的模型提交到 Git 仓库。克隆仓库后，请按需准备对应子目录：

- MMD 角色库：放入 `models/assets/mmd-library/`，由 [mmd-model-viewer](../templates/mmd-model-viewer/README.md) 自动读取。
- Grab3D 角色库（10 个 CC0 带骨骼 GLB）：见 [grab3d-characters/README.md](grab3d-characters/README.md)，由 [scene-blocking-studio](../templates/scene-blocking-studio/README.md) 自动读取。
