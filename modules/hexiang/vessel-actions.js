/* Automatic lid preparation/return surrounds the accepted transfer motion; no extra clicks. */
(()=>{'use strict';const C=Craft,V=Vessels,MP=C.Model.prototype,start=MP.start,step=MP.step;
function offset(open,t,c){if(open){if(t<.65)return{x:0,y:-70*C.smooth(t/.65)};if(t<1.25){const k=C.smooth((t-.65)/.6);return{x:c.park.x*k,y:C.lerp(-70,c.park.y,k)}}return{...c.park};}if(t<.75){const k=C.smooth(t/.75);return{x:c.park.x*(1-k),y:C.lerp(c.park.y,-70,k)}}return{x:0,y:-70*(1-C.smooth((t-.75)/.7))};}
MP.start=function(kind){if(kind!=='transfer')return start.call(this,kind);if(V.busy)return false;const c=V.get();if(!c.hasLid)return start.call(this,kind);if(this.phase!=='transfer'||this.mix<1||this.doneTransfer||this.op.transfer||this.action||this.job||this.queue.length)return false;V.state='opening';V.clock=0;V.busy=true;this.complete=false;V.lidOffset={x:0,y:0};return true;};
MP.step=function(raw){if(V.batch!==this.batch){V.batch=this.batch;V.reset();}const dt=Math.min(raw,.035)*this.params.speed,c=V.get();if(V.state==='opening'){V.clock+=dt;V.lidOffset=offset(true,V.clock,c);if(V.clock>=1.5){V.state='pouring';V.clock=0;if(!start.call(this,'transfer'))V.reset();}}
 step.call(this,raw);
 if(V.state==='pouring'&&this.doneTransfer&&!this.particles.some(p=>p.state==='fall')){V.state='closing';V.clock=0;}
 if(V.state==='closing'){V.clock+=dt;V.lidOffset=offset(false,V.clock,c);if(V.clock>=1.45){V.state='closed';V.lidOffset={x:0,y:0};V.clock=0;V.busy=false;}}
};
// One accepted monochrome solver is reused at configured real apertures/holes.
const enabled=SceneSmoke.prototype.enabled;SceneSmoke.prototype.enabled=function(){return enabled.call(this)&&!V.busy&&(!V.get().hasLid||V.state==='closed')};
SceneSmoke.prototype.draw=function(g){if(!this.enabled()||this.elapsed<.45)return;const c=this.scene.pos().censer;if(c.alpha<.05)return;const fade=Math.min(1,(this.elapsed-.45)/1.4)*c.alpha;for(const p of V.get().smoke){g.save();g.globalAlpha=fade*p.weight;g.beginPath();g.rect(p.x-p.w/2-2,p.y-p.h,p.w+4,p.h+2);g.clip();g.translate(p.x,p.y);if(p.convergeX!==undefined)g.transform(1,0,(p.x-p.convergeX)/(.65*p.h),1,0,0);g.drawImage(this.canvas,-p.w/2,-.84*p.h,p.w,p.h);g.restore();}};
const snapshot=SceneSmoke.prototype.snapshot;SceneSmoke.prototype.snapshot=function(){return{...snapshot.call(this),source:V.get().smoke.map(v=>[v.x,v.y]),vesselId:V.id,lidState:V.state,sharedSolver:true}};
})();
