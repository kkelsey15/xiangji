// V11.4.1: measured crease centers on the current 2172×724 blank paper.
// Deckled side margins are excluded; the physical fold widths are unequal.
// Illustration boxes, names and hit areas all use these same panel bounds.
const foldSlots = [
  {
    "left": 80.29465930018415,
    "width": 13.167587476979742,
    "center": 86.87845303867402
  },
  {
    "left": 64.87108655616943,
    "width": 15.423572744014733,
    "center": 72.5828729281768
  },
  {
    "left": 50.46040515653776,
    "width": 14.410681399631676,
    "center": 57.66574585635359
  },
  {
    "left": 35.0828729281768,
    "width": 15.377532228360957,
    "center": 42.77163904235727
  },
  {
    "left": 20.39594843462247,
    "width": 14.68692449355433,
    "center": 27.739410681399633
  },
  {
    "left": 6.675874769797422,
    "width": 13.720073664825048,
    "center": 13.535911602209943
  }
];

const categoryKey = new URLSearchParams(window.location.search).get('category') || 'wood';
const configuration = window.FOLIO_CATEGORIES[categoryKey] || window.FOLIO_CATEGORIES.wood;
const category = configuration.title;
const pages = Array.from({ length: Math.ceil(configuration.ingredients.length / 6) }, (_, i) => ({
  ingredients: configuration.ingredients.slice(i * 6, i * 6 + 6).map(item => [item.id, item.name]),
  items: configuration.ingredients.slice(i * 6, i * 6 + 6),
}));
const illustrations = document.querySelector('#illustration-layer');
document.querySelector('#category-title').textContent = category;
document.title = `${category} · 藏香阁`;
const areas = document.querySelector('#ingredient-areas');
const art = document.querySelector('#folio-art');
const folio = document.querySelector('#folio');
const status = document.querySelector('#selection-status');
const previous = document.querySelector('#previous-page');
const next = document.querySelector('#next-page');
const indicator = document.querySelector('#page-indicator');
const close = document.querySelector('#folio-close');
const debug = new URLSearchParams(window.location.search).has('debug');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const availableNotes = new Set(); // 香笺源码仅备份，本轮不接入。
let pageIndex = 0;
let turning = false;
let turnTimer = null;

if (debug) {
  document.documentElement.classList.add('debug-hotspots');
  const guides = document.createElement('div');
  guides.className = 'fold-debug-layer';
  guides.setAttribute('aria-hidden', 'true');
  foldSlots.forEach((slot, i) => {
    const guide = document.createElement('div');
    guide.className = 'fold-guide';
    guide.style.left = `${slot.left}%`;
    guide.style.width = `${slot.width}%`;
    guide.dataset.label = `右${i+1} · ${slot.center.toFixed(2)}%`;
    guides.append(guide);
  });
  folio.append(guides);
}

const imageCache=new Map();let turnGeneration=0;
function ensureImage(url,low=false){if(imageCache.has(url))return imageCache.get(url);const task=new Promise((resolve,reject)=>{const im=new Image;im.fetchPriority=low?'low':'high';im.decoding='async';im.src=url;(parent.xjDecode?parent.xjDecode(im):im.decode()).then(resolve,reject);});imageCache.set(url,task);task.catch(()=>imageCache.delete(url));return task;}
function ensurePage(index){return Promise.all((pages[index]?.items||[]).filter(x=>x.image).map(x=>ensureImage(x.image)));}
function warmAdjacent(){const items=pages[pageIndex+1]?.items||[];let i=0;const nextImage=()=>{if(turning||parent.xiangjiModuleActive===false||i>=items.length||document.hidden)return;const item=items[i++];if(item.image)ensureImage(item.image,true).catch(()=>{}).finally(()=>setTimeout(nextImage,180));else nextImage();};(window.requestIdleCallback||setTimeout)(nextImage);}

const chinese = value => value < 11 ? ['零','一','二','三','四','五','六','七','八','九','十'][value] : String(value);

