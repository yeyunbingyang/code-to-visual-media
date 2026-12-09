# 工笔青绿沙盘 · Blender GLB 独立管线 (`gongbi-glb-sandbox`)

本模板采用 **Blender 5.2.0 LTS 精密三维建模 + GLB 导出 + Three.js 轻量化工笔着光与动态水体** 的独立生产路线，与纯代码生成的 `isometric-scroll` 完全隔离，互不污染。

## 目录结构

- `blender/build_garden_mvp.py`：Blender 5.2.0 LTS 无头建模与 GLB 导出脚本（真实立体筒瓦反宇重檐门楼、开放轮廓无底面双拱门白墙、倒角不规则石板与台基、16 骨油纸伞西瓜竹桌、雕塑圆润青绿叠石与三只旋成陶罐）。
- `blender/run_blender.bat`：Windows 一键调用本机 `X:\blender-5.2.0-windows-x64\blender.exe` 重建 `assets/garden_mvp.glb`。
- `assets/garden_mvp.glb`：导出的精雕三维资产包（可直接拖入 Blender 或其他 3D 软件二次精修）。
- `vendor/`：离线本地化的 Three.js ESM 核心模块与 `GLTFLoader`。
- `index.html`：交互式工笔青绿沙盘预览页（默认锁定俯仰角水平 360° 旋转、自由视角开关、时辰光照切换、屋顶透视、工笔墨线与三罐动态瀑布水流）。
- `scripts/start.bat`：Windows 本地预览启动脚本（端口 `18778`）。
- `scripts/audit_inventory_coverage.py` / `verify_reprojection.py` / `calc_similarity.py`：P1→P2 防漏防错门禁与 P3 90% + Anti-Boxy 双门禁脚本。
- `docs/SKILL_REFERENCE.md`：随模板自包含的离线技能规范完整副本（与 `.agents/skills/gongbi-glb-sandbox/SKILL.md` 及 `jiangnan-garden-glb/SKILL.md` 保持同步）。

## 重建资产与预览

1. 在 Blender 中修改或重新导出 GLB：
   ```bat
   blender\run_blender.bat
   ```
2. 启动本地 HTTP 服务预览（默认端口 `18778`）：
   ```bat
   scripts\start.bat
   ```
   浏览器打开：`http://127.0.0.1:18778/templates/gongbi-glb-sandbox/index.html`
