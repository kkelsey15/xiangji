(() => {
const notes = new Map(Object.entries(window.CANGXIANGGE_NOTES));
let noteData = notes.get("INC_001").data;
let curation = notes.get("INC_001").curation;
const noteLayer = document.querySelector("#note-layer");
const noteClose = document.querySelector("#note-close");
const noteVeil = document.querySelector("#note-veil");
const noteReading = document.querySelector("#note-reading");
const noteArt = document.querySelector("#note-art");
const noteSheet = document.querySelector(".note-sheet");
const notePrimary = document.querySelector("#note-primary");
const readerView = document.querySelector("#reader-view");
const readerBack = document.querySelector("#reader-back");
const display = document.querySelector(".display");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let noteOpen = false;
let transitionSerial = 0;
let previousFocus = null;

function safeSourceUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function makeText(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = content;
  return element;
}

function getGroups() {
  const grouped = new Map();
  for (const source of noteData.sourceRecords) {
    if (!grouped.has(source.title)) grouped.set(source.title, []);
    grouped.get(source.title).push(source);
  }
  return curation.sourceOrder.map((title) => ({ title, records: grouped.get(title) || [] }));
}

function renderIntro(byId) {
  const intro = curation.introduction;
  const hasBasis = intro.basisSourceIds.every((id) => byId.has(id));
  document.querySelector("#intro-text").textContent = hasBasis
    ? intro.text
    : "资料来源尚不完整，香材小识暂不展示。";
}

function renderExcerpts(byId) {
  const container = document.querySelector("#excerpt-list");
  container.replaceChildren();
  for (const selection of curation.selectedExcerpts) {
    const record = byId.get(selection.sourceId);
    if (!record?.original) {
      console.error(`精选史料 ${selection.sourceId} 缺少数据库原文`);
      continue;
    }
    const article = document.createElement("article");
    article.className = "excerpt";
    article.append(
      makeText("h4", "excerpt-heading", record.title),
      makeText("p", "excerpt-original", record.original),
      makeText("p", "excerpt-locator", `${record.chapter} · ${record.locator}`),
      makeText("p", "excerpt-interpretation", `今释：${selection.interpretation}`),
    );
    container.append(article);
  }
}

function renderSourceIndex() {
  const list = document.querySelector("#source-list");
  list.replaceChildren();
  for (const { title, records } of getGroups()) {
    if (!records.length) continue;
    const item = document.createElement("li");
    const internal = document.createElement("a");
    internal.href = `#read/${encodeURIComponent(noteData.ingredient.id)}/${encodeURIComponent(title)}`;
    internal.textContent = title;
    internal.setAttribute("aria-label", `站内阅读${title}的${noteData.ingredient.name}史料`);
    internal.addEventListener("click", (event) => {
      event.preventDefault();
      openReader(title);
    });
    const count = makeText("small", "", `${records.length}则`);
    item.append(internal, count, document.createElement("br"));
    const url = records.map((record) => safeSourceUrl(record.url)).find(Boolean);
    if (url) {
      const outbound = document.createElement("a");
      outbound.className = "source-outbound";
      outbound.href = url;
      outbound.target = "_blank";
      outbound.rel = "noopener noreferrer";
      outbound.textContent = "查看原始出处 ↗";
      item.append(outbound);
    }
    list.append(item);
  }
}

function renderReaderRecord(record) {
  const article = document.createElement("article");
  article.className = "reader-record";
  article.append(
    makeText("h4", "", record.locator || record.chapter || record.title),
    makeText("p", "reader-meta", record.chapter),
    makeText("p", "reader-original", record.original || "原文缺失"),
  );
  const url = safeSourceUrl(record.url);
  if (url) {
    const outbound = document.createElement("a");
    outbound.href = url;
    outbound.target = "_blank";
    outbound.rel = "noopener noreferrer";
    outbound.textContent = "查看原始出处 ↗";
    article.append(outbound);
  }
  return article;
}

function openReader(title) {
  const group = getGroups().find((item) => item.title === title);
  if (!group?.records.length) return;
  document.querySelector("#reader-title").textContent = title;
  const container = document.querySelector("#reader-records");
  container.replaceChildren(...group.records.map(renderReaderRecord));
  notePrimary.hidden = true;
  readerView.hidden = false;
  noteReading.scrollTop = 0;
  readerBack.focus({ preventScroll: true });
  window.dispatchEvent(new CustomEvent("cangxiangge:source-group-open", {
    detail: { ingredientId: noteData.ingredient.id, title, sourceIds: group.records.map((record) => record.sourceId) },
  }));
}

function returnToNote() {
  readerView.hidden = true;
  notePrimary.hidden = false;
  noteReading.scrollTop = 0;
  noteReading.focus({ preventScroll: true });
}

function renderNote() {
  document.querySelector("#note-title").textContent = noteData.ingredient.name;
  document.querySelector("#note-category").textContent = noteData.ingredient.category;
  noteSheet.setAttribute("aria-label", `${noteData.ingredient.name}香笺`);
  noteReading.setAttribute("aria-label", `${noteData.ingredient.name}香笺正文，可纵向滚动`);
  const entry = notes.get(noteData.ingredient.id);
  noteArt.src = entry.art;
  const illustration = document.querySelector("#note-illustration");
  illustration.src = entry.illustration.image;
  illustration.style.setProperty("--note-art-scale", entry.illustration.scale ?? 1);
  illustration.style.setProperty("--note-art-offset-x", `${entry.illustration.offsetX ?? 0}%`);
  illustration.style.setProperty("--note-art-offset-y", `${entry.illustration.offsetY ?? 0}%`);
  const byId = new Map(noteData.sourceRecords.map((record) => [record.sourceId, record]));
  renderIntro(byId);
  renderExcerpts(byId);
  renderSourceIndex();
}

function openNote(id) {
  if (noteOpen) return;
  const entry = notes.get(id);
  if (!entry?.data?.sourceRecords?.length || !entry.curation?.selectedExcerpts?.length) return;
  noteData = entry.data;
  curation = entry.curation;
  renderNote();
  transitionSerial += 1;
  noteOpen = true;
  previousFocus = document.activeElement;
  returnToNote();
  noteLayer.hidden = false;
  display.classList.add("is-receded");
  document.body.classList.add("note-open");
  noteLayer.getBoundingClientRect();
  noteLayer.classList.add("is-visible");
  noteClose.focus({ preventScroll: true });
}

function closeNote() {
  if (!noteOpen) return;
  noteOpen = false;
  const serial = ++transitionSerial;
  noteLayer.classList.remove("is-visible");
  display.classList.remove("is-receded");
  document.body.classList.remove("note-open");
  const finish = () => {
    if (serial !== transitionSerial) return;
    noteLayer.hidden = true;
    returnToNote();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  };
  if (reduceMotion.matches) finish();
  else window.setTimeout(finish, 420);
}

if ([...notes.entries()].every(([id, entry]) => entry.data?.ingredient?.id === id && entry.curation?.selectedExcerpts?.length)) {
  renderNote();
  window.CANGXIANGGE_READER_API = {
    get ingredientId() { return noteData.ingredient.id; },
    listGroups: () => getGroups().map(({ title, records }) => ({ title, sourceIds: records.map((record) => record.sourceId) })),
    getGroup: (title) => getGroups().find((item) => item.title === title) || null,
    getRelatedEvidence: () => noteData.relatedEvidence || [],
  };
  window.addEventListener("cangxiangge:ingredient-select", (event) => {
    if (notes.has(event.detail?.id)) openNote(event.detail.id);
  });
  noteClose.addEventListener("click", closeNote);
  noteVeil.addEventListener("click", closeNote);
  readerBack.addEventListener("click", returnToNote);
  document.addEventListener("keydown", (event) => {
    if (!noteOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (!readerView.hidden) returnToNote();
      else closeNote();
    } else if (event.key === "Tab") {
      const focusable = [...noteLayer.querySelectorAll("a[href], button:not([disabled]), [tabindex='0']")]
        .filter((element) => element.getClientRects().length);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }, true);
} else {
  console.error("香笺数据或精选配置缺失，未启用展笺交互。");
}
})();
