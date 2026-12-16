/* Round 3 engine port. No network, runtime AI or review-state mutation.
   V2.3: protected historical baseline retained in 版本备份/engine-v22.js.
   present() contains only the V1 display changes, kept outside matching. */
(function(G){
'use strict';
const REALMS={'bamboo-study':'竹窗书斋','rain-window':'幽窗听雨','pine-gathering':'松间清集','moon-fragrance':'月下寻芳'};
const VESSELS={F01:'青瓷三足炉',F02:'铜双耳三足炉',F03:'博山炉',F04:'青白瓷狻猊香炉'};
const unique=a=>[...new Set(a)], subset=(a,b)=>a.every(x=>b.includes(x)), intersect=(a,b)=>a.some(x=>b.includes(x));
const lex=(a,b)=>a<b?-1:a>b?1:0;
const hashes=new Map();
async function hash(s){if(hashes.has(s))return hashes.get(s);const p=crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(x=>Array.from(new Uint8Array(x),b=>b.toString(16).padStart(2,'0')).join(''));hashes.set(s,p);return p;}
async function index(s,n){return Number(BigInt('0x'+await hash(s))%BigInt(n));}
function pyJSON(x){if(Array.isArray(x))return '['+x.map(pyJSON).join(', ')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+': '+pyJSON(x[k])).join(', ')+'}';return JSON.stringify(x);}
async function snapshotKey(s){return hash(pyJSON(s));}
function reviewOK(r,mode='candidate_preview'){
 if(!r)return false;const status=r.review_status??r.human_review_status;
 if(['删除','待进一步核验'].includes(status))return false;
 if(mode==='candidate_preview')return ['待审核','通过','修改后通过'].includes(status);
 if(mode!=='production')throw Error('Unknown mode');
 const date=r.reviewed_at||'',parsed=new Date(date+'T00:00:00Z');const validDate=/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number(date.slice(0,4))>=1&&!Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===date;
 return ['通过','修改后通过'].includes(status)&&!!r.reviewer&&validDate&&(status!=='修改后通过'||!!r.revised_text);
}
function front(r,key='front_text'){return r.review_status==='修改后通过'?r.revised_text:(r[key]||'');}
function evidenceOK(d,mid,mode='candidate_preview'){const r=d.source_mappings[mid];return !!(r&&r.active_candidate&&r.verification_result==='原文支持'&&r.witnesses?.length&&r.witnesses.every(w=>w.text&&w.url)&&(mode==='candidate_preview'||reviewOK(r,mode)));}
function validate(s,b){const rows=s.ingredients||[];
 if(s.phase!=='成境'||!REALMS[s.sceneId]||!VESSELS[s.vesselId])throw Error('请先完成模拟成境，并选择有效香境与香炉。');
 if(rows.length<2||rows.length>6||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('请选择2至6味不重复的香材。');
 if(rows.some(x=>!b.materials[x.id]||!Number.isInteger(x.parts)||x.parts<1||x.parts>99))throw Error('相对份数须为1至99的整数。');
 if(!s.batchId||s.units!=='relative-parts')throw Error('合香记录不完整。');return rows.map(x=>x.id);
}
function namePool(d,ids,realm,mode){return d.complete_names.filter(x=>x.default_enabled&&reviewOK(x,mode)&&x.realm_ids.includes(realm)&&subset(x.material_ids,ids)).map(x=>({text:front(x,'text'),name_id:x.id,morpheme_ids:[],rule_id:'R3_FULL_NAME_POOL',material_ids:x.material_ids,origin:x.origin,reason:x.reason,priority_group:x.priority_group})).sort((a,b)=>Number(!a.material_ids.length)-Number(!b.material_ids.length)||lex(a.text,b.text));}
async function makeName(d,ids,realm,mode,regen=0,saved=null,key=null,ingredients=[]){
 if(saved&&saved.snapshot_key===key&&!regen&&(mode!=='production'||saved.user_authored===true))return {text:saved.name,origin:'用户自题',user_authored:!!saved.user_authored,material_ids:[],rule_id:'USER_NAME'};
 const pool=namePool(d,ids,realm,mode);if(!pool.length)return {text:'',origin:'待用户题名',needs_manual:true,material_ids:[],rule_id:'NO_APPROVED_NAME'};
 const parts=Object.fromEntries(ingredients.map(x=>[x.id,x.parts])),score=x=>x.material_ids.length?x.material_ids.reduce((s,id)=>s+(parts[id]||0),0)/x.material_ids.length:0;
 const seed=realm+'|'+ingredients.slice().sort((a,b)=>lex(a.id,b.id)).map(x=>x.id+':'+x.parts).join(',')+'|names-v23-parts';
 const ranked=await Promise.all(pool.map(async x=>({x,score:score(x),h:await hash(seed+'|'+x.name_id)})));
 ranked.sort((a,b)=>b.score-a.score||Number(b.x.priority_group==='优先')-Number(a.x.priority_group==='优先')||lex(a.h,b.h));
 // Shares guide only the title choice; no claim about fragrance strength or cultural weight.
 const top=ranked.filter(x=>x.score===ranked[0].score),chosen=top[await index(seed,top.length)].x;
 if(!regen)return {...chosen,selection_basis:'实际相对份数仅用于合法香名排序'};
 const rest=ranked.filter(x=>x.x.name_id!==chosen.name_id);return {...(rest.length?rest[(regen-1)%rest.length].x:chosen),selection_basis:'同一合法词库确定性轮换'};
}
function strictComponents(r){return r.components.filter(c=>c.networkIncluded&&c.role==='香材'&&c.relation==='常规列入'&&c.materialId&&c.networkNodeId==='MAT_'+c.materialId&&!String(c.referenceStatus||'').startsWith('相关'));}
function recipeMatches(d,b,ids,mode){const singles=Object.fromEntries(d.single_recipe_reviews.filter(r=>reviewOK(r,mode)).map(r=>[r.recipe_id,r]));const out=[];
 for(const r of b.recipes){const v=d.recipe_verification[r.id];if(!v?.eligible||!reviewOK(v,mode)||!evidenceOK(d,v.mapping_id,mode)||!['原文支持','部分支持'].includes(v.empirical_result))continue;
 const allowed=d.component_verification.filter(c=>c.recipe_id===r.id&&c.included&&reviewOK(c,mode)).map(c=>c.component_id);
 const hits=strictComponents(r).filter(c=>allowed.includes(c.id)&&ids.includes(c.materialId)),mids=unique(hits.map(c=>c.materialId)),n=mids.length,single=singles[r.id];
 if(!n||(n===1&&(!single||single.material_id!==mids[0])))continue;
 const unknown=r.components.filter(c=>c.networkIncluded&&!c.materialId).length,names=unique(hits.map(c=>c.originalName));
 const msg=n>1?d.policy.front_templates.recipe_common.replace('{names}',names.join('、')).replace('{count}',n):front(single);
 out.push({recipe_id:r.id,name:v.display_name||r.displayName,common_material_ids:mids,component_ids:hits.map(c=>c.id),historical_names:names,common_count:n,source_id:r.sourceId,url:v.witness.url,book:r.book,piece:v.display_piece||r.chapter,detail_route:'index.html#recipe/'+r.id,front_text:msg,reading_note:d.recipe_reading_notes[r.id],same_name_key:v.canonical_recipe_id,unknown_count:unknown,single_review_id:n===1?single.id:null,verification_id:v.verification_id,mapping_id:v.mapping_id,front_claim_mapping:{text:msg,recipe_verification_id:v.verification_id,component_verification_ids:d.component_verification.filter(c=>c.recipe_id===r.id&&hits.some(h=>h.id===c.component_id)).map(c=>c.verification_id)}});
 }
 out.sort((a,b)=>b.common_count-a.common_count||a.unknown_count-b.unknown_count||lex(a.recipe_id,b.recipe_id));const seen=new Set();return out;
}
async function selectQuote(d,ids,realm,links,mode,seed,vessel){const policyAvailable=reviewOK(d.policy,mode);const scenes=d.realm_links.filter(x=>policyAvailable&&x.realm_id===realm&&x.default_enabled&&reviewOK(x,mode)).map(x=>x.entry_id),active=links.map(x=>x.id),pool=[];
 for(const q of d.quotes){if(!q.default_enabled||!reviewOK(q,mode)||!evidenceOK(d,q.round3_mapping_id,mode)||!subset(q.quote_mentions_material_ids,ids))continue;
 const direct=intersect(q.direct_material_ids,ids)&&intersect(q.direct_relation_ids,active),inScene=scenes.includes(q.entry_id)&&q.realm_ids.includes(realm);
 if(q.entry_id==='GJ_014'&&vessel!=='F03')continue;if(!direct&&!inScene)continue;if(direct&&!q.realm_ids.includes(realm))continue;
 pool.push({tier:direct&&inScene?1:direct?2:3,q});}
 if(!pool.length)return null;const best=Math.min(...pool.map(x=>x.tier)),same=pool.filter(x=>x.tier===best||realm==='moon-fragrance').sort((a,b)=>lex(a.q.id,b.q.id)),selected=same[await index(seed+'|quote-v3',same.length)],q=selected.q;
 const rels=links.filter(x=>q.direct_relation_ids.includes(x.id)&&intersect(x.material_ids,ids)),matched=unique(rels.flatMap(x=>x.material_ids.filter(m=>ids.includes(m))));
 return {id:q.id,entry_id:q.entry_id,text:q.display_quote,raw_text:q.raw_quote,citation:q.frontend_source_label,author:q.author_display||q.author,work:q.work,piece:q.piece,source_id:q.source_id,evidence_id:q.evidence_id,fragment_id:q.fragment_id,url:q.witnesses[0].url,tier:selected.tier,relation_level:rels.length?'香材直接关联':'香境策展关联',matched_material_ids:matched,relation_types:unique(rels.map(x=>x.relation_type)),relation_ids:rels.map(x=>x.id),verification_id:q.round3_mapping_id,context_backend:q.limits};
}
async function coreGenerate(s,d,b,{mode='candidate_preview',saved=null,regen=0,graceful=false}={}){
 const ids=validate(s,b),realm=s.sceneId,key=await snapshotKey(s),seed=realm+'|'+ids.slice().sort().join(','),profiles=Object.fromEntries(d.materials.map(x=>[x.material_id,x]));
 const policyAvailable=reviewOK(d.policy,mode),missing=ids.filter(id=>!reviewOK(profiles[id],mode));if(!graceful&&(!policyAvailable||missing.length))return {publishable:false,blocked:'尚缺人工审核，不生成正式香笺',missing_material_ids:missing,mode};
 const missingSources=ids.flatMap(id=>(profiles[id]?.round3_mapping_ids||[]).filter(mid=>!evidenceOK(d,mid,mode)));
 if(missingSources.length&&!graceful)return {publishable:false,blocked:'所选香材的最终文案证据暂不可用',missing_mapping_ids:missingSources,mode};
 const direct=d.direct_links.filter(x=>policyAvailable&&x.runtime_eligible&&!x.needs_resolution&&x.active&&x.polarity==='正向'&&x.certain_entity&&intersect(ids,x.material_ids)&&reviewOK(x,mode)&&evidenceOK(d,x.round3_mapping_id,mode));
 const materials=[],kw=[],order={'文学意象':0,'历史用途':1,'工艺':2,'花事时令':3,'历史记述':4,'历史流通':5,'历史工艺品评':6};
 for(const id of ids){const p=profiles[id];if(!p)continue;const available=policyAvailable&&reviewOK(p,mode)&&p.round3_mapping_ids.every(mid=>evidenceOK(d,mid,mode));
 if(available)materials.push({material_id:id,name:p.name,text:front(p),record_id:p.id,mapping_ids:p.round3_mapping_ids});
 for(const x of p.keywords)if(available&&x.enabled!==false&&x.type in order)kw.push({term:x.term,type:x.type,material_id:id,record_id:p.id,evidence_ids:x.evidence_ids});}
 kw.sort((a,b)=>order[a.type]-order[b.type]||lex(a.material_id,b.material_id)||lex(a.term,b.term));const seenKW=new Set(),keywords=kw.filter(x=>{if(seenKW.has(x.term))return false;seenKW.add(x.term);return true;}).slice(0,d.policy.first_keywords_max);
 const name=await makeName(d,ids,realm,mode,regen,saved,key,s.ingredients),linePool=d.original_lines.filter(x=>policyAvailable&&x.default_enabled&&x.realm_id===realm&&subset(x.material_ids,ids)&&reviewOK(x,mode));
 const line=linePool.length?linePool[await index(seed+'|'+s.vesselId+'|line-v2',linePool.length)]:{id:null,text:'',authorship:''};
 const quote=policyAvailable?await selectQuote(d,ids,realm,direct,mode,seed,s.vesselId):null;if(!quote&&!graceful)return {publishable:false,blocked:'缺少适用的已审核题引',mode};
 const repeated=new Set(['GJ_036','GJ_039','GJ_040','GJ_041','GJ_009','GJ_022']),merged=new Map();
 for(const x of direct){if(repeated.has(x.entry_id)||(x.entry_id==='GJ_004'&&!['bamboo-study','rain-window'].includes(realm))||(x.entry_id==='GJ_021'&&['pine-gathering','moon-fragrance'].includes(realm)))continue;
 const row={entry_id:x.entry_id,level:'香材直接关联',material_ids:x.material_ids.filter(id=>ids.includes(id)),relation_type:x.relation_type,record_id:x.id,text:front(x),evidence_ids:[...x.evidence_ids],source_ids:[...x.source_ids],record_ids:[x.id]};
 if(!merged.has(row.entry_id))merged.set(row.entry_id,row);else{const old=merged.get(row.entry_id);for(const k of ['material_ids','evidence_ids','source_ids'])old[k]=unique(old[k].concat(row[k]));old.record_ids.push(x.id);}}
 const scenes=d.realm_links.filter(x=>policyAvailable&&x.realm_id===realm&&x.default_enabled&&reviewOK(x,mode)&&evidenceOK(d,x.round3_mapping_id,mode));
 const preferred={'bamboo-study':['GJ_006','GJ_007','GJ_004','GJ_026'],'rain-window':['GJ_004','GJ_014'],'pine-gathering':['GJ_013','GJ_043','GJ_014','GJ_007'],'moon-fragrance':['GJ_023','GJ_032','GJ_018','GJ_014']}[realm];
 const rank=id=>preferred.includes(id)?preferred.indexOf(id):99;const candidates=[...merged.values()].sort((a,b)=>Number(a.entry_id!==quote?.entry_id)-Number(b.entry_id!==quote?.entry_id)||rank(a.entry_id)-rank(b.entry_id)||lex(a.entry_id,b.entry_id));
 const literature=candidates.slice(0,1),seen=new Set(literature.map(x=>x.entry_id));
 for(const x of scenes.slice().sort((a,b)=>Number(a.entry_id!==quote?.entry_id)-Number(b.entry_id!==quote?.entry_id)||lex(a.id,b.id))){if(seen.has(x.entry_id))continue;literature.push({entry_id:x.entry_id,level:x.relation_level,material_ids:[],relation_type:'策展对读',record_id:x.id,text:front(x),evidence_ids:[x.evidence_id],source_ids:[x.source_id]});seen.add(x.entry_id);if(literature.length>=d.policy.max_literature)break;}
 const recipes=policyAvailable?recipeMatches(d,b,ids,mode):[],discussed=new Set(ids.flatMap(mid=>(profiles[mid]?.sentence_evidence||[]).map(z=>d.material_evidence[z.evidence_id].source_id)));
 for(const r of recipes){r.piece=d.recipe_verification[r.recipe_id].display_piece||r.piece;if(discussed.has(r.source_id))r.reading_note='';}
 const card={publishable:mode==='production',mode,snapshot_key:key,batch_id:s.batchId,name,realm:REALMS[realm],realm_id:realm,vessel:VESSELS[s.vesselId],vessel_id:s.vesselId,ingredients:s.ingredients.map(x=>({id:x.id,name:b.materials[x.id].name,parts:x.parts})),units:'relative-parts',keywords,original_line:{id:line.id,text:front(line,'text'),authorship:line.authorship},quote,materials,literature,recipes,omitted_sections:recipes.length?[]:['古方寻踪'],review_notice_backend:mode==='candidate_preview'?'候选试读不等于人工审核通过':'仅调用审核通过记录'};
 card.trace={direct_matches:direct.map(x=>({record_id:x.id,entry_id:x.entry_id,material_ids:x.material_ids.filter(id=>ids.includes(id)),evidence_ids:x.evidence_ids})),realm_match_ids:scenes.map(x=>x.id)};
 const titles={'GJ_006':'焚香读写','GJ_004':'诗中焚香','GJ_013':'寿赠清供','GJ_007':'麝香入墨','GJ_023':'秋桂花香','GJ_043':'香篆计时','GJ_032':'琴事用香建议','GJ_018':'蒸花焚香','GJ_037':'器料记述','GJ_038':'佩香记述','GJ_042':'古名浴用'};
 for(const l of literature){const record=[...d.direct_links,...d.realm_links].find(x=>x.id===l.record_id);l.mapping_ids=[record.round3_mapping_id];l.relation_label=l.material_ids.length?l.material_ids.map(m=>b.materials[m].name).join('、')+' · '+(titles[l.entry_id]||l.relation_type):REALMS[realm]+' · '+(l.level==='文学意象关联'?'景物意趣':'用香场景');}
 const used=unique([...materials.flatMap(m=>m.mapping_ids),...(quote?[quote.verification_id]:[]),...literature.flatMap(l=>l.mapping_ids),...recipes.map(r=>r.mapping_id)]),sources=[],seenSource=new Set();
 for(const mid of used){const row=d.source_mappings[mid];for(const w of row.witnesses.filter(w=>w.usage==='最终句组实际来源')){const k=w.url+'|'+(w.piece||row.piece);if(seenSource.has(k))continue;seenSource.add(k);sources.push({book:w.book||row.book,piece:w.piece||row.piece,url:w.url,locator:w.location,mapping_id:mid});}}
 card.trace.used_mapping_ids=used;card.sources=sources;
 card.presentation={page1:{title:name.text,original_line:line.text,realm:card.realm,vessel:card.vessel,ingredients:card.ingredients,quote:quote?.text||'',citation:quote?.citation||'',footer:'香迹 · 2026年12月14日'},page2:{title:'香境寻踪',materials,literature,recipes,sources}};
 if(graceful)card.unavailable_material_ids=ids.filter(id=>!materials.some(m=>m.material_id===id));return card;
}
const SCAN='https://upload.wikimedia.org/wikipedia/commons/b/bb/NLC892-411999015744-35221_%E9%A6%99%E4%B9%98_%E7%AC%AC9%E5%86%8A.pdf#page=4';
const TEXT_EDITS={
 XJM_071:'《百刻篆图》原注松毬为“枯松花”，秋末拣自坠者，曝干去心研末，与野苏配用。“松毬”在此依古注理解，现代植物对应仍须另辨。',
 XJR_024:'黄庭坚以组诗答贾天锡赠香。水沉、螺甲与博山孤烟在同一首中相连，林花飞片的景象另见组诗别首。',
 XJD_0027:'杨万里《焚香》末联写呼儿取蒸木犀。诗中的素馨、末利是比香之辞，未记为配料。',
 XJD_0038:'倪瓒题咏自叙木犀盛开，写落蕊入枕，反问何须再添炉香。所咏是满斋的木犀花香，诗中未写焚烧木犀。'
};
function present(core,b,date){const c=structuredClone(core);if(c.presentation)c.presentation.page1.footer='香迹 · '+date;return c;}
G.XJEngine={REALMS,VESSELS,hash,snapshotKey,reviewOK,evidenceOK,validate,namePool,makeName,strictComponents,recipeMatches,selectQuote,coreGenerate,present,SCAN,TEXT_EDITS};
})(globalThis);
