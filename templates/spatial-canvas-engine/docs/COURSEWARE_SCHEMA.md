# Spatial Canvas Engine · Courseware Config Schema

**Schema version:** 1  
**Engine version:** V8.4.0  
**Config file:** `data/courseware-data.js`

配置文件描述课件内容、对象关系、镜头和已注册对象的空间布局；Three.js 渲染、对象拾取、动画和 UI 仍由 `index.html` 引擎负责。

## 1. 顶层结构

```js
window.SPATIAL_COURSEWARE_CONFIG = {
  schemaVersion: 1,
  configVersion: '1.0.0',
  meta: { id, title, description, language },
  initialState: { activeChapter, storyMode, activeContentParent, activeContentChild, activeContentBranch, activeRelationExample, expandedContentParents, expandedContentChildren },
  camera: { initial: { target, azimuth, elevation, distance, fov, mode } },
  layout: { panels, chapterAxis, modules, signalPath, cards },
  chapters: [],
  relationExamples: {},
  contentObjects: [],
  relationGraph: {},
  relationLayouts: {},
  multimedia: { title, description, video, poster, videoLabel, code, timing }
};
```

## 2. 章节 chapters

```js
{
  part: 'PART 01 / INTRO',
  title: '章节标题',
  body: '章节讲解文字',
  focus: 'audioPanel',
  target: [-1.55, 0.25, 0.35],
  view: 'ground',
  distance: 24,
  fov: 38
}
```

`focus` 必须引用已注册场景对象，`target` 是世界坐标 `[x, y, z]`。章节使用当前视角的仰角和视野，旧配置中的 `view` 与 `fov` 仍可保留。

## 3. 内容对象 contentObjects

层级固定为：父级内容对象 → 子对象组件 → 子对象分支。

```js
{
  id: 'parent-id',
  label: '父级标题',
  kind: 'page',
  focus: 'audioPanel',
  desc: '父级说明',
  points: ['讲解要点'],
  children: [{
    id: 'child-id',
    sceneId: 'speaker',
    label: '子对象标题',
    desc: '子对象说明',
    points: ['组件要点'],
    branches: [{
      id: 'branch-id',
      sceneId: 'speaker',
      label: '分支标题',
      desc: '分支说明',
      points: ['分支要点']
    }]
  }]
}
```

- `id` 是导航标识，必须唯一。
- `sceneId` 连接到引擎中已经注册的三维场景对象。
- 当前 `sceneId` 不能自动生成任意新组件；新增组件仍需扩展引擎。

动画面板使用 `kind: 'motion'` 和父项 `focus: 'motionPanel'`。子项使用 `motion` 指定已有演示，可选 `stack`、`flip`、`expand`、`assemble`、`split`、`float`、`slide`、`unfold`、`morph`。子项共享父项的空间锚点，`app/panel-motions.js` 管理演示内容与播放。

### 视觉组件与动效

`data/visual-lessons.js` 声明三块板面的标识、标题、主轴位置、组和演示参数。`kind: 'visual-lesson'` 的父项共享一个空间锚点，组件库和动画通过子对象与分支选择具体实例，组合演示直接选择子对象。组件类型由 `app/visual-components.js` 注册；同一类型可接受不同样本和分组内容。

### 多媒体面板

`multimedia.code` 由 `[阶段标题, 代码]` 组成。`timing` 中的 `leadIn`、`sentAt`、`arrivedAt` 和 `stages` 均使用毫秒。阶段项为 `[开始时间, 状态文字, 代码索引]`，按时间升序排列。板面保持现有的 `multimediaPanel` 锚点。

## 4. 关系图 relationGraph

```js
serial: [{
  id: 'edge-a-b',
  relationId: 'serial',
  source: 'speaker',
  target: 'barrier',
  label: '声音输入 → 信号阻断',
  explanation: '这条关系的讲解文字'
}]
```

`source` 与 `target` 必须是已注册场景对象 ID；每条边必须有唯一 `id`。

## 5. 关系布局 relationLayouts

关系语义与空间路径分离：

```js
serial: {
  paths: [{
    edgeId: 'edge-a-b',
    points: [[-5.5, .95, .25], [-2, 2.05, .25], [.05, 1.1, .25]],
    color: 0x218f80,
    label: '输入 → 阻断',
    labelPosition: [-2.5, 2.8, .25],
    dashed: false,
    directed: true
  }]
}
```

`edgeId` 引用关系图边；`points` 至少两个三维坐标；`dashed` 控制虚线；`directed` 控制箭头；`hub` 和 `annotations` 用于分支汇聚点及辅助文字。

## 6. 空间布局 layout

- `panels`：水平面板的位置、宽度、深度和标题。
- `chapterAxis`：画布主轴的基础位置。节点与连线端点按主面板的实际坐标生成。旧配置的 `chapterXs` 和 `tickLength` 可以保留。
- `colorNavigation`：可选。 `start` 指定进入时选中的小面板，`tiles` 声明小面板标识、文案、颜色、相对坐标及组件类型，`links` 用小面板 ID 声明实线主线（`main`）或虚线分支（`branch`）。全局底板由 `panels.colorNavPanel` 指定。
- `modules`：声音输入、阻断、LLM 模块的位置与聚焦中心。
- `signalPath`：模块间信号线的位置偏移。
- `cards`：图片卡片底座位置、名称、标签和强调色。

调整对象位置时，也需要检查 `relationLayouts.*.paths` 的控制点，避免连线停留在旧位置。

## 7. 启动校验

引擎启动时检查 Schema 版本、内容对象 ID、章节 focus、关系边端点、关系路径 edgeId 和路径坐标。配置错误会显示在启动页面。

## 8. 当前边界

- 新增任意 3D 几何组件仍需在引擎中编写构建逻辑。
- 当前组件注册表服务于主课件的视觉组件与动效。GLB / GLTF 导入、材质编辑和骨骼动画仍属于架构边界。
- 图片资源仍由当前示例引擎代码提供，尚未迁移为独立资源清单。
- 关系路径坐标需要在配置中维护，当前没有自动避障或自动布线。

### 关系播放方式

可在 `relationLayouts.<关系名>.motion.mode` 指定播放方式。顺序取自对应的 `relationGraph` 数组。缺省时使用 `simultaneous`，已有课件可以继续使用。

| 值 | 打开示例时 | 开始讲解后 |
| --- | --- | --- |
| `sequential` | 依次绘制各条关系线 | 当前边从起点重绘，自动切换到下一步 |
| `simultaneous` | 同时绘制各条关系线 | 逐步聚焦，当前边从起点重绘 |
| `manual` | 展示第一条边 | 使用上一步、下一步切换，可从头讲解 |

系统开启减少动态效果时，当前步骤直接显示完整关系线，并保留方向箭头。
