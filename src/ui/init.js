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
  hydrateForm();
  renderCardapio();
  renderDespensaLista();
  renderEstoqueRamos();
  renderReceitas();
  renderGrupo();
  renderHomebrewLista();
  checkSharedCardapio();

  // Exportar / Importar backup completo (.json)
  var backupExportBtn = document.getElementById('backup-export-btn');
  var backupImportBtn = document.getElementById('backup-import-btn');
  var backupFileInput = document.getElementById('backup-file-input');

  if (backupExportBtn) {
    backupExportBtn.addEventListener('click', function () {
      var payload = {
        app: APP_ID,
        v: APP_LINK_V,
        exportadoEm: new Date().toISOString(),
        state: state,
        cardapio: cardapio,
        despensa: despensa,
        estoqueRamos: estoqueRamos,
        receitas: receitas,
        grupo: grupo,
        homebrewCriaturas: homebrewCriaturas
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'cozinheiro-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Backup JSON exportado com sucesso.');
    });
  }

  if (backupImportBtn && backupFileInput) {
    backupImportBtn.addEventListener('click', function () { backupFileInput.click(); });
    backupFileInput.addEventListener('change', function () {
      var file = backupFileInput.files && backupFileInput.files[0];
      backupFileInput.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result || ''));
          if (!data || data.app !== APP_ID) {
            showToast('Arquivo inválido ou não pertence à Cozinha do Cozinheiro.');
            return;
          }
          if (data.state && typeof data.state === 'object') {
            state = typeof mergeEstado === 'function' ? mergeEstado(data.state) : Object.assign(estadoPadrao(), data.state);
            saveState();
          }
          if (Array.isArray(data.cardapio)) { cardapio = data.cardapio; saveCardapio(); }
          if (Array.isArray(data.despensa)) { despensa = data.despensa; saveDespensa(); }
          if (data.estoqueRamos && typeof data.estoqueRamos === 'object') {
            estoqueRamos = Object.assign(estoqueRamosVazio(), data.estoqueRamos);
            saveEstoqueRamos();
          }
          if (Array.isArray(data.receitas)) { receitas = data.receitas; saveReceitas(); }
          if (Array.isArray(data.grupo)) { grupo = data.grupo; saveGrupo(); }
          if (Array.isArray(data.homebrewCriaturas)) { homebrewCriaturas = data.homebrewCriaturas; saveHomebrewCriaturas(); }
          hydrateForm();
          renderCardapio();
          renderDespensaLista();
          renderEstoqueRamos();
          renderReceitas();
          renderGrupo();
          renderHomebrewLista();
          showToast('Backup importado com sucesso!');
        } catch (e) {
          showToast('Não foi possível ler o arquivo JSON de backup.');
        }
      };
      reader.readAsText(file);
    });
  }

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
    var ofi = state.oficina || 'cozinha';
    if (ofi === 'especialidades') return;
    var sel = ofi === 'despensa' ? '#coz-desp-temp-wrap input' : '#coz-mut-combo-wrap input';
    var target = document.querySelector(sel);
    if (!target || target.offsetParent === null) return;
    ev.preventDefault();
    target.focus();
  });
