(function(){
 const vertex=`#version 300 es
 precision highp float;
 out vec2 uv;
 void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
 const head=`#version 300 es
 precision highp float;
 in vec2 uv;out vec4 frag;
 uniform sampler2D velocity;uniform sampler2D field;uniform sampler2D pressure;uniform sampler2D divergence;uniform sampler2D curl;
 uniform vec2 px;uniform float dt;uniform float time;uniform float spread;uniform float density;uniform int mode;uniform float emission;uniform float atmosphere;uniform float transport;uniform float chroma;uniform float art;uniform float dream;uniform float growth;uniform float recede;uniform float showTime;uniform vec3 pigment;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fbm(vec2 p){return .55*noise(p)+.28*noise(p*2.03+13.)+.12*noise(p*4.12-7.)+.05*noise(p*8.3);}
 vec4 bilerp(sampler2D f,vec2 p){vec2 st=p/px-.5;vec2 i=floor(st),q=fract(st);vec2 a=(i+.5)*px;return mix(mix(texture(f,a),texture(f,a+vec2(px.x,0)),q.x),mix(texture(f,a+vec2(0,px.y)),texture(f,a+px),q.x),q.y);}
 vec2 spin(vec2 p,vec2 center,vec2 radii,float strength){vec2 q=p-center;float r=dot(q/radii,q/radii);return vec2(-q.y,q.x)*exp(-r)*strength;}
 vec2 carried(vec2 v,vec2 p){
  float free=smoothstep(.19,.30,p.y),upper=smoothstep(.25,.78,p.y);
  vec2 stem=vec2(.043*sin(p.y*17.-time*1.1)+.012*sin(time*.43),.205);
  if(mode==2){float turn=clamp(.65*smoothstep(.34,.50,p.x)+.75*smoothstep(.19,.34,p.y),0.,1.);stem=vec2(.34*(1.-.76*turn)+.025*sin(time*1.1+p.y*19.),.06+.15*turn);free=smoothstep(.21,.35,p.y);}
  vec2 result=mix(stem,v+vec2(.037*sin(p.y*8.-time*.67)*spread,.145+.075*upper),free);
  if(mode==1)result.x+=(.5-p.x)*.90*smoothstep(.23,.48,p.y)*(1.-smoothstep(.67,.95,p.y));
  float lift=smoothstep(.25,.39,p.y)*art;
  vec2 elegant=vec2(.085*sin(p.y*8.2-showTime*.38),.025*cos(p.y*7.+showTime*.3));
  elegant+=spin(p,vec2(.5+.07*sin(showTime*.17),.57),vec2(.22,.28),1.70);
  vec2 immersive=spin(p,vec2(.37+.025*sin(showTime*.21),.49),vec2(.20,.25),1.95);
  immersive+=spin(p,vec2(.64+.025*cos(showTime*.17),.64),vec2(.21,.23),-2.05);
  immersive+=spin(p,vec2(.46,.80),vec2(.23,.17),1.15);
  immersive+=vec2(.035*sin(p.y*11.+showTime*.33),-.035);
  vec2 n=p*vec2(11.,13.)+vec2(showTime*.29,-showTime*.31);vec2 curls=vec2(fbm(n+vec2(0,.14))-fbm(n-vec2(0,.14)),-fbm(n+vec2(.14,0))+fbm(n-vec2(.14,0)))*.85;
  immersive.x+=(.5-p.x)*.22*upper;
  result.y*=1.-lift*dream*.50;immersive.x+=.055*sin(p.y*13.-showTime*.55);result+=lift*(mix(elegant,immersive,dream)+curls);
  return result;
 }
 vec2 source(int i){if(mode==1)return vec2(.44+float(i)*.06,i==1?.18:.16);if(mode==2)return vec2(.34,.19);return vec2(.5,.16);}
 `;
 const shaders={
 advect:head+`uniform float decay;void main(){vec2 v=texture(velocity,uv).xy;if(transport>.5)v=carried(v,uv);vec2 back=uv-dt*v;float upper=smoothstep(.43,.95,uv.y);float loss=decay+transport*(upper*(.50+.20*spread)*(1.-art*.38)+recede*.55*smoothstep(.32,.70,uv.y));vec4 smoke=bilerp(field,back);if(transport>.5&&art>.01){vec4 soft=(bilerp(field,back+vec2(px.x,0))+bilerp(field,back-vec2(px.x,0))+bilerp(field,back+vec2(0,px.y))+bilerp(field,back-vec2(0,px.y)))*.25;smoke=mix(smoke,soft,(1.-exp(-dt*art*2.))*upper);}frag=smoke*exp(-loss*dt);frag*=smoothstep(0.,.035,uv.x)*smoothstep(0.,.035,1.-uv.x)*smoothstep(0.,.045,1.-uv.y);}`,
 force:head+`void main(){vec2 v=texture(velocity,uv).xy;float d=texture(field,uv).r;vec2 q=uv*vec2(9.,11.)+vec2(time*.20,-time*.35);float nx=fbm(q+vec2(.13,0))-fbm(q-vec2(.13,0));float ny=fbm(q+vec2(0,.13))-fbm(q-vec2(0,.13));float rise=smoothstep(.23,.49,uv.y);v+=dt*(vec2(ny,-nx)*(.20+1.40*rise)*spread*sqrt(max(d,0.))+vec2(0.,.24*min(d,.7)));
 int count=mode==1?3:1;for(int i=0;i<3;i++){if(i>=count)break;vec2 p=source(i);p.x+=.0027*sin(time*1.8+float(i)*2.3);vec2 dif=uv-p;float w=exp(-dot(dif,dif)/.000090);vec2 jet=mode==2?vec2(.60,.022):vec2((.5-p.x)*1.6,.46);jet.x+=.04*sin(time*2.1+float(i));v+=dt*w*jet*8.*emission;}
 if(uv.x<px.x*2.||uv.x>1.-px.x*2.)v.x=0.;if(uv.y<px.y*2.)v.y=0.;frag=vec4(clamp(v,vec2(-1.2),vec2(1.2)),0,1);}`,
 curl:head+`void main(){float l=texture(velocity,uv-vec2(px.x,0)).y;float r=texture(velocity,uv+vec2(px.x,0)).y;float b=texture(velocity,uv-vec2(0,px.y)).x;float t=texture(velocity,uv+vec2(0,px.y)).x;frag=vec4(.5*(r-l-t+b),0,0,1);}`,
 confine:head+`void main(){float l=texture(curl,uv-vec2(px.x,0)).r;float r=texture(curl,uv+vec2(px.x,0)).r;float b=texture(curl,uv-vec2(0,px.y)).r;float t=texture(curl,uv+vec2(0,px.y)).r;float c=texture(curl,uv).r;vec2 f=.5*vec2(abs(t)-abs(b),abs(r)-abs(l));f=f/(length(f)+.0001);f*=vec2(1,-1)*c*(9.+26.*spread*smoothstep(.23,.53,uv.y)+art*8.);frag=vec4(texture(velocity,uv).xy+dt*f,0,1);}`,
 div:head+`void main(){float l=texture(velocity,uv-vec2(px.x,0)).x;float r=texture(velocity,uv+vec2(px.x,0)).x;float b=texture(velocity,uv-vec2(0,px.y)).y;float t=texture(velocity,uv+vec2(0,px.y)).y;frag=vec4(.5*(r-l+t-b),0,0,1);}`,
 jacobi:head+`void main(){float l=texture(pressure,uv-vec2(px.x,0)).r;float r=texture(pressure,uv+vec2(px.x,0)).r;float b=texture(pressure,uv-vec2(0,px.y)).r;float t=texture(pressure,uv+vec2(0,px.y)).r;frag=vec4((l+r+b+t-texture(divergence,uv).r)*.25,0,0,1);}`,
 project:head+`void main(){float l=texture(pressure,uv-vec2(px.x,0)).r;float r=texture(pressure,uv+vec2(px.x,0)).r;float b=texture(pressure,uv-vec2(0,px.y)).r;float t=texture(pressure,uv+vec2(0,px.y)).r;frag=vec4(texture(velocity,uv).xy-vec2(r-l,t-b)*.5,0,1);}`,
 inject:head+`void main(){vec4 d=texture(field,uv);float mass=0.;int count=mode==1?3:1;
 for(int i=0;i<3;i++){if(i>=count)break;vec2 p=source(i);p.x+=.0027*sin(time*1.8+float(i)*2.3);vec2 q=uv-p;float w=exp(-q.x*q.x/.000055-q.y*q.y/.000072);float pulse=.80+.20*noise(uv*78.+time*.7);mass+=w*dt*9.8*density*emission*(mode==1?.42:1.)*pulse*(1.-art*.25);}
 // Dye is deposited along open, evolving smoke lanes and then advected by the same solver.
 // There is no closed ring, target silhouette, or image overlay.
 float front=.37+.47*growth;float vertical=smoothstep(.26,.35,uv.y)*(1.-smoothstep(front-.09,front,uv.y));
 float grain=.30+.70*fbm(uv*vec2(22.,19.)+vec2(showTime*.23,-showTime*.31));
 float bend=.5+.105*art*sin((uv.y-.27)*7.3-showTime*.32);
 float width=.019+.014*fbm(uv*13.+showTime*.11);
 float wash=exp(-pow((uv.x-bend)/width,2.))*.27;
 if(dream>.5){float separation=.13*art;float lane1=.5+separation*sin((uv.y-.26)*4.6)+.025*sin(showTime*.37+uv.y*8.);float lane2=.5-separation*sin((uv.y-.22)*5.4)+.022*cos(showTime*.29+uv.y*7.);width*=1.23;wash=.20*exp(-pow((uv.x-lane1)/width,2.))+.20*exp(-pow((uv.x-lane2)/width,2.))+.04*exp(-pow((uv.x-bend)/(width*1.6),2.));}
 mass+=dt*art*vertical*wash*grain*density;
 d+=vec4(mass,mass*pigment*chroma);frag=min(d,vec4(3.));}`,
 sample:head+`void main(){vec4 d=texture(field,uv);frag=vec4(carried(texture(velocity,uv).xy,uv),d.r,d.g+d.b+d.a);}`,
 display:head+`uniform vec3 bg;uniform vec3 tint;uniform vec3 tint2;uniform vec3 tint3;uniform vec3 tint4;uniform float bodyOpacity;uniform float rootBend;uniform float rootBendHeight;
 // R1.2 rear/main/front sampling retained; alpha compositing now preserves all three layers.
 vec3 smokeColor(vec4 d,vec2 p,float shade){float wet=fbm(p*vec2(24.,32.)+vec2(-time*.13,time*.08));vec3 col=mix(tint3,tint,smoothstep(.01,.24,d.r));col=mix(col,tint2,clamp(wet*.24+shade,0.,.38));return clamp(col,0.,1.);}
 void lay(inout vec4 col,vec4 d,vec2 p,float weight,float shade){float detail=.52+.80*fbm(p*vec2(72.,89.)+vec2(time*.06,-time*.14));float alpha=(1.-exp(-max(0.,d.r)*detail*2.35*mix(1.,bodyOpacity,smoothstep(.23,.38,p.y))))*weight;alpha*=smoothstep(0.,.10,1.-uv.y)*smoothstep(0.,.06,uv.y);alpha=clamp(alpha,0.,.68);col.rgb=smokeColor(d,p,shade)*alpha+col.rgb*(1.-alpha);col.a=alpha+col.a*(1.-alpha);}
 void main(){vec4 col=vec4(0.);vec2 at=uv+vec2(rootBend*smoothstep(.16,.16+rootBendHeight,uv.y),0.);vec2 center=vec2(.5,.52);
 if(art>.001){vec2 back=(at-center)/vec2(1.+art*(.16+.04*dream),1.+art*.12)+center+vec2(.022*sin(time*.22),-.015);vec4 rear=(bilerp(field,back)+bilerp(field,back+vec2(.004,0))+bilerp(field,back-vec2(.004,0)))/3.;lay(col,rear,back,art*(.19+.05*dream),.045);}
 vec4 plume=bilerp(field,at);lay(col,plume,at,1.,0.);
 if(dream>.5&&art>.001){vec2 front=(at-center)/vec2(1.+art*.16,1.+art*.04)+center+vec2(-.035*sin(time*.18),.028);vec4 nearer=bilerp(field,front);float veils=smoothstep(.20,.75,fbm(uv*8.+vec2(time*.12,-time*.14)));lay(col,nearer,front,art*.30*veils,-.025);}
 frag=vec4(col.rgb/max(col.a,.00001),col.a);}`
 };
 class FluidSmoke{
  constructor(canvas,size=256){this.canvas=canvas;this.frames=0;this.clock=0;this.lastMs=0;this.lost=false;this.size=size;this.targets=[];this.gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!this.gl)throw Error('此浏览器未提供 WebGL 2；Canvas 路线仍可独立运行。');let g=this.gl;if(!g.getExtension('EXT_color_buffer_float'))throw Error('缺少 EXT_color_buffer_float，无法运行本实验的浮点流体。');this.programs={};for(const [k,fs]of Object.entries(shaders))this.programs[k]=this.program(vertex,fs);this.allocate(size);canvas._fluid=this;if(!canvas._fluidHandlers){canvas._fluidHandlers=true;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas._fluid.lost=true;canvas.dispatchEvent(new CustomEvent('fluidlost'))});canvas.addEventListener('webglcontextrestored',()=>canvas.dispatchEvent(new CustomEvent('fluidrestore')));}}
  program(vs,fs){const g=this.gl,compile=(type,src)=>{let x=g.createShader(type);g.shaderSource(x,src);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};let p=g.createProgram(),v=compile(g.VERTEX_SHADER,vs),f=compile(g.FRAGMENT_SHADER,fs);g.attachShader(p,v);g.attachShader(p,f);g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.deleteShader(v);g.deleteShader(f);return{p,loc:new Map()}}
  rt(n){let g=this.gl,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,n,n,0,g.RGBA,g.HALF_FLOAT,null);let f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('浮点帧缓冲不完整');let a={t,f,n};this.targets.push(a);g.viewport(0,0,n,n);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);return a}
  allocate(n){let g=this.gl;for(const a of this.targets){g.deleteFramebuffer(a.f);g.deleteTexture(a.t)}this.targets=[];this.size=n;this.vel=[this.rt(n),this.rt(n)];this.dye=[this.rt(n),this.rt(n)];this.pre=[this.rt(n),this.rt(n)];this.div=this.rt(n);this.curl=this.rt(n);this.sampleTarget=this.rt(32);this.sampleValues=new Float32Array(32*32*4);this.clock=0;g.bindFramebuffer(g.FRAMEBUFFER,null)}
  reset(){if(!this.lost)this.allocate(this.size)}
  pass(key,to,uniforms={}){let g=this.gl,p=this.programs[key];g.useProgram(p.p);g.bindFramebuffer(g.FRAMEBUFFER,to?to.f:null);g.viewport(0,0,to?to.n:this.canvas.width,to?to.n:this.canvas.height);let slot=0;const all={px:[1/this.size,1/this.size],...this.uniforms,...uniforms};for(const[k,v]of Object.entries(all)){let l=p.loc.get(k);if(l===undefined){l=g.getUniformLocation(p.p,k);p.loc.set(k,l)}if(l===null)continue;if(v&&v.t){g.activeTexture(g.TEXTURE0+slot);g.bindTexture(g.TEXTURE_2D,v.t);g.uniform1i(l,slot++)}else if(Array.isArray(v)){if(v.length===2)g.uniform2fv(l,v);else g.uniform3fv(l,v)}else if(['mode','colored'].includes(k))g.uniform1i(l,v);else g.uniform1f(l,v)}g.drawArrays(g.TRIANGLES,0,3)}
  step(dt,s,mode,emission=1,cycle=null){if(this.lost)return;let start=performance.now();FX.fit(this.canvas,1.4);this.clock+=dt;
   let color=cycle?.color||s.color;let pigment=color==='rose'?[1,0,0]:color==='sage'?[0,1,0]:color==='ochre'?[0,0,1]:[0,0,0];let chroma=cycle?cycle.chroma:color==='plain'?0:.82;
   this.uniforms={dt,time:this.clock,spread:s.spread,density:s.density,mode:mode==='multi'?1:mode==='side'?2:0,emission,atmosphere:cycle?.art||0,chroma,pigment,art:cycle?.art||0,dream:cycle?.dream||0,growth:cycle?.growth||0,recede:cycle?.recede||0,showTime:cycle?.time||0,transport:0};
   this.pass('advect',this.vel[1],{velocity:this.vel[0],field:this.vel[0],decay:.50});this.vel.reverse();this.pass('force',this.vel[1],{velocity:this.vel[0],field:this.dye[0]});this.vel.reverse();this.pass('curl',this.curl,{velocity:this.vel[0]});this.pass('confine',this.vel[1],{velocity:this.vel[0],curl:this.curl});this.vel.reverse();this.pass('div',this.div,{velocity:this.vel[0]});for(let i=0;i<18;i++){this.pass('jacobi',this.pre[1],{pressure:this.pre[0],divergence:this.div});this.pre.reverse()}this.pass('project',this.vel[1],{pressure:this.pre[0],velocity:this.vel[0]});this.vel.reverse();this.pass('advect',this.dye[1],{velocity:this.vel[0],field:this.dye[0],decay:.31,transport:1});this.dye.reverse();this.pass('inject',this.dye[1],{field:this.dye[0]});this.dye.reverse();this.render(s);this.frames++;this.lastMs=performance.now()-start}
  sampleFlow(){if(this.lost)return null;this.pass('sample',this.sampleTarget,{velocity:this.vel[0],field:this.dye[0]});let g=this.gl;g.readPixels(0,0,32,32,g.RGBA,g.FLOAT,this.sampleValues);g.bindFramebuffer(g.FRAMEBUFFER,null);return{n:32,data:this.sampleValues};}
  render(s){if(this.lost)return;this.pass('display',null,{field:this.dye[0],bg:FX.background(s),bodyOpacity:s.bodyOpacity||1,rootBend:s.rootBend||0,rootBendHeight:s.rootBendHeight||.116,tint:s.palette?.main||FX.palette({...s,color:'plain'},0),tint2:s.palette?.highlight||FX.palette({...s,color:'rose'},0),tint3:s.palette?.diffuse||FX.palette({...s,color:'sage'},0),tint4:s.palette?.main||FX.palette({...s,color:'ochre'},0)})}
  pigmentMass(){const g=this.gl,n=this.size,data=new Float32Array(n*n*4);g.bindFramebuffer(g.FRAMEBUFFER,this.dye[0].f);g.readPixels(0,0,n,n,g.RGBA,g.FLOAT,data);g.bindFramebuffer(g.FRAMEBUFFER,null);let totals=[0,0,0,0];for(let i=0;i<data.length;i++)totals[i%4]+=data[i];return totals}
  info(){let g=this.gl,e=g.getExtension('WEBGL_debug_renderer_info');return{renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),size:this.size,targets:this.targets.length,passesPerStep:27,samplePassEverySeconds:.16,frames:this.frames,lost:this.lost}}
 }
 window.FluidSmoke=FluidSmoke;
})();
