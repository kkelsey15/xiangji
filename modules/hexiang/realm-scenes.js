/* One craft engine, one master RAF, independent environment clocks and scene data. */
(()=>{'use strict';const S=Craft.Scene.prototype,draw=S.draw,bambooDraw=Branches.prototype.draw,bambooStep=Branches.prototype.update,air=AmbientDetail.prototype.drawFarAir,environment=Environment.prototype.render;
const activeBamboo=()=>!window.RealmScenes||RealmScenes.id==='bamboo-study';
Branches.prototype.draw=function(g){if(activeBamboo())return bambooDraw.call(this,g)};
Branches.prototype.update=function(dt){if(activeBamboo())return bambooStep.call(this,dt)};
AmbientDetail.prototype.drawFarAir=function(g){if(activeBamboo())return air.call(this,g)};
Environment.prototype.render=function(dt){const on=activeBamboo();this.output.hidden=!on||!this.gl;this.air.hidden=!on||!this.gl;if(on)return environment.call(this,dt)};
S.draw=function(dt){window.RealmScenes?.step(dt);return draw.call(this,dt)};
window.createRealmScenes=async core=>{
 const scene=core.craft.scene,bambooBase=scene.images.base,bambooContact={normal:[...Craft.Spatial.contact.normal],transfer:[...Craft.Spatial.contact.transfer]},make=()=>Object.assign(document.createElement('canvas'),{width:1671,height:941});
 const pine=new PineScene(make()),rain=new RainScene(make()),moon=new MoonScene(make());rain.resize=function(){this.canvas.width=1671;this.canvas.height=941;this.ratio=1;this.fit=1;};
 await Promise.all([pine.load(),rain.load(),moon.load()]);rain.environment=new RainEnvironment(rain);rain.view='live';
 const R=window.RealmScenes={id:'bamboo-study',core,pine,rain,moon,ready:false,changes:[],catalog:[{id:'bamboo-study',name:'竹窗书斋',subtitle:'晨光入竹，清风过案',available:true,operatingLayout:bambooContact},{id:'rain-window',name:'幽窗听雨',subtitle:'疏雨过蕉，幽窗听水',available:true,operatingLayout:{normal:[815,824],transfer:[603,858]}},{id:'pine-gathering',name:'松间清集',subtitle:'松风拂案，云气入山',available:true,operatingLayout:{normal:[815,824],transfer:PineConfig.objects.transferContact}},{id:'moon-fragrance',name:'月下寻芳',subtitle:'疏枝映月，幽庭浮香',available:true,operatingLayout:MoonConfig.objects}],
 set(id,{force=false}={}){if(!this.catalog.some(v=>v.id===id)||!force&&window.UIB&&UIB.flow()!==0)return false;if(id===this.id)return true;const old=this.id;this.id=id;const layout=this.catalog.find(v=>v.id===id).operatingLayout;Craft.Spatial.contact.normal=[...layout.normal];Craft.Spatial.contact.transfer=[...layout.transfer];scene.images.base=id==='bamboo-study'?bambooBase:id==='rain-window'?rain.canvas:id==='pine-gathering'?pine.canvas:moon.canvas;RealmSmoke.configure(RealmPresentationConfig[id].smoke);scene.smoke.reset();scene.canvas.setAttribute('aria-label',this.catalog.find(v=>v.id===id).name+'合香操作空间');document.body.dataset.realm=id;this.changes.push({from:old,to:id,at:performance.now()});window.dispatchEvent(new CustomEvent('hexiang:scene-change',{detail:{id}}));return true;},
 shift(n){let i=this.catalog.findIndex(v=>v.id===this.id);return this.set(this.catalog[(i+n+this.catalog.length)%this.catalog.length].id)},
 step(dt){if(this.id==='rain-window'){if(!rain.paused){rain.time+=dt;rain.environment.step(dt);rain.draw(dt)}}else if(this.id==='pine-gathering')pine.draw(dt);else if(this.id==='moon-fragrance')moon.draw(dt);},
 snapshot(){return{active:this.id,oneCraftModel:true,oneEnvironmentDriver:true,changes:[...this.changes],bamboo:core.environment.snapshot(),rain:rain.snapshot(),pine:pine.snapshot(),moon:moon.snapshot(),appearance:scene.realmPresentation?.snapshot(),objectLayouts:{'bamboo-study':'accepted original coordinates','rain-window':'same world coordinates; table y655–870','pine-gathering':PineConfig.objects,'moon-fragrance':MoonConfig.objects},smoke:{unchanged:true,palette:RealmSmoke.settings().palette}};}
 };
 scene.realmPresentation=new RealmAppearance(scene);await scene.realmPresentation.load();R.ready=true;RealmSmoke.configure(RealmPresentationConfig[R.id].smoke);
 return R;
};
})();
