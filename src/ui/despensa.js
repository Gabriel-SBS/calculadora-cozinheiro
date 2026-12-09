  var DESPENSA_KEY = 'cozinheiro-despensa-v1';
  var RAMOS_ESTOQUE_KEY = 'cozinheiro-ramos-estoque-v1';
  var despensa = [];
  var estoqueRamos = estoqueRamosVazio();

  var despTempWrap = document.getElementById('coz-desp-temp-wrap');
  var despQtdInput = document.getElementById('coz-desp-qtd');
  var despQtdPresetBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-desp-qtd-presets .btn-chip'));
  var despNectarWrap = document.getElementById('coz-desp-nectar-wrap');
  var despNectarSelects = [
    document.getElementById('coz-desp-nectar-0'),
    document.getElementById('coz-desp-nectar-1'),
    document.getElementById('coz-desp-nectar-2')
  ];
  var despOrigemBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-desp-origem-seg .seg-btn'));
  var despArtesaoSwitch = document.getElementById('coz-desp-artesao-switch');
  var despTempCard = document.getElementById('coz-desp-temp-card');
  var despTempActions = document.getElementById('coz-desp-temp-actions');
  var despDescontarBtn = document.getElementById('coz-desp-descontar-btn');
  var despTempLockedEl = document.getElementById('coz-desp-temp-locked');
  var despCalcTempBox = document.getElementById('coz-sec-calc-temp-box');
  var ramosKitBtn = document.getElementById('coz-ramos-kit-btn');
  var estoqueRamosGrid = document.getElementById('coz-estoque-ramos-grid');

  var despCriaturaWrap = document.getElementById('coz-desp-criatura-wrap');
  var despTamSelect = document.getElementById('coz-desp-tam');
  var despTipoSelect = document.getElementById('coz-desp-tipo');
  var despNotasInput = document.getElementById('coz-desp-notas');
  var despCriaturaVal = '';
  var despCriaturaCombo = null;
  if (despCriaturaWrap) {
    despCriaturaCombo = createCombo({
      placeholder: 'Buscar monstro (ex.: dragão, aranha, quimera...)',
      labelId: 'coz-desp-criatura-label',
      value: '',
      search: function (q) {
        var nq = normalizeSearch(q);
        var todas = typeof todasCriaturasCatalogo === 'function' ? todasCriaturasCatalogo() : (typeof CRIATURAS_DB !== 'undefined' ? CRIATURAS_DB : []);
        if (!nq) return todas.slice(0, 40);
        return todas.filter(function (c) {
          var mutBlob = (c.mutacoes || []).map(function (x) { return (x.detalhe || '') + ' ' + (x.id || ''); }).join(' ');
          var blob = normalizeSearch((c.nome || '') + ' ' + (c.en || '') + ' ' + (c.tipo || '') + ' ' + (c.grupo || '') + ' ' + mutBlob);
          return blob.indexOf(nq) !== -1;
        }).slice(0, 50);
      },
      group: function (c) { return { key: c.tipo || 'Criaturas' }; },
      meta: function (c) { return (c.nd != null ? 'ND ' + c.nd : '') + (c.tamanho ? ' · ' + c.tamanho : ''); },
      emptyText: 'Criatura fora do catálogo — você pode clicar em Guardar mesmo assim.',
      selectOnFocus: true,
      openOnFocus: true,
      openEmpty: true,
      onInput: function (texto) { despCriaturaVal = texto || ''; },
      onClear: function () { despCriaturaVal = ''; },
      onPick: function (c) {
        despCriaturaVal = c.nome;
        if (despTamSelect && c.tamanho) despTamSelect.value = c.tamanho;
        if (despTipoSelect && c.tipo) despTipoSelect.value = c.tipo;
        if (despNotasInput && !despNotasInput.value.trim() && c.mutacoes && c.mutacoes.length) {
          despNotasInput.value = c.mutacoes.map(function (m) { return m.detalhe || m.id; }).slice(0, 2).join(', ');
        }
      }
    });
    despCriaturaWrap.appendChild(despCriaturaCombo);
  }
  var despAddBtn = document.getElementById('coz-desp-add-btn');
  var despKitBtn = document.getElementById('coz-desp-kit-btn');
  var despBuscaInput = document.getElementById('coz-desp-busca');
  var despFiltroTipo = document.getElementById('coz-desp-filtro-tipo');
  var despOcultarZero = document.getElementById('coz-desp-ocultar-zero');
  var despListEl = document.getElementById('coz-desp-list');
  var comprasBodyEl = document.getElementById('coz-compras-body');
  var comprasCopyBtn = document.getElementById('coz-compras-copy-btn');
  var cozRamosGrid = document.getElementById('coz-ramos-grid');

  // Preenche tipos e selects de ramos
  TIPOS_CRIATURA.forEach(function (tp) {
    var opt = document.createElement('option');
    opt.value = tp;
    opt.textContent = tp;
    despTipoSelect.appendChild(opt);
    if (despFiltroTipo) {
      var optF = document.createElement('option');
      optF.value = tp;
      optF.textContent = tp;
      despFiltroTipo.appendChild(optF);
    }
  });
  if (despBuscaInput) despBuscaInput.addEventListener('input', function () { renderDespensaLista(); });
  if (despFiltroTipo) despFiltroTipo.addEventListener('change', function () { renderDespensaLista(); });
  if (despOcultarZero) despOcultarZero.addEventListener('change', function () { renderDespensaLista(); });

  despNectarSelects.forEach(function (sel, idx) {
    RAMOS_DB.forEach(function (r) {
      var opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.nome + ' (' + fmtMoeda(r.preco) + ')';
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () {
      if (!Array.isArray(state.tempNectarRamos)) state.tempNectarRamos = ['amarelo', 'verde', 'laranja'];
      state.tempNectarRamos[idx] = sel.value;
      saveState();
      update();
    });
  });

  // Tabela dos 8 Ramos (p. 148)
  function renderCozRamosTable() {
    if (!cozRamosGrid) return;
    cozRamosGrid.innerHTML = '';
    RAMOS_DB.forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'ramo-row';
      var top = document.createElement('div');
      top.className = 'ramo-row-top';
      var nm = document.createElement('span');
      nm.className = 'ramo-row-name';
      var dot = document.createElement('span');
      dot.className = 'ramo-dot ramo-' + r.id;
      nm.appendChild(dot);
      nm.appendChild(document.createTextNode('Ramo ' + r.nome));
      var meta = document.createElement('span');
      meta.className = 'ramo-row-meta';
      meta.textContent = 'd20: ' + (r.min === r.max ? r.min : r.min + '–' + r.max) + ' · ' + fmtMoeda(r.preco) + ' (venda ' + fmtMoeda(r.preco / 2) + ')';
      var forrBtn = document.createElement('button');
      forrBtn.type = 'button';
      forrBtn.className = 'btn-ghost li-open-btn';
      forrBtn.textContent = '+1 forrageado';
      forrBtn.title = 'Forragear (1h · CD 14 Sobrevivência/Natureza · p. 148) e somar ao estoque';
      forrBtn.addEventListener('click', function () {
        var prev = Object.assign({}, estoqueRamos);
        estoqueRamos[r.id] = (estoqueRamos[r.id] || 0) + 1;
        saveEstoqueRamos();
        renderEstoqueRamos();
        if (typeof updateCozinha === 'function') updateCozinha();
        showToast('+1 Ramo ' + r.nome + ' forrageado e salvo no estoque.', 'Desfazer', function () {
          estoqueRamos = prev;
          saveEstoqueRamos();
          renderEstoqueRamos();
          if (typeof updateCozinha === 'function') updateCozinha();
        });
      });
      top.appendChild(nm);
      top.appendChild(meta);
      top.appendChild(forrBtn);
      var desc = document.createElement('p');
      desc.className = 'ramo-row-desc';
      desc.textContent = r.desc;
      row.appendChild(top);
      row.appendChild(desc);
      cozRamosGrid.appendChild(row);
    });
  }
  renderCozRamosTable();

  var despTempCombo = createCombo({
    placeholder: 'Buscar tempero (ex.: fermento, néctar, pimenta, persistente)',
    labelId: 'coz-desp-temp-label',
    search: function (q) {
      var nq = normalizeSearch(q);
      var baseT = typeof todosTemperos === 'function' ? todosTemperos() : TEMPEROS_DB;
      if (!nq) return baseT.slice();
      return baseT.filter(function (t) {
        return normalizeSearch(t.nome + ' ' + t.categoria + ' ' + t.efeitoRefeicao + ' ' + t.efeitoPetisco).indexOf(nq) !== -1;
      });
    },
    group: function (t) { return { key: t.categoria }; },
    meta: function (t) {
      if (t.ramosEscolha) return '15–350 PO';
      var c = calcTempero(t.id, { origem: 'comprar-ramos', artesao: false });
      return fmtMoeda(c ? c.cheioUnit : 0);
    },
    emptyText: 'Nenhum tempero encontrado.',
    openOnFocus: true,
    openEmpty: true,
    onPick: function (t) {
      state.tempId = t.id;
      saveState();
      update();
    },
    onClear: function () {
      state.tempId = '';
      saveState();
      update();
    },
    restore: function () {
      var t = temperoById(state.tempId);
      return t ? t.nome : '';
    }
  });
  despTempWrap.appendChild(despTempCombo);

  function loadDespensa() {
    try {
      var raw = localStorage.getItem(DESPENSA_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveDespensa() {
    safeStorageSet(DESPENSA_KEY, JSON.stringify(despensa));
  }

  function renderDespensaLista() {
    despListEl.innerHTML = '';
    if (!despensa.length) {
      var empty = document.createElement('p');
      empty.className = 'mao-obra-note';
      empty.textContent = 'Nenhuma criatura estocada ainda. Registre monstros abatidos acima para controlar porções.';
      despListEl.appendChild(empty);
      return;
    }
    var filtroTipo = despFiltroTipo ? despFiltroTipo.value : '';
    var filtroBusca = despBuscaInput ? normalizeSearch(despBuscaInput.value || '') : '';
    var ocultarZero = !!(despOcultarZero && despOcultarZero.checked);
    var visiveis = 0;
    despensa.forEach(function (it, idx) {
      if (filtroTipo && it.tipo !== filtroTipo) return;
      if (ocultarZero && it.porcoes != null && it.porcoes <= 0) return;
      if (filtroBusca && normalizeSearch((it.nome || '') + ' ' + (it.tipo || '') + ' ' + (it.notas || '')).indexOf(filtroBusca) === -1) return;
      visiveis++;
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';

      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      var nm = document.createElement('span');
      nm.textContent = it.nome;
      var tam = tamanhoById(it.tamanho);
      var tag = document.createElement('span');
      tag.className = 'coz-grau';
      tag.textContent = (tam ? tam.nome : it.tamanho) + ' · ' + it.tipo;
      title.appendChild(nm);
      title.appendChild(tag);

      var actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.alignItems = 'center';
      actions.style.gap = '6px';

      var usarBtn = document.createElement('button');
      usarBtn.type = 'button';
      usarBtn.className = 'btn-ghost li-open-btn';
      usarBtn.textContent = 'Usar na Cozinha';
      usarBtn.addEventListener('click', function () {
        state.criaturaNome = it.nome;
        state.criaturaTamanho = it.tamanho;
        state.despensaOrigemId = it.id || '';
        state.despensaOrigemNotas = it.notas || '';
        if (it.tipo) {
          var hab = habilidadesArquetipoAtivas(state);
          var isMulti = hab.tem('exotico', 6) || hab.tem('exotico', 10) || hab.tem('exotico', 14);
          if (isMulti) {
            if (state.criaturaTipos.indexOf(it.tipo) === -1) state.criaturaTipos = state.criaturaTipos.concat([it.tipo]);
          } else {
            state.criaturaTipos = [it.tipo];
          }
        }
        saveState();
        criaturaNomeInput.value = state.criaturaNome;
        criaturaTamSelect.value = state.criaturaTamanho;
        setOficina('cozinha');
        showToast('Criatura carregada na Cozinha: ' + it.nome);
      });

      var qtyCtrl = document.createElement('span');
      qtyCtrl.className = 'li-qty';
      if (it.porcoes == null) {
        var inf = document.createElement('span');
        inf.className = 'li-qty-val';
        inf.textContent = '∞';
        qtyCtrl.appendChild(inf);
      } else {
        var minus = document.createElement('button');
        minus.type = 'button';
        minus.className = 'li-qty-btn';
        minus.textContent = '−';
        minus.disabled = it.porcoes <= 0;
        minus.addEventListener('click', function () {
          if (despensa[idx].porcoes > 0) { despensa[idx].porcoes--; saveDespensa(); renderDespensaLista(); }
        });
        var qSpan = document.createElement('span');
        qSpan.className = 'li-qty-val';
        qSpan.textContent = String(it.porcoes);
        var plus = document.createElement('button');
        plus.type = 'button';
        plus.className = 'li-qty-btn';
        plus.textContent = '+';
        plus.addEventListener('click', function () {
          despensa[idx].porcoes++;
          saveDespensa();
          renderDespensaLista();
        });
        qtyCtrl.appendChild(minus);
        qtyCtrl.appendChild(qSpan);
        qtyCtrl.appendChild(plus);
      }

      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn-remove';
      rmBtn.style.height = '28px';
      rmBtn.style.width = '28px';
      rmBtn.innerHTML = ICON_X;
      rmBtn.setAttribute('aria-label', 'Remover criatura da despensa');
      rmBtn.addEventListener('click', function () {
        var removed = despensa.splice(idx, 1)[0];
        saveDespensa();
        renderDespensaLista();
        showToast('Removido da despensa: ' + removed.nome, 'Desfazer', function () {
          despensa.splice(idx, 0, removed);
          saveDespensa();
          renderDespensaLista();
        });
      });

      actions.appendChild(usarBtn);
      actions.appendChild(qtyCtrl);
      actions.appendChild(rmBtn);
      head.appendChild(title);
      head.appendChild(actions);
      card.appendChild(head);

      var notaIn = document.createElement('input');
      notaIn.type = 'text';
      notaIn.className = 'coz-mut-detalhe';
      notaIn.placeholder = 'Anotar características, resistências ou vulnerabilidades...';
      notaIn.value = it.notas || '';
      notaIn.setAttribute('aria-label', 'Notas de ' + it.nome);
      notaIn.addEventListener('input', function () {
        despensa[idx].notas = notaIn.value;
        saveDespensa();
        if (state && state.despensaOrigemId && state.despensaOrigemId === despensa[idx].id) {
          state.despensaOrigemNotas = notaIn.value;
          saveState();
        }
      });
      card.appendChild(notaIn);
      despListEl.appendChild(card);
    });
    if (!visiveis) {
      var none = document.createElement('p');
      none.className = 'mao-obra-note';
      none.textContent = 'Nenhuma criatura encontrada com os filtros atuais.';
      despListEl.appendChild(none);
    }
  }

  function syncDespPresets() {
    var q = String(state.tempQtd || 1);
    despQtdPresetBtns.forEach(function (b) {
      var on = b.dataset.qtd === q;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function updateDespensa() {
    syncDespPresets();
    renderListaComprasRamos();
    var isProg = state.modoProgressao !== false;
    var progAtual = progressoNivel(state.nivel, state.iniciado);
    var tempBloqueado = isProg && progAtual.maxTemperos === 0;
    if (despTempLockedEl) despTempLockedEl.hidden = !tempBloqueado;
    if (despCalcTempBox) despCalcTempBox.hidden = tempBloqueado;
    var resActions = document.querySelector('.result-actions');
    if (resActions) resActions.hidden = tempBloqueado;
    if (tempBloqueado) {
      resultLabel.textContent = 'Temperos Metamágicos';
      resultEl.textContent = 'Nv. 2+';
      cbLabel.textContent = 'Temperos';
      cbValue.textContent = 'Nv. 2+';
      kpiTimeLabelEl.textContent = 'Modo';
      resultTimeEl.textContent = 'Progressão';
      resultTimeSubEl.textContent = '· libera no 2º nível';
      cbTime.textContent = 'Libera no 2º nível';
      resultPropsEl.innerHTML = '';
      resultPropsEl.hidden = true;
      breakdownEl.innerHTML = '';
      breakdownEl.appendChild(bRow('Temperos Metamágicos', 'Disponível no 2º nível (p. 32)'));
      return;
    }
    var c = calcTempero(state.tempId, {
      qtd: state.tempQtd || 1,
      origem: state.tempOrigem || 'comprar-ramos',
      artesao: state.tempArtesao !== false,
      nectarRamos: state.tempNectarRamos
    });
    despNectarWrap.hidden = !c || !c.tempero.ramosEscolha;
    if (c && c.tempero.ramosEscolha) {
      despNectarSelects.forEach(function (sel, i) {
        sel.value = (state.tempNectarRamos && state.tempNectarRamos[i]) || 'amarelo';
      });
    }

    despTempCard.innerHTML = '';
    if (despTempActions) despTempActions.hidden = !c;
    if (!c) {
      resultLabel.textContent = 'Custo dos temperos';
      resultEl.textContent = '0 PO';
      cbLabel.textContent = 'Custo dos temperos';
      cbValue.textContent = '0 PO';
      kpiTimeLabelEl.textContent = 'Preparo';
      resultTimeEl.textContent = '1 ação';
      resultTimeSubEl.textContent = '· Kit de Herbalismo';
      cbTime.textContent = 'Escolha um tempero';
      resultPropsEl.innerHTML = '';
      resultPropsEl.hidden = true;
      breakdownEl.innerHTML = '';
      breakdownEl.appendChild(bRow('Selecione um dos 11 temperos acima', '—'));
      return;
    }

    var card = document.createElement('div');
    card.className = 'coz-sel-card';
    var head = document.createElement('div');
    head.className = 'coz-sel-head';
    var title = document.createElement('div');
    title.className = 'coz-sel-title';
    title.textContent = c.tempero.nome + (c.qtd > 1 ? ' (' + c.qtd + ' doses)' : '');
    head.appendChild(title);
    card.appendChild(head);

    var lbl = document.createElement('p');
    lbl.className = 'v-pills-label';
    lbl.textContent = 'Ramos necessários' + (c.qtd > 1 ? ' (' + c.qtd + ' doses)' : '');
    card.appendChild(lbl);

    var pills = document.createElement('div');
    pills.className = 'recipe-ing';
    c.ramos.forEach(function (rm) { pills.appendChild(makeRamoPill(rm.id, rm.qtd * c.qtd)); });
    card.appendChild(pills);

    var ef1 = document.createElement('p');
    ef1.className = 'coz-sel-desc';
    ef1.innerHTML = '<strong>Refeição:</strong> ';
    ef1.appendChild(document.createTextNode(c.tempero.efeitoRefeicao));
    var ef2 = document.createElement('p');
    ef2.className = 'coz-sel-desc';
    ef2.innerHTML = '<strong>Petisco:</strong> ';
    ef2.appendChild(document.createTextNode(c.tempero.efeitoPetisco));
    card.appendChild(ef1);
    card.appendChild(ef2);
    despTempCard.appendChild(card);

    // Painel lateral
    resultLabel.textContent = c.origem === 'comprar-ramos' ? 'Custo dos ramos' : (c.origem === 'forragear' ? 'Forrageados' : 'Em estoque');
    resultEl.innerHTML = c.final > 0 ? htmlMoeda(c.final) : '0 PO';
    cbLabel.textContent = resultLabel.textContent;
    cbValue.textContent = fmtMoeda(c.final);
    kpiTimeLabelEl.textContent = 'Preparo';
    resultTimeEl.textContent = c.qtd === 1 ? '1 ação' : c.qtd + ' ações';
    resultTimeSubEl.textContent = '· Kit de Herbalismo';
    cbTime.textContent = c.tempero.nome + ' × ' + c.qtd;

    resultPropsEl.innerHTML = '';
    resultPropsEl.hidden = false;
    resultPropsEl.appendChild(propChip('Escopo', c.tempero.categoria));
    resultPropsEl.appendChild(propChip('Por dose (cheio)', fmtMoeda(c.cheioUnit)));
    if (!c.nectarValido) {
      resultPropsEl.appendChild(propChip('Néctar', 'Escolha 3 ramos diferentes'));
    }

    breakdownEl.innerHTML = '';
    breakdownEl.appendChild(bRow(c.tempero.nome + ' × ' + c.qtd + ' (preço cheio)', fmtMoeda(c.cheioTotal)));
    if (c.origem === 'comprar-ramos' && c.artesao) {
      breakdownEl.appendChild(bRow('Talento Artesão (−20%)', '× 80%'));
    } else if (c.origem !== 'comprar-ramos') {
      breakdownEl.appendChild(bRow(c.origem === 'forragear' ? 'Forrageados (1h · CD 14)' : 'Já em estoque', 'grátis'));
    }
    breakdownEl.appendChild(bRow('Custo final', fmtMoeda(c.final), true));
  }

  // Listeners Aba 2
  despQtdInput.addEventListener('input', function () {
    state.tempQtd = Math.max(1, Math.floor(num(despQtdInput.value, 1)));
    saveState();
    update();
  });
  despQtdPresetBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.tempQtd = Number(b.dataset.qtd);
      despQtdInput.value = state.tempQtd;
      saveState();
      update();
    });
  });
  despOrigemBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.tempOrigem = b.dataset.origem;
      despOrigemBtns.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      saveState();
      update();
    });
  });
  despArtesaoSwitch.addEventListener('click', function () {
    state.tempArtesao = !state.tempArtesao;
    despArtesaoSwitch.setAttribute('aria-checked', state.tempArtesao ? 'true' : 'false');
    saveState();
    update();
  });
  despAddBtn.addEventListener('click', function () {
    var inputEl = despCriaturaCombo ? despCriaturaCombo.querySelector('input') : null;
    var nome = (inputEl ? inputEl.value : despCriaturaVal || '').trim();
    if (!nome) { showToast('Informe o nome da criatura abatida.'); return; }
    var tam = tamanhoById(despTamSelect.value);
    despensa.push({
      id: Date.now().toString(36),
      nome: nome,
      tamanho: despTamSelect.value,
      tipo: despTipoSelect.value || 'Besta',
      porcoes: tam ? tam.porcoes : 8,
      notas: (despNotasInput.value || '').trim()
    });
    despCriaturaVal = '';
    if (despCriaturaCombo && despCriaturaCombo.setValue) despCriaturaCombo.setValue('');
    else if (inputEl) inputEl.value = '';
    despNotasInput.value = '';
    saveDespensa();
    renderDespensaLista();
    showToast('Adicionado à despensa: ' + nome);
  });

  if (despKitBtn && typeof DESPENSA_KIT_INICIAL !== 'undefined') {
    despKitBtn.addEventListener('click', function () {
      var prev = despensa.slice();
      var baseId = Date.now().toString(36);
      DESPENSA_KIT_INICIAL.forEach(function (item, i) {
        despensa.push(Object.assign({ id: baseId + '-k' + i }, item));
      });
      saveDespensa();
      renderDespensaLista();
      showToast('Kit inicial de carnes nv. 1 adicionado (3 refeições · p. 29).', 'Desfazer', function () {
        despensa = prev;
        saveDespensa();
        renderDespensaLista();
      });
    });
  }

  // Estoque pessoal dos 8 Ramos (p. 29 e 148)
  function loadEstoqueRamos() {
    var base = estoqueRamosVazio();
    try {
      var raw = localStorage.getItem(RAMOS_ESTOQUE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      Object.keys(base).forEach(function (k) {
        base[k] = Math.max(0, Math.floor(num(parsed[k], 0)));
      });
    } catch (e) {}
    return base;
  }

  function saveEstoqueRamos() {
    safeStorageSet(RAMOS_ESTOQUE_KEY, JSON.stringify(estoqueRamos));
  }

  var ramosFiltro = 'todos';
  var ramosFiltroBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-ramos-filtro-bar [data-ramos-filtro]'));
  ramosFiltroBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      ramosFiltro = b.dataset.ramosFiltro || 'todos';
      ramosFiltroBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
      renderEstoqueRamos();
    });
  });

  function renderEstoqueRamos() {
    if (!estoqueRamosGrid) return;
    estoqueRamosGrid.innerHTML = '';
    var faltamMap = {};
    if (ramosFiltro === 'faltam') {
      var listaC = typeof cardapio !== 'undefined' ? cardapio : [];
      var comp = calcListaComprasRamos(listaC, estoqueRamos, state ? state.tempArtesao !== false : true);
      comp.comprar.forEach(function (rm) { faltamMap[rm.id] = rm.falta; });
    }
    var exibidos = 0;
    RAMOS_DB.forEach(function (r) {
      var cur = estoqueRamos[r.id] || 0;
      if (ramosFiltro === 'mochila' && cur <= 0) return;
      if (ramosFiltro === 'faltam' && !faltamMap[r.id]) return;
      exibidos++;
      var row = document.createElement('div');
      row.className = 'coz-estoque-row';

      var nm = document.createElement('span');
      nm.className = 'coz-estoque-name';
      var dot = document.createElement('span');
      dot.className = 'ramo-dot ramo-' + r.id;
      nm.appendChild(dot);
      nm.appendChild(document.createTextNode(r.nome + (faltamMap[r.id] ? ' (falta ' + faltamMap[r.id] + ')' : '')));

      var ctrl = document.createElement('span');
      ctrl.className = 'li-qty';
      var minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'li-qty-btn';
      minus.textContent = '−';
      minus.disabled = cur <= 0;
      minus.setAttribute('aria-label', 'Remover 1 ramo ' + r.nome);
      minus.addEventListener('click', function () {
        if ((estoqueRamos[r.id] || 0) > 0) {
          estoqueRamos[r.id]--;
          saveEstoqueRamos();
          renderEstoqueRamos();
        }
      });
      var val = document.createElement('span');
      val.className = 'li-qty-val';
      val.textContent = String(cur);
      var plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'li-qty-btn';
      plus.textContent = '+';
      plus.setAttribute('aria-label', 'Adicionar 1 ramo ' + r.nome);
      plus.addEventListener('click', function () {
        estoqueRamos[r.id] = (estoqueRamos[r.id] || 0) + 1;
        saveEstoqueRamos();
        renderEstoqueRamos();
      });
      ctrl.appendChild(minus);
      ctrl.appendChild(val);
      ctrl.appendChild(plus);

      row.appendChild(nm);
      row.appendChild(ctrl);
      estoqueRamosGrid.appendChild(row);
    });
    if (!exibidos) {
      var pEmpty = document.createElement('p');
      pEmpty.className = 'mao-obra-note';
      pEmpty.style.margin = '0';
      pEmpty.textContent = ramosFiltro === 'mochila'
        ? 'Nenhum ramo na mochila ainda. Use "Kit nv. 1" ou clique + em Todos (8).'
        : 'Nenhum ramo faltando para os pratos pendentes do Cardápio.';
      estoqueRamosGrid.appendChild(pEmpty);
    }
    renderListaComprasRamos();
  }

  function renderListaComprasRamos() {
    if (!comprasBodyEl) return;
    var listaC = typeof cardapio !== 'undefined' ? cardapio : [];
    var res = calcListaComprasRamos(listaC, estoqueRamos, state ? state.tempArtesao !== false : true);
    comprasBodyEl.innerHTML = '';
    if (!res.pratosContados) {
      if (comprasCopyBtn) comprasCopyBtn.hidden = true;
      if (typeof comprasPagarBtn !== 'undefined' && comprasPagarBtn) comprasPagarBtn.hidden = true;
      var p0 = document.createElement('p');
      p0.className = 'mao-obra-note';
      p0.style.margin = '0';
      p0.textContent = 'Nenhum prato pendente com temperos no Cardápio da sessão.';
      comprasBodyEl.appendChild(p0);
      return;
    }
    if (!res.comprar.length) {
      if (comprasCopyBtn) comprasCopyBtn.hidden = true;
      if (typeof comprasPagarBtn !== 'undefined' && comprasPagarBtn) comprasPagarBtn.hidden = true;
      var pOk = document.createElement('p');
      pOk.className = 'coz-sel-desc';
      pOk.textContent = 'Seu estoque já cobre todos os ramos dos ' + res.pratosContados + ' prato(s) pendentes do Cardápio.';
      comprasBodyEl.appendChild(pOk);
      return;
    }
    if (comprasCopyBtn) comprasCopyBtn.hidden = false;
    if (typeof comprasPagarBtn !== 'undefined' && comprasPagarBtn) comprasPagarBtn.hidden = res.final <= 0;
    var pills = document.createElement('div');
    pills.className = 'recipe-ing';
    res.comprar.forEach(function (rm) { pills.appendChild(makeRamoPill(rm.id, rm.falta)); });
    comprasBodyEl.appendChild(pills);
    var tot = document.createElement('p');
    tot.className = 'coz-sel-desc';
    tot.innerHTML = 'Faltam para ' + res.pratosContados + ' prato(s) pendente(s): <strong>' + fmtMoeda(res.final) + '</strong>' + (res.artesao ? ' (com Artesão −20%)' : ' (preço cheio)');
    comprasBodyEl.appendChild(tot);
  }

  if (comprasCopyBtn) {
    comprasCopyBtn.addEventListener('click', function () {
      var listaC = typeof cardapio !== 'undefined' ? cardapio : [];
      var res = calcListaComprasRamos(listaC, estoqueRamos, state ? state.tempArtesao !== false : true);
      if (!res.comprar.length) return;
      var linhas = ['**Lista de compras de Ramos (Cozinheiro)**'];
      res.comprar.forEach(function (rm) {
        linhas.push('• ' + rm.falta + '× Ramo ' + rm.nome + ' (' + fmtMoeda(rm.subtotalCheio) + ' cheio)');
      });
      linhas.push('**Total' + (res.artesao ? ' (Artesão −20%)' : '') + ':** ' + fmtMoeda(res.final));
      copyText(linhas.join('\n'), comprasCopyBtn, 'Lista copiada!');
    });
  }

  if (ramosKitBtn) {
    ramosKitBtn.addEventListener('click', function () {
      var prev = Object.assign({}, estoqueRamos);
      Object.keys(RAMOS_KIT_INICIAL).forEach(function (id) {
        estoqueRamos[id] = (estoqueRamos[id] || 0) + RAMOS_KIT_INICIAL[id];
      });
      saveEstoqueRamos();
      renderEstoqueRamos();
      showToast('Kit inicial somado (+2 Amarelo, +2 Verde, +2 Laranja, +2 Roxo).', 'Desfazer', function () {
        estoqueRamos = prev;
        saveEstoqueRamos();
        renderEstoqueRamos();
      });
    });
  }

  if (despDescontarBtn) {
    despDescontarBtn.addEventListener('click', function () {
      var c = calcTempero(state.tempId, {
        qtd: state.tempQtd || 1,
        origem: state.tempOrigem || 'comprar-ramos',
        artesao: state.tempArtesao !== false,
        nectarRamos: state.tempNectarRamos
      });
      if (!c) return;
      var req = {};
      c.ramos.forEach(function (rm) { req[rm.id] = (req[rm.id] || 0) + rm.qtd * c.qtd; });
      var prev = Object.assign({}, estoqueRamos);
      var res = descontarRamosEstoque(estoqueRamos, req);
      if (!res.ok) {
        var faltas = res.faltando.map(function (f) {
          var r = RAMOS_MAP[f.id];
          return f.falta + '× ' + (r ? r.nome : f.id);
        }).join(', ');
        showToast('Faltam ramos no estoque: ' + faltas);
        return;
      }
      estoqueRamos = res.novoEstoque;
      saveEstoqueRamos();
      renderEstoqueRamos();
      showToast('Ramos descontados para ' + c.qtd + '× ' + c.tempero.nome + '.', 'Desfazer', function () {
        estoqueRamos = prev;
        saveEstoqueRamos();
        renderEstoqueRamos();
      });
    });
  }
