// ==================== Boot ====================
ensureDefs();
renderPlayerRows();
refreshResumeRow();
try {
  Settings.load();
  new ResizeObserver(fitBoard).observe(document.getElementById('boardWrap'), {box:'border-box'});
  document.fonts.ready.then(fitBoard);
  document.fonts.addEventListener("loadingdone", fitBoard);
  renderThemeGrid();
} catch(e){console.error(e)}
