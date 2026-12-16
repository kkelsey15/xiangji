/* USE_04 only. Subclasses the accepted hand-painted smoke engine unchanged. */
(() => {
 'use strict';
 const D=window.XIANGSHI_USAGE_DATA,C=window.XIANGSHI_CLOTHING_ANIMATION,T=()=>D.topics.find(t=>t.id==='USE_04'),S=id=>D.sources.find(s=>s.id===id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function renderTopic(){const t=T(),e=t.detailExhibition,q=t.representativeQuote,s=S(q.sourceId);return `<article class="page usage-page usage-detail-page" data-usage-id="${esc(t.id)}"><nav class="usage-back"><a href="#practice">← 返回用香有道</a></nav><header class="usage-detail-head"><h1 tabindex="-1">${esc(t.name)}</h1><p>${esc(t.lead)}</p></header><section class="usage-guide" aria-label="图文导览"><figure><div class="usage-art-stage"><img src="${esc(e.objectImage)}" alt="衣物着香方式示意" width="1536" height="1024"><usage-clothing-smoke data-src="${esc(C.image)}" aria-hidden="true"></usage-clothing-smoke></div></figure><div class="usage-guide-copy"><h2>${esc(e.introHeading)}</h2><p>${esc(t.introduction)}</p></div></section><section class="usage-knowledge-wrap" aria-labelledby="usage-knowledge-heading"><h2 class="usage-section-heading" id="usage-knowledge-heading">${esc(e.knowledgeHeading)}</h2><div class="usage-knowledge">${t.knowledgePoints.map((p,i)=>`<section><h3><span class="usage-number">${esc(e.numerals[i])}</span><span>${esc(p.title)}</span></h3><p>${esc(p.text)}</p></section>`).join('')}</div></section><section class="usage-evidence" aria-label="古籍依据与相关香方"><div class="usage-quotation"><h2>古籍有言</h2><blockquote>${esc(q.displaySimplified)}</blockquote><p>${esc(q.explanation)}</p></div><div class="usage-evidence-links"><p class="usage-citation"><span>${esc(s.title)}</span><span>${esc(s.locator.replace(/^陈氏香谱/,''))}</span></p><button type="button" class="usage-text-link" data-usage-sources="${esc(t.id)}">史料详情 ↗</button><div class="usage-related"><h3>相关香方</h3>${t.relatedRecipes.map(r=>`<button type="button" class="usage-text-link" data-usage-recipe="${esc(r.recipeId)}" data-usage-from="${esc(t.id)}">${esc(r.displayName)} ↗</button>`).join('')}</div></div></section></article>`;}
 const AcceptedSmoke=customElements.get('usage-png-smoke');
 class ClothingSmoke extends AcceptedSmoke{
  connectedCallback(){super.connectedCallback();this.settings=C;}
  paint(t){
   super.paint(t);if(!this.ctx||!this.ready)return;
   // Only protect the textile silhouette; never paint over or alter the base art.
   const c=this.ctx,p=C.clothOcclusionPolygon;c.save();c.setTransform(this.canvas.width/C.baseCoordinates[0],0,0,this.canvas.height/C.baseCoordinates[1],0,0);c.globalCompositeOperation='destination-out';c.globalAlpha=1;c.filter='blur(2px)';c.fillStyle='#000';c.beginPath();p.forEach((xy,i)=>i?c.lineTo(...xy):c.moveTo(...xy));c.closePath();c.fill();c.restore();
  }
 }
 customElements.define('usage-clothing-smoke',ClothingSmoke);
 window.XiangshiClothing={renderTopic};
})();
