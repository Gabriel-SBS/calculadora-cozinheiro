  function hydrateForm() {
    nivelInput.value = clampNivel(state.nivel);
    conInput.value = Math.floor(num(state.modCon, 2));
    arqSelect.value = state.arquetipo || '';
    iniciadoSwitch.setAttribute('aria-checked', state.iniciado ? 'true' : 'false');
    criaturaNomeInput.value = state.criaturaNome || '';
    criaturaTamSelect.value = state.criaturaTamanho || 'medio';
    artesaoSwitch.setAttribute('aria-checked', state.artesao !== false ? 'true' : 'false');

    caminho7Btns.forEach(function (x) {
      var on = x.dataset.caminho === (state.caminho7 || 'buffet');
      x.classList.toggle('active', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    origemBtns.forEach(function (x) {
      var on = x.dataset.origem === (state.origemRamos || 'comprar-ramos');
      x.classList.toggle('active', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });

    despQtdInput.value = state.tempQtd || 1;
    despArtesaoSwitch.setAttribute('aria-checked', state.tempArtesao !== false ? 'true' : 'false');
    despOrigemBtns.forEach(function (x) {
      var on = x.dataset.origem === (state.tempOrigem || 'comprar-ramos');
      x.classList.toggle('active', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    despTempCombo._sync();
    hydrateBarril();
    if (state.arquetipo && especViews[state.arquetipo]) setEspecView(state.arquetipo);

    setOficina(state.oficina || 'cozinha', true);
    update();
  }

  state = loadState();
  cardapio = loadCardapio();
  despensa = loadDespensa();
  hydrateForm();
  renderCardapio();
  renderDespensaLista();
  checkSharedCardapio();

  if (loadedFromShare) {
    showToast('Prato carregado do link compartilhado.');
  } else if (foreignShareRejected) {
    showToast('Este link pertence a outra calculadora e não foi carregado.');
  }
  if (loadedFromShare || foreignShareRejected) {
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch (e) {}
  }

  // Barra de custo no celular
  var costBar = document.getElementById('cost-bar');
  var resultCard = document.getElementById('result-card');
  function setCostBar(show) {
    costBar.classList.toggle('show', show);
    costBar.tabIndex = show ? 0 : -1;
    costBar.setAttribute('aria-hidden', show ? 'false' : 'true');
  }
  setCostBar(false);
  if ('IntersectionObserver' in window && resultCard) {
    new IntersectionObserver(function (entries) {
      setCostBar(!entries[0].isIntersecting);
    }, { threshold: 0.15 }).observe(resultCard);
  }
  costBar.addEventListener('click', function () {
    if (resultCard) resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Exemplos clicáveis dentro de "Como pesquisar?"
  var SEARCH_INFO_TARGET = {
    'coz-mut-search-info': '#coz-mut-combo-wrap .mat-search',
    'coz-desp-temp-search-info': '#coz-desp-temp-wrap .mat-search'
  };
  Object.keys(SEARCH_INFO_TARGET).forEach(function (infoId) {
    var box = document.getElementById(infoId);
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('code'), function (codeEl) {
      codeEl.classList.add('search-ex');
      codeEl.setAttribute('role', 'button');
      codeEl.setAttribute('tabindex', '0');
      codeEl.title = 'Clique para buscar "' + codeEl.textContent + '"';
      function runExample() {
        var target = document.querySelector(SEARCH_INFO_TARGET[infoId]);
        if (!target) return;
        target.value = codeEl.textContent;
        target.focus();
        target.dispatchEvent(new Event('input', { bubbles: true }));
      }
      codeEl.addEventListener('click', runExample);
      codeEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); runExample(); }
      });
    });
  });

  // Atalho '/' foca a busca principal da aba ativa
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var sel = state.oficina === 'despensa' ? '#coz-desp-temp-wrap input' : '#coz-mut-combo-wrap input';
    var target = document.querySelector(sel);
    if (!target) return;
    ev.preventDefault();
    target.focus();
  });
