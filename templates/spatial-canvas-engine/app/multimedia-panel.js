const DEFAULT_MULTIMEDIA_CONTENT={
  title:'三路信号如何汇聚',description:'三个分支依次收到信号，全部到达后再向结果节点汇聚。',
  video:'./assets/multimedia/signal-demo.mp4',poster:'./assets/multimedia/signal-poster.webp',videoLabel:'三路信号动画实录',
  code:[
    ['依次发出','signal.outgoing.forEach((route, index) =>\n  updateRoute(route, index * 390, 580));'],
    ['等待到达',"elapsed >= 1360 ? 'received' : 'send'"],
    ['汇聚结果','signal.incoming.forEach(route =>\n  updateRoute(route, 1660, 940));']
  ],
  timing:{leadIn:600,sentAt:[0,390,780],arrivedAt:[580,970,1360],stages:[
    [0,'依次传输',0],[1360,'三路均已到达',1],[1660,'正在汇聚',2],[2600,'汇聚完成',2]
  ]}
};

function createMultimediaPanel(layout,content=DEFAULT_MULTIMEDIA_CONTENT){
  if(!layout||!content)return null;
  const setText=(root,selector,value)=>{root.querySelector(selector).textContent=value;};
  const panel=document.createElement('section');
  panel.className='spatial-panel-surface multimedia-panel';
  const titleId=layout.id+'MultimediaTitle';
  panel.setAttribute('aria-labelledby',titleId);
  panel.innerHTML=`
    <header><h2></h2><p></p></header>
    <div class="multimedia-grid">
      <section class="multimedia-code" aria-label="信号动画关键代码">
        <h3>关键代码</h3>
        <ol></ol>
      </section>
      <section class="multimedia-preview" aria-label="三路信号的实际运行画面">
        <header><h3>课件实录</h3><button class="tool-btn" type="button" disabled>从头重播</button></header>
        <video controls playsinline preload="metadata"></video>
        <p class="multimedia-error" role="status" hidden>视频暂时无法播放。仍可查看实现代码和示例结果。</p>
      </section>
    </div>
    <footer class="multimedia-data" aria-label="演示数据">
      <span>演示数据</span>
      <dl><div><dt>已发出</dt><dd data-metric="sent">0 / 3</dd></div>
      <div><dt>已到达</dt><dd data-metric="arrived">0 / 3</dd></div>
      <div><dt>汇聚状态</dt><dd data-metric="result">等待播放</dd></div></dl>
    </footer>`;
  panel.querySelector('h2').id=titleId;
  setText(panel,'h2',content.title);
  setText(panel,'header p',content.description);
  const list=panel.querySelector('.multimedia-code ol');
  for(const [label,source] of content.code){
    const item=document.createElement('li');
    item.innerHTML='<strong></strong><pre><code></code></pre>';
    setText(item,'strong',label);
    setText(item,'code',source);
    list.append(item);
  }
  document.body.append(panel);
  const project=createPanelProjection(panel,layout);
  const preview=panel.querySelector('.multimedia-preview');
  preview.inert=true;
  const video=panel.querySelector('video');
  video.poster=content.poster;
  video.setAttribute('aria-label',content.videoLabel);
  const replay=panel.querySelector('button');
  const error=panel.querySelector('.multimedia-error');
  const stages=[...panel.querySelectorAll('.multimedia-code li')];
  const sent=panel.querySelector('[data-metric="sent"]');
  const arrived=panel.querySelector('[data-metric="arrived"]');
  const result=panel.querySelector('[data-metric="result"]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=false,interacted=false,failed=false,previousState='';

  const {leadIn,sentAt,arrivedAt,stages:timeline}=content.timing;
  function sync(){
    const elapsed=failed||(reduced.matches&&!interacted)?timeline.at(-1)[0]:Math.round(video.currentTime*1000)-leadIn;
    const sentCount=sentAt.filter(t=>elapsed>=t).length;
    const arrivedCount=arrivedAt.filter(t=>elapsed>=t).length;
    const [,label,stage]=timeline.findLast(([start])=>elapsed>=start)||[0,'等待播放',-1];
    const state=[sentCount,arrivedCount,label,stage].join('|');
    if(state===previousState)return;
    previousState=state;
    sent.textContent=sentCount+' / '+sentAt.length;
    arrived.textContent=arrivedCount+' / '+arrivedAt.length;
    result.textContent=label;
    stages.forEach((item,index)=>{
      if(index===stage)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
    });
  }
  for(const event of ['play','seeking'])video.addEventListener(event,()=>{interacted=true;sync();});
  for(const event of ['timeupdate','seeked','ended'])video.addEventListener(event,sync);
  reduced.addEventListener('change',sync);
  function showError(){
    failed=true;
    error.hidden=false;
    replay.disabled=true;
    sync();
  }
  video.addEventListener('error',showError);
  video.addEventListener('loadedmetadata',()=>{replay.disabled=false;});
  const source=content.video;
  if(location.protocol==='file:'){
    video.src=source;
  }else{
    // 本机静态服务不提供范围请求，短视频先完整加载以支持拖动进度。
    fetch(source).then(response=>{
      if(!response.ok)throw new Error('视频加载失败');
      return response.blob();
    }).then(blob=>{
      video.src=URL.createObjectURL(blob);
    }).catch(showError);
  }
  replay.onclick=()=>{
    interacted=true;
    video.currentTime=0;
    video.play().catch(()=>video.focus());
    sync();
  };
  sync();
  return {
    project,
    setActive(next){
      if(active===next)return;
      active=next;
      preview.inert=!next;
      if(!next)video.pause();
    }
  };
}
