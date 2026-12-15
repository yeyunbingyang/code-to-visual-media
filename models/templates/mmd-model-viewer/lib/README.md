# 应用源码来源

2026-12-15 更新历史差异计算，比较前后快照字段的并集，覆盖旧工程第一次记录机位与循环设置。

本编辑器为独立修改版，非官方 Reze Design，不由 AmyangXYZ 维护。[Based on Reze Design by AmyangXYZ](https://github.com/AmyangXYZ/reze-design)。

2026-12-14 将上游 [lib/scene-history.ts](https://github.com/AmyangXYZ/reze-design/blob/604f56e93766ca2704ec04f337c78ba2a2a76c4d/lib/scene-history.ts) 的快照、事务及撤销重做实现改造为本地工程历史。替换快照结构，简化标签和差异判断，保留上游版权。应用改造遵循 [AGPL-3.0-or-later](../public/reze-design-LICENSE.txt) 和 [附加声明](../public/reze-design-NOTICE.txt)。本地完整对应源码位于本模板目录，构建及启动方法见 [README](../README.md)。引擎独立遵循 [MIT](../public/reze-engine-LICENSE.txt)。
