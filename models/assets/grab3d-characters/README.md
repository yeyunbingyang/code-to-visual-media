# Grab3D 带骨骼角色共享素材库（`grab3d-characters`）

本目录存放 [3D 分镜站位工作台](../../templates/scene-blocking-studio/README.md) 使用的 10 个独立带骨骼角色模型（CC0 1.0）。

## 版本控制说明

根据 [models/assets/.gitignore](../.gitignore)，本目录下的 `*.glb` 二进制文件默认**不提交到 Git 仓库**，仅保留各角色目录内的 `LICENSE.txt`、`manifest.json`、总清单 [LICENSES.md](LICENSES.md) 与本说明。

## 本地准备模型

如果你本机已有原项目目录（例如 `X:\ToolOrbit\modules\apps\public\model-Artcraft-3D-Studio`），可直接运行复制脚本：

```powershell
.\copy-from-source.ps1
# 或指定自定义源目录
.\copy-from-source.ps1 -SourceDir "D:\path\to\characters"
```

若无本地源目录，可按 [LICENSES.md](LICENSES.md) 中的模型页链接从 Grab3D 下载对应 CC0 GLB，放入各子目录中（例如 `man/man.glb`、`woman/woman.glb`）。

工作台服务端默认读取本目录；如需指向其他位置，可设置环境变量 `CHARACTERS_DIR`。
