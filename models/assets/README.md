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

本目录的 `.gitignore` 默认忽略 `mmd-library/` 及常见大体积模型/纹理二进制文件，避免将几百 MB 的版权模型提交到 Git 仓库。克隆仓库后，请将本地模型库放入 `models/assets/mmd-library/` 即可被 [mmd-model-viewer](../templates/mmd-model-viewer/README.md) 自动读取。
