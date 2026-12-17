/* R3.7A. S05 clean plate; fixed joints from S00; source-pixel terminal clusters.
   No whole-tree displacement, no resampling of the mountains, desk, guqin or scroll. */
(()=>{'use strict';const C=PineConfig,W=C.width,H=C.height,TAU=Math.PI*2;
const canvas=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const path=points=>{const p=new Path2D();p.moveTo(...points[0]);for(const q of points.slice(1))p.lineTo(...q);p.closePath();return p};
const VS=`attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const FS=`precision highp float;varying vec2 uv;uniform float t,speed;uniform vec3 power;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float n=0.,a=.56;for(int i=0;i<4;i++){n+=a*noise(p);p=mat2(1.64,-1.12,1.12,1.64)*p+4.7;a*=.47;}return n;}
float cloud(vec2 p,float id,float y,float breadth,float velocity){
 float time=t*speed;vec2 q=vec2(p.x/210.-time*velocity,p.y/46.);
 vec2 warp=vec2(fbm(q*.59+vec2(id,time*.045)),fbm(q*.67+vec2(6.3-id,-time*.033)));
 float n=fbm(q+warp*1.8+id*3.1);
 float edge=fbm(vec2(p.x/340.+time*.020,id*2.7));
 float band=exp(-pow((p.y-y-(edge-.5)*26.)/breadth,2.)*1.6);
 return smoothstep(.25,.77,n)*band*(.78+.22*noise(q*.7+time*.04));}
void main(){vec2 p=vec2(uv.x*1671.,(1.-uv.y)*941.);float x=p.x;
 float far=cloud(p,1.,353.+27.*sin(x*.004+1.1),31.,.024)*power.x;
 float mid=cloud(p,3.,424.+45.*sin(x*.003+.4),49.,.067)*power.y;
 float near=cloud(p,6.,565.+32.*sin(x*.004-2.),57.,.043)*power.z;
 float a=clamp(far+mid+near,0.,.45);float breathe=.96+.04*sin(t*.13+p.x*.002);
 float tone=fbm(vec2(p.x/240.-t*.035,p.y/65.+t*.012));vec3 ink=mix(vec3(.77,.845,.84),vec3(.945,.965,.947),smoothstep(.25,.76,tone));gl_FragColor=vec4(ink,a*breathe);}`;
class PineScene{
 constructor(c=canvas()){this.canvas=c;this.g=c.getContext('2d',{alpha:false});this.images={};this.time=0;this.frames=0;this.view='live';this.paused=false;this.ready=false;this.enabled={branches:true,clouds:true,shadows:true};this.parameters=C.parameters;this.metrics={renderer:null,errors:[],maxNeedleAngle:0};this.desk=path(C.desk);}
 async load(){await Promise.all(Object.entries(PineAssets).map(async([key,src])=>{const im=new Image();im.fetchPriority=window.XJAssetPriority||'auto';im.src=src;await window.xjDecode(im);this.images[key]=im}));await window.XJWaitActive?.();
 this.cloudMask=canvas();const g=this.cloudMask.getContext('2d');g.fillStyle='white';g.fill(path(C.cloudRegion));
 // Inward-feathered receiving mask. No mist alpha may escape into foreground rocks or desk.
 const inner=canvas(),ig=inner.getContext('2d');ig.filter='blur(12px)';ig.drawImage(this.cloudMask,0,0);ig.filter='none';ig.globalCompositeOperation='destination-in';ig.drawImage(this.cloudMask,0,0);this.cloudMask=inner;
 this.mistComposite=canvas();this.mg=this.mistComposite.getContext('2d');this.initClouds();this.createShadow();this.branchMesh=new BranchMesh(this.images,C.layers);if(!this.branchMesh.ready)this.metrics.errors.push(this.branchMesh.error);this.ready=true;this.draw(0);}
 initClouds(){this.cloud=canvas(640,360);const gl=this.gl=this.cloud.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!gl){this.metrics.errors.push('WebGL unavailable; layered Canvas cloud fallback active');this.metrics.renderer='Canvas cloud fallback';return}const compile=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};const p=this.program=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,VS));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);this.u={t:gl.getUniformLocation(p,'t'),speed:gl.getUniformLocation(p,'speed'),power:gl.getUniformLocation(p,'power')};this.metrics.renderer='WebGL FBM / 3 masked mountain-valley layers';}
 createShadow(){this.shadow=canvas(900,240);const g=this.shadow.getContext('2d');g.filter='blur(5px)';g.translate(-10,10);g.scale(.40,.28);g.drawImage(this.images.S01,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#4d5c50';g.fillRect(0,0,2400,900);}
 drawClouds(g){const P=this.parameters;if(this.gl){const gl=this.gl;gl.viewport(0,0,640,360);gl.useProgram(this.program);gl.uniform1f(this.u.t,this.time);gl.uniform1f(this.u.speed,P.cloudSpeed);gl.uniform3f(this.u.power,P.farMist,P.middleMist,P.nearMist);gl.drawArrays(gl.TRIANGLES,0,6);}const k=this.mg;k.clearRect(0,0,W,H);k.globalCompositeOperation='source-over';if(this.gl)k.drawImage(this.cloud,0,0,W,H);else{
 for(let layer=0;layer<3;layer++)for(let i=0;i<10;i++){const x=180+i*180+Math.sin(this.time*.06+i)*50,y=350+layer*106+Math.sin(this.time*.08+i*2)*20;const gr=k.createRadialGradient(x,y,0,x,y,140);gr.addColorStop(0,'rgba(222,234,230,.08)');gr.addColorStop(1,'rgba(222,234,230,0)');k.save();k.translate(x,y);k.scale(1.8,.35);k.translate(-x,-y);k.fillStyle=gr;k.fillRect(x-140,y-140,280,280);k.restore();}}
 k.globalCompositeOperation='destination-in';k.drawImage(this.cloudMask,0,0);k.globalCompositeOperation='source-over';g.drawImage(this.mistComposite,0,0);}
 clusterAngle(l,f){if(this.view!=='live'||!this.enabled.branches||this.branchMesh&&!this.branchMesh.ready)return 0;const t=this.time;const gust=Math.pow(.5+.5*Math.sin(t*.19+l.phase),6);return this.parameters.wind*f.amp*(.70*Math.sin(t*TAU/l.period+f.phase)+.18*Math.sin(t*.73+f.phase*1.6)+.25*gust*Math.sin(t*1.2+f.phase));}
 sourcePoint(l,p){const a=l.angle*Math.PI/180,dx=(p[0]-l.pivot[0])*l.scale,dy=(p[1]-l.pivot[1])*l.scale;return{x:l.root[0]+dx*Math.cos(a)-dy*Math.sin(a),y:l.root[1]+dx*Math.sin(a)+dy*Math.cos(a)}}
 drawBranches(g){if(this.branchMesh?.draw(g,C.layers,(l,f)=>{const a=this.clusterAngle(l,f);this.metrics.maxNeedleAngle=Math.max(this.metrics.maxNeedleAngle,Math.abs(a));return a})){g.drawImage(this.images['fixed-branches'],0,0);return;}for(const l of C.layers){g.save();g.translate(...l.root);g.rotate(l.angle*Math.PI/180);g.scale(l.scale,l.scale);const base=PineMeta[l.id+'-fixed'];g.drawImage(this.images[l.id+'-fixed'],base.crop[0]-l.pivot[0],base.crop[1]-l.pivot[1]);for(const f of l.fans){const meta=PineMeta[f.id],angle=this.clusterAngle(l,f);this.metrics.maxNeedleAngle=Math.max(this.metrics.maxNeedleAngle,Math.abs(angle));g.save();g.translate(f.pivot[0]-l.pivot[0],f.pivot[1]-l.pivot[1]);g.rotate(angle*Math.PI/180);g.drawImage(this.images[f.id],meta.crop[0]-f.pivot[0],meta.crop[1]-f.pivot[1]);g.restore();}g.restore();}g.drawImage(this.images['fixed-branches'],0,0);}
 drawShadow(g){g.save();g.clip(this.desk);const t=this.time;g.globalAlpha=this.parameters.shadowOpacity*(.92+.08*Math.sin(t*.31));g.globalCompositeOperation='multiply';g.drawImage(this.shadow,74+Math.sin(t*.39)*4,665+Math.sin(t*.23)*1.5,875,205);g.restore();}
 draw(dt){if(!this.ready)return;if(!this.paused&&this.view==='live')this.time+=dt;const g=this.g;g.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);g.clearRect(0,0,W,H);if(this.view==='master'){g.drawImage(this.images.S00,0,0,W,H);return}g.drawImage(this.images.S05,0,0);if(this.view==='live'&&this.enabled.clouds)this.drawClouds(g);this.drawBranches(g);if(this.view==='live'&&this.enabled.shadows)this.drawShadow(g);this.frames++;}
 snapshot(){return{time:this.time,frames:this.frames,view:this.view,parameters:{...this.parameters},enabled:{...this.enabled},renderer:this.metrics.renderer,errors:[...this.metrics.errors],maxNeedleAngle:this.metrics.maxNeedleAngle,roots:C.layers.map(l=>({id:l.id,root:l.root,pivot:l.pivot,scale:l.scale,angle:l.angle,clusters:l.fans.map(f=>({id:f.id,angle:this.clusterAngle(l,f),pivot:this.sourcePoint(l,f.pivot)}))})),cloudMask:'valley polygon, inward feather; outside alpha zero',motion:'continuous source mesh driven by 13 terminal wind fields; fixed roots/material have zero displacement',branchRenderer:this.branchMesh?.ready?'continuous WebGL source mesh':'stationary complete-sprite fallback',audio:C.audio};}
}
window.PineScene=PineScene;
})();
