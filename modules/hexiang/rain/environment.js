/* Rain environment only. No incense, vessel, smoke, or accepted bamboo-scene dependencies. */
(()=>{'use strict';const C=YTConfig,W=C.width,H=C.height,TAU=Math.PI*2;const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
class RainEnvironment{
 constructor(s){this.s=s;this.seed=90421;this.rng=()=>{this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296};this.enabled={farRain:true,nearRain:true,leaves:true,drops:true,ripples:true,reflection:true,mist:true,tassel:true};this.rains=[[],[]];this.ripples=[];this.drops=[];this.drips=s.leaves.slice(0,4).map((l,i)=>({clock:l.dripInterval*(.2+i*.13),interval:l.dripInterval,count:0,growth:0}));this.blend=0;this.rippleAcc=0;this.wind=0;this.metrics={detached:0,leafHits:0,waterHits:0,ripplesSpawned:0,rejectedRipplePositions:0};this.outdoorPath=new Path2D();for(const ps of C.outdoor){this.outdoorPath.moveTo(...ps[0]);for(const p of ps.slice(1))this.outdoorPath.lineTo(...p);this.outdoorPath.closePath()}
 this.waterPath=new Path2D();this.waterPath.moveTo(...C.pond[0]);for(const p of C.pond.slice(1))this.waterPath.lineTo(...p);this.waterPath.closePath();this.waterCuts=C.lotus.map(([x,y,rx,ry])=>{const p=new Path2D();p.rect(0,0,W,H);p.moveTo(x+rx,y);p.ellipse(x,y,rx,ry,0,0,TAU);return p});
 for(let layer=0;layer<2;layer++){for(let i=0;i<(layer?C.parameters.nearRainCount:C.parameters.farRainCount);i++)this.rains[layer].push(this.newRain(layer,true));}
 this.mists=[];for(let i=0;i<3;i++){const c=document.createElement('canvas');c.width=600;c.height=180;const g=c.getContext('2d');for(let k=0;k<12;k++){const x=70+this.rng()*460,y=40+this.rng()*100,r=45+this.rng()*60,gradient=g.createRadialGradient(x,y,0,x,y,r);gradient.addColorStop(0,'rgba(186,211,209,.45)');gradient.addColorStop(1,'rgba(186,211,209,0)');g.fillStyle=gradient;g.save();g.translate(x,y);g.scale(1.7,.55);g.translate(-x,-y);g.fillRect(x-r,y-r,2*r,2*r);g.restore()}this.mists.push(c);}
 }
 newRain(layer,initial=false){return{x:this.rng()*W,y:initial?70+this.rng()*650:-35-this.rng()*80,speed:(layer?365:195)+this.rng()*(layer?170:100),length:(layer?18:8)+this.rng()*(layer?15:9),seed:this.rng()*TAU};}
 // Full-lifetime footprint clearance includes maximum radius, stroke and the offset secondary arc.
 rippleFits(x,y,radius,squash){const margin=2.4,rx=radius+margin,ry=radius*squash+margin;
  if(radius>=12&&y+ry>559)return false;
  if(!this.s.waterAt(x,y))return false;
  // Integral image of invalid water pixels. The entire bounding footprint must be safe,
  // which is stricter than testing the centre or a handful of points on an ellipse.
  const stride=W+1;if(!this.clearance){const a=this.clearance=new Uint32Array(stride*(H+1));for(let yy=0;yy<H;yy++){let row=0;for(let xx=0;xx<W;xx++){row+=this.s.waterAt(xx,yy)?0:1;a[(yy+1)*stride+xx+1]=a[yy*stride+xx+1]+row;}}}
  const x0=Math.floor(x-rx),x1=Math.ceil(x+rx)+1,y0=Math.floor(y-ry),y1=Math.ceil(y+ry)+1;
  if(x0<0||x1>W||y0<0||y1>H)return false;const a=this.clearance;
  return a[y1*stride+x1]-a[y0*stride+x1]-a[y1*stride+x0]+a[y0*stride+x0]===0;
 }
 addRipple(x,y,fromDrop=false){if(!this.s.waterAt(x,y)){this.metrics.rejectedRipplePositions++;return false}const depth=clamp((y-465)/155),squash=.2+depth*.12;let radius=(6+depth*18)*(fromDrop?1.35:1)*(.7+this.rng()*.6);
 if(!this.rippleFits(x,y,radius,squash)){
  // Keep true leaf impact positions. Shorten only edge-impact ripples; rainfall retries elsewhere.
  if(fromDrop){while(radius>3&&!this.rippleFits(x,y,radius,squash))radius*=.82;}
  if(!fromDrop||!this.rippleFits(x,y,radius,squash)){this.metrics.rejectedRipplePositions++;return false;}
 }
 this.ripples.push({x,y,age:0,life:1.7+this.rng()*1.2,radius,squash,alpha:(.32+depth*.40)*(fromDrop?1.3:1),fromDrop});this.metrics.ripplesSpawned++;return true;
 }
 step(dt){const s=this.s,t=s.time,P=C.parameters;this.blend=Math.min(1,this.blend+dt/1.1);this.wind=P.wind*(.32*Math.sin(t*.45)+.18*Math.sin(t*.83+1)+.3*Math.pow(.5+.5*Math.sin(t*.22-1),5));
 for(let i=0;i<s.leaves.length;i++){const l=s.leaves[i],on=this.enabled[i===4?'tassel':'leaves'];l.impact=Math.max(0,l.impact-dt);const response=.67*Math.sin(t*TAU/l.period+l.phase)+.21*Math.sin(t*.37+l.phase*1.6)+this.wind*.24;const tap=i<4?.10*Math.sin(l.impact*27)*Math.exp(-4*(.5-l.impact)):0;l.rotation=l.angle+(on?this.blend*P.wind*l.amplitude*(response+tap):0);}
 for(let j=0;j<2;j++)for(let i=0;i<this.rains[j].length;i++){let r=this.rains[j][i];r.y+=dt*r.speed*(.93+.07*Math.sin(t*.6+r.seed))*P.rain;r.x+=dt*r.speed*(.045+this.wind*.022)*P.rain;if(r.y>705||r.x>W+40)this.rains[j][i]=this.newRain(j);}
 if(this.enabled.ripples){this.rippleAcc+=dt*P.rippleRate*P.rain;while(this.rippleAcc>=1){this.rippleAcc--;for(let n=0;n<36;n++){const x=450+this.rng()*980,y=477+Math.pow(this.rng(),1.65)*174;if(this.addRipple(x,y))break;}}}
 for(const r of this.ripples)r.age+=dt;this.ripples=this.ripples.filter(r=>r.age<r.life);
 if(this.enabled.drops){for(let i=0;i<4;i++){const l=s.leaves[i],d=this.drips[i];d.clock+=dt;d.growth=smooth((d.clock-(d.interval-.95))/.95);if(d.clock>=d.interval){const tip=s.sourcePoint(l,l.tip);this.drops.push({x:tip.x,y:tip.y+2,vy:14,vx:this.wind*1.4,age:0,source:i});l.impact=.5;d.count++;d.clock=0;d.interval=l.dripInterval*(.82+this.rng()*.4);this.metrics.detached++;}}}
 for(let i=this.drops.length-1;i>=0;i--){const d=this.drops[i],prev=d.y;d.age+=dt;d.vy+=dt*455;d.x+=dt*d.vx;d.y+=dt*d.vy;let removed=false;for(let j=0;j<4;j++)if(j!==d.source&&s.leafAt(s.leaves[j],d.x,d.y)){s.leaves[j].impact=.5;this.drips[j].clock=Math.min(this.drips[j].interval-.3,this.drips[j].clock+.65);this.metrics.leafHits++;removed=true;break;}
 if(!removed){for(let y=prev;y<=d.y;y+=1.5)if(s.waterAt(d.x,y)){this.addRipple(d.x,y,true);this.metrics.waterHits++;removed=true;break;}}
 if(removed||d.y>659||d.age>3.3)this.drops.splice(i,1);}
 }
 clipWater(g){g.clip(this.waterPath);for(const cut of this.waterCuts)g.clip(cut,'evenodd');}
 drawBack(g){const s=this.s,t=s.time,P=C.parameters;
 // Only the safe pond interior is sampled; banks, stone outlines and lotus leaves remain source pixels.
 if(this.enabled.reflection){g.save();this.clipWater(g);for(let y=470;y<656;y+=3){const depth=clamp((y-470)/180),offset=P.reflectionAmplitude*(.3+.7*depth)*(Math.sin(y*.14+t*.72)+.34*Math.sin(y*.31-t*.48));g.drawImage(s.images.YT_BG01,0,y,W,3,offset,y,W,3)}g.restore();}
 if(this.enabled.ripples){g.save();this.clipWater(g);for(const r of this.ripples){const age=r.age/r.life,k=smooth(age),radius=Math.max(.2,r.radius*(.08+.92*k)),fade=Math.sin(Math.PI*age)*(.95-.35*age)*r.alpha;g.lineWidth=Math.max(.7,r.radius*.045);g.strokeStyle=`rgba(212,228,220,${fade})`;g.beginPath();g.ellipse(r.x,r.y,radius,radius*r.squash,0,0,TAU);g.stroke();g.strokeStyle=`rgba(70,111,111,${fade*.65})`;g.beginPath();g.ellipse(r.x,r.y+.7,radius*.84,radius*r.squash*.84,0,.1,Math.PI*.95);g.stroke();if(r.fromDrop){g.strokeStyle=`rgba(224,233,224,${fade*.55})`;g.beginPath();g.ellipse(r.x,r.y,radius*.5,radius*r.squash*.5,0,0,TAU);g.stroke();}}g.restore();}
 g.save();g.clip(this.outdoorPath);
 if(this.enabled.mist){for(let i=0;i<3;i++){g.globalAlpha=P.mistOpacity*(.75+.25*Math.sin(t*.12+i));g.drawImage(this.mists[i],215+i*400+Math.sin(t*.045+i)*35,180+i*45+Math.sin(t*.06+i)*8,650,230);}g.globalAlpha=1;}
 for(let layer=0;layer<2;layer++)if(this.enabled[layer?'nearRain':'farRain']){g.lineWidth=layer?.95:.6;g.strokeStyle=layer?'rgba(219,231,227,.43)':'rgba(207,223,220,.25)';g.beginPath();for(const r of this.rains[layer]){const slant=.045+this.wind*.022;g.moveTo(r.x,r.y);g.lineTo(r.x+r.length*slant,r.y+r.length)}g.stroke();}
 g.restore();
 }
 drawDrops(g){if(!this.enabled.drops)return;g.save();g.clip(this.outdoorPath);for(let i=0;i<4;i++){const d=this.drips[i];if(d.growth>.02){const p=this.s.sourcePoint(this.s.leaves[i],this.s.leaves[i].tip),r=.45+d.growth*.95;g.fillStyle='rgba(170,198,199,.68)';g.beginPath();g.ellipse(p.x,p.y+r,r*.65,r*1.3,0,0,TAU);g.fill();g.strokeStyle='rgba(229,238,228,.72)';g.lineWidth=.45;g.beginPath();g.moveTo(p.x-.25,p.y+.2);g.lineTo(p.x-.3,p.y+r);g.stroke();}}for(const d of this.drops){g.strokeStyle='rgba(192,215,214,.67)';g.lineWidth=.9;g.beginPath();g.moveTo(d.x,d.y-Math.min(7,2+d.vy*.012));g.lineTo(d.x,d.y);g.stroke();}g.restore();}
 snapshot(){return{enabled:{...this.enabled},wind:this.wind,rainCounts:this.rains.map(r=>r.length),ripples:this.ripples.length,fallingDrops:this.drops.length,tipGrowth:this.drips.map((d,i)=>({id:this.s.leaves[i].id,growth:d.growth,count:d.count,tip:this.s.sourcePoint(this.s.leaves[i],this.s.leaves[i].tip)})),metrics:{...this.metrics},reflectionAmplitude:C.parameters.reflectionAmplitude,source:'YT_BG01 local pond only'};}
}
window.RainEnvironment=RainEnvironment;
})();
