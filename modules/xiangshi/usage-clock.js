/* Independent USE_02 content and Canvas. Locked USE_01 code/styles are untouched. */
(() => {
 'use strict';
 const D=window.XIANGSHI_USAGE_DATA,C=window.XIANGSHI_CLOCK_ANIMATION,T=()=>D.topics.find(t=>t.id==='USE_02'),S=id=>D.sources.find(s=>s.id===id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function renderTopic(){
  const t=T(),q=t.representativeQuote,s=S(q.sourceId),e=t.detailExhibition;
  return `<article class="page usage-page usage-detail-page" data-usage-id="${esc(t.id)}"><nav class="usage-back"><a href="#practice">← 返回用香有道</a></nav><header class="usage-detail-head"><h1 tabindex="-1">${esc(t.name)}</h1><p>${esc(t.lead)}</p></header><section class="usage-guide" aria-label="图文导览"><figure><div class="usage-art-stage"><img src="${esc(e.objectImage)}" alt="香篆计时方式示意" width="1536" height="1024"><usage-clock-burning aria-hidden="true"></usage-clock-burning></div></figure><div class="usage-guide-copy"><h2>${esc(e.introHeading)}</h2><p>${esc(t.introduction)}</p></div></section><section class="usage-knowledge-wrap" aria-labelledby="usage-knowledge-heading"><h2 class="usage-section-heading" id="usage-knowledge-heading">${esc(e.knowledgeHeading)}</h2><div class="usage-knowledge">${t.knowledgePoints.map((p,i)=>`<section><h3><span class="usage-number">${esc(e.numerals[i])}</span><span>${esc(p.title)}</span></h3><p>${esc(p.text)}</p></section>`).join('')}</div></section><section class="usage-evidence" aria-label="古籍依据与相关香方"><div class="usage-quotation"><h2>古籍有言</h2><blockquote>${esc(q.displaySimplified)}</blockquote><p>${esc(q.explanation)}</p></div><div class="usage-evidence-links"><p class="usage-citation"><span>${esc(s.title)}</span><span>${esc(s.locator)}</span></p><button type="button" class="usage-text-link" data-usage-sources="${esc(t.id)}">史料详情 ↗</button></div></section></article>`;
 }
 function sourceDialog(){return `<div class="usage-source-reading"><h2 id="dialog-title">香篆计时 · 史料详情</h2>${T().sourceIds.map(id=>{const s=S(id);return `<section><h3>${esc(s.title)} · ${esc(s.locator)}</h3>${s.author?`<p class="usage-source-author">${esc(s.author)}</p>`:''}<blockquote>${esc(s.displaySimplified)}</blockquote><a class="usage-text-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">原典阅读 ↗</a><p class="usage-source-note">${esc(s.publicVersionNote)}</p></section>`;}).join('')}<p class="usage-source-note">动画为加速演示，不代表真实燃烧时长或计时精度。篆路与灰烬变化依据确认插画制作；既有两条文字记载没有说明具体槽宽、尺寸、连续回环布粉或灰化过程，不能将图解视作历史复原。</p></div>`;}
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 function pointAt(s){let lo=0,hi=C.points.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(C.points[mid][2]<=s)lo=mid;else hi=mid;}const a=C.points[lo],b=C.points[hi],u=Math.max(0,Math.min(1,(s-a[2])/(b[2]-a[2])));return {x:a[0]+u*(b[0]-a[0]),y:a[1]+u*(b[1]-a[1]),distance:s};}
 function stateAt(t){
  const phase=((t%C.cycleSeconds)+C.cycleSeconds)%C.cycleSeconds;
  if(phase<C.durationSeconds){const u=smooth(phase/C.durationSeconds);return{phase,ashDistance:C.initialDistance+(C.endDistance-C.initialDistance)*u,emitterDistance:C.initialDistance+(C.endDistance-C.initialDistance)*u,reset:0,frontAlpha:1};}
  if(phase<C.durationSeconds+C.holdSeconds)return{phase,ashDistance:C.endDistance,emitterDistance:C.endDistance,reset:0,frontAlpha:1-smooth((phase-C.durationSeconds)/C.holdSeconds)};
  const reset=smooth((phase-C.durationSeconds-C.holdSeconds)/C.restoreSeconds),newFront=phase>=C.cycleSeconds-1;
  return{phase,ashDistance:C.endDistance,emitterDistance:newFront?C.initialDistance:C.endDistance,reset,frontAlpha:newFront?smooth(phase-(C.cycleSeconds-1)):0};
 }
 class ClockBurning extends HTMLElement{
  connectedCallback(){
   this.canvas=document.createElement('canvas');this.append(this.canvas);this.ctx=this.canvas.getContext('2d');this.ashLayer=document.createElement('canvas');this.ashCtx=this.ashLayer.getContext('2d');this.elapsed=0;this.frameCount=0;this.raf=0;
   this.motion=matchMedia('(prefers-reduced-motion: reduce)');this.onMotion=()=>this.sync();this.onVisibility=()=>this.sync();this.motion.addEventListener('change',this.onMotion);document.addEventListener('visibilitychange',this.onVisibility);this.resize=new ResizeObserver(()=>{this.fit();if(this.ready)this.paint(this.elapsed);});this.resize.observe(this);this.fit();
   this.burned=new Image();this.smoke=new Image();this.burned.src=C.burnedImage;this.smoke.src=C.smokeImage;Promise.all([this.burned.decode(),this.smoke.decode()]).then(()=>{if(!this.isConnected)return;this.ready=true;this.sync();}).catch(()=>{this.dataset.motion='unavailable';});
  }
  disconnectedCallback(){this.stop();this.resize?.disconnect();this.motion?.removeEventListener('change',this.onMotion);document.removeEventListener('visibilitychange',this.onVisibility);this.canvas.remove();this.ctx=null;this.ashCtx=null;}
  fit(){const r=this.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=this.ashLayer.width=Math.max(1,Math.round(r.width*dpr));this.canvas.height=this.ashLayer.height=Math.max(1,Math.round(r.height*dpr));}
  stop(){cancelAnimationFrame(this.raf);this.raf=0;this.lastTime=0;}
  sync(){this.stop();this.dataset.motion=this.motion.matches?'reduced':document.hidden?'paused':'running';if(!this.ready||!this.isConnected)return;this.paint(this.elapsed);if(!this.motion.matches&&!document.hidden)this.raf=requestAnimationFrame(t=>this.tick(t));}
  tick(now){if(!this.isConnected){this.stop();return;}if(this.motion.matches||document.hidden){this.sync();return;}if(!this.lastTime)this.lastTime=now;const dt=(now-this.lastTime)/1000;if(dt>=1/24){this.elapsed+=Math.min(dt,.1);this.lastTime=now;this.paint(this.elapsed);this.frameCount++;}this.raf=requestAnimationFrame(t=>this.tick(t));}
  renderAsh(distance){
   const a=this.ashCtx,w=this.canvas.width,h=this.canvas.height,sx=w/1536,sy=h/1024,front=pointAt(distance);
   a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,w,h);a.globalCompositeOperation='source-over';a.setTransform(sx,0,0,sy,0,0);a.strokeStyle='#fff';a.fillStyle='#fff';a.lineWidth=C.maskWidth;a.lineJoin='round';a.lineCap='butt';a.filter='blur(.6px)';a.beginPath();a.moveTo(C.points[0][0],C.points[0][1]);for(const p of C.points){if(p[2]>=distance)break;a.lineTo(p[0],p[1]);}a.lineTo(front.x,front.y);a.stroke();a.beginPath();a.arc(C.points[0][0],C.points[0][1],C.maskWidth/2,0,Math.PI*2);a.fill();if(distance>=C.endDistance-.001){a.beginPath();a.arc(front.x,front.y,C.maskWidth/2,0,Math.PI*2);a.fill();}a.filter='none';a.globalCompositeOperation='source-in';a.drawImage(this.burned,0,0,1536,1024);a.globalCompositeOperation='source-over';
  }
  paint(t){
   if(!this.ready||!this.ctx)return;
   const w=this.canvas.width,h=this.canvas.height,sx=w/1536,sy=h/1024,c=this.ctx,st=stateAt(t),front=pointAt(st.emitterDistance);this.state=st;this.front=front;
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.globalAlpha=1;
   if(st.reset>0){this.renderAsh(C.initialDistance);c.drawImage(this.ashLayer,0,0);}
   this.renderAsh(st.ashDistance);c.globalAlpha=1-st.reset;c.drawImage(this.ashLayer,0,0);c.globalAlpha=1;
   if(st.frontAlpha>0){c.save();c.scale(sx,sy);c.globalAlpha=.86*st.frontAlpha*(.98+.02*Math.sin(t*.3));c.fillStyle='#ad754a';c.beginPath();c.ellipse(front.x,front.y,4,3.2,0,0,Math.PI*2);c.fill();c.globalAlpha=.6*st.frontAlpha;c.fillStyle='#c39262';c.beginPath();c.ellipse(front.x,front.y,1.5,1.3,0,0,Math.PI*2);c.fill();c.restore();this.paintSmoke(t,front,st.frontAlpha);}
   c.globalAlpha=1;
  }
  paintSmoke(t,front,fade){
   const c=this.ctx,w=this.canvas.width,h=this.canvas.height,sx=w/1536,sy=h/1024,scaleX=C.smokeScaleX,scaleY=C.smokeScaleY,root=[507,1398],left=front.x-root[0]*scaleX,top=front.y-root[1]*scaleY,step=1/(sy*scaleY),first=Math.floor(top*sy),last=Math.ceil((top+1536*scaleY)*sy),phase=2*Math.PI*t/C.smokePeriodSeconds;
   const sample=y=>{const u=Math.max(0,Math.min(1,(1398-y)/1230));return y+smooth((u-.3)/.7)*8*Math.sin(phase-u*4.5);};
   for(let row=Math.max(0,first);row<Math.min(h,last);row++){const y=(row-top*sy)/(sy*scaleY),aa=Math.max(0,sample(y)),bb=Math.min(1536,sample(y+step));if(bb<=aa)continue;const u=Math.max(0,Math.min(1,(1398-(aa+bb)/2)/1230)),weight=smooth((u-.3)/.7),dx=C.smokeSwayMultiplier*weight*(3*Math.sin(phase+u*3)+1.2*Math.sin(phase*2-u*4));c.globalAlpha=C.smokeOpacity*fade*(1-.5*smooth((u-.7)/.3));c.drawImage(this.smoke,0,aa,1024,bb-aa,(left+dx)*sx,row,1024*scaleX*sx,1);}
   c.globalAlpha=1;
  }
 }
 customElements.define('usage-clock-burning',ClockBurning);
 window.XiangshiClock={renderTopic,sourceDialog,pointAt,stateAt};
})();
