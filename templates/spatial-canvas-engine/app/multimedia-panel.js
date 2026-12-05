function createMultimediaPanel(layout){
  if(!layout)return null;
  const panel=document.createElement('section');
  panel.className='spatial-panel-surface multimedia-panel';
  panel.setAttribute('aria-labelledby','multimediaTitle');
  panel.innerHTML=`
    <header><h2 id="multimediaTitle">三路信号如何汇聚</h2>
      <p>三个分支依次收到信号，全部到达后再向结果节点汇聚。</p></header>
    <div class="multimedia-grid">
      <section class="multimedia-code" aria-label="信号动画关键代码">
        <h3>关键代码</h3>
        <ol>
          <li><strong>依次发出</strong><pre><code>signal.outgoing.forEach((route, index) =>
  updateRoute(route, index * 390, 580));</code></pre></li>
          <li><strong>等待到达</strong><pre><code>elapsed &gt;= 1360 ? 'received' : 'send'</code></pre></li>
          <li><strong>汇聚结果</strong><pre><code>signal.incoming.forEach(route =>
  updateRoute(route, 1660, 940));</code></pre></li>
        </ol>
      </section>
      <section class="multimedia-preview" aria-label="三路信号的实际运行画面">
        <header><h3>课件实录</h3><button class="tool-btn" type="button" disabled>从头重播</button></header>
        <video controls playsinline preload="metadata" aria-label="三路信号动画实录"
          poster="./assets/multimedia/signal-poster.webp"></video>
        <p class="multimedia-error" role="status" hidden>视频暂时无法播放。仍可查看实现代码和示例结果。</p>
      </section>
    </div>
    <footer class="multimedia-data" aria-label="演示数据">
      <span>演示数据</span>
      <dl><div><dt>已发出</dt><dd data-metric="sent">0 / 3</dd></div>
      <div><dt>已到达</dt><dd data-metric="arrived">0 / 3</dd></div>
      <div><dt>汇聚状态</dt><dd data-metric="result">等待播放</dd></div></dl>
    </footer>`;
  document.body.append(panel);
  const project=createPanelProjection(panel,layout);
  const preview=panel.querySelector('.multimedia-preview');
  preview.inert=true;
  const video=panel.querySelector('video');
  const replay=panel.querySelector('button');
  const error=panel.querySelector('.multimedia-error');
  const stages=[...panel.querySelectorAll('.multimedia-code li')];
  const sent=panel.querySelector('[data-metric="sent"]');
  const arrived=panel.querySelector('[data-metric="arrived"]');
  const result=panel.querySelector('[data-metric="result"]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=false,interacted=false,failed=false,previousState='';

  function sync(){
    // 实录先保留 0.6 秒初态，后续沿用信号示例的原始毫秒时间轴。
    const elapsed=failed||(reduced.matches&&!interacted)?2600:Math.round(video.currentTime*1000)-600;
    const sentCount=[0,390,780].filter(t=>elapsed>=t).length;
    const arrivedCount=[580,970,1360].filter(t=>elapsed>=t).length;
    const label=elapsed<0?'等待播放':elapsed<1360?'依次传输':elapsed<1660?'三路均已到达':elapsed<2600?'正在汇聚':'汇聚完成';
    const stage=elapsed<0?-1:elapsed<1360?0:elapsed<1660?1:2;
    const state=[sentCount,arrivedCount,label,stage].join('|');
    if(state===previousState)return;
    previousState=state;
    sent.textContent=sentCount+' / 3';
    arrived.textContent=arrivedCount+' / 3';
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
  const source='./assets/multimedia/signal-demo.mp4';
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
