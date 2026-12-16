/* Sixteen cards; only individually reviewed, source-bound instances are eligible. */
(() => {
  'use strict';
  const data=window.XIANGSHI_CRAFT_SAMPLES;
  const cards=new Map(data.cards.map(card=>[card.id,card]));
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dialog=document.querySelector('#dialog');
  const sourcePanel=()=>dialog.querySelector('.craft-source-panel');
  function closeSources(){
    const panel=sourcePanel();if(!panel || panel.hidden)return false;
    panel.hidden=true;
    dialog.querySelectorAll('[data-craft-sources]').forEach(b=>b.setAttribute('aria-expanded','false'));
    dialog.querySelector('[data-craft-sources]')?.focus({preventScroll:true});
    return true;
  }
  const legacyTargets={CRAFT_01:['CARD_15','CARD_01'],CRAFT_02:['CARD_08'],CRAFT_03:['CARD_10','CARD_04','CARD_09'],CRAFT_04:['CARD_11'],CRAFT_05:['CARD_12'],CRAFT_06:['CARD_12'],CRAFT_07:['CARD_03','CARD_02'],CRAFT_08:['CARD_03'],CRAFT_09:['CARD_05'],CRAFT_10:['CARD_06'],CRAFT_11:['CARD_07'],CRAFT_12:['CARD_12','CARD_13'],CRAFT_14:['CARD_14']};
  function validateInstance(match,recipe){
    if(!match?.approvedForIntegration || !recipe || match.recipeId!==recipe.id || match.sourceTextId!==recipe.sourceId)return null;
    if(match.stepId && !recipe.steps?.some(s=>s.id===match.stepId && s.original===match.stepOriginal))return null;
    // Stored offsets are Unicode code points. Never use them as UTF-16 indices.
    const original=Array.from(recipe.sourceText).slice(...match.sourceRangeCodePoints).join('');
    if(original!==match.originalQuote)return null;
    return {...match,originalQuote:original,displayQuote:original.replaceAll('乾','干')};
  }
  function findInstance({recipe,stepId,legacyCraftId}){
    if(!stepId)return null;
    const candidates=data.instances.filter(i=>i.recipeId===recipe?.id && i.stepId===stepId).map(i=>validateInstance(i,recipe)).filter(Boolean);
    for(const cardId of legacyTargets[legacyCraftId] || []){
      const matches=candidates.filter(i=>i.cardId===cardId);
      if(matches.length){
        // Several anchors within one click-stage form one continuous local excerpt.
        const first=matches[0];if(matches.length===1)return first;
        const range=[Math.min(...matches.map(i=>i.sourceRangeCodePoints[0])),Math.max(...matches.map(i=>i.sourceRangeCodePoints[1]))];
        const original=Array.from(recipe.sourceText).slice(...range).join('');
        return {...first,sourceRangeCodePoints:range,originalQuote:original,displayQuote:original.replaceAll('乾','干')};
      }
    }
    return null;
  }
  function sourcesHTML(card,instance){
    return `<aside id="craft-source-panel" class="craft-source-panel" hidden aria-label="史料出处详情"><button class="craft-source-close" type="button" data-craft-source-close aria-label="收起资料详情">×</button><h3 tabindex="-1">资料详情</h3><section><h4>通用知识出处</h4>${card.publicCitations.map(s=>`<p><span>${esc(s.author)}《${esc(s.title)}》</span><br>${esc(s.locator)}<br><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">阅读原典 ↗</a></p>`).join('')}</section>${instance?`<section><h4>本方出处 · ${esc(instance.recipeName)}</h4><p>${esc(instance.sourceBook)} · ${esc(instance.sourceLocator)}<br><a href="${esc(instance.sourceUrl)}" target="_blank" rel="noopener noreferrer">阅读本方原典 ↗</a></p></section>`:''}<p class="source-illustration">${esc(data.illustrationNote)}</p></aside>`;
  }
  function presentation(cardId,instance=null){
    const card=cards.get(cardId);if(!card)return null;
    const content=card.fixedContent,q=content.classicalQuote;
    const generalTitles=[...new Set(card.publicCitations.map(s=>`《${s.title}》`))].join('、');
    return {kind:'craft-dialog craft-sample-dialog',html:`<article class="craft-card craft-sample-card" data-card-id="${esc(card.id)}"><div class="craft-card-art"><img src="${esc(card.illustration.relativePath)}" alt="${esc(card.name)}工艺插画"></div><div class="craft-card-copy"><h2 id="dialog-title">${esc(card.name)}</h2><section class="craft-meaning"><h3>何为此法</h3><p>${esc(content.meaning)}</p></section><section class="craft-features"><h3>古法讲究</h3><p>${esc(content.features)}</p></section><section class="craft-classical"><h3>古籍有言</h3><blockquote>${esc(q.displaySimplified)}</blockquote><p class="craft-plain">${esc(q.plainExplanation)}</p></section>${instance?`<section class="craft-current" data-instance="${esc(instance.bindingId)}" data-rec-id="${esc(instance.recipeId)}" data-source-id="${esc(instance.sourceTextId)}" data-step-id="${esc(instance.stepId)}"><h3>本方实例 <span>· ${esc(instance.recipeName)}</span></h3><blockquote>${esc(instance.displayQuote)}</blockquote></section>`:''}<section class="craft-sources"><h3>史料出处</h3><div class="craft-source-summary"><button type="button" data-craft-sources="general" aria-expanded="false" aria-controls="craft-source-panel">通用知识 · ${esc(generalTitles)} <span>详情 ↗</span></button>${instance?`<button type="button" data-craft-sources="current" aria-expanded="false" aria-controls="craft-source-panel">本方 · ${esc(instance.sourceBook)} <span>详情 ↗</span></button>`:''}</div></section></div>${sourcesHTML(card,instance)}</article>`};
  }
  window.XiangshiCraftCards={
    resolve(context){const instance=findInstance(context);return instance?presentation(instance.cardId,instance):null;},
    preview(cardId){return presentation(cardId);},
    previewInstance(id){const i=data.instances.find(i=>i.id===id),r=i && data.sourceRecords.find(r=>r.id===i.recipeId);const match=validateInstance(i,r);return match?presentation(match.cardId,match):null;},
    targetFor(context){const match=findInstance(context);return match?{cardId:match.cardId,name:cards.get(match.cardId).name}:null;},
    getPublishedCardIds(){return [...cards.keys()];}
  };
  document.addEventListener('pointerdown',()=>{dialog.dataset.inputModality='pointer';},true);
  document.addEventListener('keydown',()=>{dialog.dataset.inputModality='keyboard';},true);
  dialog.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-craft-sources]');
    if(trigger){
      const panel=sourcePanel();panel.hidden=!panel.hidden;
      dialog.querySelectorAll('[data-craft-sources]').forEach(b=>b.setAttribute('aria-expanded',String(!panel.hidden)));
      if(!panel.hidden)panel.querySelector('h3').focus({preventScroll:true});
    }else if(event.target.closest('[data-craft-source-close]'))closeSources();
  });
  dialog.addEventListener('cancel',event=>{
    if(closeSources()){event.preventDefault();event.stopImmediatePropagation();}
  },true);
})();
