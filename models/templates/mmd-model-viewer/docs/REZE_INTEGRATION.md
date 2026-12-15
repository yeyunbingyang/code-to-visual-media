# Reze Design 功能整合清单

[需求](REQUIREMENTS.md) · [架构](ENGINE_ARCHITECTURE.md) · [计划](ROADMAP.md) · [验收](ACCEPTANCE.md)

本地基线 `09ad084` 已依赖 [reze-engine](https://github.com/AmyangXYZ/reze-engine) 0.78.0，尚未引入 Reze Design 应用代码。应用对照固定在 [Reze Design 604f56e](https://github.com/AmyangXYZ/reze-design/tree/604f56e93766ca2704ec04f337c78ba2a2a76c4d)。下表列出拟直接改造的实现及需自行补齐的部分。上游文件是阅读与移植入口，具体版本兼容性须实测。

**读表方法。** 「已有」指现有展厅主入口可用。「草稿」指当前工作区的独立实验，未接入主流程。「缺」指基线没有可用入口。上游应用文件默认相对 [lib/](https://github.com/AmyangXYZ/reze-design/tree/604f56e93766ca2704ec04f337c78ba2a2a76c4d/lib)，以 `use-` 开头的文件位于 [hooks/](https://github.com/AmyangXYZ/reze-design/tree/604f56e93766ca2704ec04f337c78ba2a2a76c4d/hooks)。省略 `.ts` 后缀。P0 至 P2 均为首版必做。

当前 P0 的直接应用代码复用为 [场景历史](../lib/README.md)。本地服务、工程和渲染适配独立实现。下表按迁移前基线保留差距，进度与验证见 [P0 实施记录](P0.md)。

## P0 · 应用与可保存的场景

| 能力 | 基线 | 复用入口 | 本地改造或自研 | 需求 / 验收 |
| --- | --- | --- | --- | --- |
| 程序框架与原 UI | Vite 展厅 | Next.js、React、TypeScript 组织方式 | 一键本地启动、原六模块、按需展开，去掉云端依赖 | R01、R02 / A01、A03 |
| WebGPU 与兼容路径 | 双载 | `use-engine`、Reze | 隔离旧展厅，统一主画面、头像、特写和拾取的渲染适配 | R01 / A02 |
| PMX 与素材 | 已有目录映射 | `asset-store`、`scene-files` | 对接原模型库、贴图依赖、稳定引用、取消与释放 | R03、R10 / A04、A12、A16 |
| 多演员 | 单演员 | `scene`、`use-scene-sync` | 每个实例独立轨道，换角映射与明确新增 | R03 / A04 |
| 场景树 | 缺 | `scene` | 选择、层级、复制、删除、锁定、可见性与空间变换 | R03 / A05 |
| 工程管理 | 缺 | `scene-file`、`scene-upgrade`、`asset-store` | 将浏览器存储改为 Node.js 多工程库，自动恢复、另存和备份 | R10 / A12 |
| 编辑历史 | 局部操作 | `scene-history`、`use-scene-history` | 跨面板命令事务、拖动合并、可撤销替换 | R03、R06 / A04、A07 |

## P1 · 表演、运镜和声音

| 能力 | 基线 | 复用入口 | 本地改造或自研 | 需求 / 验收 |
| --- | --- | --- | --- | --- |
| PMX 舞台 | 缺 | Reze `addStage` | [已接入](P2.md)单舞台加载、变换、遮挡和卸载，隐藏后恢复影棚地面 | R04 / A05 |
| GLB 舞台 | 草稿 | 参照 `gltf-stage` 单位与轴向 | 本机转换静态三角面、节点变换和内嵌基础色贴图，详见[转换边界](P2.md) | R04 / A05 |
| 道具 | 缺 | Reze `addProp`、`setModelParent` | 已接入多实例、骨骼挂接、局部偏移、复制与撤销 | R04 / A05 |
| 刚体物理 | 基础开关 | Reze 物理 | [P1 进展](P1.md) · 按 120 Hz 调度，回跳重建求解器，分批重演，短动作独立循环 | R05 / A06 |
| 骨骼、姿势和 IK | Three.js 编辑 | Reze 拾取与求解、`animation` | 原关节操作迁移，姿势叠加与骨骼 VMD 往返 | R05 / A07 |
| 表情及特写 | 已有滑块与画中画 | `dial-keys`、Reze 表情 | 保留悬停和锁定，增加组合、修正轨及冲突处理 | R05 / A07、A08 |
| 多轨时间轴 | 单条播放与多轨草稿 | `use-timeline-view`、`use-clip-ops` | [已接入演员轨](P1.md)，原底坞展开，统一时间、缩放、定位、逐帧与记录 | R06 / A03、A06、A07 |
| 曲线 | 缺 | `animation`、`dial-keys` | [已接入](P1.md)贝塞尔手柄、线性、保持与边界采样 | R06 / A07 |
| 动作片段与混合 | 单动作试播 | `clip`、`use-scene-clips` | [已接入](P1.md)每演员独立片段、裁切、双段混合和手动修正，由 Reze 的 `setBlendPose` 执行混合 | R05、R06 / A06、A07 |
| 摄影机动画 | 自由观察 | `scene`、Reze 相机 | 已接入三条独立运镜轨、构图线、骨骼位移跟随与独立切换轨 | R08 / A09、A10 |
| 镜头 VMD | 缺 | Reze `CameraAnimation`、`VMDWriter` | 已接入绝对时间采样、可编辑导入、稀疏曲线与合成输出 | R08 / A10 |
| 音频同步 | 缺 | `media-clock`、`use-audio-clock`、`audio-analysis` | 已接入本地音频解码、峰值波形定位与跨切镜播放，未引入上游播放器 | R07 / A08、A09 |
| 歌词口型 | 缺 | `lipsync` | 自研 LRC 分句与演员口型轨，结合本地拼音和音量生成五元音，支持手动修正和 VMD 回读，见 [P2](P2.md) | R07 / A08 |

## P2 · 影棚、迁移和成片

已用固定版本 Reze Design 实例对读直接包含 PMX 的双角色工程，详见 [P2 双向交换记录](P2.md)。上游另存保留标准素材及合成镜头，独立机位、剪辑和灯光轨依赖原迁移包。下表“缺”仍表示迁移前基线。

| 能力 | 基线 | 复用入口 | 本地改造或自研 | 需求 / 验收 |
| --- | --- | --- | --- | --- |
| 环境与反射 | 缺 | `stage-skies`、Reze | 本地 HDR 导入、环境光与反射设置 | R09 / A11 |
| 灯光动画 | 影棚预设 | `stage-lamps`、`lamp-keys` | 三点布光、灯位、颜色、强度和关键帧 | R09 / A11 |
| 分材质预设 | 基础显示 | `materials`、`material-maps` | 按演员与材质覆盖参数，支持恢复默认 | R09 / A11 |
| 景深与辉光 | 未接入 | Reze 后期、`effects` | 摄影入口控制焦点、效果开关与强度 | R09 / A11 |
| 调色 | 缺 | `grade` | 曝光、色彩与调色预设，统一预览和输出 | R09 / A11 |
| 有声 MP4 | 静音编码草稿 | `video-export` | WebCodecs 逐帧编码、复用工程已有 mp4-muxer 封装，支持取消与错误恢复 | R12 / A14、A16 |
| 截图、绿幕和透明序列 | 单张 PNG | `png-sequence` | 输出画幅、透明通道、编号、绿幕背景和无 UI 抓拍 | R12 / A15 |
| 工程交换 | 缺 | `bundle`、`scene-file`、`scene-files`、`scene-upgrade` | 兼容包、旧配置、资源校验、合成机位与可逆扩展 | R11 / A13 |

**交换边界。** 导入按包内结构识别 `.reze.zip` 和 `reze-design-*.zip`。旧 `.reze.json` 只含配置，缺失资源须重新关联。导出列出将被合并、降级或忽略的字段。分别验证上游能读标准场景、自有工具能从原迁移包恢复独立机位。上游另存可能丢弃扩展，需记录实际结果，不把能解压等同于可交换。

## 延后与排除

| 项目 | 当前缺口与处理 |
| --- | --- |
| 材质节点 | 后续评估 `graph-flow` 与可视化着色器图，首版先交付分材质预设 |
| WGSL 特效 | 后续评估粒子和自定义特效编辑，首版限定为已验证的效果控制 |
| AI 场景助手 | 后续通过可撤销命令操作场景，首版无在线模型依赖 |
| 动作捕捉及重定向 | 后续独立接入骨架映射和动作输入 |
| 云端社区和发布 | 暂缓，不迁入账号、云端素材、线上发布、数据库、在线字体或遥测 |

## 来源和许可记录

- 引擎与应用分开登记。现有引擎保留 [MIT 许可](../public/reze-engine-LICENSE.txt)。直接改造应用源码时按上游 [AGPL-3.0-or-later 许可](https://github.com/AmyangXYZ/reze-design/blob/604f56e93766ca2704ec04f337c78ba2a2a76c4d/LICENSE) 和 [NOTICE](https://github.com/AmyangXYZ/reze-design/blob/604f56e93766ca2704ec04f337c78ba2a2a76c4d/NOTICE) 执行。
- 每项移植记录上游仓库、提交、源路径、本地路径、原版权与许可、修改内容和日期。自主编写模块另列，依赖与素材分别核对。升级上游时复查差异和交换样例。
- 在可见界面保留 [Based on Reze Design by AmyangXYZ](https://github.com/AmyangXYZ/reze-design) 署名链接，说明本项目为独立修改版，未经官方背书且不由 AmyangXYZ 维护。按上游要求保留许可、声明、修改记录和对应源码获取方式。分发页面及网络使用场景另核对适用要求，不借用上游名称或标识暗示官方关系。
