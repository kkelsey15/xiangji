/* Source reading only. Topic pages, artwork and animation state are not replaced. */
(() => {
 'use strict';
 const D=window.XIANGSHI_USAGE_DATA,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function render(id){
  const t=D.topics.find(t=>t.id===id);if(!t||!t.sourceIds.length)return null;
  const notes=[...new Set(t.sourceDisclosure.notes)];
  return `<div class="usage-source-reading"><h2 id="dialog-title">${esc(t.name)} · 史料详情</h2>${t.sourceIds.map(id=>{const s=D.sources.find(s=>s.id===id);return `<section><h3>${esc(s.title)} · ${esc(s.locator)}</h3>${s.author?`<p class="usage-source-author">${esc(s.author)}</p>`:''}<blockquote>${esc(s.displaySimplified)}</blockquote><a class="usage-text-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">原典阅读 ↗</a></section>`;}).join('')}<details class="usage-source-disclosure"><summary>${esc(t.sourceDisclosure.label)}</summary><div>${notes.map(n=>`<p class="usage-source-note">${esc(n)}</p>`).join('')}</div></details></div>`;
 }
 // The existing app opens the dialog in its main click handler before this bubbles.
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-usage-sources]')){const d=document.querySelector('dialog.usage-source-dialog[open]');if(d)d.querySelector('#dialog-content').scrollTop=0;}});
 window.XiangshiUsageSources={render};
})();
