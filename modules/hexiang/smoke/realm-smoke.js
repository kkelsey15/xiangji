/* R3.5A: R1.2 B dream-flow restoration. Accepted vessel/interaction files remain unchanged. */
(()=>{'use strict';
const rgb=h=>h.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)/255);
const palettes={moon:{name:'月白',highlight:'#FAF7ED',main:'#E8E9DE',diffuse:'#D4DED8'},sage:{name:'淡青绿',highlight:'#F1F5E3',main:'#D2E3C6',diffuse:'#B6CDB3'},rose:{name:'淡花粉',highlight:'#FFF3EF',main:'#EBCFD7',diffuse:'#DCC4D0'},gold:{name:'浅檀金',highlight:'#FFF5DD',main:'#EAD8B3',diffuse:'#D8C29C'}};
const options={palette:'moon',environmentTint:[1,1,1],width:620,height:560,riseSpeed:1.12,swirl:1,diffusion:1,opacity:1,localContrast:0,bodyOpacity:4.8,microglow:0,anchors:null};
const query=new URLSearchParams(location.search);if(palettes[query.get('smokeColor')])options.palette=query.get('smokeColor');
let revision=0,instance;
const smooth=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k)};
function anchors(){const c=Vessels.get();if(!options.anchors&&c.id==='F04'){const p=c.lid,pixel=[430,450];return[{...c.smoke[0],x:p.at[0]+(pixel[0]-p.anchor[0])*p.scale,y:p.at[1]+(pixel[1]-p.anchor[1])*p.scale,pixel}];}return (options.anchors||c.smoke).map(p=>({...p}));}
function configure(next={}){if(next.palette&&!palettes[next.palette])throw Error('未知烟雾测试色系');for(const k of Object.keys(options))if(next[k]!==undefined)options[k]=next[k];revision++;if(instance)instance.reset();return{...options};}
window.RealmSmoke={palettes,configure,settings:()=>({...options}),anchors};
const P=SceneSmoke.prototype,oldReset=P.reset,oldSnapshot=P.snapshot;
P.reset=function(){oldReset.call(this);this._revision=revision;this._vessel=Vessels.id;this._cycle=null;};
function prepare(s){if(s._realmReady)return;s._realmReady=true;instance=s;s.canvas.width=s.canvas.height=720;if(s.engine.allocate)s.engine.allocate(320);s.aux=document.createElement('canvas');s.aux.width=s.aux.height=720;s.auxCtx=s.aux.getContext('2d');s.contrast=document.createElement('canvas');s.contrast.width=s.contrast.height=720;s.contrastCtx=s.contrast.getContext('2d');s.backend=s.engine instanceof FluidSmoke?'WebGL二维流体 · R1.2梦幻速度场':'Canvas兼容（简化回退）';s.reset();}
P.step=function(raw){prepare(this);if(this.scene.m.batch!==this.batch||this._vessel!==Vessels.id||this._revision!==revision)this.reset();if(!this.enabled()){if(this.elapsed>0)this.reset();return;}
 const dt=Math.min(raw,.05);this.elapsed+=dt;if(dt<=0)return;
 const d=dt;this.acc=0;const c=palettes[options.palette];const adapt=h=>rgb(h).map((v,i)=>Math.max(0,Math.min(1,v*options.environmentTint[i])));
 this.state={theme:'day',color:'plain',density:1,speed:1,spread:options.diffusion,bodyOpacity:options.bodyOpacity,rootBend:Vessels.id==='F04'?36/options.width:0,rootBendHeight:24/options.height,palette:{id:options.palette,highlight:adapt(c.highlight),main:adapt(c.main),diffuse:adapt(c.diffuse)}};
 this._cycle={art:smooth(.2,3.1,this.elapsed),dream:options.swirl,growth:smooth(.3,4.8,this.elapsed),chroma:0,recede:0,time:this.elapsed,color:'plain',pigment:[0,0,0]};
 this.engine.step(d*options.riseSpeed,this.state,'single',1,this._cycle);
};
P.draw=function(g){if(!this.enabled()||this.elapsed<.08||!this._realmReady)return;const c=this.scene.pos().censer;if(c.alpha<.05)return;const roots=anchors(),primary=roots.length>1?roots.reduce((a,b)=>a.y<b.y?a:b):roots[0];const fade=smooth(.08,1.3,this.elapsed)*c.alpha*options.opacity;
 // One shared full plume. Additional Boshan apertures only contribute short, fading root fragments.
 const draw=(img,p,w,h,weight=1,shear=0)=>{g.save();g.globalAlpha=Math.min(1,fade*weight);g.beginPath();g.rect(0,0,1671,p.y+2);g.clip();g.translate(p.x,p.y);if(shear)g.transform(1,0,shear,1,0,0);if(options.localContrast>0){const k=this.contrastCtx;k.clearRect(0,0,720,720);k.globalCompositeOperation='source-over';k.drawImage(img,0,0);k.globalCompositeOperation='source-in';k.fillStyle='#879991';k.fillRect(0,0,720,720);k.globalCompositeOperation='source-over';g.globalAlpha=fade*weight*options.localContrast;g.drawImage(this.contrast,-w/2,-.84*h,w,h);g.globalAlpha=Math.min(1,fade*weight);}g.drawImage(img,-w/2,-.84*h,w,h);g.restore();};
 draw(this.canvas,primary,options.width,options.height);
 if(roots.length>1){const a=this.auxCtx;a.clearRect(0,0,720,720);a.drawImage(this.canvas,0,0);a.globalCompositeOperation='destination-in';const mask=a.createLinearGradient(0,720*.52,0,720*.80);mask.addColorStop(0,'transparent');mask.addColorStop(1,'white');a.fillStyle=mask;a.fillRect(0,0,720,720);a.globalCompositeOperation='source-over';for(const p of roots)if(p!==primary)draw(this.aux,p,420,430,.64,(p.x-primary.x)/150);}
};
P.snapshot=function(){return{...oldSnapshot.call(this),realmPerformance:true,restoredFrom:'R1.2 B 梦幻沉浸',palette:options.palette,config:{...options},source:anchors().map(p=>[p.x,p.y]),cycle:this._cycle,solver:this.engine.info?.()||{frames:this.engine.frames},singleSharedPlume:true}};
if(query.has('smokeTest')){document.addEventListener('DOMContentLoaded',()=>{const panel=document.createElement('aside');panel.id='smoke-test';panel.style.cssText='position:fixed;z-index:200;right:18px;top:100px;padding:14px 18px;background:rgba(248,244,229,.88);color:#43554b;font:14px serif;border-top:1px solid #a4aa96;max-width:255px;line-height:1.8';panel.innerHTML='<b>香烟色系 · 开发比较</b><div id="smoke-colors"></div><small>仅成境后起烟；切色会清空上一色。<br>艺术化配色，不对应真实烟色。</small><div><button id="smoke-hide">收起测试控件</button></div>';document.body.append(panel);for(const[id,c]of Object.entries(palettes)){const b=document.createElement('button');b.textContent=c.name;b.dataset.color=id;b.style.cssText='background:none;border:0;border-bottom:1px solid #a8ad9b;margin:6px 9px 6px 0;padding:3px;color:inherit;cursor:pointer';b.onclick=()=>{configure({palette:id});panel.querySelectorAll('[data-color]').forEach(v=>v.style.fontWeight=v.dataset.color===id?'bold':'normal')};panel.querySelector('#smoke-colors').append(b);}panel.querySelector('#smoke-hide').onclick=()=>panel.remove();});}
})();
