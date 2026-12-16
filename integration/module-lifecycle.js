/* Pause hidden iframe rendering without destroying its DOM, data, or business state. */
(()=>{'use strict';const raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window),pending=new Map();let id=0,pausedAt=0,offset=0;window.xiangjiModuleActive=true;window.XJWaitActive=async()=>{while(window.xiangjiModuleActive===false)await new Promise(r=>setTimeout(r,150));};
const schedule=(key,entry)=>{entry.native=raf(time=>{entry.native=null;if(!pending.has(key))return;if(!window.xiangjiModuleActive)return;pending.delete(key);entry.fn(time-offset);});};
window.requestAnimationFrame=fn=>{const key=++id,entry={fn,native:null};pending.set(key,entry);if(window.xiangjiModuleActive)schedule(key,entry);return key;};
window.cancelAnimationFrame=key=>{const e=pending.get(key);if(e?.native)caf(e.native);pending.delete(key);};
window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='xiangji:module-active')return;const on=!!e.data.active;if(on===window.xiangjiModuleActive)return;window.xiangjiModuleActive=on;if(!on){pausedAt=performance.now();for(const entry of pending.values()){if(entry.native)caf(entry.native);entry.native=null;}}else{offset+=performance.now()-pausedAt;for(const[key,entry]of pending)schedule(key,entry);}});
const ready=()=>{const he=location.pathname.includes('/hexiang/');const wait=()=>{if(he&&(!window.RealmScenes?.ready||!window.UIB)){setTimeout(wait,40);return}requestAnimationFrame(()=>requestAnimationFrame(()=>parent.postMessage({type:'xiangji:module-ready'},location.origin)));};wait();};
if(document.readyState==='complete')ready();else window.addEventListener('load',ready,{once:true});
})();
