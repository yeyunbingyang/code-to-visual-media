# CASE-001 证据索引

## 源视频

- 文件名：[AI动画教学01]模型审美Harness一次讲透(2).mp4
- SHA-256：b990f4ac9489c6bb3f8a63d5fade7fa08cde663c9f3e75f887bdae1ea00615bd
- 规格：1920×1080 / 30 FPS / 12:06.900 / 21,807 视频帧 / HEVC + AAC

## 案例边界

- 起始：03:45.000 / 225 秒 / frame 6750
- 结束：04:58.000 / 298 秒 / end-exclusive frame 8940
- 长度：73 秒 / 2,190 帧

## 证据目录（解压独立证据包后）

- overview/timeline_01.jpg … timeline_03.jpg：全片 10 秒采样联系表。
- CASE-001/keyframes/：原分辨率关键帧。
- CASE-001/keyframes/CASE-001_keyframe-contact-sheet.jpg：12 个代表时间点的关键帧联系表。
- CASE-001/frames_0.5s/：03:45–05:00 每 0.5 秒采样，共 150 张。
- CASE-001/transitions_5fps/：关键过渡区间 5 FPS 检查帧。
- CASE-001/transitions_30fps/：重点动画窗口的源帧率序列。
- CASE-001/detail-crops/：侧边资料面板、T0/T1/T2/T3 和下方提示词对照区局部裁切。
- CASE-001/source/：案例视频切片和源视频元数据。

快速切片预览为 stream-copy 文件，包含关键帧预滚动；精确时间以原视频帧号、frame-index.csv 和关键帧为准。
