# 代码电影风格工作台（Lemo-Opuscar Studio）

基于项目技能 [lemo-opuscar](../../../.agents/skills/lemo-opuscar/SKILL.md) 提供的 **99 种代码驱动短片风格可视化检索与创作引导工作台**。核心路线为 **「零视频生成模型、零素材库，全流程纯代码成片」**：通过 HTML5 Canvas / WebGL / Three.js 逐帧渲染画面、Python 采样合成配乐与 TTS 旁白、FFmpeg 混音封装，覆盖 15 大类 99 种视觉风格。

## 工作台能力

- **15 大类 99 种风格离线检索**：按分类标签、中英文名、slug、适用场景与样片名实时筛选，内置 98 张官方样片缩略海报（`living-screencast` / Mascot Screencast 按上游 `LICENSE` 排除第三方角色形象图，以文字卡片展示）。
- **风格详情与创作参数生成器**：选中任意风格后可查看中英文简介、样片标题与时长、适用题材，一键配置影片主题、时长、画幅、配音与仓库外输出目录，复制可直接发给 Agent 的导演提示词与首次环境准备命令。
- **零依赖纯静态预览**：无需安装任何前端或 Python 第三方依赖，直接本地 HTTP 启动即可使用。

## 快速启动与预览

- **双击启动（推荐）**：双击 [scripts/start.bat](scripts/start.bat)，自动启动本地服务并在浏览器打开 `http://127.0.0.1:8787/`。
- **命令行启动**：

```powershell
py -m http.server 8787 --bind 127.0.0.1 -d video/templates/lemo-opuscar-studio
```

浏览器打开 `http://127.0.0.1:8787/`（快捷键：`/` 聚焦搜索、`←`/`→` 切换选中风格、`Esc` 关闭大图）。

## 首次运行风格库与渲染环境

所有上游风格库缓存（默认 `~/lemo-opuscar`）、影片工程目录、中间帧与最终 `*.mp4` 均存放在 **仓库之外**：

```bash
# 1. 拉取或更新上游风格库（稀疏克隆至 ~/lemo-opuscar）
sh .agents/skills/lemo-opuscar/scripts/setup.sh

# 2. 安装核心渲染依赖（Node / Playwright 无头浏览器 / Python core）
sh .agents/skills/lemo-opuscar/scripts/setup.sh deps

# 3. 按需加装语音（voice）或配乐（music）依赖
sh .agents/skills/lemo-opuscar/scripts/setup.sh deps voice music
```

## 环境与许可说明

- **系统依赖**：Node.js 20+、FFmpeg 7+、Python 3.11+（或 `uv`）。其中标有 `✦` 的 3 种风格（`manga-panels`、`text-flash-cuts`、`comic-history`）需额外接入外部生图工具，其余 96 种纯代码即可完成。
- **默认输出**：`1920×1080`、24 fps（部分风格为 30 fps），可按需指定竖屏或其他画幅。
- **开源许可**：遵循上游多层级许可（文档与风格提示词 CC BY-NC 4.0 + 商业成片制作附加授权；样片与海报 CC BY 4.0；代码 MIT），署名 **Lemo-Opuscar by Lemomo (LemoLab)**，详见 [LICENSE](../../../.agents/skills/lemo-opuscar/LICENSE) 与 [SOURCE.txt](../../../.agents/skills/lemo-opuscar/SOURCE.txt)。
