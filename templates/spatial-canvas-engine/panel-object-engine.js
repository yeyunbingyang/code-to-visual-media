/* Spatial Canvas Engine · V8.5 Panel Object Runtime
 * Data-driven panel composition, component registry, layout and motion.
 * This runtime is additive: V8.4 scene objects remain the source of truth.
 */
(function (global) {
  'use strict';

  const PANEL_TYPES = new Set(['ground', 'vertical', 'floating', 'stack', 'split', 'grid', 'group']);
  const PANEL_PRESETS = new Set(['overview','comparison','process','metrics','media-gallery','timeline','technical-diagram','exploded-view']);
  const LAYOUT_MODES = new Set(['absolute', 'stack', 'split', 'grid', 'flow', 'timeline']);
  const COMPONENT_KINDS = new Set([
    'heading','text','callout','annotation','badge','legend','image','video-frame',
    'media-card','document-card','code-window','prompt-card','table','matrix',
    'metric-card','chart','progress','waveform','timeline-node','step-card',
    'input-output','status-node','geometry','device','character','document-stack',
    'assembly-part','comparison-card','connector','arrow','branch-hub','particle-flow','data-stream',
    'cross-reference'
  ]);
  const MOTION_PRESETS = new Set([
    'fade-in','rise','slide','scale-in','stagger','stack-reveal','fan-out',
    'draw-line','particle-flow','node-sequence','split-apart','assemble','explode',
    'chart-grow','number-count','wave-pulse','scan-highlight'
  ]);
  const IMPLEMENTED_MOTION_PRESETS = new Set(['fade-in','rise','slide','scale-in','stagger','stack-reveal','draw-line','particle-flow']);

  const IMPLEMENTED_PANEL_PRESETS = new Set(['overview','comparison','process','metrics','media-gallery']);
  const PANEL_TEMPLATE_DEFINITIONS = {
    overview: {
      label: '主题总览', description: '标题、摘要、重点标签与核心指标',
      size: { width: 12, height: 0.16, depth: 6 },
      layout: { mode: 'absolute', columns: 2, padding: 0.42, gap: 0.28 },
      style: { surface: 'matte', background: '#FFFFFF', accent: '#218F80' },
      componentKinds: ['heading','text','badge','metric-card']
    },
    comparison: {
      label: '并列对比', description: '双对象或多对象并列、指标与差异说明',
      size: { width: 13, height: 0.16, depth: 6.4 },
      layout: { mode: 'split', columns: 2, padding: 0.48, gap: 0.34 },
      style: { surface: 'paper', background: '#FFFFFF', accent: '#7469A4' },
      componentKinds: ['comparison-card','metric-card','table','callout']
    },
    process: {
      label: '流程讲解', description: '步骤节点、方向连接与输入输出',
      size: { width: 14, height: 0.16, depth: 5 },
      layout: { mode: 'absolute', columns: 4, padding: 0.42, gap: 0.3 },
      style: { surface: 'matte', background: '#FFFFFF', accent: '#218F80' },
      componentKinds: ['step-card','input-output','connector','status-node']
    },
    metrics: {
      label: '数据指标', description: '关键数值、图表、进度与结论',
      size: { width: 14, height: 0.16, depth: 7 },
      layout: { mode: 'absolute', columns: 3, padding: 0.45, gap: 0.3 },
      style: { surface: 'matte', background: '#FFFFFF', accent: '#3B82A1' },
      componentKinds: ['metric-card','chart','progress','callout']
    },
    'media-gallery': {
      label: '媒体展览', description: '图片、视频帧、案例与资料卡片',
      size: { width: 12, height: 0.16, depth: 7 },
      layout: { mode: 'grid', columns: 2, padding: 0.5, gap: 0.32 },
      style: { surface: 'paper', background: '#FFFFFF', accent: '#7469A4' },
      componentKinds: ['image','video-frame','media-card','document-card']
    }
  };



  function clonePlain(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }
  function resolvePanelPreset(panel) {
    const definition = PANEL_TEMPLATE_DEFINITIONS[panel && panel.preset];
    if (!definition) return panel;
    return Object.assign({}, panel, {
      size: Object.assign({}, definition.size, panel.size || {}),
      layout: Object.assign({}, definition.layout, panel.layout || {}),
      style: Object.assign({}, definition.style, panel.style || {})
    });
  }
  function createPanelFromPreset(preset, options) {
    const definition = PANEL_TEMPLATE_DEFINITIONS[preset];
    if (!definition) throw new Error('Panel preset is not implemented: ' + preset);
    const opts = options || {};
    const id = opts.id || preset + '-panel';
    const size = Object.assign({}, definition.size, opts.size || {});
    const accent = (opts.style && opts.style.accent) || definition.style.accent;
    const y = Number.isFinite(opts.componentY) ? opts.componentY : 0.285;
    const makeNode = function (suffix, kind, title, content, position, dimensions, motionPreset, delay) {
      const node = {
        id: id + '-' + suffix, kind, title, content: content || {},
        layout: Object.assign({ position: [position[0], y, position[1]] }, dimensions || {}),
        style: { accent },
        motion: motionPreset ? { enter: [{ preset: motionPreset, trigger: 'chapter-enter', duration: 620, delay: delay || 0, easing: 'ease-out' }] } : undefined
      };
      if (!node.motion) delete node.motion;
      return node;
    };
    const suppliedChildren = Array.isArray(opts.children) ? clonePlain(opts.children) : null;
    let children = suppliedChildren || [];
    if (!suppliedChildren && preset === 'overview') {
      const metrics = opts.metrics || [
        { label: '核心维度', value: '04', description: '评估范围' },
        { label: '参与对象', value: '02', description: '对比方案' },
        { label: '当前状态', value: 'READY', description: '演示状态' }
      ];
      children = [
        makeNode('heading','heading',opts.title || definition.label,{text:opts.title || definition.label,eyebrow:opts.eyebrow || 'OVERVIEW'},[0,2.15],{width:10,depth:0.72},'rise',0),
        makeNode('summary','text','主题摘要',{text:opts.summary || opts.description || '在这里说明本面板的核心主题、背景与讲解目标。'},[0,1.12],{width:10,depth:0.9},'fade-in',100)
      ];
      metrics.slice(0,3).forEach(function (item,index) {
        children.push(makeNode('metric-'+(index+1),'metric-card',item.label || '关键指标',{value:item.value === undefined ? '--' : item.value,unit:item.unit || '',description:item.description || '',trend:item.trend || ''},[-3.15+index*3.15,y===0.285?-0.55:-0.55],{width:2.8,depth:1.2},'rise',180+index*100));
      });
      children.push(makeNode('tags','badge','重点标签',{text:(opts.tags || ['主题总览','知识结构','讲解入口']).join('  /  ')},[0,-2.15],{width:5.2,depth:0.62},'fade-in',520));
    } else if (!suppliedChildren && preset === 'comparison') {
      const items = opts.items || [
        { id:'a', label:'方案 A', value:'92', unit:'分', description:'优势：响应快、覆盖较广', metrics:['速度 · 高','覆盖 · 高','成本 · 中'] },
        { id:'b', label:'方案 B', value:'88', unit:'分', description:'优势：稳定性好、资源占用低', metrics:['速度 · 中','覆盖 · 高','成本 · 低'] }
      ];
      items.slice(0,4).forEach(function (item,index) {
        children.push(makeNode('option-'+(item.id || index+1),'comparison-card',item.label || item.title || ('方案 '+(index+1)),{
          value:item.value === undefined ? '' : item.value, unit:item.unit || '', description:item.description || '',
          metrics:item.metrics || [], status:item.status || '', highlight:!!item.highlight
        },[index%2===0?-3.15:3.15,0],{width:5.45,depth:4.05},'scale-in',index*160));
      });
      children.push(makeNode('difference','callout','对比结论',{text:opts.conclusion || '在这里归纳两组对象的主要差异与适用条件。'},[0,-2.55],{width:10.8,depth:0.82},'fade-in',420));
    } else if (!suppliedChildren && preset === 'process') {
      const steps = opts.steps || [
        { title:'数据输入', description:'准备输入资料' },
        { title:'执行处理', description:'运行核心流程' },
        { title:'生成结果', description:'汇总中间输出' },
        { title:'输出结论', description:'完成结果说明' }
      ];
      const count = Math.max(1, Math.min(6, steps.length));
      const start = -((count-1)*3.05)/2;
      steps.slice(0,6).forEach(function (step,index) {
        const x = start + index*3.05;
        children.push(makeNode('step-'+(index+1),'step-card',step.title || ('步骤 '+(index+1)),{
          text:step.description || step.text || '', number:String(index+1).padStart(2,'0'), status:step.status || ''
        },[x,0.15],{width:2.35,depth:1.55},'rise',index*140));
        if (index < count-1) {
          const nextX = start + (index+1)*3.05;
          children.push({
            id:id+'-connector-'+(index+1),kind:'connector',
            content:{points:[[x+1.18,0.43,0.15],[nextX-1.18,0.43,0.15]]},
            style:{color:accent},
            motion:{enter:[{preset:'draw-line',trigger:'chapter-enter',duration:520,delay:count*140+index*100,easing:'ease-out'}]}
          });
        }
      });
    } else if (!suppliedChildren && preset === 'metrics') {
      const metrics = opts.metrics || [
        { label:'准确率', value:'96.8', unit:'%', description:'示意指标' },
        { label:'响应时间', value:'120', unit:'ms', description:'示意指标' },
        { label:'运行成本', value:'0.08', unit:'
    return Array.isArray(value) && value.length === length && value.every(Number.isFinite);
  }
  function collectNodes(nodes, output) {
    (nodes || []).forEach(function (node) {
      if (!node || typeof node !== 'object') return;
      output.push(node);
      if (node.kind === 'group') collectNodes(node.children, output);
    });
  }
  function validateConfig(config) {
    const errors = [];
    const warnings = [];
    if (!config || !Array.isArray(config.panelObjects)) return { valid: true, errors, warnings };
    const ids = new Set();
    const panels = new Map();
    const allNodes = [];
    config.panelObjects.forEach(function (panel) {
      if (!panel || typeof panel !== 'object') { errors.push('panelObjects contains an invalid item'); return; }
      if (!panel.id || ids.has(panel.id)) errors.push('Panel ID missing or duplicated: ' + (panel.id || '(empty)'));
      else ids.add(panel.id);
      panels.set(panel.id, panel);
      if (!PANEL_TYPES.has(panel.type)) errors.push('Unsupported panel type: ' + panel.id + ' / ' + panel.type);
      if (!panel.title) errors.push('Panel title missing: ' + panel.id);
      if (panel.preset && !PANEL_PRESETS.has(panel.preset)) errors.push('Unsupported panel preset: ' + panel.id + ' / ' + panel.preset);
      else if (panel.preset && !IMPLEMENTED_PANEL_PRESETS.has(panel.preset)) warnings.push('Panel preset is reserved for a later renderer pass: ' + panel.id + ' / ' + panel.preset);
      if (panel.transform) {
        ['position','rotation','scale'].forEach(function (key) {
          if (panel.transform[key] && !isFiniteVector(panel.transform[key], 3)) errors.push('Panel transform.' + key + ' must be a finite vec3: ' + panel.id);
        });
      }
      if (panel.size && (!Number.isFinite(panel.size.width) || !Number.isFinite(panel.size.depth) || panel.size.width <= 0 || panel.size.depth <= 0 || (panel.size.height !== undefined && (!Number.isFinite(panel.size.height) || panel.size.height <= 0)))) {
        errors.push('Panel size dimensions must be positive: ' + panel.id);
      }
      if (panel.layout && panel.layout.mode && !LAYOUT_MODES.has(panel.layout.mode)) errors.push('Unsupported layout mode: ' + panel.id);
      [].concat(panel.motion && panel.motion.enter || [], panel.motion && panel.motion.emphasis || [], panel.motion && panel.motion.exit || []).forEach(function (clip) {
        if (!MOTION_PRESETS.has(clip.preset)) errors.push('Unknown panel motion preset: ' + clip.preset + ' (' + panel.id + ')');
        else if (!IMPLEMENTED_MOTION_PRESETS.has(clip.preset)) warnings.push('Panel motion preset is not implemented in this runtime pass: ' + clip.preset + ' (' + panel.id + ')');
      });
      if (!Array.isArray(panel.children)) errors.push('Panel children must be an array: ' + panel.id);
      collectNodes(panel.children, allNodes);
    });
    allNodes.forEach(function (node) {
      if (!node.id || ids.has(node.id)) errors.push('Component ID missing or duplicated: ' + (node.id || '(empty)'));
      else ids.add(node.id);
      if (node.kind === 'group') {
        if (!Array.isArray(node.children)) errors.push('Group children must be an array: ' + node.id);
      } else if (node.kind === 'panel-ref') {
        if (!node.panelId) errors.push('panel-ref.panelId missing: ' + node.id);
      } else if (!COMPONENT_KINDS.has(node.kind)) {
        errors.push('Unsupported component kind: ' + node.id + ' / ' + node.kind);
      }
      if (node.layout && node.layout.position && (!Array.isArray(node.layout.position) || ![2,3].includes(node.layout.position.length) || !node.layout.position.every(Number.isFinite))) {
        errors.push('Component layout.position must be [x,z] or [x,y,z] with finite numbers: ' + node.id);
      }
      if (node.layout && ((node.layout.width !== undefined && (!Number.isFinite(node.layout.width) || node.layout.width <= 0)) || (node.layout.depth !== undefined && (!Number.isFinite(node.layout.depth) || node.layout.depth <= 0)))) {
        errors.push('Component layout width/depth must be positive: ' + node.id);
      }
      const clips = [].concat(node.motion && node.motion.enter || [], node.motion && node.motion.emphasis || [], node.motion && node.motion.exit || []);
      clips.forEach(function (clip) {
        if (!MOTION_PRESETS.has(clip.preset)) errors.push('Unknown motion preset: ' + clip.preset + ' (' + node.id + ')');
        else if (!IMPLEMENTED_MOTION_PRESETS.has(clip.preset)) warnings.push('Motion preset is allowed by schema but not implemented in this runtime pass: ' + clip.preset + ' (' + node.id + ')');
      });
    });
    (config.contentObjects || []).forEach(function (contentObject) {
      (contentObject.panelIds || []).forEach(function (panelId) {
        if (!panels.has(panelId)) errors.push('contentObject ' + contentObject.id + ' references missing panel: ' + panelId);
      });
    });
    allNodes.forEach(function (node) {
      if (node.kind === 'panel-ref' && !panels.has(node.panelId)) errors.push('panel-ref ' + node.id + ' references missing panel: ' + node.panelId);
    });
    return { valid: errors.length === 0, errors, warnings };
  }

  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, r);
    else {
      ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y); ctx.quadraticCurveTo(x + width, y, x + width, y + r);
      ctx.lineTo(x + width, y + height - r); ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      ctx.lineTo(x + r, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    }
    ctx.closePath();
  }
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const source = String(text || '');
    const tokens = /[\\u4e00-\\u9fff]/.test(source) ? Array.from(source) : source.split(/\\s+/);
    let line = '', lines = [];
    tokens.forEach(function (token) {
      const next = line ? (/[\\u4e00-\\u9fff]/.test(source) ? line + token : line + ' ' + token) : token;
      if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = token; }
      else line = next;
    });
    if (line) lines.push(line);
    lines.slice(0, maxLines || 3).forEach(function (value, index) { ctx.fillText(value, x, y + index * lineHeight, maxWidth); });
  }

  function drawPanelFrame(ctx, canvas, style, kind) {
    const accent=style.accent || '#218F80';
    ctx.fillStyle=style.background || (kind==='callout'?'#EEF7F2':'#FFFFFF');
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle=accent;ctx.fillRect(0,0,kind==='badge'?canvas.width:14,canvas.height);
    ctx.strokeStyle=style.border || '#D7E4DE';ctx.lineWidth=3;
    roundRect(ctx,12,12,canvas.width-24,canvas.height-24,22);ctx.stroke();
  }
  function drawMetric(ctx,node,accent) {
    const content=node.content||{};
    ctx.fillStyle='#748780';ctx.font='700 25px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title||content.label||'关键指标'),52,76,820);
    ctx.fillStyle=accent;ctx.font='800 78px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(content.value===undefined?'--':content.value),52,218,690);
    ctx.fillStyle='#60746D';ctx.font='700 32px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(content.unit||''),Math.min(740,60+ctx.measureText(String(content.value===undefined?'--':content.value)).width),218,170);
    ctx.fillStyle='#71847C';ctx.font='25px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx,content.description||content.trend||'',52,330,820,36,2);
    if(content.trend){ctx.fillStyle='#218F80';ctx.font='700 22px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(content.trend),52,390,820);}
  }
  function drawComparison(ctx,node,accent) {
    const content=node.content||{};
    ctx.fillStyle='#748780';ctx.font='700 24px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(content.status||'COMPARISON'),52,65,820);
    ctx.fillStyle='#193B36';ctx.font='800 40px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title||'对比对象'),52,125,820);
    ctx.fillStyle=accent;ctx.font='800 68px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(content.value===undefined?'--':content.value),52,230,570);
    ctx.fillStyle='#60746D';ctx.font='700 28px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(content.unit||''),Math.min(700,70+ctx.measureText(String(content.value===undefined?'--':content.value)).width),230,150);
    ctx.fillStyle='#536A63';ctx.font='25px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx,content.description||node.description||'',52,295,820,34,2);
    const metrics=Array.isArray(content.metrics)?content.metrics:[];
    metrics.slice(0,3).forEach(function(item,index){
      const x=52+index*275;ctx.fillStyle='#EAF2EE';roundRect(ctx,x,365,245,48,12);ctx.fill();
      ctx.fillStyle='#36564D';ctx.font='700 20px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(item),x+12,390,220);
    });
  }
  function drawCode(ctx,node) {
    const content=node.content||{}, lines=String(content.code||content.text||content.prompt||'// 在此展示代码或 Prompt').split('\n');
    ctx.fillStyle='#17252B';roundRect(ctx,18,18,924,404,20);ctx.fill();
    ctx.fillStyle='#E8F1EE';ctx.font='700 24px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(content.language||'CODE').toUpperCase()+'  /  '+String(node.title||'代码片段'),48,62,840);
    ['#E46B64','#E5B85C','#55B89B'].forEach(function(color,index){ctx.fillStyle=color;ctx.beginPath();ctx.arc(62+index*25,100,6,0,Math.PI*2);ctx.fill();});
    ctx.font='22px Consolas,"Courier New",monospace';
    lines.slice(0,10).forEach(function(line,index){ctx.fillStyle='#83C9B6';ctx.fillText(String(index+1).padStart(2,'0'),48,145+index*27,36);ctx.fillStyle=index%3===0?'#E6C37A':'#D7E6E1';ctx.fillText(line,100,145+index*27,790);});
  }
  function drawTable(ctx,node) {
    const content=node.content||{}, headers=content.headers||['项目','说明','状态'], rows=content.rows||[['输入','准备资料','完成'],['处理','执行流程','进行中'],['输出','生成结果','待确认']];
    const cols=Math.max(1,headers.length),left=42,top=104,width=876,rowH=Math.min(64,270/Math.max(1,rows.length+1)),colW=width/cols;
    ctx.fillStyle='#193B36';ctx.font='800 39px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'数据表格'),48,62,850);
    for(let r=0;r<=rows.length;r++){
      for(let col=0;col<cols;col++){
        const x=left+col*colW,y=top+r*rowH;
        ctx.fillStyle=r===0?'#E5F1EC':(r%2===0?'#F7FAF8':'#FFFFFF');ctx.fillRect(x,y,colW,rowH);
        ctx.strokeStyle='#D7E4DE';ctx.strokeRect(x,y,colW,rowH);
        ctx.fillStyle=r===0?'#24574C':'#486159';ctx.font=r===0?'700 22px "Segoe UI","Microsoft YaHei",sans-serif':'22px "Segoe UI","Microsoft YaHei",sans-serif';
        const value=r===0?headers[col]:((rows[r-1]||[])[col]===undefined?'':(rows[r-1]||[])[col]);
        ctx.fillText(String(value),x+12,y+rowH/2,colW-24);
      }
    }
  }
  function drawChart(ctx,node,accent) {
    const content=node.content||{}, raw=content.data||content.values||[42,58,51,76,68,92];
    const values=raw.map(function(item){return Number(typeof item==='object'?(item.value===undefined?item.y:item.value):item)||0;});
    const labels=raw.map(function(item,index){return String((typeof item==='object'&&item.label)||((content.labels||[])[index])||index+1);});
    const max=Math.max(1,...values),left=90,top=118,plotW=790,plotH=235,bottom=top+plotH;
    ctx.fillStyle='#193B36';ctx.font='800 38px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'数据趋势'),48,65,850);
    for(let i=0;i<4;i++){const y=top+i*plotH/3;ctx.strokeStyle='#E3ECE8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+plotW,y);ctx.stroke();}
    const type=content.chartType||'bar';
    if(type==='line'){
      ctx.strokeStyle=accent;ctx.lineWidth=7;ctx.beginPath();
      values.forEach(function(value,index){const x=left+(values.length<=1?0:index*plotW/(values.length-1)),y=bottom-(value/max)*plotH;if(index===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
      ctx.stroke();
      values.forEach(function(value,index){const x=left+(values.length<=1?0:index*plotW/(values.length-1)),y=bottom-(value/max)*plotH;ctx.fillStyle=accent;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();});
    }else{
      const step=plotW/Math.max(1,values.length),barW=Math.min(76,step*.62);
      values.forEach(function(value,index){const h=value/max*plotH,x=left+index*step+(step-barW)/2,y=bottom-h;ctx.fillStyle=accent;roundRect(ctx,x,y,barW,h,10);ctx.fill();});
    }
    ctx.fillStyle='#71847C';ctx.font='20px "Segoe UI","Microsoft YaHei",sans-serif';
    labels.forEach(function(label,index){const step=plotW/Math.max(1,labels.length),x=left+index*step+step/2;ctx.textAlign='center';ctx.fillText(label,x,bottom+34,step);});ctx.textAlign='left';
  }
  function drawWaveform(ctx,node,accent) {
    const content=node.content||{},samples=Array.isArray(content.samples)?content.samples:[];
    ctx.fillStyle='#193B36';ctx.font='800 38px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'音频波形'),48,68,850);
    ctx.strokeStyle='#E5EEEA';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(48,240);ctx.lineTo(912,240);ctx.stroke();
    ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.beginPath();
    const count=Math.max(64,samples.length||128);
    for(let i=0;i<count;i++){const value=samples.length?samples[i]:Math.sin(i*.31)*.52+Math.sin(i*.073)*.25;const x=48+i/(count-1)*864,y=240-Math.max(-1,Math.min(1,Number(value)||0))*132;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.stroke();ctx.fillStyle='#71847C';ctx.font='22px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(content.caption||'AMPLITUDE  /  TIME'),48,355,820);
  }
  function drawMedia(ctx,node,accent) {
    const content=node.content||{};
    ctx.fillStyle='#193B36';ctx.font='800 36px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'媒体资料'),48,60,850);
    ctx.fillStyle='#EAF2EE';roundRect(ctx,40,88,880,250,18);ctx.fill();
    ctx.fillStyle=accent;ctx.beginPath();ctx.arc(480,213,42,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.moveTo(470,190);ctx.lineTo(470,236);ctx.lineTo(506,213);ctx.closePath();ctx.fill();
    ctx.fillStyle='#60746D';ctx.font='23px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx,content.caption||content.text||content.description||node.description||'媒体内容 / 视觉资料',48,380,850,32,2);
  }
  function drawTimeline(ctx,node,accent) {
    const content=node.content||{};
    ctx.fillStyle='#193B36';ctx.font='800 36px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'时间节点'),48,78,850);
    ctx.strokeStyle=accent;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(80,225);ctx.lineTo(880,225);ctx.stroke();
    ctx.fillStyle=accent;ctx.beginPath();ctx.arc(480,225,24,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#60746D';ctx.font='700 24px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(content.date||content.time||'EVENT'),48,300,840);
    ctx.fillStyle='#304B45';ctx.font='26px "Segoe UI","Microsoft YaHei",sans-serif';wrapText(ctx,content.description||content.text||node.description||'',48,350,840,34,2);
  }
  function drawProgress(ctx,node,accent) {
    const content=node.content||{},value=Math.max(0,Math.min(100,Number(content.value)||0));
    ctx.fillStyle='#193B36';ctx.font='800 38px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'进度'),48,92,850);
    ctx.fillStyle=accent;ctx.font='800 64px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(value+'%',48,210,360);
    ctx.fillStyle='#E7EFEB';roundRect(ctx,48,270,860,34,17);ctx.fill();
    ctx.fillStyle=accent;roundRect(ctx,48,270,860*value/100,34,17);ctx.fill();
    ctx.fillStyle='#71847C';ctx.font='23px "Segoe UI","Microsoft YaHei",sans-serif';wrapText(ctx,content.description||'',48,365,850,32,2);
  }
  function makeComponentTexture(THREE, renderer, node, width, depth) {
    const canvas = document.createElement('canvas');
    canvas.width = 960; canvas.height = 440;
    const ctx = canvas.getContext('2d');
    const style = node.style || {}, content = node.content || {}, kind = node.kind;
    const accent = style.accent || '#218F80';
    drawPanelFrame(ctx,canvas,style,kind);
    ctx.textAlign='left';ctx.textBaseline='middle';
    if(kind==='metric-card') drawMetric(ctx,node,accent);
    else if(kind==='comparison-card') drawComparison(ctx,node,accent);
    else if(kind==='code-window'||kind==='prompt-card') drawCode(ctx,node);
    else if(kind==='table'||kind==='matrix') drawTable(ctx,node);
    else if(kind==='chart') drawChart(ctx,node,accent);
    else if(kind==='waveform') drawWaveform(ctx,node,accent);
    else if(kind==='image'||kind==='video-frame'||kind==='media-card'||kind==='document-card') drawMedia(ctx,node,accent);
    else if(kind==='timeline-node') drawTimeline(ctx,node,accent);
    else if(kind==='progress') drawProgress(ctx,node,accent);
    else if(kind==='badge') {
      ctx.fillStyle=accent;roundRect(ctx,42,150,876,140,26);ctx.fill();
      ctx.fillStyle='#FFFFFF';ctx.font='800 48px "Segoe UI","Microsoft YaHei",sans-serif';ctx.textAlign='center';
      ctx.fillText(String(content.text||node.title||'标签'),480,220,820);ctx.textAlign='left';
    } else if(kind==='step-card') {
      ctx.fillStyle=accent;ctx.beginPath();ctx.arc(96,110,42,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#FFFFFF';ctx.font='800 30px "Segoe UI","Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.fillText(String(content.number||'01'),96,110);ctx.textAlign='left';
      ctx.fillStyle='#193B36';ctx.font='800 40px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'步骤'),164,116,700);
      ctx.fillStyle='#536A63';ctx.font='27px "Segoe UI","Microsoft YaHei",sans-serif';wrapText(ctx,content.text||node.description||'',58,240,830,38,3);
      if(content.status){ctx.fillStyle=accent;ctx.font='700 22px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(content.status),58,380,820);}
    } else if(kind==='callout') {
      ctx.fillStyle=accent;ctx.fillRect(14,14,12,412);
      ctx.fillStyle='#193B36';ctx.font='800 38px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||'重点提示'),54,104,840);
      ctx.fillStyle='#405C54';ctx.font='30px "Segoe UI","Microsoft YaHei",sans-serif';wrapText(ctx,content.text||content.description||node.description||'',54,205,840,42,4);
    } else if(kind==='heading') {
      ctx.fillStyle='#748780';ctx.font='700 24px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(content.eyebrow||'SECTION'),52,100,820);
      ctx.fillStyle=style.textColor||'#193B36';ctx.font='800 62px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(node.title||content.text||'标题'),52,235,840);
    } else {
      ctx.fillStyle='#748780';ctx.font='700 25px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(kind||'component').toUpperCase().replace(/-/g,' '),58,64,820);
      ctx.fillStyle=style.textColor||'#193B36';ctx.font='800 43px "Segoe UI","Microsoft YaHei",sans-serif';
      ctx.fillText(String(node.title||content.title||kind||'内容组件'),58,132,820);
      const main=content.value!==undefined?String(content.value)+(content.unit?' '+content.unit:''):(content.text||content.caption||content.description||node.description||'');
      ctx.fillStyle='#304B45';ctx.font='750 32px "Segoe UI","Microsoft YaHei",sans-serif';wrapText(ctx,main,58,226,820,48,2);
      if(content.description||node.description){ctx.fillStyle='#71847C';ctx.font='25px "Segoe UI","Microsoft YaHei",sans-serif';wrapText(ctx,content.description||node.description,58,340,820,36,2);}
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    if (renderer && renderer.capabilities) texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const imageUrl=content.src||content.imageUrl||content.thumbnail;
    if((kind==='image'||kind==='media-card'||kind==='video-frame')&&imageUrl&&global.Image){
      const image=new global.Image();image.crossOrigin='anonymous';
      image.onload=function(){
        try{
          const box={x:52,y:98,w:856,h:238},scale=Math.max(box.w/image.width,box.h/image.height);
          const w=image.width*scale,h=image.height*scale;
          ctx.save();ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();
          ctx.drawImage(image,box.x+(box.w-w)/2,box.y+(box.h-h)/2,w,h);ctx.restore();
          ctx.fillStyle='rgba(20,35,32,.72)';ctx.fillRect(box.x,box.y+box.h-48,box.w,48);
          ctx.fillStyle='#FFFFFF';ctx.font='700 21px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillText(String(content.alt||content.caption||node.title||'MEDIA'),box.x+14,box.y+box.h-23,box.w-28);
          texture.needsUpdate=true;
        }catch(error){ /* keep the local media placeholder when the source cannot be drawn */ }
      };
      image.onerror=function(){ /* keep the local media placeholder when the source is unavailable */ };
      image.src=imageUrl;
    }
    return texture;
  }

  function setGroupOpacity(group, opacity) {
    group.traverse(function (object) {
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(function (material) { material.transparent = true; material.opacity = opacity; });
    });
  }
  function getNodePosition(node, calculated, surfaceY) {
    const position = node.layout && node.layout.position;
    if (!position) return [calculated.x, surfaceY, calculated.z];
    if (position.length === 2) return [position[0], surfaceY, position[1]];
    return [position[0], position[1], position[2]];
  }

  function createLayoutEngine() {
    function calculate(children, panelSize, layout) {
      const mode = layout && layout.mode || 'grid';
      const width = panelSize.width || 12, depth = panelSize.depth || 6;
      const padding = Number.isFinite(layout && layout.padding) ? layout.padding : 0.42;
      const gap = Number.isFinite(layout && layout.gap) ? layout.gap : 0.24;
      const visible = (children || []).filter(function (node) { return node.kind !== 'connector' && node.kind !== 'arrow' && node.kind !== 'panel-ref'; });
      const columns = Math.max(1, layout && layout.columns || (mode === 'split' ? 2 : mode === 'stack' ? 1 : Math.min(3, visible.length || 1)));
      const rows = Math.max(1, Math.ceil(visible.length / columns));
      const cellWidth = (width - padding * 2 - gap * (columns - 1)) / columns;
      const cellDepth = (depth - padding * 2 - gap * (rows - 1)) / rows;
      const itemWidth = layout && layout.itemWidth || cellWidth;
      const itemDepth = layout && layout.itemDepth || Math.min(1.5, cellDepth);
      const positions = new Map();
      visible.forEach(function (node, index) {
        const order = Number.isFinite(node.layout && node.layout.order) ? node.layout.order : index;
        const row = Math.floor(order / columns), column = order % columns;
        let x = -width / 2 + padding + column * (cellWidth + gap) + cellWidth / 2;
        let z = depth / 2 - padding - row * (cellDepth + gap) - cellDepth / 2;
        if (mode === 'stack' && layout.direction === 'horizontal') { x = -width / 2 + padding + index * (itemWidth + gap) + itemWidth / 2; z = 0; }
        if (mode === 'timeline') { x = -width / 2 + padding + index * (itemWidth + gap) + itemWidth / 2; z = 0; }
        if (mode === 'flow') { x = -width / 2 + padding + column * (cellWidth + gap) + cellWidth / 2; z = depth / 2 - padding - row * (itemDepth + gap) - itemDepth / 2; }
        const span = Math.max(1, Math.min(columns, node.layout && node.layout.span || 1));
        positions.set(node.id, {
          x, z, width: node.layout && node.layout.width || (span === 1 ? itemWidth : cellWidth * span + gap * (span - 1)),
          depth: node.layout && node.layout.depth || itemDepth
        });
      });
      return positions;
    }
    return { calculate };
  }

  function createMotionController(THREE) {
    const clips = [];
    const reducedMotion = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    let paused = false, pauseAt = 0;
    function finish(entry) {
      entry.object.position.copy(entry.toPosition);
      entry.object.scale.copy(entry.toScale);
      if (entry.preset === 'fade-in') setGroupOpacity(entry.object, 1);
      if (entry.preset === 'draw-line' && entry.line) entry.line.geometry.setDrawRange(0, entry.line.geometry.attributes.position.count);
      if (entry.preset === 'particle-flow' && entry.particle) entry.particle.visible = false;
      entry.active = false;
    }
    function initialState(entry) {
      const object = entry.object, base = entry.toPosition;
      if (entry.preset === 'rise' || entry.preset === 'stagger' || entry.preset === 'stack-reveal' || entry.preset === 'slide') {
        object.position.copy(base); object.position.y -= entry.preset === 'slide' ? 0.28 : 0.48;
      } else if (entry.preset === 'scale-in' || entry.preset === 'fan-out') {
        object.position.copy(base); object.scale.setScalar(0.84);
      } else if (entry.preset === 'fade-in') {
        object.position.copy(base); setGroupOpacity(object, 0);
      } else if (entry.preset === 'draw-line' && entry.line) {
        entry.line.geometry.setDrawRange(0, 0);
      } else if (entry.preset === 'particle-flow' && entry.particle) {
        entry.particle.visible = false;
      }
    }
    function register(object, clip, panel, order, line, particle) {
      const preset = clip.preset;
      if (!MOTION_PRESETS.has(preset)) return;
      const entry = {
        object, clip, panel, order, preset, line, particle,
        trigger: clip.trigger || 'auto',
        duration: Math.max(1, clip.duration || 650),
        delay: Math.max(0, clip.delay || 0),
        toPosition: object.position.clone(),
        toScale: object.scale.clone(),
        start: 0, active: false
      };
      clips.push(entry);
      initialState(entry);
    }
    function ease(value, name) {
      if (name === 'linear') return value;
      if (name === 'ease-in') return value * value;
      if (name === 'ease-out') return 1 - Math.pow(1 - value, 3);
      if (name === 'back-out') { const c = 1.70158; return 1 + (c + 1) * Math.pow(value - 1, 3) + c * Math.pow(value - 1, 2); }
      return value * value * (3 - 2 * value);
    }
    function play(trigger, context) {
      const now = performance.now();
      const ctx = context || {};
      let started = 0;
      clips.forEach(function (entry) {
        if (entry.trigger !== trigger && !(trigger === 'chapter-enter' && entry.trigger === 'auto')) return;
        if (ctx.chapter !== undefined && entry.panel.chapter !== undefined && entry.panel.chapter !== ctx.chapter) return;
        if (reducedMotion.matches) {
          finish(entry);
        } else {
          entry.active = true;
          entry.start = now + entry.delay + (entry.preset === 'stagger' || entry.preset === 'stack-reveal' ? entry.order * 130 : 0);
          initialState(entry);
        }
        started += 1;
      });
      paused = false;
      return started;
    }
    function update(now) {
      if (paused) return;
      clips.forEach(function (entry) {
        if (!entry.active || now < entry.start) return;
        const raw = Math.min(1, Math.max(0, (now - entry.start) / entry.duration));
        const t = ease(raw, entry.clip.easing);
        const object = entry.object;
        if (entry.preset === 'rise' || entry.preset === 'stagger' || entry.preset === 'stack-reveal' || entry.preset === 'slide') {
          const from = entry.toPosition.clone(); from.y -= entry.preset === 'slide' ? 0.28 : 0.48;
          object.position.lerpVectors(from, entry.toPosition, t);
        } else if (entry.preset === 'scale-in' || entry.preset === 'fan-out') {
          const from = entry.toScale.clone().multiplyScalar(0.84);
          object.scale.lerpVectors(from, entry.toScale, t);
        } else if (entry.preset === 'fade-in') {
          setGroupOpacity(object, t);
        } else if (entry.preset === 'draw-line' && entry.line) {
          const count = entry.line.geometry.attributes.position.count;
          entry.line.geometry.setDrawRange(0, Math.max(2, Math.ceil(count * t)));
        } else if (entry.preset === 'particle-flow' && entry.particle && entry.line) {
          const points = entry.line.geometry.attributes.position;
          const count = points.count;
          const segment = Math.min(count - 2, Math.floor(t * (count - 1)));
          const local = t * (count - 1) - segment;
          const a = new THREE.Vector3().fromBufferAttribute(points, segment);
          const b = new THREE.Vector3().fromBufferAttribute(points, segment + 1);
          entry.particle.position.lerpVectors(a, b, local);
          entry.particle.visible = true;
        }
        if (raw >= 1) entry.active = false;
      });
    }
    function pause() { if (!paused) { paused = true; pauseAt = performance.now(); } }
    function resume() {
      if (!paused) return;
      const delta = performance.now() - pauseAt;
      clips.forEach(function (entry) { if (entry.active) entry.start += delta; });
      paused = false;
    }
    function reset() {
      clips.forEach(function (entry) { entry.active = false; initialState(entry); });
    }
    return { register, play, update, pause, resume, reset, getClipCount: function () { return clips.length; } };
  }


  function createComponentRegistry() {
    const registry = new Map();
    function register(kind, renderer) { registry.set(kind, renderer); }
    function get(kind) { return registry.get(kind); }
    const cardKinds = [
      'heading','text','callout','annotation','badge','legend','image','video-frame',
      'media-card','document-card','code-window','prompt-card','table','matrix',
      'metric-card','chart','progress','waveform','timeline-node','step-card',
      'input-output','status-node','geometry','device','character','document-stack',
      'assembly-part','comparison-card'
    ];
    cardKinds.forEach(function (kind) {
      register(kind, function (context) { return renderCardComponent(context); });
    });
    return { register, get, kinds: function () { return Array.from(registry.keys()); } };
  }

  function renderCardComponent(context) {
    const THREE = context.THREE, node = context.node, size = context.size;
    const group = new THREE.Group();
    const accent = (node.style && node.style.accent) || '#218F80';
    const surface = new THREE.Mesh(
      new THREE.BoxGeometry(size.width, 0.105, size.depth),
      new THREE.MeshStandardMaterial({ color: (node.style && node.style.background) || 0xffffff, roughness: 0.72, metalness: 0.02 })
    );
    surface.castShadow = true; surface.receiveShadow = true; group.add(surface);
    const texture = makeComponentTexture(THREE, context.renderer, node, size.width, size.depth);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.2, size.width - 0.1), Math.max(0.2, size.depth - 0.1)),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true, depthWrite: false })
    );
    face.rotation.x = -Math.PI / 2; face.position.y = 0.054; group.add(face);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(size.width, 0.105, size.depth)),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.55 })
    );
    group.add(edges);
    return group;
  }

  function renderConnector(context) {
    const THREE = context.THREE, node = context.node;
    const points = node.content && node.content.points;
    if (!Array.isArray(points) || points.length < 2 || !points.every(function (p) { return isFiniteVector(p, 3); })) {
      context.warnings.push('Connector needs content.points with at least two vec3 values: ' + node.id);
      return null;
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    geometry.setDrawRange(0, geometry.attributes.position.count);
    const color = (node.style && node.style.color) || 0x218f80;
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    line.userData.panelObjectId = node.id;
    return line;
  }

  function mount(options) {
    const THREE = options.THREE, scene = options.scene, renderer = options.renderer;
    const config = options.config || {};
    const panelList = (config.panelObjects || []).map(resolvePanelPreset);
    const sceneObjects = options.sceneObjects || {};
    const registerSceneObject = options.registerSceneObject || function () {};
    const validation = validateConfig(config);
    const warnings = validation.warnings.slice();
    const errors = validation.errors.slice();
    const metadata = new Map(), roots = [], components = [];
    const layoutEngine = createLayoutEngine();
    const motion = createMotionController(THREE);
    const componentRegistry = createComponentRegistry();
    const baseY = 0.285;

    function makePanelRoot(panel) {
      const anchor = panel.sceneId && sceneObjects[panel.sceneId];
      const root = new THREE.Group();
      root.name = 'PanelObject:' + panel.id;
      const transform = panel.transform || {};
      const position = transform.position || [0, 0, 0];
      root.position.set(position[0], position[1], position[2]);
      if (transform.rotation) root.rotation.set(transform.rotation[0], transform.rotation[1], transform.rotation[2]);
      if (transform.scale) root.scale.set(transform.scale[0], transform.scale[1], transform.scale[2]);
      if (anchor && anchor.group) anchor.group.add(root);
      else {
        const world = new THREE.Vector3(position[0], position[1], position[2]);
        root.position.set(0, 0, 0);
        root.position.copy(world);
        scene.add(root);
        const size = panel.size || { width: 8, height: 0.16, depth: 5 };
        if (panel.type !== 'group') {
          const geometry = panel.type === 'vertical' ?
            new THREE.BoxGeometry(size.width, size.height || 4, size.depth || 0.16) :
            new THREE.BoxGeometry(size.width, size.height || 0.16, size.depth);
          const material = new THREE.MeshStandardMaterial({
            color: (panel.style && panel.style.background) || 0xf4f7f5,
            roughness: panel.style && panel.style.surface === 'metal' ? 0.35 : 0.78,
            transparent: Number.isFinite(panel.style && panel.style.opacity),
            opacity: Number.isFinite(panel.style && panel.style.opacity) ? panel.style.opacity : 1
          });
          const base = new THREE.Mesh(geometry, material); base.castShadow = true; base.receiveShadow = true; root.add(base);
        }
      }
      return { root, anchor };
    }

    function renderNodes(panel, parent, nodes, layout, panelSize, depth) {
      const positions = layoutEngine.calculate(nodes, panelSize, layout || {});
      const visualNodes = (nodes || []).filter(function (node) { return node.kind !== 'connector' && node.kind !== 'arrow' && node.kind !== 'panel-ref'; });
      let order = 0;
      (nodes || []).forEach(function (node) {
        if (node.kind === 'panel-ref') {
          warnings.push('Panel reference is validated but deferred to the next nested-panel pass: ' + node.id);
          return;
        }
        if (node.kind === 'connector' || node.kind === 'arrow' || node.kind === 'data-stream' || node.kind === 'particle-flow' || node.kind === 'cross-reference') {
          const line = renderConnector({ THREE, node, warnings });
          if (!line) return;
          parent.add(line);
          const clips = [].concat(node.motion && node.motion.enter || []);
          clips.forEach(function (clip) {
            const particle = clip.preset === 'particle-flow' ? new THREE.Mesh(
              new THREE.SphereGeometry(0.075, 12, 10),
              new THREE.MeshStandardMaterial({ color: (node.style && node.style.color) || 0x218f80, emissive: (node.style && node.style.color) || 0x218f80, emissiveIntensity: 0.25 })
            ) : null;
            if (particle) { parent.add(particle); particle.visible = false; }
            motion.register(parent, clip, panel, order, line, particle);
          });
          return;
        }
        const position = positions.get(node.id) || { x: 0, z: 0, width: 2.5, depth: 1.2 };
        const width = node.layout && node.layout.width || position.width;
        const depthSize = node.layout && node.layout.depth || position.depth;
        const group = node.kind === 'group' ? new THREE.Group() : (componentRegistry.get(node.kind) || renderCardComponent)({
          THREE, renderer, node, size: { width, depth: depthSize }, warnings
        });
        const pos = getNodePosition(node, position, baseY + depth * 0.015);
        group.position.set(pos[0], pos[1], pos[2]);
        group.name = 'PanelComponent:' + node.id;
        group.userData.panelObjectId = node.id;
        parent.add(group);
        const title = node.title || (node.content && node.content.title) || node.kind;
        const description = node.description || (node.content && node.content.description) || (node.content && node.content.text) || '';
        const info = { id: node.id, title, description, kind: node.kind, panelId: panel.id, panelTitle: panel.title, chapter: panel.chapter };
        metadata.set(node.id, info);
        if (node.kind !== 'group') {
          if (sceneObjects[node.id]) {
            errors.push('Component ID collides with an existing scene object: ' + node.id);
            return;
          }
          group.userData.pick = { type: 'panel-component', id: node.id, title, desc: description };
          group.traverse(function (object) { if (object.isMesh) object.userData.pick = group.userData.pick; });
          group.updateMatrixWorld(true);
          const center = new THREE.Vector3(); group.getWorldPosition(center);
          registerSceneObject(node.id, { group, center, type: 'ground', panelObject: true });
          components.push(group);
        }
        const clips = [].concat(node.motion && node.motion.enter || [], panel.motion && panel.motion.enter && (!node.motion || !node.motion.enter) ? panel.motion.enter : []);
        clips.forEach(function (clip) { motion.register(group, clip, panel, order, null, null); });
        if (node.kind === 'group') {
          const nestedSize = {
            width: node.layout && node.layout.width || width,
            depth: node.layout && node.layout.depth || depthSize
          };
          renderNodes(panel, group, node.children || [], node.layout || { mode: 'stack', columns: 1 }, nestedSize, depth + 1);
        }
        order += 1;
      });
    }

    panelList.forEach(function (panel) {
      const anchor = panel.sceneId && sceneObjects[panel.sceneId];
      if (panel.sceneId && !anchor) { errors.push('Panel anchor sceneId does not exist: ' + panel.id + ' -> ' + panel.sceneId); return; }
      const created = makePanelRoot(panel);
      roots.push(created.root);
      const size = panel.size || { width: 12, height: 0.16, depth: 6 };
      renderNodes(panel, created.root, panel.children || [], panel.layout || { mode: 'grid', columns: 3 }, size, 0);
    });

    if (errors.length) warnings.push.apply(warnings, errors);
    function getObject(id) { return metadata.get(id) || null; }
    function countComponents(nodes) {
      return (nodes || []).reduce(function (total, node) {
        return total + (node.kind === 'group' ? countComponents(node.children) : 1);
      }, 0);
    }
    function getPanels() {
      return panelList.map(function (panel) {
        return { id: panel.id, title: panel.title, preset: panel.preset, type: panel.type, chapter: panel.chapter,
          componentCount: countComponents(panel.children), sceneId: panel.sceneId || null };
      });
    }
    function getDiagnostics() {
      return { valid: errors.length === 0, errors: errors.slice(), warnings: warnings.slice(),
        panelCount: roots.length, componentCount: components.length, motionClipCount: motion.getClipCount() };
    }
    function destroy() {
      roots.forEach(function (root) {
        if (root.parent) root.parent.remove(root);
        root.traverse(function (object) {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach(function (material) { if (material.map) material.map.dispose(); material.dispose(); });
          }
        });
      });
    }
    return {
      getObject, getPanels, getDiagnostics, play: motion.play, update: motion.update,
      pause: motion.pause, resume: motion.resume, reset: motion.reset, destroy,
      getComponentKinds: componentRegistry.kinds, registerComponent: componentRegistry.register,
      getPanelPresets: function () { return Object.keys(PANEL_PRESET_DEFINITIONS).map(function (key) { return Object.assign({ id:key, implemented:IMPLEMENTED_PANEL_PRESETS.has(key) }, PANEL_TEMPLATE_DEFINITIONS[key]); }); }
    };
  }

  global.SpatialPanelEngine = {
    version: '8.5.1',
    validateConfig,
    mount,
    createLayoutEngine,
    createComponentRegistry,
    createPanelFromPreset,
    resolvePanelPreset,
    getPanelPresetDefinitions: function () { return clonePlain(PANEL_TEMPLATE_DEFINITIONS); }
  };
})(window);
, description:'示意指标' }
      ];
      metrics.slice(0,3).forEach(function (item,index) {
        children.push(makeNode('metric-'+(index+1),'metric-card',item.label || ('指标 '+(index+1)),{
          value:item.value === undefined ? '--' : item.value,unit:item.unit || '',description:item.description || '',trend:item.trend || ''
        },[-4+index*4,1.45],{width:3.55,depth:1.55},'rise',index*110));
      });
      const chartData = opts.chartData || [42,58,51,76,68,92];
      children.push(makeNode('chart','chart',opts.chartTitle || '趋势图',{chartType:opts.chartType || 'bar',data:chartData,labels:opts.chartLabels || [],caption:opts.chartCaption || '示意数据'},[0,-1.55],{width:8.2,depth:2.1},'fade-in',380));
      children.push(makeNode('progress','progress','完成进度',{value:Number.isFinite(opts.progress) ? opts.progress : 76,unit:'%',description:'阶段完成情况'},[-4.45,-1.55],{width:3.3,depth:1.05},'rise',500));
      children.push(makeNode('insight','callout','数据解读',{text:opts.insight || '结合关键指标与趋势，说明当前结果。'},[4.45,-1.55],{width:3.3,depth:1.05},'fade-in',560));
    } else if (!suppliedChildren && preset === 'media-gallery') {
      const items = opts.items || [
        { title:'案例资料 A', description:'图片、视频帧或外部案例', kind:'image' },
        { title:'案例资料 B', description:'并列媒体对象', kind:'video-frame' },
        { title:'项目文档', description:'文档与技术资料', kind:'document-card' },
        { title:'补充素材', description:'更多图像或案例', kind:'media-card' }
      ];
      items.slice(0,6).forEach(function (item,index) {
        const col=index%2,row=Math.floor(index/2);
        children.push(makeNode('media-'+(item.id || index+1),item.kind || 'media-card',item.title || ('媒体 '+(index+1)),{
          src:item.src || item.imageUrl || '',alt:item.alt || item.title || '',caption:item.caption || '',
          text:item.description || item.text || '',mediaType:item.mediaType || '',duration:item.duration || ''
        },[col===0?-2.85:2.85,row===0?1.45:-1.35],{width:5.0,depth:2.15},'scale-in',index*130));
      });
    }
    return {
      id, type:opts.type || 'ground', preset, title:opts.title || definition.label,
      description:opts.description || definition.description,
      sceneId:opts.sceneId || undefined, chapter:Number.isInteger(opts.chapter)?opts.chapter:undefined,
      transform:Object.assign({position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]},clonePlain(opts.transform || {})),
      size:Object.assign({},definition.size,opts.size || {}),
      layout:Object.assign({},definition.layout,opts.layout || {}),
      style:Object.assign({},definition.style,opts.style || {}),
      interaction:Object.assign({selectable:true,focusable:true},opts.interaction || {}),
      motion:clonePlain(opts.motion || {enter:[{preset:'rise',trigger:'chapter-enter',duration:650,delay:0,easing:'ease-out'}]}),
      children
    };
  }

  function isFiniteVector(value, length) {
    return Array.isArray(value) && value.length === length && value.every(Number.isFinite);
  }
  function collectNodes(nodes, output) {
    (nodes || []).forEach(function (node) {
      if (!node || typeof node !== 'object') return;
      output.push(node);
      if (node.kind === 'group') collectNodes(node.children, output);
    });
  }
  function validateConfig(config) {
    const errors = [];
    const warnings = [];
    if (!config || !Array.isArray(config.panelObjects)) return { valid: true, errors, warnings };
    const ids = new Set();
    const panels = new Map();
    const allNodes = [];
    config.panelObjects.forEach(function (panel) {
      if (!panel || typeof panel !== 'object') { errors.push('panelObjects contains an invalid item'); return; }
      if (!panel.id || ids.has(panel.id)) errors.push('Panel ID missing or duplicated: ' + (panel.id || '(empty)'));
      else ids.add(panel.id);
      panels.set(panel.id, panel);
      if (!PANEL_TYPES.has(panel.type)) errors.push('Unsupported panel type: ' + panel.id + ' / ' + panel.type);
      if (!panel.title) errors.push('Panel title missing: ' + panel.id);
      if (panel.preset && !PANEL_PRESETS.has(panel.preset)) errors.push('Unsupported panel preset: ' + panel.id + ' / ' + panel.preset);
      if (panel.transform) {
        ['position','rotation','scale'].forEach(function (key) {
          if (panel.transform[key] && !isFiniteVector(panel.transform[key], 3)) errors.push('Panel transform.' + key + ' must be a finite vec3: ' + panel.id);
        });
      }
      if (panel.size && (!Number.isFinite(panel.size.width) || !Number.isFinite(panel.size.depth) || panel.size.width <= 0 || panel.size.depth <= 0 || (panel.size.height !== undefined && (!Number.isFinite(panel.size.height) || panel.size.height <= 0)))) {
        errors.push('Panel size dimensions must be positive: ' + panel.id);
      }
      if (panel.layout && panel.layout.mode && !LAYOUT_MODES.has(panel.layout.mode)) errors.push('Unsupported layout mode: ' + panel.id);
      [].concat(panel.motion && panel.motion.enter || [], panel.motion && panel.motion.emphasis || [], panel.motion && panel.motion.exit || []).forEach(function (clip) {
        if (!MOTION_PRESETS.has(clip.preset)) errors.push('Unknown panel motion preset: ' + clip.preset + ' (' + panel.id + ')');
        else if (!IMPLEMENTED_MOTION_PRESETS.has(clip.preset)) warnings.push('Panel motion preset is not implemented in this runtime pass: ' + clip.preset + ' (' + panel.id + ')');
      });
      if (!Array.isArray(panel.children)) errors.push('Panel children must be an array: ' + panel.id);
      collectNodes(panel.children, allNodes);
    });
    allNodes.forEach(function (node) {
      if (!node.id || ids.has(node.id)) errors.push('Component ID missing or duplicated: ' + (node.id || '(empty)'));
      else ids.add(node.id);
      if (node.kind === 'group') {
        if (!Array.isArray(node.children)) errors.push('Group children must be an array: ' + node.id);
      } else if (node.kind === 'panel-ref') {
        if (!node.panelId) errors.push('panel-ref.panelId missing: ' + node.id);
      } else if (!COMPONENT_KINDS.has(node.kind)) {
        errors.push('Unsupported component kind: ' + node.id + ' / ' + node.kind);
      }
      if (node.layout && node.layout.position && (!Array.isArray(node.layout.position) || ![2,3].includes(node.layout.position.length) || !node.layout.position.every(Number.isFinite))) {
        errors.push('Component layout.position must be [x,z] or [x,y,z] with finite numbers: ' + node.id);
      }
      if (node.layout && ((node.layout.width !== undefined && (!Number.isFinite(node.layout.width) || node.layout.width <= 0)) || (node.layout.depth !== undefined && (!Number.isFinite(node.layout.depth) || node.layout.depth <= 0)))) {
        errors.push('Component layout width/depth must be positive: ' + node.id);
      }
      const clips = [].concat(node.motion && node.motion.enter || [], node.motion && node.motion.emphasis || [], node.motion && node.motion.exit || []);
      clips.forEach(function (clip) {
        if (!MOTION_PRESETS.has(clip.preset)) errors.push('Unknown motion preset: ' + clip.preset + ' (' + node.id + ')');
        else if (!IMPLEMENTED_MOTION_PRESETS.has(clip.preset)) warnings.push('Motion preset is allowed by schema but not implemented in this runtime pass: ' + clip.preset + ' (' + node.id + ')');
      });
    });
    (config.contentObjects || []).forEach(function (contentObject) {
      (contentObject.panelIds || []).forEach(function (panelId) {
        if (!panels.has(panelId)) errors.push('contentObject ' + contentObject.id + ' references missing panel: ' + panelId);
      });
    });
    allNodes.forEach(function (node) {
      if (node.kind === 'panel-ref' && !panels.has(node.panelId)) errors.push('panel-ref ' + node.id + ' references missing panel: ' + node.panelId);
    });
    return { valid: errors.length === 0, errors, warnings };
  }

  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, r);
    else {
      ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y); ctx.quadraticCurveTo(x + width, y, x + width, y + r);
      ctx.lineTo(x + width, y + height - r); ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      ctx.lineTo(x + r, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    }
    ctx.closePath();
  }
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const source = String(text || '');
    const tokens = /[\\u4e00-\\u9fff]/.test(source) ? Array.from(source) : source.split(/\\s+/);
    let line = '', lines = [];
    tokens.forEach(function (token) {
      const next = line ? (/[\\u4e00-\\u9fff]/.test(source) ? line + token : line + ' ' + token) : token;
      if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = token; }
      else line = next;
    });
    if (line) lines.push(line);
    lines.slice(0, maxLines || 3).forEach(function (value, index) { ctx.fillText(value, x, y + index * lineHeight, maxWidth); });
  }
  function makeComponentTexture(THREE, renderer, node, width, depth) {
    const canvas = document.createElement('canvas');
    canvas.width = 960; canvas.height = 440;
    const ctx = canvas.getContext('2d');
    const style = node.style || {};
    const content = node.content || {};
    const accent = style.accent || '#218F80';
    const background = style.background || (node.kind === 'callout' ? '#EEF7F2' : '#FFFFFF');
    ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, 18, canvas.height);
    ctx.strokeStyle = style.border || '#D7E4DE'; ctx.lineWidth = 3;
    roundRect(ctx, 12, 12, canvas.width - 24, canvas.height - 24, 22); ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#748780'; ctx.font = '700 25px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.kind || 'component').toUpperCase().replace(/-/g, ' '), 58, 64, 820);
    ctx.fillStyle = style.textColor || '#193B36';
    ctx.font = '800 43px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(String(node.title || content.title || node.kind || '内容组件'), 58, 132, 820);
    const main = content.value !== undefined ? String(content.value) + (content.unit ? ' ' + content.unit : '') :
      (content.text || content.caption || content.description || node.description || '');
    const mainSize = node.kind === 'metric-card' ? 53 : 32;
    ctx.fillStyle = node.kind === 'metric-card' ? accent : '#304B45';
    ctx.font = '750 ' + mainSize + 'px "Segoe UI","Microsoft YaHei",sans-serif';
    wrapText(ctx, main, 58, 226, 820, 48, 2);
    const description = content.description || node.description || '';
    if (description && description !== main) {
      ctx.fillStyle = '#71847C'; ctx.font = '25px "Segoe UI","Microsoft YaHei",sans-serif';
      wrapText(ctx, description, 58, 340, 820, 36, 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    if (renderer && renderer.capabilities) texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return texture;
  }
  function setGroupOpacity(group, opacity) {
    group.traverse(function (object) {
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(function (material) { material.transparent = true; material.opacity = opacity; });
    });
  }
  function getNodePosition(node, calculated, surfaceY) {
    const position = node.layout && node.layout.position;
    if (!position) return [calculated.x, surfaceY, calculated.z];
    if (position.length === 2) return [position[0], surfaceY, position[1]];
    return [position[0], position[1], position[2]];
  }

  function createLayoutEngine() {
    function calculate(children, panelSize, layout) {
      const mode = layout && layout.mode || 'grid';
      const width = panelSize.width || 12, depth = panelSize.depth || 6;
      const padding = Number.isFinite(layout && layout.padding) ? layout.padding : 0.42;
      const gap = Number.isFinite(layout && layout.gap) ? layout.gap : 0.24;
      const visible = (children || []).filter(function (node) { return node.kind !== 'connector' && node.kind !== 'arrow' && node.kind !== 'panel-ref'; });
      const columns = Math.max(1, layout && layout.columns || (mode === 'split' ? 2 : mode === 'stack' ? 1 : Math.min(3, visible.length || 1)));
      const rows = Math.max(1, Math.ceil(visible.length / columns));
      const cellWidth = (width - padding * 2 - gap * (columns - 1)) / columns;
      const cellDepth = (depth - padding * 2 - gap * (rows - 1)) / rows;
      const itemWidth = layout && layout.itemWidth || cellWidth;
      const itemDepth = layout && layout.itemDepth || Math.min(1.5, cellDepth);
      const positions = new Map();
      visible.forEach(function (node, index) {
        const order = Number.isFinite(node.layout && node.layout.order) ? node.layout.order : index;
        const row = Math.floor(order / columns), column = order % columns;
        let x = -width / 2 + padding + column * (cellWidth + gap) + cellWidth / 2;
        let z = depth / 2 - padding - row * (cellDepth + gap) - cellDepth / 2;
        if (mode === 'stack' && layout.direction === 'horizontal') { x = -width / 2 + padding + index * (itemWidth + gap) + itemWidth / 2; z = 0; }
        if (mode === 'timeline') { x = -width / 2 + padding + index * (itemWidth + gap) + itemWidth / 2; z = 0; }
        if (mode === 'flow') { x = -width / 2 + padding + column * (cellWidth + gap) + cellWidth / 2; z = depth / 2 - padding - row * (itemDepth + gap) - itemDepth / 2; }
        const span = Math.max(1, Math.min(columns, node.layout && node.layout.span || 1));
        positions.set(node.id, {
          x, z, width: node.layout && node.layout.width || (span === 1 ? itemWidth : cellWidth * span + gap * (span - 1)),
          depth: node.layout && node.layout.depth || itemDepth
        });
      });
      return positions;
    }
    return { calculate };
  }

  function createMotionController(THREE) {
    const clips = [];
    const reducedMotion = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    let paused = false, pauseAt = 0;
    function finish(entry) {
      entry.object.position.copy(entry.toPosition);
      entry.object.scale.copy(entry.toScale);
      if (entry.preset === 'fade-in') setGroupOpacity(entry.object, 1);
      if (entry.preset === 'draw-line' && entry.line) entry.line.geometry.setDrawRange(0, entry.line.geometry.attributes.position.count);
      if (entry.preset === 'particle-flow' && entry.particle) entry.particle.visible = false;
      entry.active = false;
    }
    function initialState(entry) {
      const object = entry.object, base = entry.toPosition;
      if (entry.preset === 'rise' || entry.preset === 'stagger' || entry.preset === 'stack-reveal' || entry.preset === 'slide') {
        object.position.copy(base); object.position.y -= entry.preset === 'slide' ? 0.28 : 0.48;
      } else if (entry.preset === 'scale-in' || entry.preset === 'fan-out') {
        object.position.copy(base); object.scale.setScalar(0.84);
      } else if (entry.preset === 'fade-in') {
        object.position.copy(base); setGroupOpacity(object, 0);
      } else if (entry.preset === 'draw-line' && entry.line) {
        entry.line.geometry.setDrawRange(0, 0);
      } else if (entry.preset === 'particle-flow' && entry.particle) {
        entry.particle.visible = false;
      }
    }
    function register(object, clip, panel, order, line, particle) {
      const preset = clip.preset;
      if (!MOTION_PRESETS.has(preset)) return;
      const entry = {
        object, clip, panel, order, preset, line, particle,
        trigger: clip.trigger || 'auto',
        duration: Math.max(1, clip.duration || 650),
        delay: Math.max(0, clip.delay || 0),
        toPosition: object.position.clone(),
        toScale: object.scale.clone(),
        start: 0, active: false
      };
      clips.push(entry);
      initialState(entry);
    }
    function ease(value, name) {
      if (name === 'linear') return value;
      if (name === 'ease-in') return value * value;
      if (name === 'ease-out') return 1 - Math.pow(1 - value, 3);
      if (name === 'back-out') { const c = 1.70158; return 1 + (c + 1) * Math.pow(value - 1, 3) + c * Math.pow(value - 1, 2); }
      return value * value * (3 - 2 * value);
    }
    function play(trigger, context) {
      const now = performance.now();
      const ctx = context || {};
      let started = 0;
      clips.forEach(function (entry) {
        if (entry.trigger !== trigger && !(trigger === 'chapter-enter' && entry.trigger === 'auto')) return;
        if (ctx.chapter !== undefined && entry.panel.chapter !== undefined && entry.panel.chapter !== ctx.chapter) return;
        if (reducedMotion.matches) {
          finish(entry);
        } else {
          entry.active = true;
          entry.start = now + entry.delay + (entry.preset === 'stagger' || entry.preset === 'stack-reveal' ? entry.order * 130 : 0);
          initialState(entry);
        }
        started += 1;
      });
      paused = false;
      return started;
    }
    function update(now) {
      if (paused) return;
      clips.forEach(function (entry) {
        if (!entry.active || now < entry.start) return;
        const raw = Math.min(1, Math.max(0, (now - entry.start) / entry.duration));
        const t = ease(raw, entry.clip.easing);
        const object = entry.object;
        if (entry.preset === 'rise' || entry.preset === 'stagger' || entry.preset === 'stack-reveal' || entry.preset === 'slide') {
          const from = entry.toPosition.clone(); from.y -= entry.preset === 'slide' ? 0.28 : 0.48;
          object.position.lerpVectors(from, entry.toPosition, t);
        } else if (entry.preset === 'scale-in' || entry.preset === 'fan-out') {
          const from = entry.toScale.clone().multiplyScalar(0.84);
          object.scale.lerpVectors(from, entry.toScale, t);
        } else if (entry.preset === 'fade-in') {
          setGroupOpacity(object, t);
        } else if (entry.preset === 'draw-line' && entry.line) {
          const count = entry.line.geometry.attributes.position.count;
          entry.line.geometry.setDrawRange(0, Math.max(2, Math.ceil(count * t)));
        } else if (entry.preset === 'particle-flow' && entry.particle && entry.line) {
          const points = entry.line.geometry.attributes.position;
          const count = points.count;
          const segment = Math.min(count - 2, Math.floor(t * (count - 1)));
          const local = t * (count - 1) - segment;
          const a = new THREE.Vector3().fromBufferAttribute(points, segment);
          const b = new THREE.Vector3().fromBufferAttribute(points, segment + 1);
          entry.particle.position.lerpVectors(a, b, local);
          entry.particle.visible = true;
        }
        if (raw >= 1) entry.active = false;
      });
    }
    function pause() { if (!paused) { paused = true; pauseAt = performance.now(); } }
    function resume() {
      if (!paused) return;
      const delta = performance.now() - pauseAt;
      clips.forEach(function (entry) { if (entry.active) entry.start += delta; });
      paused = false;
    }
    function reset() {
      clips.forEach(function (entry) { entry.active = false; initialState(entry); });
    }
    return { register, play, update, pause, resume, reset, getClipCount: function () { return clips.length; } };
  }

  function createComponentRegistry() {
    const registry = new Map();
    function register(kind, renderer) { registry.set(kind, renderer); }
    function get(kind) { return registry.get(kind); }
    COMPONENT_KINDS.forEach(function (kind) {
      if (kind === 'connector' || kind === 'arrow' || kind === 'data-stream' || kind === 'particle-flow' || kind === 'cross-reference') return;
      register(kind, renderCardComponent);
    });
    return { register, get, kinds: function () { return Array.from(registry.keys()); } };
  }

  function renderCardComponent(context) {
    const THREE = context.THREE, node = context.node, size = context.size;
    const group = new THREE.Group();
    const accent = (node.style && node.style.accent) || '#218F80';
    const surface = new THREE.Mesh(
      new THREE.BoxGeometry(size.width, 0.105, size.depth),
      new THREE.MeshStandardMaterial({ color: (node.style && node.style.background) || 0xffffff, roughness: 0.72, metalness: 0.02 })
    );
    surface.castShadow = true; surface.receiveShadow = true; group.add(surface);
    const texture = makeComponentTexture(THREE, context.renderer, node, size.width, size.depth);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.2, size.width - 0.1), Math.max(0.2, size.depth - 0.1)),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true, depthWrite: false })
    );
    face.rotation.x = -Math.PI / 2; face.position.y = 0.054; group.add(face);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(size.width, 0.105, size.depth)),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.55 })
    );
    group.add(edges);
    return group;
  }

  function renderConnector(context) {
    const THREE = context.THREE, node = context.node;
    const points = node.content && node.content.points;
    if (!Array.isArray(points) || points.length < 2 || !points.every(function (p) { return isFiniteVector(p, 3); })) {
      context.warnings.push('Connector needs content.points with at least two vec3 values: ' + node.id);
      return null;
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    geometry.setDrawRange(0, geometry.attributes.position.count);
    const color = (node.style && node.style.color) || 0x218f80;
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    line.userData.panelObjectId = node.id;
    return line;
  }

  function mount(options) {
    const THREE = options.THREE, scene = options.scene, renderer = options.renderer;
    const config = options.config || {};
    const sceneObjects = options.sceneObjects || {};
    const registerSceneObject = options.registerSceneObject || function () {};
    const validation = validateConfig(config);
    const warnings = validation.warnings.slice();
    const errors = validation.errors.slice();
    const metadata = new Map(), roots = [], components = [];
    const layoutEngine = createLayoutEngine();
    const motion = createMotionController(THREE);
    const componentRegistry = createComponentRegistry();
    const baseY = 0.285;

    function makePanelRoot(panel) {
      const anchor = panel.sceneId && sceneObjects[panel.sceneId];
      const root = new THREE.Group();
      root.name = 'PanelObject:' + panel.id;
      const transform = panel.transform || {};
      const position = transform.position || [0, 0, 0];
      root.position.set(position[0], position[1], position[2]);
      if (transform.rotation) root.rotation.set(transform.rotation[0], transform.rotation[1], transform.rotation[2]);
      if (transform.scale) root.scale.set(transform.scale[0], transform.scale[1], transform.scale[2]);
      if (anchor && anchor.group) anchor.group.add(root);
      else {
        const world = new THREE.Vector3(position[0], position[1], position[2]);
        root.position.set(0, 0, 0);
        root.position.copy(world);
        scene.add(root);
        const size = panel.size || { width: 8, height: 0.16, depth: 5 };
        if (panel.type !== 'group') {
          const geometry = panel.type === 'vertical' ?
            new THREE.BoxGeometry(size.width, size.height || 4, size.depth || 0.16) :
            new THREE.BoxGeometry(size.width, size.height || 0.16, size.depth);
          const material = new THREE.MeshStandardMaterial({
            color: (panel.style && panel.style.background) || 0xf4f7f5,
            roughness: panel.style && panel.style.surface === 'metal' ? 0.35 : 0.78,
            transparent: Number.isFinite(panel.style && panel.style.opacity),
            opacity: Number.isFinite(panel.style && panel.style.opacity) ? panel.style.opacity : 1
          });
          const base = new THREE.Mesh(geometry, material); base.castShadow = true; base.receiveShadow = true; root.add(base);
        }
      }
      return { root, anchor };
    }

    function renderNodes(panel, parent, nodes, layout, panelSize, depth) {
      const positions = layoutEngine.calculate(nodes, panelSize, layout || {});
      const visualNodes = (nodes || []).filter(function (node) { return node.kind !== 'connector' && node.kind !== 'arrow' && node.kind !== 'panel-ref'; });
      let order = 0;
      (nodes || []).forEach(function (node) {
        if (node.kind === 'panel-ref') {
          warnings.push('Panel reference is validated but deferred to the next nested-panel pass: ' + node.id);
          return;
        }
        if (node.kind === 'connector' || node.kind === 'arrow' || node.kind === 'data-stream' || node.kind === 'particle-flow' || node.kind === 'cross-reference') {
          const line = renderConnector({ THREE, node, warnings });
          if (!line) return;
          parent.add(line);
          const clips = [].concat(node.motion && node.motion.enter || []);
          clips.forEach(function (clip) {
            const particle = clip.preset === 'particle-flow' ? new THREE.Mesh(
              new THREE.SphereGeometry(0.075, 12, 10),
              new THREE.MeshStandardMaterial({ color: (node.style && node.style.color) || 0x218f80, emissive: (node.style && node.style.color) || 0x218f80, emissiveIntensity: 0.25 })
            ) : null;
            if (particle) { parent.add(particle); particle.visible = false; }
            motion.register(parent, clip, panel, order, line, particle);
          });
          return;
        }
        const position = positions.get(node.id) || { x: 0, z: 0, width: 2.5, depth: 1.2 };
        const width = node.layout && node.layout.width || position.width;
        const depthSize = node.layout && node.layout.depth || position.depth;
        const group = node.kind === 'group' ? new THREE.Group() : (componentRegistry.get(node.kind) || renderCardComponent)({
          THREE, renderer, node, size: { width, depth: depthSize }, warnings
        });
        const pos = getNodePosition(node, position, baseY + depth * 0.015);
        group.position.set(pos[0], pos[1], pos[2]);
        group.name = 'PanelComponent:' + node.id;
        group.userData.panelObjectId = node.id;
        parent.add(group);
        const title = node.title || (node.content && node.content.title) || node.kind;
        const description = node.description || (node.content && node.content.description) || (node.content && node.content.text) || '';
        const info = { id: node.id, title, description, kind: node.kind, panelId: panel.id, panelTitle: panel.title, chapter: panel.chapter };
        metadata.set(node.id, info);
        if (node.kind !== 'group') {
          if (sceneObjects[node.id]) {
            errors.push('Component ID collides with an existing scene object: ' + node.id);
            return;
          }
          group.userData.pick = { type: 'panel-component', id: node.id, title, desc: description };
          group.traverse(function (object) { if (object.isMesh) object.userData.pick = group.userData.pick; });
          group.updateMatrixWorld(true);
          const center = new THREE.Vector3(); group.getWorldPosition(center);
          registerSceneObject(node.id, { group, center, type: 'ground', panelObject: true });
          components.push(group);
        }
        const clips = [].concat(node.motion && node.motion.enter || [], panel.motion && panel.motion.enter && (!node.motion || !node.motion.enter) ? panel.motion.enter : []);
        clips.forEach(function (clip) { motion.register(group, clip, panel, order, null, null); });
        if (node.kind === 'group') {
          const nestedSize = {
            width: node.layout && node.layout.width || width,
            depth: node.layout && node.layout.depth || depthSize
          };
          renderNodes(panel, group, node.children || [], node.layout || { mode: 'stack', columns: 1 }, nestedSize, depth + 1);
        }
        order += 1;
      });
    }

    (config.panelObjects || []).forEach(function (panel) {
      const anchor = panel.sceneId && sceneObjects[panel.sceneId];
      if (panel.sceneId && !anchor) { errors.push('Panel anchor sceneId does not exist: ' + panel.id + ' -> ' + panel.sceneId); return; }
      const created = makePanelRoot(panel);
      roots.push(created.root);
      const size = panel.size || { width: 12, height: 0.16, depth: 6 };
      renderNodes(panel, created.root, panel.children || [], panel.layout || { mode: 'grid', columns: 3 }, size, 0);
    });

    if (errors.length) warnings.push.apply(warnings, errors);
    function getObject(id) { return metadata.get(id) || null; }
    function countComponents(nodes) {
      return (nodes || []).reduce(function (total, node) {
        return total + (node.kind === 'group' ? countComponents(node.children) : 1);
      }, 0);
    }
    function getPanels() {
      return (config.panelObjects || []).map(function (panel) {
        return { id: panel.id, title: panel.title, preset: panel.preset, type: panel.type, chapter: panel.chapter,
          componentCount: countComponents(panel.children), sceneId: panel.sceneId || null };
      });
    }
    function getDiagnostics() {
      return { valid: errors.length === 0, errors: errors.slice(), warnings: warnings.slice(),
        panelCount: roots.length, componentCount: components.length, motionClipCount: motion.getClipCount() };
    }
    function destroy() {
      roots.forEach(function (root) {
        if (root.parent) root.parent.remove(root);
        root.traverse(function (object) {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach(function (material) { if (material.map) material.map.dispose(); material.dispose(); });
          }
        });
      });
    }
    return {
      getObject, getPanels, getDiagnostics, play: motion.play, update: motion.update,
      pause: motion.pause, resume: motion.resume, reset: motion.reset, destroy,
      getComponentKinds: componentRegistry.kinds, registerComponent: componentRegistry.register
    };
  }

  global.SpatialPanelEngine = {
    version: '8.5.0',
    validateConfig,
    mount,
    createLayoutEngine,
    createComponentRegistry
  };
})(window);
