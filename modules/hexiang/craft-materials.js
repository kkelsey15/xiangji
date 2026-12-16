/* 临时材质样本；相对份数不对应真实重量。 */
window.Craft = {};
(function(C){
 C.palette=[[174,139,96],[190,140,143],[129,151,125]];
 C.types=['香木','花类','草本'];
 C.materials=Array.from({length:6},(_,id)=>({id,type:Math.floor(id/2),name:C.types[Math.floor(id/2)]+(id%2?' · 乙':' · 甲')}));
 C.clamp=(v,a,b)=>Math.max(a,Math.min(b,v)); C.lerp=(a,b,t)=>a+(b-a)*t;
 C.smooth=t=>{t=C.clamp(t,0,1);return t*t*(3-2*t)};
 C.rgb=(v,a=1)=>`rgba(${v.map(x=>Math.round(x)).join(',')},${a})`;
 let seed=20421; C.rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 C.range=(a,b)=>a+(b-a)*C.rand();
 C.project=(p)=>{let c=C.vessels[p.container||'mortar'];return{x:c.x+p.x,y:c.y+p.z*.37-p.h}};
 C.vessels={mortar:{x:410,y:405,r:150,ry:58,rim:38},censer:{x:960,y:405,r:88,ry:33,rim:30}};
 // 勺头局部原点为 (0,0)，握持点为 (125,-5)。屏幕 y 向下，负角度抬柄、降头。
 C.spoonPose=(baseX,baseY,angle,extra={})=>{
  let c=Math.cos(angle),s=Math.sin(angle),gx=baseX+125,gy=baseY-5;
  return {x:gx-125*c-5*s,y:gy-125*s+5*c,angle,...extra,grip:{x:gx,y:gy}};
 };
 C.spoonPoint=(t,x,y)=>({x:t.x+x*Math.cos(t.angle||0)-y*Math.sin(t.angle||0),y:t.y+x*Math.sin(t.angle||0)+y*Math.cos(t.angle||0)});
 C.spoonLip=t=>C.spoonPoint(t,-(t.rx||30)+2,0);
 C.releaseFrom=(tool,container,z=0)=>{
  const lip=C.spoonLip(tool),c=C.vessels[container];
  return {x:lip.x-c.x,z,h:c.y+z*.37-lip.y,vx:-Math.cos(tool.angle)*C.range(30,48),vz:C.range(-8,8),vh:Math.sin(tool.angle)*C.range(30,48)};
 };
})(Craft);
