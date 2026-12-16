(function(C){
 class Model{
 constructor(){this.params={speed:1,gravity:1,scatter:1,grain:1,texture:true};this.serial=0;this.batch=0;this.reset('flow');}
 reset(mode='flow'){
  this.mode=mode;this.phase=mode==='flow'?'add':mode;this.particles=[];this.dust=[];this.portions=[];this.queue=[];this.job=null;this.action=null;this.tool=null;this.held=false;this.drag=null;this.grind=0;this.mix=0;this.time=0;this.gridClock=0;this.grid={};this.op={grind:0,mix:0,transfer:0};this.hooks=0;this.batch++;this.complete=false;this.doneTransfer=false;this.mixHeld=false;this.assist=null;this.history=[];this.splitDone=false;this.operationSerial=0;this.addAnimationCount=0;this.releaseAudit={add:{count:0,wrongPose:0},transfer:{count:0,wrongPose:0}};
  if(['grind','mix','transfer'].includes(mode))this.fixture(mode);
 }
 fixture(mode){[0,0,2,4].forEach(id=>{let p=this.newPortion(id);this.emit(p,54,true)});this.rebuild();this.particles.forEach(p=>p.h=this.floor(p));
  if(mode!=='grind'){this.grind=1;this.split();this.particles.forEach(p=>{p.r=.75+C.rand()*.5;p.h=this.floor(p)});}
  if(mode==='transfer'){this.mix=1;let avg=this.average();this.particles.forEach(p=>{p.x=C.range(-110,110);p.z=C.range(-100,100);this.bound(p);p.tint=p.tint.map((v,i)=>C.lerp(v,avg[i],.7));p.h=this.floor(p)});}
 }
 newPortion(id){let material=C.materials[id],q={uid:++this.serial,id,type:material.type,ingredientId:material.ingredientId||null,tint:[...(material.tint||C.palette[material.type])],target:54,emitted:0};this.portions.push(q);return q;}
 counts(){return C.materials.map(m=>this.portions.filter(p=>p.id===m.id).length)}
 add(id){return this.addBatch(id,1)}
 addBatch(id,n){if(this.phase!=='add'||!Number.isInteger(id)||id<0||id>=6||!C.materials[id]?.ingredientId||!Number.isInteger(n)||n<1||n>99||this.job||this.queue.length||this.action||this.particles.some(p=>p.state==='fall'))return false;const operationId=++this.operationSerial,uids=[],target=Math.max(5,Math.round(54/Math.sqrt(n)));let leader=null;for(let i=0;i<n;i++){let q=this.newPortion(id);q.target=target;q.operationId=operationId;uids.push(q.uid);leader??=q;}this.history.push({operationId,id,ingredientId:C.materials[id].ingredientId,n,uids,status:'animating'});this.queue.push(leader);return true;}
 undoLast(){if(this.phase!=='add'||this.job||this.queue.length||this.action||this.particles.some(p=>p.state==='fall'))return false;const last=this.history.pop();if(!last)return false;let uids=new Set(last.uids);this.portions=this.portions.filter(q=>!uids.has(q.uid));this.particles=this.particles.filter(p=>!uids.has(p.uid));this.rebuild();return last;}
 recipe(){return C.materials.map(v=>({id:v.ingredientId,name:v.name,parts:this.counts()[v.id]})).filter(v=>v.id&&v.parts);}

 remove(id){if(this.phase!=='add')return;let q=this.portions.filter(p=>p.id===id).at(-1);if(!q)return;this.portions=this.portions.filter(p=>p!==q);this.queue=this.queue.filter(p=>p!==q);if(this.job?.portion===q){this.job=null;this.tool=null}this.particles=this.particles.filter(p=>p.uid!==q.uid);this.rebuild();}
 clear(){if(this.phase!=='add')return;this.portions=[];this.queue=[];this.job=null;this.tool=null;this.particles=[];this.dust=[];this.history=[];this.splitDone=false;this.rebuild();}
 emit(q,n,settled=false,tool=null){let t=q.type;let centers=[[-58,18],[55,-23],[0,58]],cen=centers[t];
  for(let i=0;i<n;i++){let a=C.range(0,Math.PI*2),rad=Math.sqrt(C.rand())*40;let p={uid:q.uid,id:q.id,type:t,x:cen[0]+Math.cos(a)*rad+(q.id%2?14:0),z:cen[1]+Math.sin(a)*rad,h:settled?0:130+C.rand()*10,vx:C.range(-22,22)*this.params.scatter,vz:C.range(-20,20)*this.params.scatter,vh:settled?0:C.range(-40,-15),r:C.range(2.8,4.7),angle:C.range(0,6.28),mass:1/(q.target||54),tint:q.tint.map(v=>v+C.range(-8,8)),state:settled?'rest':'fall',container:'mortar',noise:C.rand()};if(tool){Object.assign(p,C.releaseFrom(tool,'mortar',cen[1]+C.range(-4,4)));p.vx+=C.range(-80,80)*this.params.scatter;p.vz=C.range(-110,110)*this.params.scatter;this.audit(tool,'add');}this.bound(p);this.particles.push(p);q.emitted++;}
 }
 bound(p){let c=C.vessels[p.container],d=Math.hypot(p.x,p.z),limit=c.r-7;if(d>limit){p.x*=limit/d;p.z*=limit/d;let dot=(p.vx*p.x+p.vz*p.z)/(limit*limit);if(dot>0){p.vx-=p.x*dot*1.5;p.vz-=p.z*dot*1.5}}}
 rebuild(){this.grid={};for(let container of ['mortar','censer']){let a=new Float32Array(23*23),total=Math.max(1,this.portions.length),visualScale=container==='mortar'?(1+Math.log2(total))/total:1;this.grid[container]=a;for(let p of this.particles){if(p.container!==container||p.state!=='rest')continue;let gx=p.x/15+11,gz=p.z/15+11;for(let z=Math.floor(gz)-1;z<=Math.ceil(gz)+1;z++)for(let x=Math.floor(gx)-1;x<=Math.ceil(gx)+1;x++){if(x<0||z<0||x>22||z>22)continue;let d=(x-gx)**2+(z-gz)**2;a[z*23+x]+=p.mass*24*visualScale*Math.exp(-d*1.3)*(1-this.grind*.35)}}}}
 floor(p){let c=C.vessels[p.container],g=this.grid[p.container],x=C.clamp(p.x/15+11,0,21.999),z=C.clamp(p.z/15+11,0,21.999),ix=x|0,iz=z|0,fx=x-ix,fz=z-iz;let v=g?C.lerp(C.lerp(g[iz*23+ix],g[iz*23+ix+1],fx),C.lerp(g[(iz+1)*23+ix],g[(iz+1)*23+ix+1],fx),fz):0;return Math.min(p.container==='mortar'?14:c.rim-6,2+6*(Math.hypot(p.x,p.z)/c.r)**2+v);}
 average(){let a=[0,0,0],n=0;this.portions.forEach(q=>{(q.tint||C.palette[q.type]).forEach((v,i)=>a[i]+=v);n++});return a.map(v=>v/(n||1));}
 split(){if(this.splitDone)return;this.splitDone=true;let next=[];for(let p of this.particles){for(let i=0;i<3;i++){let q={...p,tint:[...p.tint],mass:p.mass/3,x:p.x+C.range(-3,3),z:p.z+C.range(-3,3),r:p.r*.55,noise:C.rand()};this.bound(q);next.push(q)}}this.particles=next;}
 start(kind){if(this.action||this.job||this.queue.length)return false;
  if(kind==='mix'&&this.grind<1||kind==='transfer'&&this.mix<1||kind==='transfer'&&this.doneTransfer)return false;
  if(this.op[kind])return false;this.op[kind]++;if(kind==='mix'){const rx=58+8*Math.log2(Math.max(1,Math.min(16,this.portions.length)));for(const p of this.particles){if(p.container!=='mortar'||p.state!=='rest')continue;const hash=n=>{let h=Math.sin(p.noise*n+17.23)*43758.5453;return h-Math.floor(h)},a=hash(913.7)*Math.PI*2,rad=Math.sqrt(hash(1563.1));p.mixFrom={x:p.x,z:p.z,tint:[...p.tint]};p.mixTarget={x:Math.cos(a)*rad*rx,z:-32+Math.sin(a)*rad*rx*.48};}}this.action={kind,t:0};this.complete=false;return true;
 }
 capacity(){let scale=Math.cbrt(Math.max(1,Math.min(4,this.portions.length)));return{rx:30*scale,ry:12*scale,mound:7*scale};}
 visibleTool(){if(this.tool)return this.tool;if(this.phase==='grind'&&this.grind<1)return{kind:'pestle',x:410,y:392,angle:0,z:0};if(this.phase==='mix'&&this.mix<1)return{kind:'stir',x:410,y:390,angle:0,z:0};if(this.phase==='transfer'&&!this.doneTransfer)return{kind:'transfer',x:370,y:390,angle:0,...this.capacity()};return null;}
 audit(tool,kind){let a=this.releaseAudit[kind],head=C.spoonPoint(tool,0,0),handle=C.spoonPoint(tool,168,-5),lip=C.spoonLip(tool);a.count++;if(handle.y>=head.y||lip.y<=head.y||tool.angle>=0)a.wrongPose++;a.last={angle:tool.angle,head,handle,lip};}
 holdMix(v){if(this.phase==='mix'&&this.mix<1){this.mixHeld=v;if(v&&!this.action)this.start('mix');}}
 hold(v){if(this.phase==='grind'&&this.grind<1){this.held=v;if(v&&!this.action)this.start('grind');}}
 step(raw){let dt=Math.min(raw,.035)*this.params.speed;this.time+=dt;this.gridClock+=dt;
  if(!this.job&&this.queue.length){this.job={portion:this.queue.shift(),t:0};this.addAnimationCount++;}
  if(this.job){let j=this.job;j.t+=dt;let u=j.u=j.t/C.Motion.duration.add,group=this.portions.filter(q=>q.operationId===j.portion.operationId),total=group.reduce((a,q)=>a+(q.target||54),0),emitted=group.reduce((a,q)=>a+q.emitted,0);j.emittedNormalized=emitted/(total||1)*54;
   this.tool={kind:'add',x:410,y:225,angle:-.5,rx:23,ry:6,load:1-emitted/(total||1),u};
   let pour=C.clamp((u-2.26/3.65)/(.46/3.65),0,1);for(const q of group){let wanted=Math.min(q.target||54,Math.floor(pour*(q.target||54)));if(wanted>q.emitted)this.emit(q,wanted-q.emitted,false,this.tool);}
   if(u>=1){const operation=this.history.find(op=>op.operationId===j.portion.operationId);if(operation)operation.status='complete';this.job=null;this.tool=null;}
  }
  let contact=null;
  if(this.action){let a=this.action;
   if(a.kind==='grind'){
    let moving=(this.held||this.assist==='grind')&&(this.inputMode!=='drag'||!this.drag||this.drag.energy>.03);if(moving){a.t+=dt;this.grind=C.clamp(a.t/2.6,0,1);if(this.grind>.29)this.split();}
    let ph=a.t*7.2,gain=C.smooth(a.t/.28),foot=this.drag&&this.inputMode==='drag'?{x:this.drag.x,z:this.drag.z}:{x:Math.cos(ph)*59*gain,z:Math.sin(ph)*40*gain};contact={...foot,vx:-Math.sin(ph)*125,vz:Math.cos(ph)*100,r:48,kind:'grind'};this.tool={kind:'pestle',...C.project({...foot,h:8+Math.sin(ph*2)*3,container:'mortar'}),angle:Math.sin(ph)*.13*gain,z:foot.z};
    if(this.drag)this.drag.energy*=Math.exp(-dt*14);if(!moving)contact=null;
    if(this.grind>=1){this.action=null;this.held=false;this.assist=null;this.complete=true;this.tool=null;}
   }else if(a.kind==='mix'){
    let moving=this.mixHeld||this.assist==='mix';if(moving)a.t+=dt;this.mix=C.clamp(a.t/C.Motion.duration.mix,0,1);
    // Restore the earlier broad powder coupling, with velocity derived from the actual local arc.
    let ph=a.t*4.2,u=C.clamp(a.t/.3,0,1),gain=C.smooth(u),dg=u>0&&u<1?6*u*(1-u)/.3:0,sn=Math.sin(ph),cs=Math.cos(ph),arcZ=-12+18*sn*sn;
    let foot={x:45*sn*gain,z:arcZ*gain},targetH=this.floor({...foot,container:'mortar'})+1;
    if(a.contactH===undefined)a.contactH=this.floor({x:0,z:0,container:'mortar'})+1;
    if(moving)a.contactH=C.lerp(a.contactH,targetH,1-Math.exp(-dt*12));
    contact={...foot,vx:45*(4.2*cs*gain+sn*dg),vz:36*4.2*sn*cs*gain+arcZ*dg,r:76,kind:'mix'};
    this.tool={kind:'stir',...C.project({...foot,h:a.contactH,container:'mortar'}),contactH:a.contactH,angle:-.53+sn*.045*gain,z:foot.z};
    if(!moving)contact=null;if(this.mix>=1){this.action=null;this.mixHeld=false;this.assist=null;this.complete=true;this.tool=null;}
   }else if(a.kind==='transfer'){
    a.t+=dt;let u=a.t/C.Motion.duration.transfer,capacity=this.capacity();this.tool={kind:'transfer',x:410,y:375,angle:-.6,...capacity,u};
    for(let p of this.particles){if(p.state==='rest'&&p.container==='mortar'&&u>.22+p.noise*.08){p.pickup=C.project(p);p.pickupAt=this.time;p.state='cargo';}
     if(p.state==='cargo'&&u>.71+p.noise*.12){p.container='censer';p.state='fall';Object.assign(p,C.releaseFrom(this.tool,'censer',C.range(-7,7)));p.bounced=false;this.audit(this.tool,'transfer');}}
    if(u>=1){this.action=null;this.tool=null;this.complete=true;this.doneTransfer=true;this.hooks++;this.onTransfer?.({batchId:this.batch,counts:this.counts(),ingredients:this.recipe(),units:'relative-parts',preferredScheme:'dream',durationHint:9,skippable:true});}
   }
  }
  let avg=this.average();
  for(let p of this.particles){if(p.state==='cargo')continue;
   if(p.state==='fall'){p.vh-=1080*this.params.gravity*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.h+=p.vh*dt;this.bound(p);let f=this.floor(p);if(p.h<=f){p.h=f;if(Math.abs(p.vh)>75&&!p.bounced){p.vh=-p.vh*.17;p.bounced=true;p.vx*=.45;p.vz*=.45;}else{p.state='rest';p.vh=0;p.vx*=.2;p.vz*=.2;}}}
   else{
    if(contact){let dx=p.x-contact.x,dz=p.z-contact.z,d=Math.hypot(dx,dz),w=Math.max(0,1-d/contact.r);if(w){if(contact.kind!=='mix'){p.vx+=contact.vx*w*dt*14;p.vz+=contact.vz*w*dt*14;p.r=C.lerp(p.r,.75+p.noise*.5,dt*2.8);}}
     if(this.grind>0)p.r=Math.min(p.r,4.7*(1-this.grind)+.8+p.noise*.5);
    }
    if(this.phase==='mix'&&p.mixFrom){const u=C.smooth(this.mix),ph=this.mix*C.Motion.duration.mix*4.2,drift=Math.sin(Math.PI*this.mix)*5;p.x=C.lerp(p.mixFrom.x,p.mixTarget.x,u)+drift*Math.sin(ph+p.noise*6.28);p.z=C.lerp(p.mixFrom.z,p.mixTarget.z,u)+drift*.5*Math.cos(ph*.8+p.noise*6.28);p.vx=0;p.vz=0;p.tint=p.mixFrom.tint.map((v,i)=>C.lerp(v,avg[i]+(p.noise-.5)*5,u));}else{p.x+=p.vx*dt;p.z+=p.vz*dt;let damping=Math.exp(-dt*13);p.vx*=damping;p.vz*=damping;}this.bound(p);p.h=this.phase==='mix'?C.lerp(p.h,this.floor(p),1-Math.exp(-dt*18)):this.floor(p);
   }
  }
  if(contact&&C.rand()<dt*18&&this.dust.length<28){this.dust.push({x:contact.x+C.range(-20,20),z:contact.z+C.range(-15,15),h:16,vx:C.range(-15,15),vh:C.range(30,65),life:C.range(.5,.95),max:1,tint:avg,container:'mortar'});}
  this.dust=this.dust.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.h+=p.vh*dt;p.vh-=55*dt;return p.life>0});
  if(this.gridClock>.075){this.gridClock=0;this.rebuild();}
 }
 metrics(){let mass={mortar:0,censer:0,cargo:0},escape=0;for(let p of this.particles){mass[p.state==='cargo'?'cargo':p.container]+=p.mass;let c=C.vessels[p.container];if(p.state!=='cargo'&&Math.hypot(p.x,p.z)>c.r-6.9)escape++;}let pending=this.portions.reduce((s,q)=>s+((q.target||54)-q.emitted)/(q.target||54),0);return{phase:this.phase,mode:this.mode,counts:this.counts(),selected:this.counts().filter(Boolean).length,total:this.portions.length,particles:this.particles.length,pending:this.queue.length+(this.job?1:0),settling:this.particles.filter(p=>p.state==='fall').length,grind:this.grind,mix:this.mix,op:{...this.op},mass,pendingMass:pending,massError:Math.abs(Object.values(mass).reduce((a,b)=>a+b,0)+pending-this.portions.length),escaped:escape,hooks:this.hooks,done:this.doneTransfer,complete:this.complete,history:this.history.map(v=>({...v,uids:[...v.uids]})),addAnimationCount:this.addAnimationCount,ingredients:this.recipe(),assist:this.assist,releaseAudit:JSON.parse(JSON.stringify(this.releaseAudit)),tool:this.visibleTool()};}
 }
 C.Model=Model;
})(Craft);
