/* Independent exhibition component. Recipe and craft data stay unchanged. */
(() => {
  'use strict';
  const D=window.XIANGSHI_USAGE_DATA;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const topic=id=>D.topics.find(t=>t.id===id),source=id=>D.sources.find(s=>s.id===id);
  function renderIndex(){
    return `<section class="page usage-page usage-index"><header class="usage-index-head"><h1 tabindex="-1">${esc(D.indexTitle)}</h1><p>${esc(D.indexLead)}</p></header><div class="usage-exhibition" aria-label="四幅用香专题展卷">${D.topics.map(t=>`<button type="button" class="usage-topic" data-usage-topic="${esc(t.id)}" ${t.status!=='published-sample'?'aria-disabled="true"':''}><span class="usage-topic-art"><img src="${esc(t.illustration.path)}" style="width:${t.illustration.indexWidthRatio*100}%" alt="${esc(t.name)}专题示意插画" width="1536" height="1024"></span><span class="usage-topic-title">${esc(t.name)}</span><span class="usage-topic-teaser">${esc(t.teaser)}</span><span class="usage-topic-enter">${t.status==='published-sample'?'进入专题　→':'待续展卷'}</span></button>`).join('')}</div></section>`;
  }
  function renderTopic(id){
    if(id==='USE_02')return window.XiangshiClock.renderTopic();
    if(id==='USE_03')return window.XiangshiWearing.renderTopic();
    if(id==='USE_04')return window.XiangshiClothing.renderTopic();
    const t=topic(id);if(!t || t.status!=='published-sample')return renderIndex();
    const q=t.representativeQuote,s=source(q.sourceId),e=t.detailExhibition;
    return `<article class="page usage-page usage-detail-page" data-usage-id="${esc(t.id)}"><nav class="usage-back"><a href="#practice">← 返回用香有道</a></nav><header class="usage-detail-head"><h1 tabindex="-1">${esc(t.name)}</h1><p>${esc(t.lead)}</p></header><section class="usage-guide" aria-label="图文导览"><figure><div class="usage-art-stage"><img src="${esc(e.objectImage)}" alt="隔火熏香方式示意" width="1535" height="1024"><usage-png-smoke data-src="${esc(e.smoke.image)}" aria-hidden="true"></usage-png-smoke></div></figure><div class="usage-guide-copy"><h2>${esc(e.introHeading)}</h2><p>${esc(t.introduction)}</p></div></section><section class="usage-knowledge-wrap" aria-labelledby="usage-knowledge-heading"><h2 class="usage-section-heading" id="usage-knowledge-heading">${esc(e.knowledgeHeading)}</h2><div class="usage-knowledge">${t.knowledgePoints.map((p,i)=>`<section><h3><span class="usage-number">${esc(e.numerals[i])}</span><span>${esc(p.title)}</span></h3><p>${esc(p.text)}</p></section>`).join('')}</div></section><section class="usage-evidence" aria-label="古籍依据与相关香方"><div class="usage-quotation"><h2>古籍有言</h2><blockquote>${esc(q.displaySimplified)}</blockquote><p>${esc(q.explanation)}</p></div><div class="usage-evidence-links"><p class="usage-citation"><span>${esc(s.title)}</span><span>${esc(s.locator.replace(/^陈氏香谱/,''))}</span></p><button type="button" class="usage-text-link" data-usage-sources="${esc(t.id)}">史料详情 ↗</button>${t.relatedRecipes.length?`<div class="usage-related"><h3>相关香方</h3>${t.relatedRecipes.map(r=>`<button type="button" class="usage-text-link" data-usage-recipe="${esc(r.recipeId)}" data-usage-from="${esc(t.id)}">${esc(r.displayName)} ↗</button>`).join('')}</div>`:''}</div></section></article>`;
  }
  function sourceDialog(id){ return window.XiangshiUsageSources.render(id); }

  window.XiangshiUsage={renderIndex,renderTopic,sourceDialog,topicName:id=>topic(id)?.name || '用香有道',isPublished:id=>topic(id)?.status==='published-sample'};
})();
