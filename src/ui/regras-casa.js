  // Regras da Casa da Cozinha (salvas no localStorage e no Backup v2)
  var REGRAS_CASA_KEY = 'cozinheiro-regras-casa-v1';

  var rcBadgeTop = document.getElementById('regras-casa-badge');
  var rcStatusEl = document.getElementById('coz-rc-status');
  var rcArtesaoIn = document.getElementById('coz-rc-artesao');
  var rcEcoIn = document.getElementById('coz-rc-economia');
  var rcFrascoIn = document.getElementById('coz-rc-frasco');
  var rcBarrilPoIn = document.getElementById('coz-rc-barril-po');
  var rcBarrilLitIn = document.getElementById('coz-rc-barril-lit');
  var rcAtivasModoSel = document.getElementById('coz-rc-ativas-modo');
  var rcAtivasCustomIn = document.getElementById('coz-rc-ativas-custom');
  var rcResetBtn = document.getElementById('coz-rc-reset-btn');

  function loadRegrasCasa() {
    try {
      var raw = localStorage.getItem(REGRAS_CASA_KEY);
      return raw ? sanitizarRegrasCasa(JSON.parse(raw)) : regrasCasaPadrao();
    } catch (e) { return regrasCasaPadrao(); }
  }
  function saveRegrasCasa() {
    safeStorageSet(REGRAS_CASA_KEY, JSON.stringify(regrasCasa));
  }

  function renderRegrasCasa() {
    regrasCasa = sanitizarRegrasCasa(regrasCasa);
    if (rcArtesaoIn && document.activeElement !== rcArtesaoIn) rcArtesaoIn.value = String(regrasCasa.artesaoDescPct);
    if (rcEcoIn && document.activeElement !== rcEcoIn) rcEcoIn.value = String(regrasCasa.multEconomia);
    if (rcFrascoIn && document.activeElement !== rcFrascoIn) rcFrascoIn.value = String(regrasCasa.barrilVolumeFrascoL);
    if (rcBarrilPoIn && document.activeElement !== rcBarrilPoIn) rcBarrilPoIn.value = String(regrasCasa.barrilLimitePoDia);
    if (rcBarrilLitIn && document.activeElement !== rcBarrilLitIn) rcBarrilLitIn.value = String(regrasCasa.barrilLimiteLitrosBarato);
    if (rcAtivasModoSel) rcAtivasModoSel.value = regrasCasa.limiteAtivasModo;
    if (rcAtivasCustomIn) {
      rcAtivasCustomIn.hidden = regrasCasa.limiteAtivasModo !== 'custom';
      if (document.activeElement !== rcAtivasCustomIn) rcAtivasCustomIn.value = String(regrasCasa.limiteAtivasCustom);
    }

    var alts = regrasCasaAlteradas(regrasCasa);
    if (rcStatusEl) rcStatusEl.textContent = alts.length ? (alts.length + ' alterada(s)') : 'Padrão do Guia';
    if (rcBadgeTop) {
      rcBadgeTop.hidden = !alts.length;
      if (alts.length) {
        rcBadgeTop.textContent = 'Regras da Casa (' + alts.length + ')';
        rcBadgeTop.title = 'Regras da Casa ativas: ' + alts.join(' · ');
      }
    }
  }

  function syncRegrasCasaFromInputs() {
    regrasCasa = sanitizarRegrasCasa({
      artesaoDescPct: rcArtesaoIn ? rcArtesaoIn.value : 20,
      multEconomia: rcEcoIn ? rcEcoIn.value : 1,
      barrilVolumeFrascoL: rcFrascoIn ? rcFrascoIn.value : 0,
      barrilLimitePoDia: rcBarrilPoIn ? rcBarrilPoIn.value : 50,
      barrilLimiteLitrosBarato: rcBarrilLitIn ? rcBarrilLitIn.value : 3,
      limiteAtivasModo: rcAtivasModoSel ? rcAtivasModoSel.value : 'bp',
      limiteAtivasCustom: rcAtivasCustomIn ? rcAtivasCustomIn.value : 2
    });
    saveRegrasCasa();
    renderRegrasCasa();
    if (typeof update === 'function') update();
    if (typeof renderCardapio === 'function') renderCardapio();
  }

  [rcArtesaoIn, rcEcoIn, rcFrascoIn, rcBarrilPoIn, rcBarrilLitIn, rcAtivasModoSel, rcAtivasCustomIn].forEach(function (el) {
    if (el) el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', syncRegrasCasaFromInputs);
  });

  if (rcBadgeTop) {
    rcBadgeTop.addEventListener('click', function () {
      if (typeof abrirPersonagens === 'function') abrirPersonagens('mesas', 'coz-regras-casa-details');
      else if (typeof abrirFicha === 'function') abrirFicha('coz-regras-casa-details');
    });
  }
  if (rcResetBtn) {
    rcResetBtn.addEventListener('click', function () {
      var prev = JSON.parse(JSON.stringify(regrasCasa));
      regrasCasa = regrasCasaPadrao();
      saveRegrasCasa();
      renderRegrasCasa();
      if (typeof update === 'function') update();
      if (typeof renderCardapio === 'function') renderCardapio();
      showToast('Regras da Casa restauradas para o padrão do Guia.', 'Desfazer', function () {
        regrasCasa = prev;
        saveRegrasCasa();
        renderRegrasCasa();
        if (typeof update === 'function') update();
        if (typeof renderCardapio === 'function') renderCardapio();
      });
    });
  }
