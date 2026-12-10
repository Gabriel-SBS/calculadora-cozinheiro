  function hydrateForm() {
    nivelInput.value = clampNivel(state.nivel);
    conInput.value = Math.floor(num(state.modCon, 2));
    arqSelect.value = state.arquetipo || '';
    iniciadoSwitch.setAttribute('aria-checked', state.iniciado ? 'true' : 'false');
    if (typeof progSwitch !== 'undefined' && progSwitch) {
      progSwitch.setAttribute('aria-checked', state.modoProgressao !== false ? 'true' : 'false');
    }
    criaturaNomeInput.value = state.criaturaNome || '';
    criaturaTamSelect.value = state.criaturaTamanho || 'medio';
    artesaoSwitch.setAttribute('aria-checked', state.artesao !== false ? 'true' : 'false');
    if (magiaModInput) magiaModInput.value = Math.floor(num(state.magiaMod, 0));
    if (buffetInput) buffetInput.value = state.buffetInfusao || '';
    magiaAtribBtns.forEach(function (x) {
      var on = x.dataset.atrib === (state.magiaAtrib === 'sab' ? 'sab' : 'int');
      x.classList.toggle('active', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });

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
  estoqueRamos = loadEstoqueRamos();
  receitas = loadReceitas();
  grupo = loadGrupo();
  homebrewCriaturas = loadHomebrewCriaturas();
  carteira = loadCarteira();
  caderno = loadCaderno();
  regrasCasa = loadRegrasCasa();
  if (typeof loadEditorOverrides === 'function') loadEditorOverrides();
  frascos = loadFrascos();
  hydrateForm();
  renderCardapio();
  renderDespensaLista();
  renderEstoqueRamos();
  renderReceitas();
  renderGrupo();
  renderHomebrewLista();
  renderCarteira();
  renderCaderno();
  renderRegrasCasa();
  if (typeof renderEditorUI === 'function') renderEditorUI();
  renderFrascos();
  if (typeof loadCampanha === 'function') loadCampanha();
  checkSharedCardapio();
  if (typeof checkSharedPersonagem === 'function') checkSharedPersonagem();
  if (typeof emitirEventoBancada === 'function' && typeof coletarResumoEmbed === 'function') {
    emitirEventoBancada('bancada:pronto', coletarResumoEmbed());
  }

  window._onStorageError = function () {
    showToast('Não foi possível salvar no navegador (armazenamento cheio ou bloqueado). Faça um backup .json.');
  };

  if (loadedFromShare) {
    if (contaAnteriorShare) {
      showToast('Prato carregado do link compartilhado.', 'Voltar à minha conta', function () {
        state = contaAnteriorShare;
        contaAnteriorShare = null;
        saveState();
        hydrateForm();
      }, 10000);
    } else {
      showToast('Prato carregado do link compartilhado.');
    }
  } else if (foreignShareRejected) {
    showToast('Este link pertence a outra calculadora e não foi carregado.');
  } else if (brokenShareLink) {
    showToast('Link compartilhado inválido ou cortado.');
  }
  if (loadedFromShare || foreignShareRejected || brokenShareLink) {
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

  if (typeof vestirSelect === 'function') {
    ['coz-arquetipo', 'coz-criatura-tam', 'coz-desp-tam', 'coz-desp-tipo', 'coz-condensado-select', 'coz-cart-saque-n'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) vestirSelect(el);
    });
  }

  // Atalho '/' foca a busca principal da aba ativa
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var ofi = state.oficina || 'cozinha';
    if (ofi === 'especialidades') return;
    var sel = ofi === 'despensa' ? '#coz-desp-temp-wrap input' : '#coz-mut-combo-wrap input';
    var target = document.querySelector(sel);
    if (!target || target.offsetParent === null) return;
    ev.preventDefault();
    target.focus();
  });
