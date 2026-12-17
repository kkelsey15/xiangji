(function(C){
const W=1671,H=941,E=C.ellipse;
class Scene{
 constructor(canvas,m){this.canvas=canvas;this.g=canvas.getContext('2d');this.m=m;this.scheme='B';this.phase=0;this.images={};this.camera={z:1.27,x:540,y:941};this.cameraStart={...this.camera};this.target={...this.camera};this.cameraT=1;this.layoutT=2;this.fps=0;this.frame=0;this.cost=0;this.clock=performance.now();this.tool=null;this.outline=false;this.far=false;this.boxOpen=0;this.boxTarget=0;this.activeCell=0;this.boxSpeed=1/.9;new ResizeObserver(()=>this.resize()).observe(canvas.parentElement);this.resize();}
 async load(){await Promise.all(Object.entries(SceneImages).map(async([k,src])=>{let im=new Image;im.src=src;await window.xjDecode(im);this.images[k]=im}));}
 resize(){let b=this.canvas.parentElement.getBoundingClientRect();this.w=b.width;this.h=b.height;this.dpr=Math.min(devicePixelRatio||1,1.5);this.canvas.width=this.w*this.dpr;this.canvas.height=this.h*this.dpr;this.fit=Math.min(this.w/W,this.h/H);this.ox=(this.w-W*this.fit)/2;this.oy=(this.h-H*this.fit)/2;}
 setCamera(far=false,instant=false){this.far=far;let l=Layouts[this.scheme];this.cameraStart={...this.camera};this.target=far?{z:1,x:l.center[0],y:l.center[1]}:{z:l.zoom,x:l.center[0],y:l.center[1]};this.cameraT=instant?1:0;if(instant)this.camera={...this.target};}
 setScheme(k,instant=false){this.scheme=k;this.setCamera(this.phase===4||this.far,instant);}
 setPhase(p,instant=false){this.phase=p;if(p!==0)this.boxTarget=0;this.layoutT=instant?2:0;this.setCamera(p===4,instant);}
 pos(){let l=Layouts.B,v=l.mortar,d=l.transfer,q=C.smooth(this.layoutT/1.2),transfer=this.phase===3,ending=this.phase===4,exit=C.smooth(this.layoutT/.85);let x=ending?d.x-8*exit:transfer?C.lerp(v.x,d.x,q):v.x;let foot=ending?d.foot+7*exit:transfer?C.lerp(v.foot,d.foot,q):v.foot;return{mortar:{x,y:foot-112,s:1,foot,alpha:ending?1-exit:1},censer:{x:transfer?C.lerp(1005,835,C.smooth((this.layoutT-.65)/.8)):835,y:594,s:112/88,alpha:transfer?C.smooth((this.layoutT-.65)/.8):ending?1:0},box:{x:0,y:0,alpha:1}};}
 toggleBox(){if(this.phase!==0||this.m.job||this.m.queue.length)return false;this.boxTarget=this.boxTarget?0:1;return true;}
 boxGeometry(){let theta=C.smooth(this.boxOpen)*105*Math.PI/180,cs=Math.cos(theta),sn=Math.sin(theta);return{theta,hinge:[[191,650],[469,650]],quad:[[191,650],[469,650],[469-17*cs,650+46*cs-130*sn],[191-59*cs,650+46*cs-130*sn]]};}

 map(p,which='mortar'){let c=this.pos()[which],v=C.vessels[which];return{x:c.x+(p.x-v.x)*c.s,y:c.y+(p.y-v.y)*c.s,s:c.s};}
 worldToScreen(p){let c=this.camera;return{x:this.ox+this.fit*(c.x+(p.x-c.x)*c.z),y:this.oy+this.fit*(c.y+(p.y-c.y)*c.z)}}
 screenToWorld(p){let c=this.camera;return{x:((p.x-this.ox)/this.fit-c.x)/c.z+c.x,y:((p.y-this.oy)/this.fit-c.y)/c.z+c.y}}
 toolPose(t){let p=this.map(t),s=p.s;if(t.kind==='transfer'){let travel=C.smooth(((t.u||0)-.24)/.28),n=this.map(t,'censer');p={x:C.lerp(p.x,n.x,travel),y:C.lerp(p.y,n.y,travel)+50*travel};s=C.lerp(this.pos().mortar.s,n.s,travel);}else if(t.kind==='add'){let u=t.u,cell=C.boxCell(this.m.job?.portion.id??this.activeCell).center,source={x:cell.x,y:cell.y},hover={x:cell.x,y:cell.y-36};
 if(u<.16){p={x:source.x,y:C.lerp(source.y-18,source.y,C.smooth(u/.07))};}
 else if(u<.24){p={x:source.x,y:C.lerp(source.y,hover.y,C.smooth((u-.16)/.08))};}
 else if(u<.44){let k=C.smooth((u-.24)/.20);p={x:C.lerp(hover.x,p.x,k),y:C.lerp(hover.y,p.y,k)-Math.sin(k*Math.PI)*28};}
 else if(u>.90){let k=C.smooth((u-.90)/.10),centers=[[-58,18],[55,-23],[0,58]],c=centers[this.m.job?.portion.type||0],target=this.map(C.spoonPose(410+c[0],225,0,{kind:'add'}));p={x:C.lerp(target.x,source.x,k),y:C.lerp(target.y,source.y-18,k)-Math.sin(k*Math.PI)*16};}
 s=1;}
 return{...t,x:p.x,y:p.y,s};}
 shadow(g,points,opacity=.2){g.save();g.filter='blur(6px)';g.fillStyle=`rgba(60,43,28,${opacity})`;g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill();g.restore();}
 triangle(g,img,src,dst){let a=src[0],b=src[1],c=src[2],A=dst[0],B=dst[1],D=dst[2],den=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(den)<1e-6)return;let aa=((B[0]-A[0])*(c[1]-a[1])-(D[0]-A[0])*(b[1]-a[1]))/den,bb=((B[1]-A[1])*(c[1]-a[1])-(D[1]-A[1])*(b[1]-a[1]))/den,cc=((D[0]-A[0])*(b[0]-a[0])-(B[0]-A[0])*(c[0]-a[0]))/den,dd=((D[1]-A[1])*(b[0]-a[0])-(B[1]-A[1])*(c[0]-a[0]))/den;g.save();g.beginPath();dst.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();g.transform(aa,bb,cc,dd,A[0]-aa*a[0]-cc*a[1],A[1]-bb*a[0]-dd*a[1]);g.drawImage(img,0,0);g.restore();}
 poly(g,pts,fill,stroke){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.stroke()}}
 cellQuad(b){return[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(([u,v])=>{let p=C.boxPoint(u,v);return[p.x,p.y]})}
 box(g){g.save();g.drawImage(this.images.boxShadow,0,0);if(this.boxOpen<.001){g.drawImage(this.images.box,0,0);g.restore();return;}
 g.drawImage(this.images.boxBody,0,0);let opening=[[132,696],[191,650],[469,650],[452,696]],floor=g.createLinearGradient(0,650,0,701);floor.addColorStop(0,'#57412b');floor.addColorStop(1,'#9e7b50');this.poly(g,opening,floor,'#735537');
 for(let id=0;id<6;id++){let cell=C.boxCell(id),quad=this.cellQuad(cell.bounds);g.lineWidth=3;this.poly(g,quad,'#67523a','#b59768');g.save();this.poly(g,quad);g.clip();for(let j=0;j<90;j++){let hash=((j*437+id*719)%997)/997,hash2=((j*283+id*127)%991)/991,u=C.lerp(cell.bounds[0]+.016,cell.bounds[2]-.016,hash),v=C.lerp(cell.bounds[1]+.035,cell.bounds[3]-.035,hash2),p=C.boxPoint(u,v),t=C.palette[Math.floor(id/2)];g.fillStyle=C.rgb(t.map(n=>n+(j%7-3)*4),.94);g.fillRect(p.x,p.y,2.2+j%3,1.1+(j%2)*.5);}g.restore();if(id===(this.m.job?.portion.id??this.activeCell)){g.lineWidth=1.2;this.poly(g,quad,null,'#ded2a7');}}
 // Stable rear hinge, rotating free edge. Camera projection of a rigid lid; no image swap.
 let geo=this.boxGeometry(),q=geo.quad,dy=q[2][1]-650;g.lineWidth=1.7;if(dy>=0){let src=[[191,650],[469,650],[452,696],[132,696]];this.triangle(g,this.images.boxLid,[src[0],src[1],src[2]],[q[0],q[1],q[2]]);this.triangle(g,this.images.boxLid,[src[0],src[2],src[3]],[q[0],q[2],q[3]]);}else{let under=g.createLinearGradient(0,q[2][1],0,650);under.addColorStop(0,'#a78352');under.addColorStop(1,'#6f5032');this.poly(g,q,under,'#b18c5a');let inner=q.map(([x,y],i)=>[C.lerp(x,330,.06),C.lerp(y,580,.10)]);g.lineWidth=2;this.poly(g,inner,null,'#c4a374');}
 let edge=q.map(([x,y])=>[x,y+3]);this.poly(g,[q[3],q[2],edge[2],edge[3]],'#5c412b','#b69562');g.strokeStyle='#63482e';g.lineWidth=3;g.beginPath();g.moveTo(191,650);g.lineTo(469,650);g.stroke();for(let x of[224,430]){g.fillStyle='#a88e51';g.fillRect(x,647,18,5)}g.restore();}
 boxFront(g){if(this.boxOpen<.001)return;g.save();g.beginPath();g.rect(120,697,365,110);g.clip();g.drawImage(this.images.boxBody,0,0);g.restore();}

 mortar(g,front=false){let p=this.pos().mortar;if(p.alpha<=0)return;g.save();g.globalAlpha=p.alpha;g.translate(p.x,p.y);g.scale(p.s,p.s);let r=150,ry=30,y=-8,depth=112;
 if(!front){this.shadow(g,[[-110,104],[110,104],[139,124],[-99,129]],.24);E(g,0,106,101,7);g.fillStyle='rgba(61,51,37,.22)';g.fill();let grad=g.createLinearGradient(-165,-30,150,110);grad.addColorStop(0,'#b2b5a5');grad.addColorStop(.4,'#8d998c');grad.addColorStop(1,'#5d7068');g.fillStyle=grad;g.beginPath();g.moveTo(-164,-15);g.bezierCurveTo(-147,90,-110,112,0,112);g.bezierCurveTo(110,112,147,90,164,-15);g.closePath();g.fill();E(g,0,-15,164,38);g.fillStyle='#bfbeab';g.fill();E(g,0,y,r,ry);let inner=g.createLinearGradient(0,-57,0,5);inner.addColorStop(0,'#495e55');inner.addColorStop(1,'#9b9d83');g.fillStyle=inner;g.fill();g.strokeStyle='#e1d7b6';g.lineWidth=2;g.beginPath();g.ellipse(0,-15,160,35,0,Math.PI,2*Math.PI);g.stroke();}
 else{let grad=g.createLinearGradient(-160,-10,140,110);grad.addColorStop(0,'#b4b6a3');grad.addColorStop(.4,'#929d8c');grad.addColorStop(1,'#5d7469');g.fillStyle=grad;g.beginPath();g.moveTo(-r,y);g.ellipse(0,y,r,ry,0,Math.PI,0,true);g.lineTo(164,-15);g.bezierCurveTo(147,90,110,112,0,112);g.bezierCurveTo(-110,112,-147,90,-164,-15);g.closePath();g.fill();g.lineWidth=5;g.strokeStyle='#c6c7b0';g.beginPath();g.ellipse(0,-12,156,34,0,0,Math.PI);g.stroke();g.lineWidth=1;g.strokeStyle='#6c80713b';for(let i=0;i<13;i++){let x=-112+i*18;g.beginPath();g.moveTo(x,43);g.lineTo(x*.76,101);g.stroke();}}
 g.restore();}
 censer(g,front=false){let p=this.pos().censer;if(p.alpha<=0)return;g.save();g.globalAlpha=p.alpha;g.translate(p.x-835,0);if(!front){if(Math.abs(p.x-835)<.1)g.drawImage(this.images.censerShadow,0,0);else{this.shadow(g,[[733,803],[777,801],[811,824],[754,825]],.2);this.shadow(g,[[871,802],[914,802],[938,823],[881,823]],.18);}}g.drawImage(this.images[front?'censerFront':'censer'],0,0);g.restore();}
 grain(g,p){let q=this.map(C.project(p),p.container),r=Math.max(.65,p.r)*q.s;g.save();g.translate(q.x,q.y);g.rotate(p.angle);g.fillStyle=C.rgb(p.tint,.94);if(r>1.8){g.beginPath();g.moveTo(-r,-r*.25);g.lineTo(r*.85,-r*.55);g.lineTo(r,r*.25);g.lineTo(-r*.7,r*.5);g.closePath();g.fill();}else g.fillRect(-r*.7,-r*.4,r*1.4,r*.8);g.restore();}
 drawTool(g,t){let q=this.toolPose(t);this.tool=q;g.save();g.translate(q.x,q.y);g.scale(q.s,q.s);let n={...t,x:0,y:0};if(t.kind==='pestle')C.Assets.pestle(g,n);else C.Assets.spoon(g,n,t.kind);
 g.rotate(t.angle||0);
 if(t.kind==='add'&&t.load>0){let color=C.palette[this.m.job?.portion.type||0];for(let i=this.m.job?.portion.emitted||0;i<54;i++){let r=Math.sqrt((i*.618)%1)*18,slide=C.smooth((t.u-(.55+(i+1)/54*.23-.08))/.08);g.fillStyle=C.rgb(color,C.smooth((t.u-.07)/.09));g.fillRect(C.lerp(Math.cos(i*2.4)*r,-21,slide),C.lerp(Math.sin(i*2.4)*r*.20-2,0,slide),2.5,1.3);}}
 if(t.kind==='transfer'){for(let p of this.m.particles){if(p.state!=='cargo')continue;let a=p.noise*628,rad=Math.sqrt((p.noise*173)%1),slide=C.smooth(((t.u||0)-(.58+p.noise*.18-.07))/.07);let xx=C.lerp(Math.cos(a)*rad*(t.rx-5),-t.rx+2,slide),yy=C.lerp(Math.sin(a)*rad*(t.ry-4)-2-t.mound*(1-rad*rad),0,slide);if(p.pickup){let source=this.map(p.pickup),dx=(source.x-q.x)/q.s,dy=(source.y-q.y)/q.s,cs=Math.cos(t.angle),sn=Math.sin(t.angle),u=C.smooth((this.m.time-p.pickupAt)/.15);xx=C.lerp(dx*cs+dy*sn,xx,u);yy=C.lerp(-dx*sn+dy*cs,yy,u);}g.fillStyle=C.rgb(p.tint);g.fillRect(xx,yy,1.6,1);}}
 g.restore();}
 draw(dt){let start=performance.now();Craft.Official?.beginFrame(this,dt);this.smoke?.step(dt);this.branches?.update(dt);this.layoutT+=dt;this.boxOpen=C.clamp(this.boxOpen+Math.sign(this.boxTarget-this.boxOpen)*Math.min(Math.abs(this.boxTarget-this.boxOpen),dt*this.boxSpeed),0,1);if(this.cameraT<1){this.cameraT=Math.min(1,this.cameraT+dt/2.8);let u=this.cameraT;let k=u*u*u*(u*(u*6-15)+10);for(let key of ['z','x','y'])this.camera[key]=C.lerp(this.cameraStart[key],this.target[key],k);}
 let g=this.g,c=this.camera;g.setTransform(1,0,0,1,0,0);g.fillStyle='#282d2a';g.fillRect(0,0,this.canvas.width,this.canvas.height);g.setTransform(this.dpr*this.fit,0,0,this.dpr*this.fit,this.dpr*this.ox,this.dpr*this.oy);g.beginPath();g.rect(0,0,W,H);g.clip();g.translate(c.x,c.y);g.scale(c.z,c.z);g.translate(-c.x,-c.y);if(this.images.base)g.drawImage(this.images.base,0,0);this.ambient?.drawFarAir(g);this.branches?.draw(g);
 const worldPainter=g,appearance=this.realmPresentation?.enabled()?this.realmPresentation:null;if(appearance)g=appearance.begin();
 this.box(g);
 // Censer is farther from the viewer than the left-forward mortar; preserve depth order.
 this.censer(g);for(let p of this.m.particles)if(p.state!=='cargo'&&p.container==='censer')this.grain(g,p);this.censer(g,true);
 this.mortar(g);let t=Craft.Official.currentTool(this);this.tool=null;
 for(let p of this.m.particles)if(p.state!=='cargo'&&p.container==='mortar')this.grain(g,p);
 Craft.Official.drawExiting(this,g);if(t)this.drawTool(g,t);
 if(t?.z!==undefined)for(let p of this.m.particles)if(p.container==='mortar'&&p.state==='rest'&&p.z>t.z)this.grain(g,p);
 for(let p of this.m.dust){let q=this.map(C.project(p));g.fillStyle=C.rgb(p.tint,Math.min(.28,p.life*.28));g.fillRect(q.x,q.y,1,1);}
 this.mortar(g,true);this.boxFront(g);

 if(appearance){appearance.end(worldPainter);g=worldPainter;}
 if(this.outline){let l=Layouts[this.scheme],a=l.desk;g.strokeStyle='#445f4edd';g.lineWidth=2/c.z;g.setLineDash([9,7]);g.strokeRect(a[0],a[1],a[2]-a[0],a[3]-a[1]);g.setLineDash([]);g.fillStyle='#344d40';g.font='18px serif';g.fillText('共用桌面坐标 · 操作与移动范围',a[0]+8,a[3]-10);}
 g.setTransform(1,0,0,1,0,0);this.frame++;this.cost+=performance.now()-start;if(performance.now()-this.clock>1000){this.fps=this.frame*1000/(performance.now()-this.clock);this.cpu=this.cost/this.frame;this.frame=0;this.cost=0;this.clock=performance.now();}}
 hit(){let t=this.tool;if(!t)return null;let point=t.kind==='pestle'?C.spoonPoint(t,0,-89*t.s):C.spoonPoint(t,90*t.s,-5*t.s);let p=this.worldToScreen(point);return{...p,kind:t.kind,w:Math.max(52,65*t.s*this.fit*this.camera.z),h:Math.max(42,75*t.s*this.fit*this.camera.z)}}
}
C.Scene=Scene;
})(Craft);
