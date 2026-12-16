/* R3.2.3B: head anchored routes, physical lift segments, source-pixel depth splitting. */
(function(C){'use strict';const M=C.Motion={duration:{add:3.65,mix:3.6,transfer:4.6},anchors:{P05:{head:[416,350],lip:[195,350],neck:[650,350],grip:[1730,350],handleEnd:[2010,350],mouthLocal:{rx:18,ry:6},payloadLocal:{rx:16,ry:3},rotationPivot:{travel:"head",pour:"lip"}},P06:{head:[600,400],lip:[245,400],neck:[930,400],grip:[1400,400],handleEnd:[1650,400],mouthLocal:"capacity.rx/ry",payloadLocal:"capacity.rx-5, capacity.ry-4, capacity.mound",rotationPivot:{travel:"head",pour:"lip"}}}},S=C.Spatial,P=C.Official,SP=C.Scene.prototype,oldPose=SP.toolPose,oldDraw=SP.drawTool;
const blend=(a,b,k,lift=0)=>({x:C.lerp(a.x,b.x,k),y:C.lerp(a.y,b.y,k)-Math.sin(k*Math.PI)*lift}),k=(u,a,b)=>C.smooth((u-a)/(b-a));
function pivot(lip,angle,s,rx){return{x:lip.x-(-rx+2)*s*Math.cos(angle),y:lip.y-(-rx+2)*s*Math.sin(angle)}}
SP.toolPose=function(t){if(t.worldPose)return{...t};let v=this.pos().mortar,r=S.ratio,mouth=S.mouth(v),q={...t,s:r,zone:'air'},head,angle=t.angle||0;
 if(t.kind.startsWith('parked-'))return{...oldPose.call(this,t),zone:'table'};
 if(t.kind==='pestle')return{...oldPose.call(this,t),zone:'mortar'};
 if(t.kind==='stir'){let sample={x:t.x-C.vessels.mortar.x,z:t.z||0,container:'mortar'};head=this.map(C.project({...sample,h:t.contactH??(this.m.floor(sample)+1)}));return{...q,...head,s:r,angle:this.m.action?.kind==='mix'?t.angle:-.53,zone:'mortar'};}
 if(t.kind==='add'){
  let u=(t.u||0)*3.65,cell=C.boxCell(this.m.job?.portion.id??this.activeCell),floor={x:cell.center.x,y:cell.center.y-8},dock={x:500,y:837},dockTop={x:500,y:618},hover={x:floor.x,y:floor.y-56},type=this.m.job?.portion.type||0,targetLip={x:v.x+[-35,30,0][type]*r,y:mouth.y-23},above=pivot(targetLip,-.35,r,23);angle=-.35;q.cell=cell.id;
  if(u<.32){head=blend(dock,dockTop,k(u,0,.32));angle=C.lerp(0,-.35,k(u,0,.32));}
  else if(u<.65)head=blend(dockTop,hover,k(u,.32,.65),13);
  else if(u<.85){head=blend(hover,floor,k(u,.65,.85));q.zone='cell';}
  else if(u<1.10){head=floor;q.zone='cell';}
  else if(u<1.35){head=blend(floor,hover,k(u,1.10,1.35));q.zone='cell';}
  else if(u<1.95)head=blend(hover,above,k(u,1.35,1.95),30);
  else if(u<2.15)head=above;
  else if(u<2.80){angle=C.lerp(-.35,-.64,k(u,2.15,2.37));head=pivot(targetLip,angle,r,23);}
  else if(u<3.03){let end=pivot(targetLip,-.64,r,23);head=blend(end,{x:end.x,y:end.y-55},k(u,2.80,3.03));angle=C.lerp(-.64,-.35,k(u,2.80,3.03));}
  else if(u<3.40){let end=pivot(targetLip,-.64,r,23);head=blend({x:end.x,y:end.y-55},dockTop,k(u,3.03,3.40),15);}
  else{head=blend(dockTop,dock,k(u,3.40,3.65));angle=C.lerp(-.35,0,k(u,3.40,3.65));q.zone='table';}
 }
 if(t.kind==='transfer'){
  let u=t.u||0,cap=this.m.capacity(),sample={x:0,z:0,container:'mortar'},contact=this.map(C.project({...sample,h:this.m.floor(sample)+1})),hover={x:contact.x,y:mouth.y-65};angle=-.55;
  if(u<.13)head=hover;
  else if(u<.22){head=blend(hover,contact,k(u,.13,.22));q.zone='mortar';}
  else if(u<.32){head=contact;q.zone='mortar';}
  else if(u<.46){head=blend(contact,hover,k(u,.32,.46));q.zone='mortar';}
  else if(u<.62){q.s=C.lerp(r,.85,k(u,.46,.62));head=blend(hover,pivot({x:835,y:548},-.55,.85,cap.rx),k(u,.46,.62),28);}
  else if(u<.68){q.s=.85;head=pivot({x:835,y:548},-.55,q.s,cap.rx);}
  else if(u<.84){q.s=.85;angle=C.lerp(-.55,-.65,k(u,.68,.72));head=pivot({x:835,y:548},angle,q.s,cap.rx);}
  else{q.s=C.lerp(.85,r,k(u,.84,1));head=blend(pivot({x:835,y:548},-.65,.85,cap.rx),{x:1040,y:852},k(u,.84,1),70);angle=C.lerp(-.65,-.06,k(u,.84,1));q.zone='air';}
 }
 return head?{...q,...head,angle}:oldPose.call(this,t);
};
function localTransform(g,q){g.translate(q.x,q.y);g.scale(q.s,q.s);g.rotate(q.angle||0)}
function paint(scene,g,t,q,part='all'){
 if(t.kind==='pestle'){oldDraw.call(scene,g,{...t,...q,worldPose:true});return;}
 let transfer=t.kind.includes('transfer'),neck=transfer?(t.rx||48)*330/345:24.804;
 g.save();g.globalAlpha*=t.alpha??1;localTransform(g,q);
 if(part!=='all'&&t.kind!=='stir'){g.beginPath();g.rect(part==='head'?-250:neck-1,-300,part==='head'?neck+250:600,600);g.clip();}
 if(t.kind==='stir'&&part!=='all'){let im=P.images.P05,b=PropConfig.P05.crop,cut=650-b[0],sx=part==='head'?0:cut,sw=part==='head'?cut:im.width-cut,scale=.106;g.drawImage(im,sx,0,sw,im.height,(sx-(416-b[0]))*scale,-(350-b[1])*scale,sw*scale,im.height*scale);}else C.Assets.spoon(g,{...t,x:0,y:0,angle:0},t.kind);
 if(part!=='handle'&&t.kind==='add'&&t.load>0){let color=scene.m.job?.portion.tint||C.palette[scene.m.job?.portion.type||0],u=(t.u||0)*3.65;for(let i=scene.m.job?.emittedNormalized??scene.m.job?.portion.emitted??0;i<54;i++){let rad=Math.sqrt((i*.618)%1)*16,slide=C.smooth((u-(2.26+(i+1)/54*.46-.10))/.10);g.fillStyle=C.rgb(color,C.smooth((u-.95)/.10));g.fillRect(C.lerp(Math.cos(i*2.4)*rad,-21,slide),C.lerp(Math.sin(i*2.4)*rad*.20-2,0,slide)+10*(1-C.smooth((u-.95)/.15)),2.3,1.2);}}
 if(part!=='handle'&&t.kind==='transfer')for(let p of scene.m.particles){if(p.state!=='cargo')continue;let a=p.noise*628,rad=Math.sqrt((p.noise*173)%1),slide=C.smooth(((t.u||0)-(.71+p.noise*.12-.055))/.055),xx=C.lerp(Math.cos(a)*rad*(t.rx-5),-t.rx+2,slide),yy=C.lerp(Math.sin(a)*rad*(t.ry-4)-2-t.mound*(1-rad*rad),0,slide);if(p.pickup){let src=scene.map(p.pickup),dx=(src.x-q.x)/q.s,dy=(src.y-q.y)/q.s,cs=Math.cos(q.angle),sn=Math.sin(q.angle),mix=C.smooth((scene.m.time-p.pickupAt)/.15);xx=C.lerp(dx*cs+dy*sn,xx,mix);yy=C.lerp(-dx*sn+dy*cs,yy,mix);}g.fillStyle=C.rgb(p.tint);g.fillRect(xx,yy,1.6,1);}
 g.restore();
}
SP.drawTool=function(g,t){let q=this.toolPose(t);this.tool=q;this._depthTool={t,q};if(t.kind.startsWith('parked-')){oldDraw.call(this,g,{...t,...q,worldPose:true});}else if(t.kind==='pestle')paint(this,g,t,q);else if(q.zone==='mortar')paint(this,g,t,q,'head');if(!t.ghost)this.lastToolWorld={...q};};
const mortar=SP.mortar;SP.mortar=function(g,front){if(!front)this._depthTool=null;mortar.call(this,g,front);if(front&&this._depthTool){let{t,q}=this._depthTool;if(t.kind!=='pestle'&&!t.kind.startsWith('parked-'))paint(this,g,t,q,q.zone==='mortar'?'handle':'all');}};
// Cell pickup is deliberately shallow. Draw the whole spoon once above the box.
SP.boxFront=function(){};
M.describe=(s,t)=>({pose:s.toolPose(t),lip:S.lip(s,t),mouth:S.mouth(s.pos().mortar),portal:S.portal});
})(Craft);
