/* R3.9A: receiver shadows and local diffuse source variants. Source placement and every
   chest/tool animation remain owned by the existing craft model. White smoke bypasses prop grading. */
(()=>{'use strict';const W=1671,H=941,make=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
class RealmAppearance{
 constructor(scene){this.scene=scene;this.layer=make();this.g=this.layer.getContext('2d');this.toned=make();this.tg=this.toned.getContext('2d');this.active=false;this.ready=false;this.images={};this.shadows=new Map();this.createFilters();}
 enabled(){return this.ready}
 get profile(){return RealmPresentationConfig[window.RealmScenes?.id||'bamboo-study']}
 async load(variant='clean'){await Promise.all(Object.entries(PresentationArt).filter(([k])=>(k.endsWith('-'+variant)||k==='empty')&&!this.images[k]).map(async([k,url])=>{const im=new Image;im.src=url;await window.xjDecode(im);this.images[k]=im}));this.ready=true;}
 createFilters(){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.cssText='position:absolute;pointer-events:none';svg.innerHTML='<defs><filter id="rain-prop-light" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".94 .015 .015 0 .002  .01 .96 .015 0 .004  .01 .025 .98 0 .006  0 0 0 1 0"/></filter><filter id="moon-prop-light" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".75 .02 .025 0 .004  .01 .77 .025 0 .006  .025 .045 .82 0 .012  0 0 0 1 0"/></filter></defs>';document.body.append(svg)}
 begin(){const g=this.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.filter='none';g.globalAlpha=1;g.globalCompositeOperation='source-over';this.active=true;this.smokePending=false;const variant=this.profile.chest;this.savedScene={};this.savedChest={};for(const k of ['box','boxBody','boxLid','boxShadow']){this.savedScene[k]=this.scene.images[k];this.scene.images[k]=k==='boxShadow'?this.images.empty:this.images[k+'-'+variant]}for(const k of ['P02B','P02B_walls','P02C','P02D_face','P02D']){this.savedChest[k]=Craft.Chest.images[k];Craft.Chest.images[k]=this.images[k+'-'+variant]}return g}
 chestShadow(g,o){
  // Chest receiver only. Keep all sprite pixels, placement, lid geometry and other prop shadows intact.
  const q=this.profile,y=789+3*Craft.smooth(o/.35),color='#685c4e',key='chest-soft-'+color;
  let im=this.shadows.get(key);
  if(!im){im=make();const k=im.getContext('2d');k.drawImage(this.images['box-clean'],0,0);k.globalCompositeOperation='source-in';k.fillStyle=color;k.fillRect(0,0,W,H);this.shadows.set(key,im)}
  // Retain the original realm-specific cast direction, but diffuse and attenuate the receiver.
  // One silhouette pass for both states avoids the old extra opening-only polygon edge.
  g.save();g.globalAlpha*=q.chestCast*.50;g.filter=`blur(${q.blur+7}px)`;
  g.transform(.94,.006,q.shear,-q.depth,300*.06-q.shear*y,y*(1+q.depth)-.006*300);
  g.drawImage(im,0,0);g.restore();
  // A narrow, softly joined contact line hugs the original front and right footprint.
  g.save();g.globalAlpha*=q.contact*.35;g.filter='blur(1.25px)';g.strokeStyle=color;
  g.lineWidth=2.2;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(131,y-.6);
  g.bezierCurveTo(219,y+.2,362,y+.3,445,y-.4);g.lineTo(467,y-36.5);g.stroke();g.restore();
 }
 end(world){this.active=false;Object.assign(this.scene.images,this.savedScene);Object.assign(Craft.Chest.images,this.savedChest);const g=this.tg;g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.filter=this.profile.filter==='none'?'none':`url(#${this.profile.filter})`;g.drawImage(this.layer,0,0);g.filter='none';if(RealmScenes.id==='moon-fragrance'){g.globalCompositeOperation='source-atop';const light=g.createRadialGradient(1386,700,20,1386,700,600);light.addColorStop(0,'rgba(246,205,153,.09)');light.addColorStop(.65,'rgba(246,205,153,.028)');light.addColorStop(1,'rgba(246,205,153,0)');g.fillStyle=light;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}world.drawImage(this.toned,0,0);if(this.smokePending)originalSmokeDraw.call(this.scene.smoke,world)}
 snapshot(){return{active:true,realm:RealmScenes.id,profile:this.profile,sourceVariants:'opaque wood/brass details retained; diffuse variants suppress baked low-frequency sunlight only',oldSceneShadowPlatesUsed:false,smokeBypassesPropGrading:true};}
}
const originalSmokeDraw=SceneSmoke.prototype.draw;SceneSmoke.prototype.draw=function(g){const a=this.scene.realmPresentation;if(a?.active){a.smokePending=true;return;}return originalSmokeDraw.call(this,g)};
const box=Craft.Scene.prototype.box;Craft.Scene.prototype.box=function(g){const a=this.realmPresentation;if(a?.active)a.chestShadow(g,this.boxOpen);return box.call(this,g)};
window.RealmAppearance=RealmAppearance;
})();
