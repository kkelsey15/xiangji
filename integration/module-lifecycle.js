/* Pause hidden iframe rendering without destroying its DOM, data, or business state. */
(()=>{'use strict';const raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window),pending=new Map();let id=0,pausedAt=0,offset=0;window.xiangjiModuleActive=true;window.XJWaitActive=async()=>{while(window.xiangjiModuleActive===false)await new Promise(r=>setTimeout(r,150));};
const schedule=(key,entry)=>{entry.native=raf(time=>{entry.native=null;if(!pending.has(key))return;if(!window.xiangjiModuleActive)return;pending.delete(key);entry.fn(time-offset);});};
window.requestAnimationFrame=fn=>{const key=++id,entry={fn,native:null};pending.set(key,entry);if(window.xiangjiModuleActive)schedule(key,entry);return key;};
window.cancelAnimationFrame=key=>{const e=pending.get(key);if(e?.native)caf(e.native);pending.delete(key);};
window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='xiangji:module-active')return;const on=!!e.data.active;if(on===window.xiangjiModuleActive)return;window.xiangjiModuleActive=on;if(!on){pausedAt=performance.now();for(const entry of pending.values()){if(entry.native)caf(entry.native);entry.native=null;}}else{offset+=performance.now()-pausedAt;for(const[key,entry]of pending)schedule(key,entry);}});

const send=type=>parent.postMessage({type:'xiangji:module-'+type},location.origin);
let done=false;
window.xjFail=()=>{if(!done)send('failed')};
window.addEventListener('error',e=>{
 if(e.target instanceof HTMLScriptElement)window.xjFail();
 if(e.target instanceof HTMLImageElement&&e.target.src&&!e.target.dataset.retried){
  const im=e.target,src=im.src;im.dataset.retried='1';
  setTimeout(()=>{if(im.isConnected&&im.src===src&&!im.naturalWidth)im.src=src},600);
 }
},true);
window.xjDecode=async im=>{
 const url=im.src;
 for(let i=0;i<2;i++){
  let timer;
  try{return await Promise.race([im.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('素材加载超时')),45000)})])}
  catch(err){im.removeAttribute('src');if(i)throw err;await new Promise(r=>setTimeout(r,600));im.src=url}
  finally{clearTimeout(timer)}
 }
};
// React may commit the cabinet after DOMContentLoaded. Watch the actual view.
const waitForView=selector=>new Promise(resolve=>{
 const observer=new MutationObserver(check);
 const warning=setTimeout(()=>window.xjFail(),30000);
 function check(){
  const view=document.querySelector(selector);
  if(!view)return;
  observer.disconnect();
  clearTimeout(warning);
  resolve(view);
 }
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-route']});
 check();
});
const ready=async()=>{
 const he=location.pathname.includes('/hexiang/');
 const start=Date.now();
 while(he&&(!window.RealmScenes?.ready||!window.UIB)){
  if(Date.now()-start>180000){window.xjFail();return}
  await new Promise(r=>setTimeout(r,100));
 }
 if(!he){
  const cabinet=location.pathname.includes('/cangxiangge/');
  const view=await waitForView(cabinet?'.prototype img.cabinet-background':'#main[data-route]');
  const img=cabinet?view:view.querySelector('.home-scene img');
  if(img)await Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,8500))]);
 }
 requestAnimationFrame(()=>requestAnimationFrame(()=>{done=true;send('ready')}));
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
