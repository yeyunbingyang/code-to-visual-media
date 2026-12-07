# 代码绘画与图形

两个独立的二维浏览器实验，展示如何用结构化数据绘制图形，再预览和导出。

| 实验 | 图形数据 | 操作与输出 |
|---|---|---|
| [像素画 · Canvas 与 SVG](pixel.html) | [灯塔像素矩阵和调色板](lighthouse.json) | 比较两种渲染，调整预览倍数，导出透明 PNG 或可编辑 SVG |
| [手绘流程图](sketch.html) | [节点和连线](workflow.json) | 调整笔触和随机种子，导出当前 SVG |

## 本地运行

在这个目录运行以下命令，通过本地 HTTP 服务加载 JSON 数据。无需安装前端依赖。

~~~powershell
py -m http.server 8771 --bind 127.0.0.1
~~~

打开[像素画](http://127.0.0.1:8771/pixel.html)或[手绘流程图](http://127.0.0.1:8771/sketch.html)。两个页面可直接切换。

像素画数据中，每行等宽，字符对应调色板中的颜色，点号表示透明。PNG 保持数据中的逻辑尺寸，预览缩放只改变显示大小。手绘图形中，节点的行列决定位置，连线引用节点 ID。相同数据、粗糙度和种子会得到相同的路径。

## AI 图表研究

先确定要表达的节点、关系、方向和分组，再写成结构化数据。随后计算布局和连线路由，渲染为 SVG 或 HTML。检查语义是否准确、数据是否有效、文字和连线有无重叠，再决定交付可编辑数据还是渲染产物。

- [Archify](https://github.com/tt-a1i/archify) · 结构化图表数据、渲染和验证。
- [Diagram Design](https://github.com/cathrynlavery/diagram-design) · 按设计规范生成 HTML / SVG，并检查几何和可访问性。
- [CodeArt Lab 的 AI 图表研究](https://github.com/yeyunbingyang/MySkills/blob/6d7afd7e29a963406c31a4ef6c3d4f00917358a1/code-art-lab/references/ai-diagram-generation.md)。

两个实验参考了 [CodeArt Lab](https://github.com/yeyunbingyang/MySkills/tree/6d7afd7e29a963406c31a4ef6c3d4f00917358a1/code-art-lab) 的双渲染和手绘工作流。页面、绘制代码和图形数据为本项目独立实现。
