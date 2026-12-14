# Motion Studio · v0.6.1

本版入口为 Motion-Studio-v0.6.1.html。打开时默认展示玲奈的正面中立姿势。点击「正面校验」叠加参考线。「实现文档」内嵌发布时的实现记录，可离线使用。独立文档为 Motion-Docs-v0.6.1.html。在线预演与文档使用同一个私有站点，站点根目录为预演台，docs.html 是独立实现记录。

## 本次更新

- 基础动作与表情独立，点击动作回到全身，默认关闭「随动作配表情」。修正连播、图层冻结和历史文件恢复。复现步骤和检测范围见 Code-Review-v0.6.1.md。
- 打开「两人对照」并选择不同表情，再点「左右提脚」。点 F 19 和 F 55 检查两脚轮流提起。

## 沿用的正面素材

- 将星见玲奈的斜向持书立绘替换为依据三视图重新绘制的正面素材。原设定留存在 source/reina.webp，原斜身去背图为 source/previous.png。source/front.png、underhair.png 是 AI 重绘的中立素材与后发补图，衣饰和原设定存在差异。企鹅继续使用既有拆图。
- 保留 20 段动作、18 种表情、四种镜头和动作参数导入导出。原读书动作改为浮空书本。旧版 JSON 兼容 0.4、0.5 的编号，动作落点按新版绑定重新计算。手腕跟随衣袖，手指未单独绑定。
- 资产包括两份工作 PSD、两份候选导入 PSD、两套 PNG 图层、原画蒙版和表情素材。未包含 Cubism 原生工程。工程验收分为静态、数值、栅格、浏览器实测和视觉复核，详细范围见 HTML。技术记录与教学设计分开，教学设计仍暂停。
- docs/ 记录抽帧、对齐图、PSD 比对、各角色动作检查与浏览器检查。离线工程 history/ 保留 v0.6.0 正面版，便于重现旧交互。

## 持续发布要求

每次更新都必须更新 manual/releases.json 的最新条目并重新生成两份 HTML。版本号读取 package.json。正式打包通过 release-check.cjs 验证实现文件摘要、当版报告摘要和内嵌文档一致性，变化未登记会中止。更新旧版本时保留原有记录，追加新版本到开头。发布前手工确认正面造型、佩饰、袖缘、发丝、膝盖与落地效果。所有检测通过或剩余缺口如实登记后，再记录新的摘要。浏览器记录需在真实预览后填写。

工作区需要 Node.js、npm、Bash、ImageMagick 6、Python 3，导出视频另需 FFmpeg 与 Noto Sans CJK SC 字体。

~~~sh
npm install
bash test-release.sh
node review.cjs
node build.cjs
node release-check.cjs --selftest
python package-release.py
~~~

review.cjs 只列印摘要，不会修改文档或测试结果。复核后把 implementation、evidence 写入 manual/releases.json 当前版本。生成用于站点的静态版本可用 node build.cjs --site=dist。在线版只需要 dist 中的 index.html 和 docs.html。预发布复核使用 --preview 标记，该目录的文件不能直接用作正式发布。

视频可由以下命令重建。

~~~sh
node tests/basic-reel.cjs | ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s 1280x900 -r 24 -i - -c:v libx264 -threads 5 -preset fast -crf 15 -pix_fmt yuv420p -movflags +faststart Motion-Basics-v0.6.1.mp4
~~~
