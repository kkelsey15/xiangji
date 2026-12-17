/* One source for recipe cards, details, reverse lookup, and the local network. */
(() => {
  'use strict';
  const D = window.XIANGSHI_DATA;
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#dialog');
  const byId = new Map(D.recipes.map(r => [r.id, r]));
  const nodeById = new Map(D.nodes.map(n => [n.id, n]));
  const craftById = new Map(D.crafts.map(c => [c.id, c]));
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const unique = a => [...new Set(a)];
  const defaultState = {q:'',recipeChoice:'',book:'',page:1,material:'MAT_INC_001',materialQuery:'',reversePage:1,samplesOnly:true,returnHash:'#recipes',scroll:0};
  let state = {...defaultState};
  try { state = {...state,...JSON.parse(sessionStorage.getItem('xiangshi-v07') || '{}')}; } catch (_) {}
  const save = () => {try {sessionStorage.setItem('xiangshi-v07',JSON.stringify(state));} catch (_) {}};
  let lastTrigger = null;
  let previousRoute = '';
  let route = '';
  const announce = text => {document.querySelector('#announcement').textContent = text;};
  const tabs = current => `<nav class="tabs" aria-label="古方寻香浏览方式"><a class="tab ${current==='recipes'?'active':''}" href="#recipes" ${current==='recipes'?'aria-current="page"':''}>以方寻香</a><a class="tab ${current==='material'?'active':''}" href="#material/${esc(state.material)}" ${current==='material'?'aria-current="page"':''}>以香寻方</a></nav>`;
  const pageHead = () => `<div class="page-head"><div><h1 tabindex="-1">古方寻香</h1><p>循一方香谱，观众香相和。</p></div></div>`;
  const picture = (image,name,placeholder) => `<div class="material-picture" data-placeholder="${placeholder?'true':'false'}"><img src="${esc(image)}" alt="${placeholder?'通用香材示意图':esc(name)+'插画'}" loading="lazy"></div>`;
  function card(r) {
    return `<button class="recipe-card ${r.published?'':'card-pending'}" data-recipe="${esc(r.id)}" aria-label="${esc(recipeName(r))}，${esc(r.book)}，${esc(r.chapter)}，${r.published?'查看香方':'查看接入状态'}"><img src="assets/recipe_card_qing.webp" alt="" loading="lazy"><span class="card-content"><span class="card-title">${esc(recipeName(r))}</span><span class="card-source" title="${esc(r.chapter)}">${esc(r.book)} · ${esc((r.chapter||'').replace(/^.*?卷/,'卷').split('·').slice(0,2).join('·'))}</span><span class="card-materials">${esc(r.preview.join(' · ') || '原文材料见详情')}</span><span class="card-action">${r.published?'查看香方　→':'详情待接入'}</span></span></button>`;
  }
  function pagination(page,pages,kind) {
    return pages>1 ? `<nav class="pager" aria-label="香方分页"><button data-page="${page-1}" data-kind="${kind}" ${page===1?'disabled':''}>上一页</button><span>第 ${page} / ${pages} 页</span><button data-page="${page+1}" data-kind="${kind}" ${page>=pages?'disabled':''}>下一页</button></nav>` : '';
  }
  function home() {
    return `<section class="home-page"><div class="home-heading"><h1 tabindex="-1">香事</h1><p>展卷寻古方，静观一缕香。</p></div><div class="home-scene"><img src="assets/xiangshi_home_v2.webp" alt="香案：左侧香谱，中央研钵与香匙，右侧香炉及香具，四周梅竹" fetchpriority="high"><a class="hotspot hotspot-book" href="#recipes" aria-label="古方寻香，点击左侧香谱进入"><span class="hotspot-label">古方寻香</span></a><a class="hotspot hotspot-incense" href="#practice" aria-label="用香有道，点击右侧香炉进入"><span class="hotspot-label">用香有道</span></a></div></section>`;
  }
  const nameOrder = new Intl.Collator('zh-Hans-CN-u-co-pinyin',{sensitivity:'base',numeric:true});
  const sortedRecipes = () => D.recipes.filter(r=>r.published && (!state.book || r.book===state.book)).sort((a,b)=>nameOrder.compare(a.name,b.name)||nameOrder.compare(a.chapter,b.chapter)||a.id.localeCompare(b.id));
  const sameNameGroups = new Map();
  [...D.recipes].sort((a,b)=>a.number-b.number || a.id.localeCompare(b.id)).forEach(r=>{
    if(!sameNameGroups.has(r.name))sameNameGroups.set(r.name,[]);
    sameNameGroups.get(r.name).push(r.id);
  });
  const ordinal = n => ['','一','二','三','四','五','六','七','八','九'][n] || String(n);
  function recipeName(r) { return r.displayName || r.name; }
  const recipeMatches=(r,q)=>!q || r.name.includes(q) || recipeName(r).includes(q);
  const materialMatches=(n,q)=>!q || n.name.includes(q) || (n.aliases || []).some(a=>a.includes(q));
  const compactSource = r => `${r.book} · ${(r.chapter||'').replace(/^.*?卷/,'卷')}`;
  function recipeOptions(term='') {
    const matches=sortedRecipes().filter(r=>recipeMatches(r,term));
    return `<li role="option" id="recipe-option-all" data-recipe-option="" aria-selected="${!state.q && !state.recipeChoice}"><span>全部香方</span></li>${matches.map(r=>`<li role="option" id="recipe-option-${esc(r.id)}" data-recipe-option="${esc(r.id)}" aria-selected="${state.recipeChoice===r.id}"><span>${esc(recipeName(r))}</span><small>${esc(compactSource(r))}</small></li>`).join('')}${!matches.length?'<li class="no-option" role="presentation">没有匹配的香方</li>':''}`;
  }
  function recipeIndex() {
    const books = unique(D.recipes.filter(r=>r.published).map(r=>r.book));
    const result = D.recipes.filter(r=>r.published && (recipeMatches(r,state.q)) && (!state.recipeChoice || r.id===state.recipeChoice) && (!state.book || r.book===state.book));
    const pages = Math.max(1,Math.ceil(result.length/6)); state.page = Math.min(Math.max(1,state.page),pages);
    return `<section class="page index-page">${pageHead()}${tabs('recipes')}<form id="recipe-search" class="filter-row" role="search"><div class="field recipe-field"><label for="recipe-query">香方名</label><div class="recipe-select" data-choice="${esc(state.recipeChoice)}"><input id="recipe-query" name="q" value="${esc(state.recipeChoice && byId.has(state.recipeChoice)?recipeName(byId.get(state.recipeChoice)):state.q)}" placeholder="全部香方" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="recipe-options" aria-expanded="false" aria-label="香方名，可输入检索或展开选择"><button type="button" class="recipe-toggle" aria-label="展开香方列表" aria-controls="recipe-options" aria-expanded="false">⌄</button><ul id="recipe-options" role="listbox" aria-label="按拼音排序的香方" hidden>${recipeOptions()}</ul></div></div><label class="field"><span>古籍出处</span><select name="book" aria-label="按古籍出处筛选"><option value="">全部出处</option>${books.map(b=>`<option ${state.book===b?'selected':''}>${esc(b)}</option>`).join('')}</select></label><button class="search-button" type="submit">寻香</button><button type="button" class="clear-button" data-reset>重置</button></form><div class="result-line" aria-live="polite"><span>寻得 <strong>${result.length}</strong> 方</span></div><div class="recipes-stage">${result.length?`<div class="recipe-grid">${result.slice((state.page-1)*6,state.page*6).map(card).join('')}</div>`:'<p class="empty">未寻得相应香方。可换一个方名，或选择其他出处。</p>'}${pagination(state.page,pages,'recipes')}</div></section>`;
  }
  let activeOption=-1;
  function closeRecipeOptions() {
    const list=main.querySelector('#recipe-options'),input=main.querySelector('#recipe-query');
    if(list)list.hidden=true;
    input?.setAttribute('aria-expanded','false');input?.removeAttribute('aria-activedescendant');
    main.querySelector('.recipe-toggle')?.setAttribute('aria-expanded','false');activeOption=-1;
  }
  function openRecipeOptions(term) {
    const list=main.querySelector('#recipe-options'),input=main.querySelector('#recipe-query');if(!list)return;
    list.innerHTML=recipeOptions(term ?? (state.recipeChoice?'':input.value.trim()));list.hidden=false;
    input.setAttribute('aria-expanded','true');main.querySelector('.recipe-toggle').setAttribute('aria-expanded','true');activeOption=-1;
  }
  function chooseRecipe(id) {
    const r=byId.get(id);state.recipeChoice=r?.published?r.id:'';state.q=r?.published?r.name:'';state.page=1;save();render();
    main.querySelector('#recipe-query')?.focus({preventScroll:true});closeRecipeOptions();announce(`寻得${main.querySelector('.result-line strong').textContent}方`);
  }
  const linkedRecipes=n=>[...new Set(n.recipeIds)].map(id=>byId.get(id)).filter(Boolean);
  const candidateMaterials=()=>D.nodes.filter(n=>linkedRecipes(n).length>0);
  let activeMaterialOption=-1;
  function materialOptions(term='') {
    const options=candidateMaterials().sort((a,b)=>nameOrder.compare(a.name,b.name)||a.id.localeCompare(b.id)).filter(n=>materialMatches(n,term));
    return options.map(n=>`<li role="option" id="material-option-${esc(n.id)}" data-material-option="${esc(n.id)}" aria-selected="${state.material===n.id}"><span>${esc(n.name)}</span><small> · ${n.recipeIds.length} 方</small></li>`).join('') || '<li class="no-option" role="presentation">没有匹配的香材</li>';
  }
  function closeMaterialOptions() {
    const list=main.querySelector('#material-options'),input=main.querySelector('#material-query');
    if(list)list.hidden=true;
    input?.setAttribute('aria-expanded','false');input?.removeAttribute('aria-activedescendant');
    main.querySelector('.material-toggle')?.setAttribute('aria-expanded','false');activeMaterialOption=-1;
  }
  function openMaterialOptions(term) {
    const list=main.querySelector('#material-options'),input=main.querySelector('#material-query');if(!list)return;
    const selected=main.querySelector('.material-select').dataset.choice;
    list.innerHTML=materialOptions(term ?? (selected?'':input.value.trim()));list.hidden=false;
    input.setAttribute('aria-expanded','true');main.querySelector('.material-toggle').setAttribute('aria-expanded','true');activeMaterialOption=-1;
  }
  function chooseMaterialOption(id) {
    chooseMaterial(id);
    // Hash navigation may render on the next transition; focus is handled after that render.
    if(main.dataset.record===id){main.querySelector('#material-query')?.focus({preventScroll:true});closeMaterialOptions();}
  }
  function publicMaterialNotes(c) {
    const notes=[];
    if(c.note || c.condition)notes.push((c.note || c.condition).replace('原文材料名称或角色尚待考证，保留原称。','名称或材料角色待考。'));
    if(c.materialId && D.materials[c.materialId] && D.materials[c.materialId].name!==c.name)notes.push(`对应图鉴：${D.materials[c.materialId].name}。`);
    if(c.hint?.includes('列项边界'))notes.push('原文列项边界待考。');
    if(c.hint?.includes('原料或介质'))notes.push('作为原料或介质，非香体配料。');
    return unique(notes);
  }
  function materialItem(c,textOnly=false) {
    const link=c.materialId?`<button data-material-link="${esc(c.materialId)}">查看香材 ↗</button>`:'';
    const notes=publicMaterialNotes(c);
    const relation=c.relation && c.relation!=='常规列入'?`<span class="material-relation">${esc(c.relation)}</span>`:'';
    if(textOnly)return `<div class="aux-text-item" data-component="${esc(c.id)}"><dt>${esc(c.name)}</dt><dd>${esc(c.dose==='原方未载'?'原方未载用量':c.dose)}</dd>${relation}${notes.map(n=>`<p class="material-detail">${esc(n)}</p>`).join('')}${link}</div>`;
    return `<article class="material-item" data-component="${esc(c.id)}">${picture(c.image,c.name,c.placeholder)}<h3>${esc(c.name)}</h3><p class="material-dose">${esc(c.dose)}</p>${relation}${notes.map(n=>`<p class="material-detail">${esc(n)}</p>`).join('')}${link}</article>`;
  }
  function stepCrafts(r,step) {
    return r.craftIds.map(id=>craftById.get(id)).filter(c=>c && (step.name||'').split(/[、；]/).includes(c.name));
  }
  function validInstances(r,stepId=null) {
    return window.XIANGSHI_CRAFT_SAMPLES.instances.filter(i=>i.approvedForIntegration && i.recipeId===r.id && i.sourceTextId===r.sourceId && i.stepId===stepId && (!stepId || r.steps.some(s=>s.id===stepId && s.original===i.stepOriginal)) && Array.from(r.sourceText).slice(...i.sourceRangeCodePoints).join('')===i.originalQuote);
  }
  function uniqueCards(instances) {
    const map=new Map();for(const i of instances){if(!map.has(i.cardId) || i.displayQuote.length>map.get(i.cardId).displayQuote.length)map.set(i.cardId,i);}
    if(map.has('CARD_03'))map.delete('CARD_02');
    if(map.has('CARD_10'))map.delete('CARD_09');
    const priority={CARD_10:10,CARD_15:15,CARD_04:20};
    return [...map.values()].sort((a,b)=>(priority[a.cardId]||50)-(priority[b.cardId]||50)||a.cardId.localeCompare(b.cardId));
  }
  const newCards=new Map(window.XIANGSHI_CRAFT_SAMPLES.cards.map(c=>[c.id,c]));
  function renderMethod(r) {
    const flow=`<ol class="process-flow">${r.steps.map((step,index)=>{
      const matches=uniqueCards(validInstances(r,step.id)),primary=matches[0],card=primary && newCards.get(primary.cardId);
      const art=card?`<div class="process-visuals"><button class="process-art" data-craft-instance="${esc(primary.id)}" aria-label="查看${esc(card.name)}工艺知识卡"><img src="${esc(card.illustration.relativePath)}" alt="${esc(card.name)}通用工艺示意" loading="lazy"></button></div>`:'';
      const names=matches.length?matches.map(i=>`<button data-craft-instance="${esc(i.id)}">${esc(newCards.get(i.cardId).name)} ↗</button>`).join('<span class="process-name-sep"> · </span>'):`<span>${esc(step.name || '原方工序')}</span>`;
      return `<li class="process-unit ${art?'':'process-text-only'}" data-step="${esc(step.id)}"><span class="process-number">${String(index+1).padStart(2,'0')}</span>${art}<div class="process-copy"><h3>${names}</h3><blockquote>${esc(step.displayOriginal || step.original)}</blockquote></div></li>`;
    }).join('')}</ol>`;
    // Source-only associations are not invented step IDs or added flow stages.
    const supplements=validInstances(r).sort((a,b)=>a.anchorRangeCodePoints[0]-b.anchorRangeCodePoints[0]);
    const seen=new Set();const links=supplements.filter(i=>{const key=i.cardId+':'+i.anchorRangeCodePoints.join(':');if(seen.has(key))return false;seen.add(key);return true;});
    return flow+(links.length?`<div class="craft-links source-operation-links"><span>原录其他工艺</span>${links.map(i=>`<button data-craft-instance="${esc(i.id)}">${esc(newCards.get(i.cardId).name)} · ${esc(i.anchorOriginal.replaceAll('乾','干'))} ↗</button>`).join('')}</div>`:'');
  }
  function detail(id) {
    const r=byId.get(id);
    if(!r?.published)return `<section class="page"><h1 tabindex="-1">香方尚未接入</h1><p>此方详情待后续接入。</p><a class="text-link" href="#recipes">返回古方寻香</a></section>`;
    const isText=c=>['辅料及过程材料','用香或封装所用'].includes(c.region);
    const primary=r.components.filter(c=>c.region==='众香相和');
    const extra=unique(r.components.map(c=>c.region)).filter(g=>g!=='众香相和');
    const placeholderNotice=r.components.some(c=>c.placeholder && !isText(c));
    const extraHTML=extra.map(g=>{const cs=r.components.filter(c=>c.region===g),text=cs.every(isText);return `<section class="material-subsection"><h3 class="aux-title">${esc(g)}</h3>${text?`<dl class="aux-text-list">${cs.map(c=>materialItem(c,true)).join('')}</dl>`:`<div class="material-grid">${cs.map(c=>materialItem(c)).join('')}</div>`}</section>`;}).join('');
    const rawFull=r.sourceText!==r.sourceFullText?`<details class="context-source"><summary>同条史料的完整记录</summary><blockquote>${esc(r.sourceFullDisplay || r.sourceFullText)}</blockquote></details>`:'';
    return `<article class="page detail-page"><button class="plain-back" data-return>${state.returnHash.startsWith('#usage/')?'← 返回'+esc(window.XiangshiUsage.topicName(state.returnHash.split('/')[1])):'← 返回寻香结果'}</button><div class="detail-top"><h1 tabindex="-1">${esc(recipeName(r))}</h1><p class="detail-source">${esc(r.book)} · ${esc(r.chapter)}</p></div><div class="detail-columns"><div class="ingredients-pane" data-scroll-panel tabindex="0" role="region" aria-label="香材与原始用量"><section class="detail-section"><div class="section-head"><h2>众香相和</h2></div>${placeholderNotice?'<p class="placeholder-legend">部分香材暂无专属插画，以通用图示表示</p>':''}${r.compositionNote?`<p class="composition-note">${esc(r.compositionNote)}</p>`:''}${primary.length?`<div class="material-grid">${primary.map(c=>materialItem(c)).join('')}</div>`:'<p class="muted">主要香材名称未载。</p>'}${extraHTML}</section></div><div class="reading-pane" data-scroll-panel tabindex="0" role="region" aria-label="古方原文、制香之法与用途"><section class="source-section"><div class="section-head"><h2>古方原文</h2>${r.url?`<a class="source-link" href="${esc(r.url)}" title="${esc(compactSource(r))}" target="_blank" rel="noopener noreferrer">原典阅读 ↗</a>`:''}</div><blockquote class="original-text">${esc(r.sourceDisplay || r.sourceText)}</blockquote>${rawFull}</section>${r.steps.length?`<section class="detail-section method-section" data-method="${esc(r.methodType)}"><div class="section-head"><h2>制香之法</h2></div>${renderMethod(r)}</section>`: ''}${r.uses || r.shape?`<section class="detail-section usage-section"><div class="section-head"><h2>原方所用</h2></div>${r.uses?`<p>${esc(r.uses)}</p>`:''}${r.shape?`<p>香品形态：${esc(r.shape)}</p>`:''}</section>`:''}</div></div></article>`;
  }
  function neighbors(id) {
    return D.edges.filter(e=>e.a===id || e.b===id).map(e=>({...e,other:e.a===id?e.b:e.a})).sort((a,b)=>b.count-a.count || (a.other<b.other?-1:a.other>b.other?1:0)).slice(0,8);
  }
  function network(n) {
    const near=neighbors(n.id);
    if(!n.network || !near.length) return `<div class="no-network">${n.network?'当前正式数据未形成可展示的共现边。':'此项暂无可展示的共现关系。'}</div>`;
    const compact=matchMedia('(max-width:760px)').matches;
    const cx=compact?300:360,cy=compact?250:198,rx=compact?210:258,ry=compact?180:143;
    const positions=near.map((e,i)=>{const a=-Math.PI/2+i*2*Math.PI/near.length;return {e,x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)}});
    const max=Math.max(...near.map(e=>e.count));
    const label=(name,x,y,center=false)=>{
      const parts=name.replace('）','').split('（');
      const size=compact?(center?25:23):(center?25:23);
      return `<text x="${x}" y="${y+(parts.length>1?-7:3)}" text-anchor="middle" style="font-size:${size}px">${esc(parts[0])}${parts[1]?`<tspan x="${x}" dy="${compact?22:17}" style="font-size:${compact?18:13}px">${esc(parts[1])}</tspan>`:''}</text>`;
    };
    return `<svg class="network" viewBox="0 0 ${compact?'600 500':'720 395'}" role="group" aria-label="${esc(n.name)}局部配伍网络，按独立香方共现频次排列"><g>${positions.map(({e,x,y})=>`<line class="edge" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke-width="${1+3*e.count/max}"/>`).join('')}</g><g class="center node" data-network-center="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.name)}，常规共现收录 ${n.networkRecipeIds.length} 方"><circle cx="${cx}" cy="${cy}" r="${compact?53:53}"/>${label(n.name,cx,cy,true)}<title>${esc(n.name)}：正式网络中出现于 ${n.networkRecipeIds.length} 首独立香方</title></g>${positions.map(({e,x,y})=>{const other=nodeById.get(e.other);const two=other.name.includes('（');return `<g class="node" data-node="${esc(e.other)}" data-count="${e.count}" tabindex="0" role="button" aria-label="${esc(other.name)}，与${esc(n.name)}共现 ${e.count} 方，点击切换"><circle cx="${x}" cy="${y}" r="${two?52:compact?46:48}"/>${label(other.name,x,y)}<text class="frequency" x="${x}" y="${y+(two?(compact?37:29):(compact?25:22))}" text-anchor="middle">${e.count} 方</text><title>${esc(n.name)}与${esc(other.name)}共同出现于 ${e.count} 首独立香方；点击切换中心</title></g>`}).join('')}</svg>`;
  }
  let inspectedNetworkPair=null,statisticsPinned=false,statisticsLeaveTimer=null,suppressStatisticsFocus=false;
  function inspectedPair(n,otherId=null) {
    const near=neighbors(n.id);
    const selected=otherId || (inspectedNetworkPair?.centerId===n.id?inspectedNetworkPair.otherId:null);
    const edge=near.find(e=>e.other===selected) || near[0];
    inspectedNetworkPair=edge?{centerId:n.id,otherId:edge.other}:null;
    return edge?{edge,other:nodeById.get(edge.other)}:null;
  }
  function networkStatus(n,pair) {
    if(pair)return `${n.name} × ${pair.other.name}：共同见于${pair.edge.count}首香方`;
    return !linkedRecipes(n).length?'暂无已确认的香方检索关联。':n.network?'当前暂无常规共现关系。':'仅有检索关联，未纳入常规共现。';
  }
  function statisticsContent(n,pair) {
    const relationTypes=(nodes,ids)=>unique(nodes.flatMap(node=>node.relations.filter(r=>ids.includes(r.recipeId) && !r.network).map(r=>unique([r.role,r.nature].filter(Boolean)).join('／')))).join('；');
    const current=`${n.name}：关联${linkedRecipes(n).length}首香方，常规共现收录${n.networkRecipeIds.length}首。`;
    const types=relationTypes([n],n.lookupOnlyRecipeIds);
    const extra=n.lookupOnlyRecipeIds.length?`<p>此味另有${n.lookupOnlyRecipeIds.length}首属于条件、替代或过程等检索关联，未计常规共现。${types?`关联类型：${esc(types)}。`:''}</p>`:'';
    let combination='';
    if(pair){
      const common=linkedRecipes(n).map(r=>r.id).filter(id=>pair.other.recipeIds.includes(id));
      const additional=common.filter(id=>!pair.edge.recipeIds.includes(id));
      if(additional.length){const types=relationTypes([n,pair.other],additional);combination=`<p class="statistics-pair-extra" data-extra-count="${additional.length}">当前组合“${esc(n.name)} × ${esc(pair.other.name)}”另有${additional.length}首检索关联香方，因条件、替代或过程等关系未计入上述共现。${types?`关联类型：${esc(types)}。`:''}</p>`;}
    }
    return `<p>${esc(D.meta.networkExplanation)}</p><p>${esc(current)}</p>${extra}${combination}`;
  }
  function networkSummary(n) {
    const pair=inspectedPair(n);
    return `<p class="network-status" aria-live="polite">${esc(networkStatus(n,pair))}</p><div class="network-note network-explanation-line">${pair?'<span>点击外围香材，探索更多配伍关系。</span>':''}<button class="statistics-toggle" type="button" data-statistics-toggle aria-expanded="false" aria-controls="network-statistics"><span aria-hidden="true">ⓘ</span> 统计说明</button></div><aside id="network-statistics" class="network-statistics" popover="manual" role="region" aria-label="配伍统计说明"><button class="statistics-close" type="button" data-statistics-close aria-label="关闭统计说明">×</button><h4>统计说明</h4><div class="statistics-copy">${statisticsContent(n,pair)}</div></aside>`;
  }
  function updateNetworkSummary(otherId=null) {
    const n=nodeById.get(state.material),line=main.querySelector('.network-status');if(!n || !line)return;
    const pair=inspectedPair(n,otherId);line.textContent=networkStatus(n,pair);
    const copy=main.querySelector('.statistics-copy');if(copy)copy.innerHTML=statisticsContent(n,pair);
    const panel=main.querySelector('#network-statistics');if(panel?.matches(':popover-open'))positionNetworkStatistics();
  }
  function positionNetworkStatistics() {
    const panel=main.querySelector('#network-statistics'),trigger=main.querySelector('[data-statistics-toggle]');if(!panel || !trigger)return;
    const a=trigger.getBoundingClientRect(),r=panel.getBoundingClientRect();
    const left=Math.max(12,Math.min(a.right-r.width,innerWidth-r.width-12));
    const top=a.bottom+r.height+10<=innerHeight-12?a.bottom+8:Math.max(12,a.top-r.height-8);
    panel.style.left=left+'px';panel.style.top=Math.min(top,innerHeight-r.height-12)+'px';
  }
  function showNetworkStatistics() {
    clearTimeout(statisticsLeaveTimer);
    const panel=main.querySelector('#network-statistics');if(!panel)return;
    if(!panel.matches(':popover-open'))panel.showPopover();
    main.querySelector('[data-statistics-toggle]')?.setAttribute('aria-expanded','true');positionNetworkStatistics();
  }
  function closeNetworkStatistics(focus=false) {
    clearTimeout(statisticsLeaveTimer);statisticsPinned=false;
    const panel=main.querySelector('#network-statistics');if(panel?.matches(':popover-open'))panel.hidePopover();
    const trigger=main.querySelector('[data-statistics-toggle]');trigger?.setAttribute('aria-expanded','false');
    if(focus && trigger){suppressStatisticsFocus=true;trigger.focus({preventScroll:true});suppressStatisticsFocus=false;}
  }
  function materialIndex() {
    const n=nodeById.get(state.material) || D.nodes[0];state.material=n.id;
    const all=linkedRecipes(n);
    const sampleCount=all.filter(r=>r.published).length;
    const result=state.samplesOnly?all.filter(r=>r.published):all;
    const pages=Math.max(1,Math.ceil(result.length/6));state.reversePage=Math.max(1,Math.min(state.reversePage,pages));
    const emptyMessage=!all.length?'此味香材暂无已确认的香方检索关联。':!sampleCount && state.samplesOnly?'已有关联香方，暂无可阅详情。可取消勾选查看关联索引。':'当前筛选下暂无香方。';
    return `<section class="page reverse-page">${pageHead()}${tabs('material')}<form id="material-search" class="filter-row material-search" role="search"><div class="field recipe-field material-field"><label for="material-query">香材名</label><div class="recipe-select material-select" data-choice="${esc(n.id)}"><input id="material-query" name="materialQuery" value="${esc(n.name)}" placeholder="输入或选择香材" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="material-options" aria-expanded="false" aria-label="香材名，可输入检索或展开选择"><button type="button" class="recipe-toggle material-toggle" aria-label="展开香材列表" aria-controls="material-options" aria-expanded="false">⌄</button><ul id="material-options" role="listbox" aria-label="按拼音排序的香材" hidden>${materialOptions()}</ul></div></div><button type="submit" class="search-button">寻方</button><button type="button" class="clear-button" data-material-reset>重置检索</button></form><div class="quick-picks"><span>试寻</span>${['MAT_INC_001','FORM_SUHE_OIL','RAW_浮萍','RAW_甘草'].map(id=>nodeById.get(id)).filter(Boolean).map(x=>`<button data-choose="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div><div class="reverse-workspace"><div class="material-overview" data-scroll-panel tabindex="0" role="region" aria-label="香材与配伍网络"><div class="material-profile">${picture(n.image,n.name,n.placeholder)}<h2>${esc(n.name)}</h2><p>关联 <strong>${all.length}</strong> 首独立香方<br>可阅 ${sampleCount} 方</p>${n.placeholder?'<p class="profile-legend">通用图示</p>':''}</div><div class="network-panel"><div class="network-top"><h3>众香相逢</h3><span>共现前八味</span></div>${network(n)}${networkSummary(n)}</div></div><section class="related-panel"><div class="reverse-result-head"><h2>相关香方</h2><label class="sample-toggle"><input type="checkbox" id="samples-only" ${state.samplesOnly?'checked':''}>仅看可阅香方</label></div><p class="reverse-hint">关联 ${all.length} 方 · 可阅 ${sampleCount} 方 · 当前 ${result.length} 方</p><div class="recipes-stage">${result.length?`<div class="recipe-grid">${result.slice((state.reversePage-1)*6,state.reversePage*6).map(card).join('')}</div>`:`<p class="empty">${esc(emptyMessage)}</p>`}</div>${pagination(state.reversePage,pages,'material')}</section></div></section>`;
  }
  function practice() { return window.XiangshiUsage.renderIndex(); }
  function render() {
    closeNetworkStatistics();
    if(dialog.open) closeDialog();
    const hash=decodeURIComponent(location.hash || '#home');
    const [page,id]=hash.slice(1).split('/');
    previousRoute=route;route=page;
    if(page==='material' && nodeById.has(id)){if(state.material!==id){state.material=id;state.reversePage=1;}}
    main.innerHTML = page==='recipes'?recipeIndex():page==='recipe'?detail(id):page==='material'?materialIndex():page==='practice'?practice():page==='usage'?window.XiangshiUsage.renderTopic(id):home();
    main.dataset.route=page;
    main.dataset.record=id || '';
    document.body.dataset.view=page || 'home';
    document.querySelector('.home-link').textContent=page==='home' || !page?'返回':'返回香事首页';
    const title = page==='recipe'?(byId.has(id)?recipeName(byId.get(id)):''):({recipes:'古方寻香',material:'以香寻方',practice:'用香有道',usage:window.XiangshiUsage.topicName(id)})[page];
    document.title=`${title?title+' · ':''}香事`;
    save();
    window.scrollTo({top:0,left:0,behavior:'instant'});
    main.querySelectorAll('[data-scroll-panel]').forEach(el=>{el.scrollTop=0;});
    if(previousRoute && previousRoute!==page)main.querySelector('h1')?.focus({preventScroll:true});
  }
  function openDialog(html,kind='') {
    dialog.className=kind;
    lastTrigger=document.activeElement;
    document.querySelector('#dialog-content').innerHTML=html;
    dialog.showModal();dialog.scrollTop=0;document.querySelector('[data-close]').focus();
  }
  function closeDialog() {dialog.close();lastTrigger?.isConnected && lastTrigger.focus({preventScroll:true});}
  const publicCraftMeanings={CRAFT_01:'将材料制成末，或进一步细化。',CRAFT_02:'将材料置于液体中浸渍。',CRAFT_03:'煮、煎、熬或隔水加热。',CRAFT_04:'以蒸、甑或炊的方式处理材料。',CRAFT_05:'以焙的方式使材料干燥。',CRAFT_06:'阴置或当风阴置，使材料干燥。',CRAFT_07:'将材料混合、调和。',CRAFT_08:'用蜜参与材料的调和。',CRAFT_09:'制作成丸形。',CRAFT_10:'制作成饼形。',CRAFT_11:'使用模印形成香品形状。',CRAFT_12:'窨置或埋藏。',CRAFT_13:'烧存性或取灰。',CRAFT_14:'封装或储存。'};
  function craftCardContent(c,r) {
    const related=r.steps.filter(step=>stepCrafts(r,step).some(x=>x.id===c.id));
    const example=D.recipes.find(x=>x.published && x.id!==r.id && x.craftIds.includes(c.id) && x.steps.some(step=>stepCrafts(x,step).some(k=>k.id===c.id)));
    const exampleQuotes=example?example.steps.filter(step=>stepCrafts(example,step).some(x=>x.id===c.id)).map(step=>step.original):[];
    // Optional fields support the next content round; absent fields render no heading.
    return {currentRecipeId:r.id,name:c.name,images:c.images,meaning:publicCraftMeanings[c.id] || c.meaning,operationAndPurpose:c.operationAndPurpose || '',example:example?{recipe:example,quotes:exampleQuotes}:null,currentOriginals:related.map(step=>step.original),sources:unique([r.id,example?.id].filter(Boolean)).map(id=>byId.get(id))};
  }
  function renderCraftCard(v) {
    return `<article class="craft-card ${v.images.length?'':'craft-card-without-art'}">${v.images.length?`<div class="craft-card-art"><img src="assets/process/${esc(v.images[0])}" alt="${esc(v.name)}工艺示意"></div>`:''}<div class="craft-card-copy"><h2 id="dialog-title">${esc(v.name)}</h2>${v.meaning?`<section><h3>工艺释义</h3><p>${esc(v.meaning)}</p></section>`:''}${v.operationAndPurpose?`<section><h3>传统操作与工艺作用</h3><p>${esc(v.operationAndPurpose)}</p></section>`:''}${v.example?`<section><h3>古方实例 · ${esc(recipeName(v.example.recipe))}</h3><blockquote>${v.example.quotes.map(esc).join('\n')}</blockquote></section>`:''}${v.currentOriginals.length?`<section><h3>本方相关原文</h3><blockquote>${v.currentOriginals.map(esc).join('\n')}</blockquote></section>`:''}${v.sources.length?`<section class="craft-sources"><h3>史料出处</h3>${v.sources.map(r=>r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.id===v.currentRecipeId?'本方':recipeName(r))} · ${esc(compactSource(r))} ↗</a>`:`<p>${esc(compactSource(r))}</p>`).join('')}</section>`:''}</div></article>`;
  }
  function showCraft(id,trigger) {
    const c=craftById.get(id),r=byId.get(decodeURIComponent(location.hash).split('/')[1]);
    if(!c || !r?.craftIds.includes(id))return;
    const sample=window.XiangshiCraftCards?.resolve({recipe:r,stepId:trigger?.closest('[data-step]')?.dataset.step,legacyCraftId:id});
    if(sample){openDialog(sample.html,sample.kind);return;}
    // Unapproved or special operations keep their original record without a generic card.
  }
  function chooseMaterial(id) {
    if(!nodeById.has(id))return;
    state.material=id;state.reversePage=1;state.materialQuery='';save();
    const hash='#material/'+id;
    if(location.hash===hash)render();else location.hash=hash;
    announce(`已切换至${nodeById.get(id).name}，关联${nodeById.get(id).recipeIds.length}方`);
  }
  // The host can call this API, or cancel the event to perform actual integration.
  // Standalone mode never claims that it has opened a sealed material page.
  window.XiangshiModule={
    version:D.meta.version,
    openRecipe(id){if(byId.get(id)?.published)location.hash='#recipe/'+id;},
    findByMaterial(id){const n=D.nodes.find(n=>n.id===id) || D.nodes.find(n=>n.materialId===id);if(n)chooseMaterial(n.id);},
    openHome(){location.hash='#home';},
    getRecipe(id){return structuredClone(byId.get(id) || null);}
  };
  main.addEventListener('submit',e=>{
    if(e.target.id==='recipe-search'){
      e.preventDefault();const f=new FormData(e.target);state.recipeChoice=main.querySelector('.recipe-select')?.dataset.choice || '';state.q=state.recipeChoice?byId.get(state.recipeChoice).name:String(f.get('q')).trim();state.book=String(f.get('book'));state.page=1;save();render();announce(`寻得${main.querySelector('.result-line strong').textContent}方`);
    } else if(e.target.id==='material-search'){
      e.preventDefault();const f=new FormData(e.target);const q=String(f.get('materialQuery')).trim();
      const choice=main.querySelector('.material-select')?.dataset.choice;
      const match=q?candidateMaterials().filter(n=>materialMatches(n,q)):[];
      state.materialQuery=q;
      if(!choice && q && !match.length){openDialog(`<h2 id="dialog-title">未寻得此味</h2><p>当前已建立关联的材料中，尚无“${esc(q)}”。可换用原文名称检索。</p>`);return;}
      const id=choice || (q ? (match.find(n=>n.name===q) || match.find(n=>(n.aliases || []).includes(q)) || match[0]).id : state.material);
      state.materialQuery='';
      state.material=id;state.reversePage=1;save();
      const hash='#material/'+id;
      if(location.hash===hash)render();else location.hash=hash;
    }
  });
  main.addEventListener('change',e=>{
    if(e.target.matches('[name="book"]')){state.book=e.target.value;state.q=state.recipeChoice?byId.get(state.recipeChoice).name:main.querySelector('[name="q"]').value.trim();if(state.recipeChoice && state.book && byId.get(state.recipeChoice)?.book!==state.book){state.recipeChoice='';state.q='';}state.page=1;render();}
    if(e.target.id==='samples-only'){state.samplesOnly=e.target.checked;state.reversePage=1;render();}
  });
  main.addEventListener('click',e=>{
    const topicButton=e.target.closest('[data-usage-topic]');if(topicButton){
      const id=topicButton.dataset.usageTopic;
      if(window.XiangshiUsage.isPublished(id))location.hash='#usage/'+id;
      else announce(window.XiangshiUsage.topicName(id)+'专题将在后续开放。');return;
    }
    const usageSources=e.target.closest('[data-usage-sources]');if(usageSources){const html=window.XiangshiUsage.sourceDialog(usageSources.dataset.usageSources);if(html)openDialog(html,'usage-source-dialog');return;}
    const usageRecipe=e.target.closest('[data-usage-recipe]');if(usageRecipe){const id=usageRecipe.dataset.usageRecipe;if(byId.get(id)?.published){state.returnHash='#usage/'+usageRecipe.dataset.usageFrom;save();location.hash='#recipe/'+id;}return;}

    if(e.target.closest('[data-statistics-toggle]')){if(statisticsPinned)closeNetworkStatistics();else{showNetworkStatistics();statisticsPinned=true;}return;}
    if(e.target.closest('[data-statistics-close]')){closeNetworkStatistics(true);return;}

    const materialOption=e.target.closest('[data-material-option]');if(materialOption){chooseMaterialOption(materialOption.dataset.materialOption);return;}
    if(e.target.closest('.material-toggle')){const list=main.querySelector('#material-options');if(list.hidden)openMaterialOptions();else closeMaterialOptions();return;}
    const option=e.target.closest('[data-recipe-option]');if(option){chooseRecipe(option.dataset.recipeOption);return;}
    if(e.target.closest('.recipe-toggle')){const list=main.querySelector('#recipe-options');if(list.hidden)openRecipeOptions();else closeRecipeOptions();return;}
    const recipe=e.target.closest('[data-recipe]');
    if(recipe){
      const r=byId.get(recipe.dataset.recipe);
      if(!r.published){openDialog(`<p class="dialog-label">关联索引</p><h2 id="dialog-title">${esc(recipeName(r))}</h2><p>${esc(r.book)} · ${esc(r.chapter)}</p><p>此方属于完整关联数据，本轮详情尚未接入。已开放的十二方样板可在“以方寻香”中试读。</p><p class="muted">原录第 ${r.number} 方 · 保留独立记录</p>`);return;}
      state.returnHash=location.hash;state.scroll=window.scrollY;save();location.hash='#recipe/'+r.id;return;
    }
    const page=e.target.closest('[data-page]');
    if(page && !page.disabled){if(page.dataset.kind==='recipes')state.page=Number(page.dataset.page);else state.reversePage=Number(page.dataset.page);save();render();main.querySelector('.result-line,.reverse-result-head')?.scrollIntoView({block:'start'});return;}
    if(e.target.closest('[data-reset]')){state.q='';state.recipeChoice='';state.book='';state.page=1;render();return;}
    if(e.target.closest('[data-material-reset]')){state.materialQuery='';state.material='MAT_INC_001';state.reversePage=1;location.hash='#material/MAT_INC_001';render();return;}
    if(e.target.closest('[data-return]')){location.hash=state.returnHash || '#recipes';return;}
    const instanceButton=e.target.closest('[data-craft-instance]');
    if(instanceButton){
      const r=byId.get(decodeURIComponent(location.hash).split('/')[1]),id=instanceButton.dataset.craftInstance;
      const i=window.XIANGSHI_CRAFT_SAMPLES.instances.find(i=>i.id===id);
      if(r && i && validInstances(r,i.stepId).some(x=>x.id===id)){
        const view=window.XiangshiCraftCards.previewInstance(id);if(view)openDialog(view.html,view.kind);
      }return;
    }
    const craft=e.target.closest('[data-craft]');if(craft){showCraft(craft.dataset.craft,craft);return;}
    const node=e.target.closest('[data-node]');if(node){chooseMaterial(node.dataset.node);return;}
    const quick=e.target.closest('[data-choose]');if(quick){chooseMaterial(quick.dataset.choose);return;}
    const center=e.target.closest('[data-network-center]');if(center){updateNetworkSummary();return;}
    const material=e.target.closest('[data-material-link]');
    if(material){const id=material.dataset.materialLink;const event=new CustomEvent('xiangshi:open-material',{detail:{materialId:id,fromRecipeId:location.hash.split('/')[1]},cancelable:true});window.dispatchEvent(event);if(!event.defaultPrevented)window.open('material-entry.html?material='+encodeURIComponent(id),'_blank','noopener');}
  });
  main.addEventListener('mouseover',e=>{const g=e.target.closest('[data-node]');if(g)updateNetworkSummary(g.dataset.node);});
  main.addEventListener('focusin',e=>{const g=e.target.closest('[data-node]');if(g)updateNetworkSummary(g.dataset.node);});
  main.addEventListener('keydown',e=>{const g=e.target.closest('[data-node],[data-network-center]');if(g && (e.key==='Enter' || e.key===' ')){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
  main.addEventListener('focusin',e=>{if(e.target.id==='recipe-query')openRecipeOptions();});
  main.addEventListener('input',e=>{if(e.target.id==='recipe-query'){state.recipeChoice='';main.querySelector('.recipe-select').dataset.choice='';openRecipeOptions(e.target.value.trim());}});
  main.addEventListener('pointerdown',e=>{if(e.target.closest('[data-recipe-option]'))e.preventDefault();});
  main.addEventListener('keydown',e=>{
    if(e.target.id!=='recipe-query')return;
    const list=main.querySelector('#recipe-options');
    if(e.key==='Escape'){e.preventDefault();closeRecipeOptions();return;}
    if(e.key==='ArrowDown' || e.key==='ArrowUp'){
      e.preventDefault();if(list.hidden)openRecipeOptions();const options=[...list.querySelectorAll('[data-recipe-option]')];
      activeOption=(activeOption+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
      options.forEach((el,i)=>el.classList.toggle('is-active',i===activeOption));e.target.setAttribute('aria-activedescendant',options[activeOption].id);options[activeOption].scrollIntoView({block:'nearest'});
    }else if(e.key==='Enter' && !list.hidden && activeOption>=0){e.preventDefault();chooseRecipe(list.querySelectorAll('[data-recipe-option]')[activeOption].dataset.recipeOption);}
  });
  main.addEventListener('focusin',e=>{if(e.target.id==='material-query')openMaterialOptions();});
  main.addEventListener('input',e=>{if(e.target.id==='material-query'){main.querySelector('.material-select').dataset.choice='';openMaterialOptions(e.target.value.trim());}});
  main.addEventListener('pointerdown',e=>{if(e.target.closest('[data-material-option]'))e.preventDefault();});
  main.addEventListener('keydown',e=>{
    if(e.target.id!=='material-query')return;
    const list=main.querySelector('#material-options');
    if(e.key==='Escape'){e.preventDefault();closeMaterialOptions();return;}
    if(e.key==='ArrowDown' || e.key==='ArrowUp'){
      e.preventDefault();if(list.hidden)openMaterialOptions();const options=[...list.querySelectorAll('[data-material-option]')];
      if(!options.length)return;
      activeMaterialOption=(activeMaterialOption+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
      options.forEach((el,i)=>el.classList.toggle('is-active',i===activeMaterialOption));e.target.setAttribute('aria-activedescendant',options[activeMaterialOption].id);options[activeMaterialOption].scrollIntoView({block:'nearest'});
    }else if(e.key==='Enter' && !list.hidden && activeMaterialOption>=0){e.preventDefault();chooseMaterialOption(list.querySelectorAll('[data-material-option]')[activeMaterialOption].dataset.materialOption);}
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.recipe-select'))closeRecipeOptions();if(!e.target.closest('.material-select'))closeMaterialOptions();});
  document.querySelector('[data-close]').addEventListener('click',closeDialog);
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)closeDialog();}});
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog();});
  document.querySelector('.home-link').addEventListener('click',e=>{if(route==='home' || !route){e.preventDefault();const event=new CustomEvent('xiangshi:exit',{cancelable:true});window.dispatchEvent(event);if(!event.defaultPrevented)openDialog('<h2 id="dialog-title">返回</h2><p>当前为独立香事模块，返回主场景的入口待最终整合后启用。</p>');}});
  document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView();});
  matchMedia('(max-width:760px)').addEventListener('change',()=>{if(route==='material')render();});
  window.addEventListener('hashchange',()=>{
    if(document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches){
      document.startViewTransition(()=>render());
    }else render();
  });
  main.addEventListener('pointerover',e=>{
    if(e.target.closest('[data-statistics-toggle],#network-statistics'))showNetworkStatistics();
  });
  main.addEventListener('pointerout',e=>{
    if(e.target.closest('[data-statistics-toggle],#network-statistics') && !e.relatedTarget?.closest?.('[data-statistics-toggle],#network-statistics')){
      if(!statisticsPinned)statisticsLeaveTimer=setTimeout(()=>closeNetworkStatistics(),160);
    }
  });
  main.addEventListener('focusin',e=>{if(!suppressStatisticsFocus && e.target.closest('[data-statistics-toggle],#network-statistics'))showNetworkStatistics();});
  main.addEventListener('focusout',e=>{
    if(e.target.closest('[data-statistics-toggle],#network-statistics') && !e.relatedTarget?.closest?.('[data-statistics-toggle],#network-statistics') && !statisticsPinned)closeNetworkStatistics();
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-statistics-toggle],#network-statistics'))closeNetworkStatistics();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && main.querySelector('#network-statistics')?.matches(':popover-open')){e.preventDefault();closeNetworkStatistics(true);}});
  window.addEventListener('resize',()=>{if(main.querySelector('#network-statistics')?.matches(':popover-open'))positionNetworkStatistics();});
  render();
})();
