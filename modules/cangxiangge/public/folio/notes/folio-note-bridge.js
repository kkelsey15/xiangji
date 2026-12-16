// Use the existing cangxiangge:ingredient-select event; folio/main.js stays intact.
(() => {
  const enabled = new Set(Object.keys(window.CANGXIANGGE_NOTES));
  const refreshLabels = () => {
    document.querySelectorAll(".ingredient-hotspot").forEach(button => {
      if (!enabled.has(button.dataset.ingredientId)) return;
      button.setAttribute("aria-label", `展阅${button.querySelector(".ingredient-name").textContent}香笺`);
    });
  };
  refreshLabels();
  new MutationObserver(refreshLabels).observe(document.querySelector("#ingredient-areas"), { childList:true });
  window.addEventListener("cangxiangge:ingredient-select", event => {
    if (enabled.has(event.detail?.id)) document.querySelector("#selection-status").textContent = `${event.detail.name}香笺已展开。`;
  });
})();
