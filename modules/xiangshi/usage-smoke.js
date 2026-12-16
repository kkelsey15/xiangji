/* One hand-painted PNG, gently deformed row by row. No painted smoke paths,
   particles, duplicate plumes, whole-image transforms or generated textures. */
(() => {
  'use strict';
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  class PaintedSmoke extends HTMLElement {
    connectedCallback() {
      this.settings=window.XIANGSHI_USAGE_DATA.topics[0].detailExhibition.smoke;
      this.canvas=document.createElement('canvas');this.append(this.canvas);this.ctx=this.canvas.getContext('2d');
      this.image=new Image();this.frameCount=0;this.elapsed=0;this.lastTime=0;this.raf=0;
      this.motion=matchMedia('(prefers-reduced-motion: reduce)');this.onMotion=()=>this.sync();this.onVisibility=()=>this.sync();
      this.motion.addEventListener('change',this.onMotion);document.addEventListener('visibilitychange',this.onVisibility);
      this.resize=new ResizeObserver(()=>{this.fit();if(this.ready)this.paint(this.motion.matches?0:this.elapsed);});this.resize.observe(this);this.fit();
      this.image.onload=()=>{if(!this.isConnected)return;this.ready=true;this.sync();};
      this.image.src=this.dataset.src;
    }
    disconnectedCallback() {
      this.stop();this.resize?.disconnect();this.motion?.removeEventListener('change',this.onMotion);document.removeEventListener('visibilitychange',this.onVisibility);
      this.image.onload=null;this.canvas.remove();this.ctx=null;
    }
    fit() {const r=this.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.max(1,Math.round(r.width*dpr));this.canvas.height=Math.max(1,Math.round(r.height*dpr));}
    stop(){cancelAnimationFrame(this.raf);this.raf=0;this.lastTime=0;}
    sync(){
      this.stop();this.dataset.motion=this.motion.matches?'reduced':document.hidden?'paused':'running';
      if(!this.ready||!this.isConnected)return;
      this.paint(this.motion.matches?0:this.elapsed);
      if(!this.motion.matches&&!document.hidden)this.raf=requestAnimationFrame(t=>this.tick(t));
    }
    tick(now){
      if(!this.isConnected){this.stop();return;}if(this.motion.matches||document.hidden){this.sync();return;}
      if(!this.lastTime)this.lastTime=now;
      const delta=(now-this.lastTime)/1000;
      if(delta>=1/24){this.elapsed+=Math.min(delta,.1);this.lastTime=now;this.paint(this.elapsed);this.frameCount++;}
      this.raf=requestAnimationFrame(t=>this.tick(t));
    }
    // The lower 27% of the visible ink has zero displacement at every time.
    // Harmonics of one settings-driven phase make both position and velocity continuous
    // at the loop boundary. Each row has its own phase; the image is never moved.
    displacement(sourceY,t){
      const s=this.settings,u=Math.max(0,Math.min(1,(s.sourceRoot[1]-sourceY)/1230)),weight=smooth((u-.27)/.73),phase=2*Math.PI*t/s.periodSeconds;
      return s.swayMultiplier*weight*(7*Math.sin(phase+u*3.1)+3*Math.sin(2*phase-u*4.2)+1.5*Math.sin(3*phase+u*2));
    }
    paint(t){
      if(!this.ctx||!this.ready)return;
      const c=this.ctx,s=this.settings,w=this.canvas.width,h=this.canvas.height;
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      const sx=w/s.baseCoordinates[0],sy=h/s.baseCoordinates[1],scaleX=s.scaleX,scaleY=s.scaleY,step=1/(sy*scaleY),phase=2*Math.PI*t/s.periodSeconds;
      const left=s.woodAnchor[0]-s.sourceRoot[0]*scaleX,top=s.woodAnchor[1]-s.sourceRoot[1]*scaleY;
      const first=Math.floor(top*sy),last=Math.ceil((top+this.image.naturalHeight*scaleY)*sy);
      const sample=y=>{const u=Math.max(0,Math.min(1,(s.sourceRoot[1]-y)/1230)),weight=smooth((u-.27)/.73);return y+weight*s.riseTextureAmplitude*Math.sin(phase-u*4.5);};
      for(let row=Math.max(0,first);row<Math.min(h,last);row++){
        const nominal=(row-top*sy)/(sy*scaleY),a=Math.max(0,sample(nominal)),b=Math.min(this.image.naturalHeight,sample(nominal+step));if(b<=a)continue;
        const u=Math.max(0,Math.min(1,(s.sourceRoot[1]-(a+b)/2)/1230));
        c.globalAlpha=s.opacity*(1-s.topFade*smooth((u-.72)/.28));
        c.drawImage(this.image,0,a,this.image.naturalWidth,b-a,(left+this.displacement((a+b)/2,t))*sx,row,this.image.naturalWidth*scaleX*sx,1);
      }
      c.globalAlpha=1;
    }
  }
  customElements.define('usage-png-smoke',PaintedSmoke);
})();
