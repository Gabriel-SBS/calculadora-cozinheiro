  var OFICINA_KEY = 'cozinheiro-oficina';
  var OFICINA_META = {
    cozinha: {
      title: 'Cozinha do Cozinheiro',
      sub: 'Refeições Mágicas, Petiscos, Mutações e Temperos Metamágicos do Guia de Xyleff Sualky (p. 28–42).',
      forjaLabel: 'Modo fogão'
    },
    despensa: {
      title: 'Temperos e Despensa',
      sub: 'Os 11 Temperos Metamágicos, Despensa de Criaturas abatidas e a tabela dos 8 Ramos (p. 31–33 e 148).',
      forjaLabel: 'Modo temperos'
    },
    especialidades: {
      title: 'Especialidades dos Arquétipos',
      sub: 'Barril Arcano de Destilação, Mini Chef, Menu do Caos, Açougueiro e Hell\'s Kitchen (p. 35–39).',
      forjaLabel: 'Modo barril'
    }
  };

  var heroTitleEl = document.getElementById('hero-title');
  var heroSubEl = document.getElementById('hero-sub');
  var forjaLabelEl = document.getElementById('forja-label');
  var oficinaBtns = Array.prototype.slice.call(document.querySelectorAll('#oficina-segmented .seg-btn'));
  var oficinaPanels = Array.prototype.slice.call(document.querySelectorAll('[data-oficina-panel]'));

  function setOficina(ofi, silent) {
    if (ofi !== 'cozinha' && ofi !== 'despensa' && ofi !== 'especialidades') ofi = 'cozinha';
    state.oficina = ofi;
    document.documentElement.setAttribute('data-oficina', ofi);
    try { localStorage.setItem(OFICINA_KEY, ofi); } catch (e) {}

    var meta = OFICINA_META[ofi];
    if (heroTitleEl) heroTitleEl.textContent = meta.title;
    if (heroSubEl) heroSubEl.textContent = meta.sub;
    if (forjaLabelEl) forjaLabelEl.textContent = meta.forjaLabel;

    oficinaBtns.forEach(function (b) {
      var on = b.dataset.oficina === ofi;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    oficinaPanels.forEach(function (p) {
      p.hidden = p.getAttribute('data-oficina-panel') !== ofi;
    });

    window.dispatchEvent(new CustomEvent('oficina-change', { detail: { oficina: ofi } }));
    if (typeof syncSideActions === 'function') syncSideActions();
    if (!silent) { saveState(); update(); }
  }

  oficinaBtns.forEach(function (b) {
    b.addEventListener('click', function () { setOficina(b.dataset.oficina); });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-info-toggle]'), function (btn) {
    var target = document.getElementById(btn.getAttribute('data-info-toggle'));
    if (!target) return;
    btn.addEventListener('click', function () {
      var open = target.hidden;
      target.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
