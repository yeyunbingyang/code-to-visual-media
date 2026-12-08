# 定格动画视频工作台（Lemo-Animi Studio）

基于项目技能 [lemo-animi](../../../.agents/skills/lemo-animi/SKILL.md) 提供的代码驱动定格动画短片起步模板。核心路线为 **「生图负责像，代码负责动」**：按 8 种固定手工材质模板生成透明 PNG 角色表、动作表、道具与空背景，再由 Python 引擎逐帧切片、定位锚点、合成运镜、配乐拟音并打开本地审片台迭代。

## 8 种内置手工材质风格

| ID | 中文名 | 典型视觉与适用题材 | 风格包路径 |
| --- | --- | --- | --- |
| `clay` | 黏土定格 | 油性黏土角色与布景，表情夸张、压扁拉长，喜剧感强 | [styles/clay](../../../.agents/skills/lemo-animi/styles/clay/STYLE.md) |
| `papercraft` | 纸艺立体定格 | 卡纸剪刻折叠的纸雕灯箱，前后分层逆光透亮 | [styles/papercraft](../../../.agents/skills/lemo-animi/styles/papercraft/STYLE.md) |
| `tin` | 铁皮玩具定格 | 复古印花铁皮发条玩具，机械顿挫节奏 | [styles/tin](../../../.agents/skills/lemo-animi/styles/tin/STYLE.md) |
| `felt` | 羊毛毡定格 | 戳戳乐羊毛毡小动物与雪景，暖灯配冷蓝夜色 | [styles/felt](../../../.agents/skills/lemo-animi/styles/felt/STYLE.md) |
| `cardboard` | 纸板箱定格 | 快递箱、胶带与马克笔搭出的童趣微缩世界 | [styles/cardboard](../../../.agents/skills/lemo-animi/styles/cardboard/STYLE.md) |
| `wood` | 木偶定格 | 清漆木雕关节木偶，深夜油灯氛围 | [styles/wood](../../../.agents/skills/lemo-animi/styles/wood/STYLE.md) |
| `crochet` | 钩织玩偶定格 | 毛线钩织玩偶与糖果色微缩世界 | [styles/crochet](../../../.agents/skills/lemo-animi/styles/crochet/STYLE.md) |
| `fabric` | 布偶拼布定格 | 花布、纽扣与针脚缝制的暖阳田园布偶 | [styles/fabric](../../../.agents/skills/lemo-animi/styles/fabric/STYLE.md) |

## 快速启动与效果预览

所有影片素材、临时帧与最终 `out/*.mp4` 均应放在 **仓库之外** 的目录中。

- **可视化 HTML 引导与效果预览（推荐，双击即用）**：双击 [scripts/start.bat](scripts/start.bat)，自动启动本地服务并在浏览器打开 `http://127.0.0.1:8777/`：
  - 浏览 8 种手工材质的真实海报、场景、角色透明立绘、动作表与底纹图；
  - 顶部一键切换 **「视频短片方向（主）」** 与 **「课件材质方向（辅）」** 效果预览；
  - 在页面内直接填写参数并一键在仓库外初始化影片工程（自动启用 UTF-8，避免 Windows 终端 `gbk` 编码报错）。
- **终端向导 / PowerShell 命令行**：双击 [scripts/new-film.bat](scripts/new-film.bat) 或运行：

```powershell
# 查看全部 8 种风格与中文简介
.\video\templates\lemo-animi-studio\scripts\new-film.ps1 -ListStyles

# 在仓库外初始化一个 40 秒横屏黏土定格影片工程
.\video\templates\lemo-animi-studio\scripts\new-film.ps1 -Name demo-clay -Style clay -Dur 40 -Size landscape -OutputDir D:\films\demo-clay
```

## 环境与许可说明

- **Python 依赖**：核心脚本（`animi.py`、`init_film.py`、`cut.py`、`layers.py`、`fx.py`、`bookends.py`、`review.py`、`selfcheck.py`、`sound.py`）支持 Python 3.11–3.13 与 FFmpeg。
- **乐器采样与 `.sh` 脚本**：首次跑完整自动配乐与生图管线时，上游 `setup.sh` 会在 `~/lemo-animi-env` 下载约 1.7 GB 依赖与真实乐器采样；Windows 下可通过 Git Bash / WSL 运行 `.sh` 脚本，或直接调用核心 Python 工具配合外部生图结果合成。
- **开源许可**：遵循 **CC BY-NC 4.0**（详见 [LICENSE](../../../.agents/skills/lemo-animi/LICENSE) 与 [SOURCE.txt](../../../.agents/skills/lemo-animi/SOURCE.txt)），非商业使用需署名 **lemo-animi by Lemomo (LemoLab)**。
