# 课件模板、实例与三维画布接入

## 模板目录的单一数据源

每个模板的 `template.manifest.json` 定义门户展示信息、入口、封面、制作说明、主要技能、配方版本和实例清单。`order` 沿用门户展示顺序，每个模板设一个默认实例。实例的 `params` 由对应模板解释，可使用 `instance`、`space`、`scene` 或沿用无参数入口。

`presentation` 声明模板内部的浏览模式、导航方式、外壳和画布嵌入方式。页面布局与实例运行仍由各自的引擎负责。已有原生组件入口的模板可以复用渲染模块，其他独立页面可通过 `iframe-on-demand` 接入。

## 八个课件模板

| 模板 | 端口 | 实例（粗体为默认） | 画布接入声明 |
| --- | ---: | --- | --- |
| `spatial-canvas-engine` | 8769 | **三维空间展厅**、三维面板连线控制模板、全模板三维画布总览 | `native-module` |
| `popup-book` | 8777 | **物理力学立体书 · 7 折实验** | `native-module` |
| `papercraft-diorama` | 8775 | **立体纸艺微缩箱** | `iframe-on-demand` |
| `map-sandbox` | 8776 | **解放战争 · 1945—1951**、张骞出使西域 | `native-module` |
| `isometric-scroll` | 8778 | **大宋长卷 · 宣平门与官署** | `iframe-on-demand` |
| `gongbi-glb-sandbox` | 18778 | **全园五景 · 江南庭院**、上院精雕 · 重檐门楼（MVP）、江南水韵沙盘 · 标注实例 | `iframe-on-demand` |
| `hd2d-pixel-courseware` | 8781 | **暖灯微缩剧场**、像素博物实验室、夜幕战术沙盘 | `iframe-on-demand` |
| `pixel2d-lit-courseware` | 8783 | **横版视差光照**、竖井光影剖面、室内多灯实验舱 | `iframe-on-demand` |

## 门户与三维画布

统一入口和 `?space=template-gallery` 读取同一个生成目录。门户为至少有两个可见实例的模板提供实例胶囊。稳定实例与 MVP 默认可见，实验实例由 `?exp=1` 或调用方的 `includeExperimental` 启用，废弃实例从浏览器目录中移除。

三维总览单击展板即可预览默认实例。顶部在总入口的「全部模板」区和三维展板之间切换，空间菜单底部也提供「全模板2D画布总览」入口。「全部模板」区的卡片可预览默认实例，实例按钮可直接预览指定实例。两个入口共用一个按需加载的 iframe，切换后保留单个预览，关闭时卸载。嵌入空间时直接进入实例，避免递归预览。进入全屏复用 `returnTo`、`returnLabel` 和 `returnNode`。展板入口以地址片段定位源展板，目录入口返回全部模板区。

## 同步与检查

在仓库根目录修改清单后运行下列命令，Python 3 标准库即可执行。

```powershell
python scripts/sync_templates.py --sync
python scripts/sync_templates.py --check
```

`--sync` 仅重写 `shared/portal-bridge.js` 的目录生成区块。提交变更前运行 `--check`，它会检查未登记目录、清单字段、文件引用和目录漂移。空的 `guideHtml` 会单独提示，指向不存在文件的非空引用会使检查失败。

## 共享底座

- `curatorial-shell.css` 提供策展风格外壳和主题。
- `material-presets.js` 提供跨模板材质与光照预设。
- `portal-bridge.js` 提供跨模板跳转、实例过滤和返回上下文，兼容 HTTP 与本地文件路径。
- `module-contract.js` 定义原生 3D/2D 面板的嵌入生命周期。
