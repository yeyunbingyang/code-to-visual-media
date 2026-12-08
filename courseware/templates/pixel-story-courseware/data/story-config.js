window.PIXEL_STORY_CONFIG = {
  modes: {
    rpg: {
      id: 'rpg',
      label: '骨架 1 · 村庄 RPG',
      title: '炉草镇遗物之谜 · 俯视探索故事课件',
      layerAsset: 'assets/layers/rpg-village-bg.jpg',
      hero: { name: 'Arlen · 见习学者', level: 12, hp: 248, hpMax: 248, mp: 112, mpMax: 112 },
      location: '炉草镇 Hearthmeadow',
      timeText: 'Day 3  10:24',
      questTitle: '森林遗物调查',
      questDesc: '与酒馆老板娘 Elda、铁匠和路标交互，集齐 3 条线索后前往幽语林遗迹。',
      hotspots: [
        {
          id: 'elda',
          name: 'Elda · 酒馆掌柜',
          bubble: '!',
          // 在 3D 舞台平面上的相对坐标 (-8..8, -4.5..4.5)
          pos: [-2.6, 0.7],
          mapPos: [44, 46],
          speaker: 'Elda（炉草镇掌柜）',
          dialog: '啊，Arlen！你来得正好。古老遗迹中的圣物昨晚神秘失踪了，全村的水利与灯火都依赖它的能量——你能帮我们查明原因吗？',
          quiz: {
            question: '【线索核查】村里水车依靠什么将溪流转化为机械能？',
            options: ['水流重力势能与动能驱动叶轮', '纯粹靠炉火热空气推动'],
            answer: 0,
            feedback: '回答正确！已记录线索「水力传动原理」，MP 恢复 +10。'
          }
        },
        {
          id: 'smith',
          name: 'Garrick · 水车铁匠',
          bubble: '...',
          pos: [3.9, -0.35],
          mapPos: [72, 54],
          speaker: 'Garrick（水车铁匠）',
          dialog: '水车昨天半夜突然停转了三秒，炉火也闪了一下蓝光！去石桥北边的路标看看，遗迹方向一定发生了能量波动。',
          quiz: {
            question: '【锻造原理】铁匠炉鼓风为什么能让炉火温度骤升？',
            options: ['增加了充足氧气，加快炭火剧烈氧化燃烧', '降低了铁块的熔点'],
            answer: 0,
            feedback: '精准！已获得道具线索「铁匠的观测笔记」。'
          }
        },
        {
          id: 'signpost',
          name: '幽语林路标',
          bubble: '?',
          pos: [0.9, 1.4],
          mapPos: [58, 32],
          speaker: '古道路标 · Whisperwood',
          dialog: '路标指向东北方山坡上的古老石拱遗迹。石砖上残留着微弱的青色发光微粒，指向下一个教学章节！',
          quiz: {
            question: '【路线判断】从炉草镇石桥出发前往幽语林遗迹应朝哪个方向？',
            options: ['东北方向上坡古道', '正西方向农田栅栏'],
            answer: 0,
            feedback: '路线确认！主线任务「森林遗物调查」全部线索集齐！'
          }
        }
      ]
    },
    platform: {
      id: 'platform',
      label: '骨架 2 · 横版闯关',
      title: '森林峡谷机关 · 横版跳跃故事课件',
      layerAsset: 'assets/layers/platform-canyon-bg.jpg',
      stageName: 'Lv 1-3  森林峡谷 Forest Canyon',
      nodes: [
        { id: 'beacon', x: 0.08, title: '1. 起点传送碑', text: '欢迎来到森林峡谷！按 A / D 左右奔跑，按 Space / W 跳跃。先收集前方的悬空金币吧！' },
        { id: 'cart', x: 0.50, title: '2. 滑轨木箱机关', text: '注意中间的齿轮滑轨木箱：它沿固定轨道往复运动，看准时机跳上木箱即可安稳跨越瀑布峡谷。' },
        { id: 'crystal', x: 0.90, title: '3. 紫水晶能量终点', text: '恭喜抵达紫水晶祭坛！你已完成本关全部平台跳跃与能量收集教学节点。' }
      ]
    },
    openworld: {
      id: 'openworld',
      label: '骨架 3 · 史诗导览',
      title: '水晶尖塔之路 · 第三人称开放世界课件',
      layerAsset: 'assets/layers/open-world-bg.jpg',
      questTitle: '水晶尖塔 The Crystal Spire',
      questDesc: '拖动环视大世界，按罗盘指引探索北山雪峰尖塔、河谷水晶拱门与海岸城堡三大章节地标。',
      landmarks: [
        {
          id: 'spire',
          name: '北方水晶尖塔',
          bearing: 0, // 正北 N
          pos: [-1.4, 2.35, -1.6],
          mapPos: [44, 28],
          chapter: '第一章 · 高山冰川与地壳抬升',
          summary: '矗立在北方雪峰之巅的水晶尖塔记录着古冰川侵蚀与造山运动的地貌变迁，是整个大陆最高的水汽凝结源头。'
        },
        {
          id: 'arch',
          name: '河谷水晶拱门',
          bearing: 28,
          pos: [3.2, -0.75, 0.4],
          mapPos: [56, 62],
          chapter: '第二章 · 河流下切与瀑布阶地',
          summary: '雪山融水在河谷处形成多级跌水瀑布，古代先民依托水流能量在此修建了半圆形水晶观测拱门。'
        },
        {
          id: 'citadel',
          name: '日落海岸城堡',
          bearing: 56,
          pos: [5.4, 1.05, -0.9],
          mapPos: [72, 42],
          chapter: '第三章 · 河口贸易与城邦兴起',
          summary: '大河入海口的冲积平原与天然港湾孕育了繁荣的海岸城邦，帆船借海陆风往返于河谷与外海之间。'
        }
      ]
    }
  }
};
