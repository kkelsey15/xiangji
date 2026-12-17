(function(){'use strict';
const $=id=>document.getElementById(id),E=XJEngine,{candidate:data,base}=XJ_DATA;
const art={'bamboo-study':'bamboo','rain-window':'rain','pine-gathering':'pine','moon-fragrance':'moon'};
const images={},cache=new Map(),state={snapshot:null,card:null,regen:0,date:null,layout:[],saved:null,frame:'double',fontScheme:'A',preview:'scene',mode:'production',manualName:false};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let busy=false;const post=(type,extra={})=>parent.postMessage({type,...extra},location.origin);
async function action(fn){if(busy)return;busy=true;try{await fn();}catch(e){$('viewer-status').textContent=e.message;}finally{busy=false;}}
function persist(){cache.set(state.snapshot.batchId,{snapshot:structuredClone(state.snapshot),date:state.date,card:structuredClone(state.card),regen:state.regen,manualName:state.manualName});}
async function withLimit(task,ms=45000){
 let timer;
 try{return await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('香笺资源加载超时，请重试。')),ms)})])}
 finally{clearTimeout(timer)}
}
function loadV2(key){
 if(!images[key])images[key]=(async()=>{
  const url=XJ_ART_V2[key]||XJ_ART_V22[key];
  for(let i=0;i<2;i++){
   const im=new Image();im.src=url;
   try{await withLimit(im.decode());return im}
   catch(e){im.removeAttribute('src');if(i){delete images[key];throw Error('香笺底图或朱印加载失败，请重试。')}}
  }
 })();
 return images[key]
}
function loadImage(realm){return loadV2(art[realm]+'V2')}
function width(ctx,t,spacing=0){return ctx.measureText(t).width+Math.max(0,[...t].length-1)*spacing;}
function ink(ctx,t,x,y,spacing=0){for(const ch of t){ctx.fillText(ch,x,y);x+=ctx.measureText(ch).width+spacing;}}
function wrap(ctx,t,max,spacing=0){const lines=[];let line='';for(const ch of [...t]){if(ch==='\n'){lines.push(line);line='';continue;}if(width(ctx,line+ch,spacing)>max&&line){if('，。！？；：、》）」』'.includes(ch)){line+=ch;lines.push(line);line='';}else{lines.push(line);line=ch;}}else line+=ch;}if(line)lines.push(line);return lines;}
function drawFrame(ctx,variant){if(variant==='none')return;ctx.save();ctx.strokeStyle='#aa9e89';ctx.lineWidth=1.05;ctx.strokeRect(64.5,64.5,895,1407);if(variant==='double'){ctx.strokeStyle='#c0b6a1';ctx.lineWidth=.7;ctx.strokeRect(73.5,73.5,877,1389);}ctx.restore();}
function syncFrame(){document.body.dataset.frame=state.frame;document.querySelectorAll('[name="frame"]').forEach(x=>x.checked=x.value===state.frame);}
async function exportPNG(){if(!state.card.name.text)throw Error('请先修改香名，自行为此香题名。');await drawLeft();const canvas=$('collection');if(state.layoutOverflow)throw Error('排版超出留白，未导出。');const a=$('png-download');a.download='香迹_'+state.card.name.text.replace(/[\\/:*?"<>|]/g,'')+'.png';
 // data URL intentionally used: works for a directly opened file:// prototype
 // without tainting a canvas with local-file Image objects. See direct-file loader below.
 a.href=canvas.toDataURL('image/png');$('export-result').hidden=false;a.click();$('viewer-status').textContent='已生成高清香笺。';return a.href;}
const V22_SONG='"XJ Song", "XJ Evidence Han", "Songti SC", serif';
const v22Title=()=> '"XJ Qiji", "XJ Qiji Fallback", "XJ Song", "XJ Evidence Han", serif';
function v22Sync(){document.body.dataset.fontScheme='A';document.body.dataset.preview='scene';document.body.dataset.realm=state.snapshot.sceneId;}
function v22HasGlyph(c){const cp=c.codePointAt(0);return XJ_TITLE_COVERAGE[state.fontScheme].some(([a,b])=>cp>=a&&cp<=b);}
async function v22Fonts(){
 const title=state.card.name.text+'香境寻踪沉水伴';
 const body=title+JSON.stringify(state.card)+'〇一二三四五六七八九十年月日份　·';
 await withLimit(Promise.all([
  document.fonts.load('400 100px "XJ Qiji"',title),
  document.fonts.load('400 100px "XJ Qiji Fallback"',title),
  document.fonts.load('400 32px "XJ Song"',body),
  document.fonts.load('400 32px "XJ Evidence Han"','𦶟𠉀')
 ]).then(faces=>{if(faces.some(group=>!group.length))throw Error('香笺字体未能载入，请重试。')}));
}
function v22Font(ctx,size,title=false){ctx.font='400 '+size+'px '+(title?v22Title():V22_SONG);ctx.textBaseline='alphabetic';}
function chineseNumber(n){const z='零一二三四五六七八九';n=Number(n);return n<10?z[n]:n<20?'十'+(n%10?z[n%10]:''):z[Math.floor(n/10)]+'十'+(n%10?z[n%10]:'');}
function chineseDate(s){const m=String(s).match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);return m?[...m[1]].map(x=>'〇一二三四五六七八九'[+x]).join('')+'年'+chineseNumber(m[2])+'月'+chineseNumber(m[3])+'日':s;}
function simplify(s){return [...String(s??'')].map(c=>XJ_READING_V22.simplify_map[c]||c).join('').replaceAll('文征明','文徵明');}
async function drawLeft(){
 const c=state.card,canvas=$('collection'),ctx=canvas.getContext('2d');const [bg,seal]=await Promise.all([loadImage(c.realm_id),loadV2('seal'),v22Fonts()]);
 ctx.clearRect(0,0,1024,1536);ctx.drawImage(bg,0,0,1024,1536);drawFrame(ctx,state.frame);state.layout=[];syncFrame();v22Sync();$('export-result').hidden=true;$('png-download').removeAttribute('href');
 const draw=(key,lines,x,y,size,step,spacing=0,color='#465045',title=false)=>{v22Font(ctx,size,title);ctx.fillStyle=color;lines.forEach((t,i)=>ink(ctx,t,x,y+i*step,spacing));state.layout.push({key,lines,x,y,size,step,bottom:y+(lines.length-1)*step,width:Math.max(...lines.map(t=>width(ctx,t,spacing))),font:ctx.font});};
 let size=[...c.name.text].length<=6?106:100,title;do{v22Font(ctx,size,true);title=wrap(ctx,c.name.text,540,4);if(title.length<=2||size<=48)break;size-=2;}while(size>=48);
 if(title.length>1){const chars=[...c.name.text],balanced=[];let offset=0;for(let row=0;row<title.length;row++){const count=Math.ceil((chars.length-offset)/(title.length-row));balanced.push(chars.slice(offset,offset+count).join(''));offset+=count;}if(balanced.every(t=>width(ctx,t,4)<=540))title=balanced;}
 const ty=410,ts=size*1.23;draw('title',title,[...c.name.text].length>12?132:144,ty,size,ts,4,'#263d38',true);
 const oy=Math.max(419,ty+(title.length-1)*ts+78);v22Font(ctx,30);const originals=wrap(ctx,c.original_line.text,536,1);draw('original',originals,148,oy,30,44,1,'#687160');
 const my=Math.max(548,oy+(originals.length-1)*44+112);v22Font(ctx,25);const meta=wrap(ctx,c.realm+'　·　'+c.vessel,570,1);draw('realm-vessel',meta,148,my,25,38,1,'#7c715e');
 const recordY=my+(meta.length-1)*38+90,n=c.ingredients.length,perRow=n<=3?n:Math.ceil(n/2),rowCount=Math.ceil(n/perRow);
 c.ingredients.forEach((m,i)=>{const row=Math.floor(i/perRow),count=Math.min(perRow,n-row*perRow),j=i%perRow;const slots=count===3?[148,336,524]:count===2?[148,424]:[148];draw('material-name-'+m.id,[m.name],slots[j],recordY+row*108,34,44,1,'#465645');draw('material-parts-'+m.id,[chineseNumber(m.parts)+'份'],slots[j]+1,recordY+42+row*108,23,32,1,'#82765f');});
 if(c.quote){const quoteY=recordY+(rowCount-1)*108+42+132;const text=simplify(c.quote.text),clauses=text.match(/[^，。；！？]+[，。；！？]?/gu)||[text];let qsize=42;v22Font(ctx,qsize);let lines=clauses.flatMap(x=>wrap(ctx,x,620));if(lines.length>4){qsize=38;v22Font(ctx,qsize);lines=wrap(ctx,text,620);}draw('quote',lines,148,quoteY,qsize,61,1,'#374c42');v22Font(ctx,23);draw('citation',wrap(ctx,simplify(c.quote.citation).replaceAll('｜',' · '),638),148,quoteY+(lines.length-1)*61+55,23,33,0,'#847660');}
 const footer=chineseDate(state.date);v22Font(ctx,21);draw('footer',[footer],768-width(ctx,footer,1),1406,21,30,1,'#8d7c63');
 const scale=87.04/613;ctx.drawImage(seal,315,315,621,629,803-4*scale,1334-4*scale,621*scale,629*scale);canvas.dataset.seal=JSON.stringify({inkX:803,inkY:1334,inkWidth:87.04,inkHeight:621*scale,sourceCrop:[315,315,621,629]});
 const alt=[c.name.text,c.original_line.text,c.realm+' · '+c.vessel,c.ingredients.map(m=>m.name+' '+chineseNumber(m.parts)+'份').join('，'),c.quote?simplify(c.quote.text):'',c.quote?simplify(c.quote.citation):'',footer].filter(Boolean);canvas.setAttribute('aria-label',alt.join('。'));$('accessible-left').replaceChildren(...alt.map(t=>{const p=document.createElement('p');p.textContent=t;return p;}));
 const overflow=state.layout.some(x=>x.key!=='footer'&&(x.bottom>1284||x.x+x.width>910));state.layoutOverflow=overflow;canvas.dataset.layout=JSON.stringify(state.layout);canvas.dataset.overflow=String(overflow);canvas.dataset.realm=c.realm_id;canvas.dataset.fontScheme=state.fontScheme;canvas.dataset.fontsLoaded=String(document.fonts.check('400 32px "XJ Qiji"','香境')&&document.fonts.check('400 32px "XJ Qiji Fallback"'));
 if(overflow)throw Error('此组文字超过收藏页留白，请缩短香名后再保存。');return canvas;
}
function renderRight(){
 const c=state.card,model=c.reading||E.readingModel(c,base);let html='';
 for(const s of model.sections){html+=`<section class="reading-section" ${s.key==='recipes'?'id="recipe-section"':''}><h2>${esc(s.title)}</h2>${s.note?`<p class="section-note">${esc(s.note)}</p>`:''}`;
 for(const item of s.items){html+=`<div class="knowledge" data-content-id="${esc(item.id)}"><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p>`;for(const e of item.evidence){html+=`<div class="evidence-text" data-source-mapping="${esc(e.mapping_id)}">${e.excerpts.map(t=>`<blockquote>${esc(t)}</blockquote>`).join('')}<p class="citation">出处：${esc(e.label)}</p></div>`;}html+='</div>';}html+='</section>';}
 $('reading-content').innerHTML=html;$('reading-scroll').scrollTop=0;$('reading-content').dataset.dedupCount=String(model.dedup_events.length);$('reading-content').dataset.mode=c.mode;
}

async function open(payload){E.validate(payload.snapshot,base);if(payload.snapshot.phase!=='成境')throw Error('请完成合香后再保存香笺。');const old=cache.get(payload.snapshot.batchId);if(old&&JSON.stringify(old.snapshot)===JSON.stringify(payload.snapshot)){Object.assign(state,structuredClone(old));}else{state.snapshot=structuredClone(payload.snapshot);state.date=payload.date;state.regen=0;state.manualName=false;state.card=E.present(await E.coreGenerate(state.snapshot,data,base,{mode:'production',graceful:true}),base,state.date);if(!state.card.ingredients)throw Error(state.card.blocked||'实际合香记录未能载入');persist();}await drawLeft();renderRight();$('export-result').hidden=true;$('rename-form').hidden=true;if(!$('card-dialog').open)$('card-dialog').showModal();$('card-dialog').scrollTop=0;$('close').focus({preventScroll:true});$('viewer-status').textContent='左页可收藏，右页可向下阅读。';}
function close(){if($('card-dialog').open)$('card-dialog').close();$('rename-form').hidden=true;$('edit-toggle').setAttribute('aria-expanded','false');post('xiangji:close-card');}
$('close').onclick=close;$('card-dialog').addEventListener('cancel',e=>{e.preventDefault();close();});
$('regenerate').onclick=()=>action(async()=>{state.regen++;state.card=E.present(await E.coreGenerate(state.snapshot,data,base,{regen:state.regen,mode:'production',graceful:true}),base,state.date);state.manualName=false;persist();await drawLeft();$('viewer-status').textContent='已另拟香名，香材、份数与香炉仍依原记。';});
$('edit-toggle').onclick=()=>{const hide=!$('rename-form').hidden;$('rename-form').hidden=hide;$('edit-toggle').setAttribute('aria-expanded',String(!hide));if(!hide){$('custom-name').value=state.card.name.text;$('custom-name').focus();$('custom-name').select();}};
$('cancel-rename').onclick=()=>{$('rename-form').hidden=true;$('edit-toggle').setAttribute('aria-expanded','false');};
async function rename(text){const value=text.trim(),missing=[...value].filter(c=>!v22HasGlyph(c));if(missing.length)throw Error('目前缺少可用字形：'+[...new Set(missing)].join('、')+'。请更换后题名。');if(!value||[...value].length>32||/[\r\n\x00-\x1f]/.test(value))throw Error('请题写1至32字，不含换行。');state.manualName=true;state.card.name.user_authored=true;state.card.name.text=value;state.card.needs_manual_name=false;state.card.presentation.page1.title=value;persist();await drawLeft();}
$('rename-form').onsubmit=e=>{e.preventDefault();action(async()=>{try{await rename($('custom-name').value);$('rename-error').textContent='';$('rename-form').hidden=true;$('edit-toggle').setAttribute('aria-expanded','false');$('viewer-status').textContent='香名已落定。';}catch(err){$('rename-error').textContent=err.message;}});};
$('export').onclick=()=>action(exportPNG);
window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='xiangji:open-card')return;action(async()=>{try{await open(e.data.payload);post('xiangji:card-visible')}catch(err){post('xiangji:card-error',{message:err.message})}});});
window.XJApp={state,open,close,rename,drawLeft,exportPNG,renderRight,saveOperation:()=>({...structuredClone(state.card.operation_record),name:state.card.name.text,date:state.date})};post('xiangji:card-ready');
})();