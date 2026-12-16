/* R3.2.3A: source-pixel art remains untouched. One vessel transform owns all spatial layers. */
(function(C){'use strict';
 const S=C.Spatial={ratio:.8,debug:false,contact:{normal:[815,824],transfer:[603,874]},portal:{x:835,y:581,rx:104,ry:18,hideY:581,sinkY:630},lastRelease:null};
 let requested=Number(new URLSearchParams(location.search).get('size'));if([.85,.8,.75].includes(requested))S.ratio=requested;
 const SP=C.Scene.prototype;
 S.mouth=p=>({x:p.x,y:p.foot-154.8*p.s,rx:138.6*p.s,ry:46.8*p.s});
 SP.pos=function(){let r=S.ratio,k=C.smooth(this.layoutT/1.35),transfer=this.phase===3,end=this.phase===4,from=S.contact.normal,to=S.contact.transfer;
  let x=transfer?C.lerp(from[0],to[0],k):end?to[0]:from[0],foot=transfer?C.lerp(from[1],to[1],k):end?to[1]+240*C.smooth(this.layoutT/1.65):from[1];
  return{mortar:{x,y:foot-112*r,foot,s:r,alpha:end?1-C.smooth((this.layoutT-1.15)/.5):1},censer:{x:835,y:S.portal.sinkY,s:1,alpha:transfer?C.smooth((this.layoutT-1.35)/.5):end?1:0},box:{x:0,y:0,alpha:1}};
 };
 S.setRatio=r=>{if([.85,.8,.75].includes(r)){S.ratio=r;document.querySelectorAll('[data-size]').forEach(n=>n.classList.toggle('active',+n.dataset.size===r));}};
 function blend(a,b,k,lift=0){return{x:C.lerp(a.x,b.x,k),y:C.lerp(a.y,b.y,k)-Math.sin(k*Math.PI)*lift};}
 function lip(q,t){return C.spoonPoint(q,(-(t.rx||23)+2)*q.s,0);}
 S.lip=(scene,t)=>lip(scene.toolPose(t),t);
 SP.toolPose=function(t){if(t.worldPose)return{...t};let r=S.ratio,v=this.pos().mortar,q=this.map(t),s=r,angle=t.angle||0,head={x:q.x,y:q.y};
  if(t.kind==='parked-add')return{...t,x:500,y:837,angle:0,s:r};
  if(t.kind==='parked-transfer')return{...t,x:1040,y:852,angle:-.06,s:r};
  if(t.kind==='pestle'||t.kind==='stir'){
   let sample={x:t.x-C.vessels.mortar.x,z:t.z||0,container:'mortar'};
   head=this.map(C.project({...sample,h:this.m.floor(sample)+1}));
   if(t.kind==='stir')angle=-.62+(t.angle||0)*.35;
  }
  if(t.kind==='add'){
   let u=t.u||0,cell=C.boxCell(this.m.job?.portion.id??this.activeCell).center,hover={x:cell.x,y:cell.y-24},dock={x:500,y:837};
   let type=this.m.job?.portion.type||0,offset=[[-58,18],[55,-23],[0,58]][type],mouth=S.mouth(v),target={x:v.x+offset[0]*r+12*r,y:mouth.y-100*r};
   // Tilt around a fixed grip; the particle origin uses the exact resulting head/lip transform.
   target.x+=125*r*(1-Math.cos(angle))-5*r*Math.sin(angle);target.y-=125*r*Math.sin(angle)+5*r*(Math.cos(angle)-1);
   if(u<.10)head=blend(dock,hover,C.smooth(u/.10),24);
   else if(u<.19)head=blend(hover,cell,C.smooth((u-.10)/.09));
   else if(u<.29)head=blend(cell,hover,C.smooth((u-.19)/.10));
   else if(u<.50)head=blend(hover,target,C.smooth((u-.29)/.21),26);
   else if(u<.85)head=target;
   else head=blend({x:v.x+offset[0]*r+12*r,y:mouth.y-100*r},dock,C.smooth((u-.85)/.15),24);
  }
  if(t.kind==='transfer'){
   let u=t.u||0,cap=this.m.capacity(),travel=C.smooth((u-.24)/.28),floorSample={x:0,z:0,container:'mortar'},contact=this.map(C.project({...floorSample,h:this.m.floor(floorSample)+1}));
   s=C.lerp(r,.85,travel);let scoopAngle=-.62,tilt=C.smooth((u-.51)/.07)*(1-C.smooth((u-.79)/.12));angle=C.lerp(scoopAngle,-.72,tilt);
   let dx=(-cap.rx+2)*s*Math.cos(angle),dy=(-cap.rx+2)*s*Math.sin(angle),target={x:835-dx,y:548-dy};
   let start={x:contact.x-18*r+36*r*C.smooth(u/.24),y:contact.y-2*r};head=blend(start,target,travel,27);
   if(u>.86){let k=C.smooth((u-.86)/.14);head=blend(target,{x:1040,y:852},k,28);angle=C.lerp(angle,-.06,k);s=C.lerp(s,r,k);}
  }
  return{...t,x:head.x,y:head.y,s,angle};
 };
 // Source in model space is the inverse transform of the actual rendered spoon lip.
 // Removes the obsolete +50 screen offset and old censer scaling compensation.
 C.releaseFrom=(t,container,z=0)=>{let scene=C.Official.scene,q=scene.toolPose(t),at=lip(q,t),v=scene.pos()[container];S.lastRelease={container,world:at,head:{x:q.x,y:q.y},angle:q.angle,scale:q.s,time:scene.m.time};
  let localX=(at.x-v.x)/v.s,localH=C.depth*z-(at.y-v.y)/v.s;S.originAudit??={mortar:{count:0,maxError:0},censer:{count:0,maxError:0}};let audit=S.originAudit[container];audit.count++;let check=scene.map({x:C.vessels[container].x+localX,y:C.vessels[container].y+C.depth*z-localH},container);audit.maxError=Math.max(audit.maxError,Math.hypot(check.x-at.x,check.y-at.y));return{x:localX,z,h:localH,vx:-Math.cos(q.angle)*C.range(27,39)/v.s,vz:C.range(-6,6),vh:Math.sin(q.angle)*C.range(26,38)/v.s};};
 // Audit the actual world pose rather than the previous offscreen experiment coordinate system.
 C.Model.prototype.audit=function(t,kind){let q=C.Official.scene.toolPose(t),head={x:q.x,y:q.y},handle=C.spoonPoint(q,125*q.s,-5*q.s),at=lip(q,t),a=this.releaseAudit[kind];a.count++;if(handle.y>=head.y||at.y<=head.y||q.angle>=0)a.wrongPose++;a.last={angle:q.angle,head,handle,lip:at};};
 const P=C.Official;
 function imageAt(g,id,anchor,scale){let b=PropConfig[id].crop,im=P.images[id];g.drawImage(im,-(anchor[0]-b[0])*scale,-(anchor[1]-b[1])*scale,im.width*scale,im.height*scale);}
 SP.mortar=function(g,front=false){let p=this.pos().mortar;if(p.alpha<=0)return;g.save();g.globalAlpha=p.alpha;g.translate(p.x,p.foot);g.scale(p.s,p.s);
  if(!front){g.save();g.filter='blur(5px)';g.fillStyle='rgba(54,43,29,.10)';g.beginPath();g.moveTo(-84,-2);g.bezierCurveTo(-61,-9,48,-9,83,-2);g.bezierCurveTo(100,3,113,12,103,17);g.bezierCurveTo(62,19,-47,12,-84,4);g.closePath();g.fill();g.filter='blur(1.5px)';g.fillStyle='rgba(46,40,28,.16)';g.beginPath();g.moveTo(-65,-1);g.quadraticCurveTo(0,6,68,-1);g.quadraticCurveTo(53,8,0,8);g.quadraticCurveTo(-55,6,-65,-1);g.fill();g.restore();imageAt(g,'P03',[765,820],.36);}
  else{let b=PropConfig.P03.crop,im=P.images.P03_front;g.drawImage(im,-(765-b[0])*.36,-(820-b[1])*.36,im.width*.36,im.height*.36);}g.restore();
 };
 // Draw only an actual entering stream at the censer aperture. All retained mass is hidden in its deep cavity.
 const baseGrain=SP.grain;
 SP.grain=function(g,p){if(p.container==='censer'){
   let q=this.map(C.project(p),'censer'),v=S.portal;if(p.state!=='fall'||q.y>=v.hideY)return;
   if(Math.abs(q.x-v.x)>v.rx-5)return;g.save();if(q.y>=v.y-v.ry){g.beginPath();g.ellipse(v.x,v.y,v.rx,v.ry,0,0,Math.PI*2);g.clip();}
   let rr=Math.max(.55,p.r)*q.s;g.translate(q.x,q.y);g.rotate(p.angle);g.globalAlpha=C.clamp((v.hideY-q.y)/6,0,1);g.fillStyle=C.rgb(p.tint,.92);g.fillRect(-rr*.7,-rr*.4,rr*1.4,rr*.8);g.restore();return;
  }
  let v=this.pos().mortar,mouth=S.mouth(v);g.save();g.globalAlpha*=v.alpha;
  // The opening clips settled content; incoming particles above the rim remain visible.
  if(p.state==='rest'||this.map(C.project(p)).y>=mouth.y-mouth.ry){g.beginPath();g.ellipse(mouth.x,mouth.y,mouth.rx,mouth.ry,0,0,Math.PI*2);g.clip();}
  P.powderStamp(this,g,p);let q=this.map(C.project(p)),rr=Math.max(.65,p.r)*q.s;g.translate(q.x,q.y);g.rotate(p.angle);g.fillStyle=C.rgb(p.tint,.94);if(rr>1.8){g.beginPath();g.moveTo(-rr,-rr*.25);g.lineTo(rr*.85,-rr*.55);g.lineTo(rr,rr*.25);g.lineTo(-rr*.7,rr*.5);g.closePath();g.fill();}else g.fillRect(-rr*.7,-rr*.4,rr*1.4,rr*.8);g.restore();
 };
 // Do not repaint an elevated spoon handle behind the mortar's side wall. A single stable raised-handle pose clears its rim.
 SP.drawTool=function(g,t){let q=this.toolPose(t);this.tool=q;g.save();g.globalAlpha*=t.alpha??1;g.translate(q.x,q.y);g.scale(q.s,q.s);if(t.kind.startsWith('parked-')){let id=t.kind==='parked-transfer'?'P06':'P05',im=P.images[id],b=PropConfig[id].crop,anchor=id==='P06'?[600,400]:[416,350],scale=id==='P06'?(t.rx||48)/345:.106;P.tableShadows??={};if(!P.tableShadows[id]){let c=document.createElement('canvas');c.width=im.width;c.height=im.height;let x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle='rgba(54,43,28,.17)';x.fillRect(0,0,c.width,c.height);P.tableShadows[id]=c;}g.save();g.rotate(q.angle);g.translate(3,3);g.filter='blur(3px)';g.drawImage(P.tableShadows[id],-(anchor[0]-b[0])*scale,-(anchor[1]-b[1])*scale,im.width*scale,im.height*scale);g.restore();}let local={...t,x:0,y:0,angle:q.angle};if(t.kind==='pestle')C.Assets.pestle(g,local);else C.Assets.spoon(g,local,t.kind);g.rotate(q.angle||0);
  if(t.kind==='add'&&t.load>0){let color=C.palette[this.m.job?.portion.type||0];for(let i=this.m.job?.portion.emitted||0;i<54;i++){let rad=Math.sqrt((i*.618)%1)*17,slide=C.smooth((t.u-(.55+(i+1)/54*.23-.08))/.08);g.fillStyle=C.rgb(color,C.smooth((t.u-.17)/.10));g.fillRect(C.lerp(Math.cos(i*2.4)*rad,-21,slide),C.lerp(Math.sin(i*2.4)*rad*.2-2,0,slide),2.5,1.3);}}
  if(t.kind==='transfer'){for(let p of this.m.particles){if(p.state!=='cargo')continue;let a=p.noise*628,rad=Math.sqrt((p.noise*173)%1),slide=C.smooth(((t.u||0)-(.58+p.noise*.18-.07))/.07),xx=C.lerp(Math.cos(a)*rad*(t.rx-5),-t.rx+2,slide),yy=C.lerp(Math.sin(a)*rad*(t.ry-4)-2-t.mound*(1-rad*rad),0,slide);if(p.pickup){let src=this.map(p.pickup),dx=(src.x-q.x)/q.s,dy=(src.y-q.y)/q.s,cs=Math.cos(q.angle),sn=Math.sin(q.angle),k=C.smooth((this.m.time-p.pickupAt)/.15);xx=C.lerp(dx*cs+dy*sn,xx,k);yy=C.lerp(-dx*sn+dy*cs,yy,k);}g.fillStyle=C.rgb(p.tint);g.fillRect(xx,yy,1.6,1);}}
  g.restore();if(!t.ghost)this.lastToolWorld={...q};
 };
 // The inherited draw order already places the P03 near wall after content/tools, and censer front after its stream.
 const front=SP.mortar;SP.mortar=function(g,near){front.call(this,g,near);if(!near||!S.debug)return;let p=this.pos(),m=S.mouth(p.mortar);g.save();g.strokeStyle='#ad583c';g.lineWidth=1;g.beginPath();g.ellipse(m.x,m.y,m.rx,m.ry,0,0,Math.PI*2);g.stroke();g.strokeStyle='#507873';g.beginPath();g.ellipse(835,581,104,18,0,0,Math.PI*2);g.stroke();g.fillStyle='#573f2d';g.font='13px serif';for(let a of[[p.mortar.x,p.mortar.foot,'研钵接触点'],[835,810,'香炉原位炉足'],[835,630,'炉腔隐藏终点']]){g.fillRect(a[0]-2,a[1]-2,4,4);g.fillText(a[2],a[0]+7,a[1]);}if(S.lastRelease){let a=S.lastRelease.world;g.strokeStyle='#ac573b';g.beginPath();g.arc(a.x,a.y,4,0,Math.PI*2);g.stroke();}g.restore();};
 document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>S.setRatio(+b.dataset.size));document.querySelector('#spatial-debug').onchange=e=>S.debug=e.target.checked;});
})(Craft);
