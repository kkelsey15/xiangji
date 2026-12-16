/* 临时程序器物：后壁、粉层、工具、前沿分别渲染，可独立替换。 */
(function(C){
 const ellipse=(g,x,y,rx,ry)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2)};
 C.Assets={
 vessel(g,c,front=false,kind='mortar',night=false){
  let {x,y,r}=c,celadon=kind==='censer',shallow=kind==='dish',ry=r*.38,depth=shallow?35:celadon?96:112;
  g.save();
  if(!front){
   let sh=g.createRadialGradient(x,y+depth*.7,5,x,y+depth*.7,r*1.38);sh.addColorStop(0,'rgba(35,29,23,.2)');sh.addColorStop(1,'rgba(35,29,23,0)');g.fillStyle=sh;ellipse(g,x,y+depth*.7,r*1.38,30);g.fill();
   let gr=g.createLinearGradient(x-r,y-r*.2,x+r,y+depth);gr.addColorStop(0,celadon?'#b9c8ad':'#a49b89');gr.addColorStop(.45,celadon?'#799d8f':'#81796b');gr.addColorStop(1,celadon?'#3e695e':'#514d46');
   g.fillStyle=gr;g.beginPath();g.moveTo(x-r-14,y-34);g.bezierCurveTo(x-r-6,y+depth,x-r*.65,y+depth,x,y+depth);g.bezierCurveTo(x+r*.65,y+depth,x+r+6,y+depth,x+r+14,y-34);g.closePath();g.fill();
   ellipse(g,x,y-34,r+14,ry+8);g.fillStyle=celadon?'#a6bcab':'#b3aa97';g.fill();
   let inside=g.createLinearGradient(x,y-80,x,y+25);inside.addColorStop(0,celadon?'#355f54':'#504d43');inside.addColorStop(.6,celadon?'#6f8a71':'#80725b');inside.addColorStop(1,celadon?'#91a28a':'#9b8b70');ellipse(g,x,y-27,r,ry);g.fillStyle=inside;g.fill();
   g.strokeStyle='rgba(243,235,212,.35)';g.lineWidth=2;g.beginPath();g.ellipse(x,y-34,r+10,ry+5,0,Math.PI,2*Math.PI);g.stroke();
  }else{
   /* Front shell begins at the near inner lip, occluding contents and tool below it. */
   let gr=g.createLinearGradient(x-r,y,x+r,y+depth);gr.addColorStop(0,celadon?'#b1c6af':'#aaa18d');gr.addColorStop(.44,celadon?'#789c8a':'#837b6a');gr.addColorStop(1,celadon?'#416c5e':'#5a554a');
   g.fillStyle=gr;g.beginPath();g.moveTo(x-r,y-27);g.ellipse(x,y-27,r,ry,0,Math.PI,0,true);g.lineTo(x+r+14,y-34);g.bezierCurveTo(x+r+5,y+depth,x+r*.55,y+depth,x,y+depth);g.bezierCurveTo(x-r*.55,y+depth,x-r-5,y+depth,x-r-14,y-34);g.closePath();g.fill();
   g.strokeStyle=celadon?'rgba(209,223,196,.65)':'rgba(222,213,191,.5)';g.lineWidth=5;g.beginPath();g.ellipse(x,y-31,r+6,ry+4,0,0,Math.PI);g.stroke();
   g.strokeStyle='rgba(44,42,32,.14)';g.lineWidth=1;for(let k=0;k<9;k++){let xx=x-r*.75+k*r*.18;g.beginPath();g.moveTo(xx,y+32);g.lineTo(xx+5,y+depth-12);g.stroke();}
  }
  g.restore();
 },
 spoon(g,t,kind='add'){
  g.save();g.translate(t.x,t.y);g.rotate(t.angle||0);let transfer=kind==='transfer',stir=kind==='stir';let rx=t.rx||(transfer?52:stir?17:30),ry=t.ry||(transfer?19:stir?10:12);
  g.shadowColor='rgba(42,28,17,.18)';g.shadowBlur=8;g.shadowOffsetY=5;
  let gr=g.createLinearGradient(-rx,-8,160,9);gr.addColorStop(0,'#bb9871');gr.addColorStop(.35,'#8d6844');gr.addColorStop(.7,'#c0a07b');gr.addColorStop(1,'#79583a');g.fillStyle=gr;
  g.beginPath();g.moveTo(rx*.6,-5);g.lineTo(158,-11);g.quadraticCurveTo(171,-10,168,-1);g.lineTo(rx*.6,7);g.closePath();g.fill();ellipse(g,0,0,rx,ry);g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
  let bowl=g.createRadialGradient(-5,-3,1,0,0,rx);bowl.addColorStop(0,'#6e5036');bowl.addColorStop(1,'#aa825b');ellipse(g,0,-2,rx-3,ry-3);g.fillStyle=bowl;g.fill();g.strokeStyle='rgba(232,205,161,.5)';g.lineWidth=1;g.stroke();g.restore();
 },
 pestle(g,t){g.save();g.translate(t.x,t.y);g.rotate(t.angle||0);g.fillStyle='rgba(40,31,21,.17)';ellipse(g,0,6,29,11);g.fill();let gr=g.createLinearGradient(-23,0,23,0);gr.addColorStop(0,'#6e695e');gr.addColorStop(.32,'#b6ad98');gr.addColorStop(.65,'#a19885');gr.addColorStop(1,'#615e54');g.fillStyle=gr;g.beginPath();g.moveTo(-22,0);g.bezierCurveTo(-29,-30,-13,-85,-16,-153);g.quadraticCurveTo(0,-166,16,-153);g.bezierCurveTo(13,-85,29,-30,22,0);g.quadraticCurveTo(0,16,-22,0);g.fill();g.strokeStyle='rgba(226,217,195,.4)';g.lineWidth=2;g.beginPath();g.moveTo(-9,-145);g.bezierCurveTo(-7,-95,-15,-37,-14,-12);g.stroke();g.restore();},
 tray(g,x,y,color,label){g.save();let gr=g.createLinearGradient(x,y-20,x,y+25);gr.addColorStop(0,'#d8c8ac');gr.addColorStop(1,'#a28d6e');ellipse(g,x,y,50,18);g.fillStyle=gr;g.fill();ellipse(g,x,y-4,43,13);g.fillStyle=C.rgb(color,.7);g.fill();g.fillStyle='rgba(62,49,36,.7)';g.font='13px serif';g.textAlign='center';g.fillText(label,x,y+40);g.restore();}
 };
})(Craft);
