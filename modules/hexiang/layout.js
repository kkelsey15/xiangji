/* R3.2.1B.1 — fixed B 1.27×. Native box/censer anchors, uniform camera only. */
window.Layouts={B:{name:'B · 原位香材匣',zoom:1.27,center:[540,941],mortar:{x:815,foot:824,s:1},box:{dx:0,dy:0},desk:[127,690,1130,878],transfer:{x:646,foot:860,s:1}}};
(function(C){
 C.depth=.20;C.project=p=>{let c=C.vessels[p.container||'mortar'];return{x:c.x+p.x,y:c.y+C.depth*p.z-p.h}};
 C.releaseFrom=(t,container,z=0)=>{let lip=C.spoonLip(t),c=C.vessels[container];return{x:lip.x-c.x,z,h:c.y+z*C.depth-lip.y-(container==='censer'?50/(112/88):0),vx:-Math.cos(t.angle)*C.range(30,48),vz:C.range(-8,8),vh:Math.sin(t.angle)*C.range(30,48)}};
 const originalPose=C.spoonPose;C.spoonPose=(x,y,a,extra={})=>originalPose(x,y,a,extra.kind==='add'?{...extra,rx:23,ry:6}:extra);
 C.ellipse=(g,x,y,rx,ry)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI)};
 C.boxPoint=(u,v)=>({x:C.lerp(191,469,u)+C.lerp(-59,-17,u)*v,y:650+46*v});
 C.boxCell=id=>{let col=id%3,row=Math.floor(id/3);return{u:(col+.5)/3,v:.23+row*.40,center:C.boxPoint((col+.5)/3,.23+row*.40),bounds:[col/3+.025,.065+row*.40,(col+1)/3-.025,.395+row*.40]}};
})(Craft);