function renderPage() {
  const page = pages[pageIndex];
  folio.dataset.page = String(pageIndex + 1);
  illustrations.replaceChildren();
  page.items.forEach((item, slotIndex) => {
    if (!item.image) return; // Future illustrations stay blank; no old or false art.
    const slot = foldSlots[slotIndex];
    const cell = document.createElement('div'); cell.className = 'illustration-slot';
    cell.style.left = `${slot.left}%`; cell.style.width = `${slot.width}%`;
    const image = document.createElement('img'); image.className = 'ingredient-art';
    image.src = item.image; image.alt = ''; image.draggable = false;
    image.style.setProperty('--art-scale', item.scale ?? 1);
    image.style.setProperty('--offset-x', `${item.offsetX ?? 0}%`);
    image.style.setProperty('--offset-y', `${item.offsetY ?? 0}%`);
    cell.append(image); illustrations.append(cell);
  });
  art.alt = `${category}第${pageIndex + 1}页，从右至左为${page.ingredients.map(([, name]) => name).join('、')}。`;
  areas.replaceChildren();
  areas.setAttribute('aria-label', `${category}第${pageIndex + 1}页香材`);

  page.ingredients.forEach(([id, name], slotIndex) => {
    const slot = foldSlots[slotIndex];
    const nameX = slot.center;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ingredient-hotspot';
    button.dataset.ingredientId = id;
    button.style.left = `${slot.left}%`;
    button.style.width = `${slot.width}%`;
    button.style.setProperty('--name-x', `${((nameX - slot.left) / slot.width) * 100}%`);
    button.setAttribute('aria-label', availableNotes.has(id) ? `展阅${name}香笺` : `${name}香笺将在后续阶段开放`);

    const label = document.createElement('span');
    label.className = 'ingredient-name';
    label.textContent = name;
    const debugId = document.createElement('span');
    debugId.className = 'debug-id';
    debugId.setAttribute('aria-hidden', 'true');
    debugId.textContent = id;
    button.append(label, debugId);

    button.addEventListener('click', () => {
      if (turning) return;
      const detail = { id, name, category, page: pageIndex + 1, slot: slotIndex + 1 };
      window.dispatchEvent(new CustomEvent('cangxiangge:ingredient-select', { detail }));
      status.textContent = `${name}已选择，香笺将在后续阶段开放。`;
      if (availableNotes.has(id)) button.classList.add('is-selected');
    });
    areas.append(button);
  });

  previous.disabled = pageIndex === 0;
  next.disabled = pageIndex === pages.length - 1;
  indicator.textContent = `${chinese(pageIndex + 1)} / ${chinese(pages.length)}`;
  status.textContent = `${category}，第${pageIndex + 1}页，共${pages.length}页。`;
}

function finishTurn(targetIndex) {
  pageIndex = targetIndex;
  renderPage();warmAdjacent();
  requestAnimationFrame(() => {
    folio.classList.remove('is-turning');
    turnTimer = window.setTimeout(() => {
      turning = false;
      turnTimer = null;
    }, reduceMotion.matches ? 0 : 180);
  });
}

async function turnPage(direction) {
  const targetIndex = pageIndex + direction;
  if (turning || targetIndex < 0 || targetIndex >= pages.length) return;
  turning = true;const generation=++turnGeneration;try{await ensurePage(targetIndex)}catch{turning=false;return}if(generation!==turnGeneration)return;
  if (reduceMotion.matches) {
    finishTurn(targetIndex);
  } else {
    folio.classList.add('is-turning');
    turnTimer = window.setTimeout(() => finishTurn(targetIndex), 180);
  }
}

function closeFolio() {
  turnGeneration++;
  if (turnTimer !== null) window.clearTimeout(turnTimer);
  turning = false;
  folio.classList.remove('is-turning');
  if (window.parent !== window) {
    window.parent.postMessage({ type: 'cangxiangge:close-folio' }, '*');
  } else if (window.location.protocol === 'file:') {
    window.location.href = '../../../../index.html#cangxiangge';
  } else {
    window.location.href = '../../../../index.html#cangxiangge';
  }
}

previous.addEventListener('click', () => turnPage(-1));
next.addEventListener('click', () => turnPage(1));
close.addEventListener('click', closeFolio);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeFolio();
  }
});

const initialDisplay=document.querySelector('.display');initialDisplay.style.visibility='hidden';close.style.visibility='visible';parent.postMessage({type:'xiangji:folio-ready'},location.origin);
ensurePage(0).then(()=>{renderPage();initialDisplay.style.visibility='';requestAnimationFrame(()=>requestAnimationFrame(()=>parent.postMessage({type:'xiangji:folio-ready'},location.origin)));warmAdjacent();}).catch(()=>{renderPage();initialDisplay.style.visibility='';requestAnimationFrame(()=>requestAnimationFrame(()=>parent.postMessage({type:'xiangji:folio-ready'},location.origin)));});
