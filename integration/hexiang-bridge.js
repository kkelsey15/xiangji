/* Integration adapter only: existing craft model, animation and artwork stay intact. */
(async()=>{'use strict';while(!window.UIB||!window.RealmScenes)await new Promise(r=>setTimeout(r,50));
const send=(type,payload)=>parent.postMessage({type,payload},location.origin),dates=new Map();
let session;try{session=sessionStorage.getItem('xiangji-blend-session');if(!session){session=crypto.randomUUID();sessionStorage.setItem('xiangji-blend-session',session);}}catch{session=crypto.randomUUID();}
const dateText=()=>{const d=new Date();return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`;};
function snapshot(){const s=HexiangSession.snapshot();return{sceneId:s.sceneId,vesselId:s.vesselId,ingredients:s.ingredients.map(x=>({id:x.id,parts:x.parts})),batchId:'HEXIANG-'+session+'-'+s.batchId,phase:s.phase,units:s.units};}
const corner=document.querySelector('.ui-corner');
const home=document.createElement('button');home.className='quiet-action';home.textContent='返回香室';home.onclick=()=>send('xiangji:home');corner.append(home);
const modalStyle=document.createElement('style');modalStyle.textContent='body.xiangji-card-open #formal-ui,body.xiangji-card-open button{visibility:hidden!important;pointer-events:none!important}';document.head.append(modalStyle);
// Only the existing corner toolbar receives a soft paper backing; journey and controls are unchanged.
const cornerStyle=document.createElement('style');cornerStyle.textContent=`#formal-ui .ui-corner{isolation:isolate}#formal-ui .ui-corner::before{content:'';position:absolute;inset:-14px -22px;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at center,rgba(246,239,219,.65) 0%,rgba(246,239,219,.59) 44%,rgba(246,239,219,.32) 67%,rgba(246,239,219,0) 88%)}`;document.head.append(cornerStyle);
const formula=document.querySelector('#ui-formula');if(formula){formula.textContent='查看古方';formula.title='前往香事·古方寻香，返回后保留本次合香进度';formula.onclick=()=>send('xiangji:recipes');}
const fullscreen=document.querySelector('#ui-fullscreen');fullscreen.onclick=()=>{const d=parent.document;if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen();};
const main=document.querySelector('#ui-primary');const enable=()=>{if(UIB.flow()===6){if(main.disabled)main.disabled=false;if(main.title)main.removeAttribute('title');const s=snapshot();if(!dates.has(s.batchId))dates.set(s.batchId,dateText());}};new MutationObserver(enable).observe(main,{attributes:true,attributeFilter:['disabled','title']});setInterval(enable,150);
main.addEventListener('click',e=>{if(UIB.flow()!==6)return;e.preventDefault();e.stopImmediatePropagation();const s=snapshot();if(s.ingredients.some(x=>x.parts<1))return;send('xiangji:card',{snapshot:s,date:dates.get(s.batchId)||dateText()});},true);
const setTitle=()=>{const name=RealmScenes.catalog.find(x=>x.id===RealmScenes.id)?.name||'合香';const t='香迹 · 合香 · '+name;if(document.title!==t)document.title=t;};new MutationObserver(setTitle).observe(document.querySelector('title'),{childList:true});setTitle();
for(const id of ['debug','restore','ui-lab']){const el=document.getElementById(id);if(el){el.hidden=true;el.inert=true;}}
window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin)return;if(e.data?.type==='xiangji:card-visibility'){document.body.classList.toggle('xiangji-card-open',!!e.data.open);document.querySelector('#formal-ui').inert=!!e.data.open;}if(e.data?.type==='xiangji:card-closed')main.focus({preventScroll:true});});
window.XiangjiIntegration={snapshot,dates};
})();