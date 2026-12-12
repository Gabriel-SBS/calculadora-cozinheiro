  var especAtual = 'mixologista';
  var especSegEl = document.getElementById('coz-espec-seg');
  var especSubEl = document.getElementById('coz-espec-sub');
  var especVazioEl = document.getElementById('coz-espec-vazio');
  var especVazioMsgEl = document.getElementById('coz-espec-vazio-msg');
  var especVerTudoBtn = document.getElementById('coz-espec-ver-tudo-btn');
  var secBarrilBox = document.getElementById('coz-sec-barril-box');
  var secCondensadoBox = document.getElementById('coz-sec-condensado-box');
  var secMiniChefBox = document.getElementById('coz-sec-minichef-box');
  var secCaosBox = document.getElementById('coz-sec-caos-box');
  var especBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-espec-seg .seg-btn'));
  var especViews = {
    mixologista: document.getElementById('coz-view-mixologista'),
    exotico: document.getElementById('coz-view-exotico'),
    acougueiro: document.getElementById('coz-view-acougueiro'),
    hells_kitchen: document.getElementById('coz-view-hells_kitchen')
  };

  var barrilCounterEl = document.getElementById('coz-barril-counter');
  var barrilBarEl = document.querySelector('.coz-barril-bar');
  var barrilBarFill = document.getElementById('coz-barril-bar-fill');
  var barrilMetaEl = document.getElementById('coz-barril-meta');
  var barrilWarnEl = document.getElementById('coz-barril-warn');
  var barrilCheioAlertEl = document.getElementById('coz-barril-cheio-alert');
  var exoticoSugBtn = document.getElementById('coz-exotico-sug-btn');
  var exoticoSugOut = document.getElementById('coz-exotico-sug-out');
  var caosHistEl = document.getElementById('coz-caos-hist');
  var acougueiroTaticoEl = document.getElementById('coz-acougueiro-tatico');
  var hellsTaticoEl = document.getElementById('coz-hells-tatico');
  var caosHistorico = [];
  var barrilListEl = document.getElementById('coz-barril-list');
  var barrilAddCompBtn = document.getElementById('coz-barril-add-comp');
  var barrilDiasInput = document.getElementById('coz-barril-dias-input');
  var barrilAvancarBtn = document.getElementById('coz-barril-avancar-btn');
  var barrilQuickBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-barril-avancar-bar [data-avancar-dias]'));
  var condensadoSelect = document.getElementById('coz-condensado-select');
  var condensadoCounterEl = document.getElementById('coz-condensado-counter');
  var condAdd1Btn = document.getElementById('coz-cond-add-1');
  var condResetBtn = document.getElementById('coz-cond-reset');
  var condensadoInfoEl = document.getElementById('coz-condensado-info');
  var miniChefCardEl = document.getElementById('coz-minichef-card');
  var miniChefVincularBtn = document.getElementById('coz-minichef-vincular');
  var miniChefCopiarBtn = document.getElementById('coz-minichef-copiar');
  var miniChefLimparBtn = document.getElementById('coz-minichef-limpar');
  var caosResultEl = document.getElementById('coz-caos-result');
  var caosGridEl = document.getElementById('coz-caos-grid');
  var acougueiroUsosEl = document.getElementById('coz-acougueiro-usos');
  var acougueiroCardEl = document.getElementById('coz-acougueiro-card');
  var hellsUsosEl = document.getElementById('coz-hells-usos');
  var hellsCardEl = document.getElementById('coz-hells-card');

  var FRASCOS_KEY = 'cozinheiro-frascos-v1';
  var frascos = [];
  var condGuardarBtn = document.getElementById('coz-cond-guardar-btn');
  var frascosCounterEl = document.getElementById('coz-frascos-counter');
  var frascoNomeIn = document.getElementById('coz-frasco-nome');
  var frascoQtdIn = document.getElementById('coz-frasco-qtd');
  var frascoAddBtn = document.getElementById('coz-frasco-add-btn');
  var frascosListEl = document.getElementById('coz-frascos-list');

  function loadFrascos() {
    try {
      var raw = localStorage.getItem(FRASCOS_KEY);
      return raw ? sanitizarFrascos(JSON.parse(raw)) : [];
    } catch (e) { return []; }
  }
  function saveFrascos() {
    safeStorageSet(FRASCOS_KEY, JSON.stringify(frascos));
  }
  function renderFrascos() {
    frascos = sanitizarFrascos(frascos);
    var res = resumoFrascos(frascos);
    if (frascosCounterEl) {
      frascosCounterEl.textContent = res.totalUnidades + (res.totalUnidades === 1 ? ' frasco' : ' frascos') + ' · ' + fmtKg(res.totalPesoKg);
    }
    if (!frascosListEl) return;
    frascosListEl.innerHTML = '';
    if (!frascos.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.style.margin = '0';
      p.textContent = 'Nenhum frasco pronto na mochila. Retire unidades do Barril, guarde um Condensado ou adicione acima.';
      frascosListEl.appendChild(p);
      return;
    }
    frascos.forEach(function (fr, idx) {
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';
      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      title.textContent = fr.nome;
      var tag = document.createElement('span');
      tag.className = 'coz-grau';
      tag.textContent = fr.origem + ' · ' + fmtKg(fr.qtd * fr.pesoUnitKg);
      title.appendChild(tag);

      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      var ctrl = document.createElement('span');
      ctrl.className = 'li-qty';
      var minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'li-qty-btn';
      minus.textContent = '−';
      minus.setAttribute('aria-label', 'Usar 1 frasco de ' + fr.nome);
      minus.addEventListener('click', function () {
        var prev = JSON.parse(JSON.stringify(frascos));
        frascos = usarFrascoLista(frascos, fr.id);
        saveFrascos();
        renderFrascos();
        showToast('Usado 1× ' + fr.nome + '.', 'Desfazer', function () {
          frascos = prev;
          saveFrascos();
          renderFrascos();
        });
      });
      var qSp = document.createElement('span');
      qSp.className = 'li-qty-val';
      qSp.textContent = String(fr.qtd);
      var plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'li-qty-btn';
      plus.textContent = '+';
      plus.setAttribute('aria-label', 'Adicionar 1 frasco de ' + fr.nome);
      plus.addEventListener('click', function () {
        frascos[idx].qtd++;
        saveFrascos();
        renderFrascos();
      });
      ctrl.appendChild(minus);
      ctrl.appendChild(qSp);
      ctrl.appendChild(plus);
      acts.appendChild(ctrl);
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);
      frascosListEl.appendChild(card);
    });
  }
  if (frascoAddBtn) {
    frascoAddBtn.addEventListener('click', function () {
      var nm = frascoNomeIn ? frascoNomeIn.value.trim() : '';
      if (!nm) { showToast('Informe o nome do frasco ou poção.'); return; }
      var q = Math.max(1, Math.floor(num(frascoQtdIn ? frascoQtdIn.value : 1, 1)));
      frascos = adicionarFrascoLista(frascos, nm, q, 'Manual', 0.5);
      if (frascoNomeIn) frascoNomeIn.value = '';
      if (frascoQtdIn) frascoQtdIn.value = '1';
      saveFrascos();
      renderFrascos();
      showToast('Guardado nos Frascos: ' + q + '× ' + nm + '.');
    });
  }
  if (condGuardarBtn) {
    condGuardarBtn.addEventListener('click', function () {
      var rarId = state.condensadoRaridade || 'comum';
      var progC = avancarDiasCondensado(rarId, state.condensadoDias || 0, 0);
      if (!progC.pronto) return;
      var prevF = JSON.parse(JSON.stringify(frascos));
      var prevD = state.condensadoDias || 0;
      var nm = 'Poção Condensada (' + progC.raridade.nome + ')';
      frascos = adicionarFrascoLista(frascos, nm, 1, 'Condensado', 0.5);
      state.condensadoDias = 0;
      saveFrascos();
      saveState();
      renderFrascos();
      updateEspecialidades();
      showToast(nm + ' guardada nos Frascos Prontos!', 'Desfazer', function () {
        frascos = prevF;
        state.condensadoDias = prevD;
        saveFrascos();
        saveState();
        renderFrascos();
        updateEspecialidades();
      });
    });
  }

  var barrilBuilt = false;
  var barrilRefs = [];
  var barrilAbertos = { 0: true };
  var ultimoCaosD12 = 0;

  function compartimentoEmUso(c) {
    if (!c) return false;
    return !!(c.nome || num(c.preco, 0) > 0 || num(c.poDia, 0) > 0 || num(c.litros, 0) > 0 || num(c.poAcumulado, 0) > 0 || c.bebidaMagica);
  }

  function syncBarrilVisibilidade() {
    var abertos = 0;
    for (var i = 0; i < BARRIL_COMPARTIMENTOS; i++) {
      if (compartimentoEmUso(state && state.barril && state.barril[i])) barrilAbertos[i] = true;
      if (barrilAbertos[i]) abertos++;
    }
    if (abertos === 0) { barrilAbertos[0] = true; abertos = 1; }
    barrilRefs.forEach(function (ref, i) {
      ref.card.hidden = !barrilAbertos[i];
      if (ref.rmCompBtn) ref.rmCompBtn.hidden = abertos <= 1;
    });
    if (barrilAddCompBtn) {
      barrilAddCompBtn.hidden = abertos >= BARRIL_COMPARTIMENTOS;
      barrilAddCompBtn.textContent = '+ Adicionar compartimento (' + abertos + ' / ' + BARRIL_COMPARTIMENTOS + ')';
    }
  }

  if (barrilAddCompBtn) {
    barrilAddCompBtn.addEventListener('click', function () {
      for (var i = 0; i < BARRIL_COMPARTIMENTOS; i++) {
        if (!barrilAbertos[i]) {
          barrilAbertos[i] = true;
          syncBarrilVisibilidade();
          if (barrilRefs[i] && barrilRefs[i].inNome) barrilRefs[i].inNome.focus();
          return;
        }
      }
    });
  }

  CONDENSADO_TABELA.forEach(function (c) {
    var opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.nome + ' — ' + c.texto;
    condensadoSelect.appendChild(opt);
  });

  function setEspecView(id) {
    if (!especViews[id]) id = 'mixologista';
    especAtual = id;
    especBtns.forEach(function (b) {
      var on = b.dataset.espec === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    Object.keys(especViews).forEach(function (k) {
      if (especViews[k]) especViews[k].hidden = k !== id;
    });
    if (state && state.oficina === 'especialidades') updateEspecialidades();
  }

  especBtns.forEach(function (b) {
    b.addEventListener('click', function () { setEspecView(b.dataset.espec); });
  });

  function setModoProgressao(on) {
    state.modoProgressao = !!on;
    if (typeof progSwitch !== 'undefined' && progSwitch) {
      progSwitch.setAttribute('aria-checked', state.modoProgressao ? 'true' : 'false');
    }
    saveState();
    update();
  }
  if (especVerTudoBtn) {
    especVerTudoBtn.addEventListener('click', function () {
      setModoProgressao(false);
    });
  }

  function moedaSelectHtml(ariaLabel) {
    var s = document.createElement('select');
    s.className = 'moeda-select';
    s.setAttribute('aria-label', ariaLabel);
    [['po', 'PO'], ['pp', 'PP'], ['pc', 'PC']].forEach(function (pair) {
      var opt = document.createElement('option');
      opt.value = pair[0];
      opt.textContent = pair[1];
      s.appendChild(opt);
    });
    return s;
  }

  function buildBarrilUI() {
    if (barrilBuilt) return;
    barrilBuilt = true;
    barrilListEl.innerHTML = '';
    barrilRefs = [];

    for (var i = 0; i < BARRIL_COMPARTIMENTOS; i++) {
      (function (idx) {
        var card = document.createElement('div');
        card.className = 'coz-comp-card';

        var head = document.createElement('div');
        head.className = 'coz-comp-head';
        var numSpan = document.createElement('span');
        numSpan.className = 'coz-comp-num';
        numSpan.textContent = 'Compartimento ' + (idx + 1) + ' (máx. 5 L)';
        var presetSel = document.createElement('select');
        presetSel.className = 'coz-comp-preset';
        presetSel.setAttribute('aria-label', 'Predefinição de líquido do compartimento ' + (idx + 1));
        var optP0 = document.createElement('option');
        optP0.value = '';
        optP0.textContent = 'Preencher líquido D&D...';
        presetSel.appendChild(optP0);
        LIQUIDOS_PRESETS.forEach(function (pr) {
          var optP = document.createElement('option');
          optP.value = pr.id;
          optP.textContent = pr.nome + (pr.preco > 0 ? ' (' + pr.preco + ' ' + pr.moeda.toUpperCase() + ')' : ' (grátis)');
          presetSel.appendChild(optP);
        });
        var statusSpan = document.createElement('span');
        statusSpan.className = 'coz-grau';
        var rmCompBtn = document.createElement('button');
        rmCompBtn.type = 'button';
        rmCompBtn.className = 'btn-remove';
        rmCompBtn.style.height = '28px';
        rmCompBtn.style.width = '28px';
        rmCompBtn.innerHTML = ICON_X;
        rmCompBtn.setAttribute('aria-label', 'Limpar e ocultar compartimento ' + (idx + 1));
        rmCompBtn.title = 'Esvaziar e ocultar este compartimento';
        rmCompBtn.addEventListener('click', function () {
          var prev = JSON.parse(JSON.stringify(state.barril[idx] || compartimentoVazio()));
          state.barril[idx] = compartimentoVazio();
          delete barrilAbertos[idx];
          saveState();
          hydrateBarril();
          updateEspecialidades();
          showToast('Compartimento ' + (idx + 1) + ' esvaziado.', 'Desfazer', function () {
            state.barril[idx] = prev;
            barrilAbertos[idx] = true;
            saveState();
            hydrateBarril();
            updateEspecialidades();
          });
        });
        head.appendChild(numSpan);
        head.appendChild(presetSel);
        head.appendChild(statusSpan);
        head.appendChild(rmCompBtn);
        card.appendChild(head);

        var g1 = document.createElement('div');
        g1.className = 'coz-comp-grid';

        var fNome = document.createElement('div');
        fNome.className = 'field-group';
        var lNome = document.createElement('label');
        lNome.textContent = 'Líquido';
        var inNome = document.createElement('input');
        inNome.type = 'text';
        inNome.placeholder = idx === 0 ? 'Ex.: Veneno de Verme-Púrpura' : 'Ex.: Cerveja, Vinho, Água';
        fNome.appendChild(lNome);
        fNome.appendChild(inNome);

        var fPreco = document.createElement('div');
        fPreco.className = 'field-group';
        var lPreco = document.createElement('label');
        lPreco.textContent = 'Preço da unidade';
        var wPreco = document.createElement('div');
        wPreco.className = 'money-field';
        var inPreco = document.createElement('input');
        inPreco.type = 'number';
        inPreco.min = '0';
        inPreco.step = '0.01';
        inPreco.inputMode = 'decimal';
        var selPreco = moedaSelectHtml('Moeda do preço');
        wPreco.appendChild(inPreco);
        wPreco.appendChild(selPreco);
        if (typeof vestirSegmentado === 'function') vestirSegmentado(selPreco, { classe: 'msel-moeda' });
        fPreco.appendChild(lPreco);
        fPreco.appendChild(wPreco);
        var cmPreco = campoMoeda(inPreco, selPreco);

        var fDia = document.createElement('div');
        fDia.className = 'field-group';
        var lDia = document.createElement('label');
        lDia.textContent = 'Cota diária';
        var wDia = document.createElement('div');
        wDia.className = 'money-field';
        var inDia = document.createElement('input');
        inDia.type = 'number';
        inDia.min = '0';
        inDia.step = '0.01';
        inDia.inputMode = 'decimal';
        var selDia = moedaSelectHtml('Moeda da cota diária');
        wDia.appendChild(inDia);
        wDia.appendChild(selDia);
        if (typeof vestirSegmentado === 'function') vestirSegmentado(selDia, { classe: 'msel-moeda' });
        fDia.appendChild(lDia);
        fDia.appendChild(wDia);
        var cmDia = campoMoeda(inDia, selDia);

        g1.appendChild(fNome);
        g1.appendChild(fPreco);
        g1.appendChild(fDia);
        card.appendChild(g1);

        var g2 = document.createElement('div');
        g2.className = 'coz-comp-grid-2';

        var fLit = document.createElement('div');
        fLit.className = 'field-group';
        var lLit = document.createElement('label');
        lLit.textContent = 'Litros no barril (0–5 L)';
        var inLit = document.createElement('input');
        inLit.type = 'number';
        inLit.min = '0';
        inLit.max = '5';
        inLit.step = '0.25';
        inLit.inputMode = 'decimal';
        fLit.appendChild(lLit);
        fLit.appendChild(inLit);

        var fVol = document.createElement('div');
        fVol.className = 'field-group';
        var lVol = document.createElement('label');
        lVol.textContent = 'Litros por unidade (combinar c/ Mestre)';
        var inVol = document.createElement('input');
        inVol.type = 'number';
        inVol.min = '0';
        inVol.step = '0.1';
        inVol.placeholder = 'Opcional';
        inVol.inputMode = 'decimal';
        fVol.appendChild(lVol);
        fVol.appendChild(inVol);

        var lblBarato = document.createElement('label');
        lblBarato.className = 'coz-check-inline';
        var chkBarato = document.createElement('input');
        chkBarato.type = 'checkbox';
        lblBarato.appendChild(chkBarato);
        lblBarato.appendChild(document.createTextNode('Barato (máx. 3 L/dia)'));

        var lblBebida = document.createElement('label');
        lblBebida.className = 'coz-check-inline';
        var chkBebida = document.createElement('input');
        chkBebida.type = 'checkbox';
        lblBebida.appendChild(chkBebida);
        lblBebida.appendChild(document.createTextNode('Bebida Mágica (1d/comp. · nv. 10)'));

        g2.appendChild(fLit);
        g2.appendChild(fVol);
        g2.appendChild(lblBarato);
        card.appendChild(g2);

        var compBar = document.createElement('div');
        compBar.className = 'coz-comp-bar';
        var compLeft = document.createElement('div');
        compLeft.className = 'coz-inline-actions';
        compLeft.appendChild(lblBebida);
        var acumSpan = document.createElement('span');
        compLeft.appendChild(acumSpan);
        var compActs = document.createElement('div');
        compActs.className = 'coz-inline-actions';
        var retirarBtn = document.createElement('button');
        retirarBtn.type = 'button';
        retirarBtn.className = 'btn-ghost li-open-btn';
        retirarBtn.textContent = 'Retirar 1 un.';
        retirarBtn.hidden = true;
        var zerarAcumBtn = document.createElement('button');
        zerarAcumBtn.type = 'button';
        zerarAcumBtn.className = 'btn-reset';
        zerarAcumBtn.textContent = 'zerar';
        zerarAcumBtn.hidden = true;
        compActs.appendChild(retirarBtn);
        compActs.appendChild(zerarAcumBtn);
        compBar.appendChild(compLeft);
        compBar.appendChild(compActs);
        card.appendChild(compBar);

        function onChange() {
          var c = state.barril[idx] || compartimentoVazio();
          c.nome = inNome.value;
          c.preco = cmPreco.lerPo();
          c.precoMoeda = selPreco.value;
          c.poDia = cmDia.lerPo();
          c.poDiaMoeda = selDia.value;
          c.litros = num(inLit.value, 0);
          c.volumeUnidade = inVol.value;
          c.barato = chkBarato.checked;
          c.bebidaMagica = chkBebida.checked;
          state.barril[idx] = c;
          saveState();
          updateEspecialidades();
        }

        presetSel.addEventListener('change', function () {
          var pid = presetSel.value;
          if (!pid) return;
          var pr = null;
          for (var j = 0; j < LIQUIDOS_PRESETS.length; j++) {
            if (LIQUIDOS_PRESETS[j].id === pid) { pr = LIQUIDOS_PRESETS[j]; break; }
          }
          if (!pr) return;
          inNome.value = pr.nome;
          var poVal = paraPo(pr.preco, pr.moeda);
          cmPreco.mostrar(poVal, pr.moeda);
          chkBarato.checked = !!pr.barato;
          chkBebida.checked = false;
          presetSel.value = '';
          onChange();
        });
        retirarBtn.addEventListener('click', function () {
          var prevBar = JSON.parse(JSON.stringify(state.barril[idx] || compartimentoVazio()));
          var prevFr = JSON.parse(JSON.stringify(frascos));
          var c = state.barril[idx] || compartimentoVazio();
          var nmFr = (c.nome || '').trim() || (c.bebidaMagica ? 'Bebida Mágica' : ('Líquido Comp. ' + (idx + 1)));
          var pesoFr = num(c.volumeUnidade, 0) > 0 ? num(c.volumeUnidade, 0) : 0.5;
          if (c.bebidaMagica) {
            c.diasBebida = 0;
          } else if (num(c.preco, 0) > 0) {
            c.poAcumulado = Math.max(0, Math.round((num(c.poAcumulado, 0) - num(c.preco, 0)) * 100) / 100);
          }
          state.barril[idx] = c;
          frascos = adicionarFrascoLista(frascos, nmFr, 1, c.bebidaMagica ? 'Bebida Mágica' : 'Barril', pesoFr);
          saveState();
          saveFrascos();
          renderFrascos();
          updateEspecialidades();
          showToast('1× ' + nmFr + ' retirado e guardado nos Frascos Prontos.', 'Desfazer', function () {
            state.barril[idx] = prevBar;
            frascos = prevFr;
            saveState();
            saveFrascos();
            renderFrascos();
            updateEspecialidades();
          });
        });
        zerarAcumBtn.addEventListener('click', function () {
          var c = state.barril[idx] || compartimentoVazio();
          c.poAcumulado = 0;
          c.diasBebida = 0;
          state.barril[idx] = c;
          saveState();
          updateEspecialidades();
        });

        inNome.addEventListener('input', onChange);
        inPreco.addEventListener('input', onChange);
        selPreco.addEventListener('change', function () {
          var c = state.barril[idx] || compartimentoVazio();
          c.precoMoeda = selPreco.value;
          cmPreco.mostrar(c.preco, c.precoMoeda);
          onChange();
        });
        inDia.addEventListener('input', onChange);
        selDia.addEventListener('change', function () {
          var c = state.barril[idx] || compartimentoVazio();
          c.poDiaMoeda = selDia.value;
          cmDia.mostrar(c.poDia, c.poDiaMoeda);
          onChange();
        });
        inLit.addEventListener('input', onChange);
        inVol.addEventListener('input', onChange);
        chkBarato.addEventListener('change', onChange);
        chkBebida.addEventListener('change', onChange);

        barrilListEl.appendChild(card);
        barrilRefs.push({
          card: card, statusSpan: statusSpan, rmCompBtn: rmCompBtn, inNome: inNome,
          cmPreco: cmPreco, cmDia: cmDia, inLit: inLit, inVol: inVol,
          chkBarato: chkBarato, chkBebida: chkBebida,
          acumSpan: acumSpan, retirarBtn: retirarBtn, zerarAcumBtn: zerarAcumBtn
        });
      })(i);
    }
  }

  function hydrateBarril() {
    buildBarrilUI();
    if (!Array.isArray(state.barril) || state.barril.length !== BARRIL_COMPARTIMENTOS) {
      state.barril = estadoPadrao().barril;
    }
    barrilAbertos = {};
    barrilRefs.forEach(function (ref, i) {
      var c = state.barril[i] || compartimentoVazio();
      if (compartimentoEmUso(c)) barrilAbertos[i] = true;
      ref.inNome.value = c.nome || '';
      ref.cmPreco.mostrar(c.preco, c.precoMoeda || 'po');
      ref.cmDia.mostrar(c.poDia, c.poDiaMoeda || 'po');
      ref.inLit.value = c.litros || 0;
      ref.inVol.value = c.volumeUnidade || '';
      ref.chkBarato.checked = !!c.barato;
      if (ref.chkBebida) ref.chkBebida.checked = !!c.bebidaMagica;
    });
    syncBarrilVisibilidade();
  }

  var ORIGEM_LABEL = { extra: 'Arquétipo Extra', versatil: 'Arquétipo Versátil', duplo: 'Arquétipo Duplo' };

  function renderArquetipoCard(host, arqId, isProg) {
    var res = calcArquetipoResumo(arqId, state.nivel, state);
    if (!res || !host) return;
    host.innerHTML = '';
    var list = document.createElement('div');
    list.className = 'coz-arq-list';
    var hab = habilidadesArquetipoAtivas(state);
    res.arquetipo.niveis.forEach(function (h) {
      var key = arqId + ':' + h.nivel;
      var ok = isProg ? hab.tem(arqId, h.nivel) : (hab.tem(arqId, h.nivel) || res.nivel >= h.nivel);
      if (isProg && !ok) return;
      var trocado = !!res.trocados[key];
      var origem = res.origens[key];
      var box = document.createElement('div');
      box.className = 'coz-arq-feat' + (ok && !trocado ? '' : ' is-locked');
      var head = document.createElement('div');
      head.className = 'coz-arq-feat-head';
      var nm = document.createElement('span');
      nm.textContent = h.nome;
      var tg = document.createElement('span');
      tg.className = 'coz-grau';
      if (trocado) tg.textContent = 'Nv. ' + h.nivel + ' · trocada (Versátil)';
      else if (origem && ORIGEM_LABEL[origem]) tg.textContent = 'Nv. ' + h.nivel + ' · ' + ORIGEM_LABEL[origem];
      else tg.textContent = 'Nv. ' + h.nivel + (ok ? ' · ativo' : '');
      head.appendChild(nm);
      head.appendChild(tg);
      var p = document.createElement('p');
      p.textContent = h.desc;
      box.appendChild(head);
      box.appendChild(p);
      list.appendChild(box);
    });
    host.appendChild(list);
  }

  function renderMenuCaos() {
    caosGridEl.innerHTML = '';
    MENU_CAOS_DB.forEach(function (row) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'coz-caos-row' + (ultimoCaosD12 === row.d12 ? ' is-hit' : '');
      var d = document.createElement('span');
      d.className = 'coz-caos-d';
      d.textContent = String(row.d12);
      var n = document.createElement('span');
      n.textContent = row.nome;
      btn.appendChild(d);
      btn.appendChild(n);
      btn.addEventListener('click', function () { escolherCaos(row); });
      caosGridEl.appendChild(btn);
    });
  }

  function escolherCaos(row) {
    ultimoCaosD12 = row.d12;
    caosHistorico.unshift('d12=' + row.d12 + ' (' + row.nome + ')');
    if (caosHistorico.length > 5) caosHistorico.length = 5;
    if (caosHistEl) {
      caosHistEl.hidden = false;
      caosHistEl.textContent = 'Últimos do Caos: ' + caosHistorico.join(' · ');
    }
    var t = row.temperoId ? temperoById(row.temperoId) : null;
    caosResultEl.hidden = false;
    caosResultEl.innerHTML = '<strong>d12 = ' + row.d12 + ' · ' + row.nome + '</strong>' +
      (t ? '<br>' + t.efeitoRefeicao : '<br>Você escolhe qualquer um dos 11 temperos sem custo de ingredientes.');
    renderMenuCaos();
  }
  // d12 digitado ou rolado: mesmo efeito de tocar na linha
  var caosRefD12 = document.getElementById('coz-caos-ref-d12');
  if (caosRefD12) caosRefD12.addEventListener('change', function () {
    var n = Math.floor(Number(caosRefD12.value));
    var row = MENU_CAOS_DB.filter(function (r) { return r.d12 === n; })[0];
    if (row) { caosRefD12.setAttribute('data-resultado', row.nome); escolherCaos(row); }
  });

  function textoMiniChefDiscord() {
    var mc = calcMiniChef(state.nivel);
    var linhas = [
      '**Mini Chef — Homúnculo Culinário (Exótico nv. ' + clampNivel(state.nivel) + ')**',
      '• CA **' + mc.ca + '** · PV **' + mc.pv + '** · Deslocamento ' + mc.deslocamento + ' · BP +' + mc.bp,
      '• FOR ' + mc.atributos.FOR + ' | DES ' + mc.atributos.DES + ' | CON ' + mc.atributos.CON + ' | INT ' + mc.atributos.INT + ' | SAB ' + mc.atributos.SAB + ' | CAR ' + mc.atributos.CAR,
      '• Imunidades: ' + mc.imunidadesDano + ' (dano); ' + mc.imunidadesCondicao + ' (condição)',
      '• Sentidos: ' + mc.sentidos + ' | Mordida: ' + mc.mordida,
      '• Criação: 25 PO, 4h e 1 Refeição Mágica (libera 1 espaço de refeição ativa).'
    ];
    if (state.miniChefPrato && state.miniChefPrato.mutacoes && state.miniChefPrato.mutacoes.length) {
      linhas.push('• Prato vinculado: **' + state.miniChefPrato.nome + '**');
      linhas.push('• Mutações herdadas (permanentes; usos voltam em descanso curto): ' + state.miniChefPrato.mutacoes.join(', '));
    }
    return linhas.join('\n');
  }

  function avancarDowntime(dias) {
    var n = Math.max(1, Math.floor(num(dias, 1)));
    var prevBarril = JSON.parse(JSON.stringify(state.barril || []));
    var prevCondDias = state.condensadoDias || 0;
    var resB = avancarDiasBarril(state.barril, n);
    var resC = avancarDiasCondensado(state.condensadoRaridade || 'comum', prevCondDias, n);
    state.barril = resB.compartimentos;
    state.condensadoDias = resC.diasDepois;
    saveState();
    hydrateBarril();
    updateEspecialidades();
    var msg = '+' + n + (n === 1 ? ' dia' : ' dias') + ' avançado(s): ' +
      (resB.litrosProduzidos > 0 ? '+' + fmt(resB.litrosProduzidos) + ' L' : fmtMoeda(resB.poProduzido) + ' produzidos') +
      (resB.cheiosNovos.length ? ' · Cheio(s): ' + resB.cheiosNovos.join(', ') : '') +
      (resC.pronto && prevCondDias < resC.alvo ? ' · Condensado Arcano pronto!' : '');
    showToast(msg, 'Desfazer', function () {
      state.barril = prevBarril;
      state.condensadoDias = prevCondDias;
      saveState();
      hydrateBarril();
      updateEspecialidades();
    }, 7000);
  }

  barrilQuickBtns.forEach(function (b) {
    b.addEventListener('click', function () { avancarDowntime(Number(b.dataset.avancarDias)); });
  });
  if (barrilAvancarBtn) {
    barrilAvancarBtn.addEventListener('click', function () {
      avancarDowntime(barrilDiasInput ? barrilDiasInput.value : 1);
    });
  }
  if (condAdd1Btn) {
    condAdd1Btn.addEventListener('click', function () {
      var resC = avancarDiasCondensado(state.condensadoRaridade || 'comum', state.condensadoDias || 0, 1);
      state.condensadoDias = resC.diasDepois;
      saveState();
      updateEspecialidades();
    });
  }
  if (condResetBtn) {
    condResetBtn.addEventListener('click', function () {
      state.condensadoDias = 0;
      saveState();
      updateEspecialidades();
    });
  }
  if (miniChefVincularBtn) {
    miniChefVincularBtn.addEventListener('click', function () {
      var muts = (state.mutacoes || []).map(function (x) {
        var m = x.id ? mutacaoById(x.id) : null;
        var base = m ? m.nome : (x.customNome || 'Personalizada');
        return x.detalhe && x.detalhe.trim() ? base + ' (' + x.detalhe.trim() + ')' : base;
      });
      if (!muts.length) {
        showToast('Selecione ao menos 1 mutação na aba Cozinha antes de vincular ao Mini Chef.');
        return;
      }
      state.miniChefPrato = {
        nome: state.criaturaNome ? 'Refeição de ' + state.criaturaNome : 'Refeição Mágica',
        mutacoes: muts
      };
      saveState();
      updateEspecialidades();
      showToast('Prato vinculado ao Mini Chef.');
    });
  }
  if (miniChefCopiarBtn) {
    miniChefCopiarBtn.addEventListener('click', function () {
      copyText(textoMiniChefDiscord(), miniChefCopiarBtn, 'Ficha copiada!');
    });
  }
  if (miniChefLimparBtn) {
    miniChefLimparBtn.addEventListener('click', function () {
      state.miniChefPrato = null;
      saveState();
      updateEspecialidades();
    });
  }

  function renderTaticoArquetipo(container, arqId) {
    if (!container) return;
    container.innerHTML = '';
    var itens = resumoTaticoArquetipo(arqId, state);
    itens.forEach(function (it) {
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      card.innerHTML = '<div class="coz-sel-head"><span class="coz-sel-title">' + it.titulo + '</span></div>' +
        '<p class="coz-sel-desc">' + it.texto + '</p>';
      container.appendChild(card);
    });
  }

  if (exoticoSugBtn && exoticoSugOut) {
    exoticoSugBtn.addEventListener('click', function () {
      var res = sugerirCombinacaoDespensa(typeof despensa !== 'undefined' ? despensa : [], state);
      exoticoSugOut.hidden = false;
      exoticoSugOut.innerHTML = '';
      var box = document.createElement('div');
      box.className = 'coz-sel-card';
      var p = document.createElement('p');
      p.className = 'coz-sel-desc';
      p.innerHTML = '<strong>' + res.metaTexto + '</strong>' + (res.criaturas.length ? ': ' + res.criaturas.map(function (c) { return c.nome + ' (' + c.tipo + ')'; }).join(', ') : '');
      box.appendChild(p);
      if (res.tipos.length) {
        var appBtn = document.createElement('button');
        appBtn.type = 'button';
        appBtn.className = 'btn-ghost li-open-btn';
        appBtn.textContent = 'Aplicar tipos na Cozinha';
        appBtn.addEventListener('click', function () {
          state.criaturaTipos = res.tipos.slice();
          if (res.criaturas[0]) {
            state.criaturaNome = res.criaturas[0].nome;
            state.criaturaTamanho = res.criaturas[0].tamanho;
          }
          saveState();
          hydrateForm();
          setOficina('cozinha');
          showToast('Combinação da Despensa aplicada (' + res.tipos.length + ' tipos).');
        });
        box.appendChild(appBtn);
      }
      exoticoSugOut.appendChild(box);
    });
  }

  function ensureUsos() {
    if (!state.usosArquetipo || typeof state.usosArquetipo !== 'object') {
      state.usosArquetipo = { esquentarMetal: 0, demonologia: false, defumador: false, mefistofeles: false };
    }
    return state.usosArquetipo;
  }

  function renderUsosAcougueiro(nv) {
    if (!acougueiroUsosEl) return;
    acougueiroUsosEl.innerHTML = '';
    if (nv < 10) return;
    var u = ensureUsos();
    var box = document.createElement('div');
    box.className = 'coz-usos-box';
    var row = document.createElement('div');
    row.className = 'coz-usos-row';
    var lbl = document.createElement('span');
    lbl.innerHTML = '<strong>Esquentar Metal</strong> (3× por descanso longo · nv. 10)';
    var pips = document.createElement('span');
    pips.className = 'coz-usos-pips';
    for (var i = 1; i <= 3; i++) {
      (function (n) {
        var used = (u.esquentarMetal || 0) >= n;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'coz-pip' + (used ? ' is-used' : '');
        b.setAttribute('aria-pressed', used ? 'true' : 'false');
        b.textContent = used ? '✓' : String(n);
        b.title = used ? 'Usado (clique para devolver)' : 'Marcar uso ' + n;
        b.addEventListener('click', function () {
          u.esquentarMetal = used ? n - 1 : n;
          saveState();
          renderUsosAcougueiro(nv);
        });
        pips.appendChild(b);
      })(i);
    }
    var rst = document.createElement('button');
    rst.type = 'button';
    rst.className = 'btn-reset';
    rst.textContent = 'descanso longo';
    rst.addEventListener('click', function () {
      u.esquentarMetal = 0;
      saveState();
      renderUsosAcougueiro(nv);
    });
    pips.appendChild(rst);
    row.appendChild(lbl);
    row.appendChild(pips);
    box.appendChild(row);
    acougueiroUsosEl.appendChild(box);
  }

  function renderUsosHells(nv, isProg) {
    if (!hellsUsosEl) return;
    hellsUsosEl.innerHTML = '';
    if (nv < 3) return;
    var hab = habilidadesArquetipoAtivas(state);
    var tem3 = isProg ? hab.tem('hells_kitchen', 3) : nv >= 3;
    var tem6 = isProg ? hab.tem('hells_kitchen', 6) : nv >= 6;
    var tem10 = isProg ? hab.tem('hells_kitchen', 10) : nv >= 10;
    var tem14 = isProg ? hab.tem('hells_kitchen', 14) : nv >= 14;
    if (!tem3 && !tem10 && !tem14) return;
    var u = ensureUsos();
    var box = document.createElement('div');
    box.className = 'coz-usos-box';

    function addToggle(key, titulo, recarga) {
      var row = document.createElement('div');
      row.className = 'coz-usos-row';
      var lbl = document.createElement('span');
      lbl.innerHTML = '<strong>' + titulo + '</strong> (' + recarga + ')';
      var b = document.createElement('button');
      b.type = 'button';
      var used = !!u[key];
      b.className = 'coz-pip' + (used ? ' is-used' : '');
      b.setAttribute('aria-pressed', used ? 'true' : 'false');
      b.textContent = used ? '✓' : '1';
      b.addEventListener('click', function () {
        u[key] = !u[key];
        saveState();
        renderUsosHells(nv, isProg);
      });
      row.appendChild(lbl);
      row.appendChild(b);
      box.appendChild(row);
    }

    if (tem3) addToggle('demonologia', 'Demonologia', tem6 ? '1× por dia' : '1× a cada 7 dias');
    if (tem10) addToggle('defumador', 'Defumador', '1× por descanso longo');
    if (tem14) addToggle('mefistofeles', 'Cozinha de Mefistófeles', '1× por descanso curto');

    var acts = document.createElement('div');
    acts.className = 'coz-inline-actions';
    if (tem14) {
      var dc = document.createElement('button');
      dc.type = 'button';
      dc.className = 'btn-reset';
      dc.textContent = 'descanso curto';
      dc.addEventListener('click', function () {
        u.mefistofeles = false;
        saveState();
        renderUsosHells(nv, isProg);
      });
      acts.appendChild(dc);
    }
    var dl = document.createElement('button');
    dl.type = 'button';
    dl.className = 'btn-reset';
    dl.textContent = 'descanso longo';
    dl.addEventListener('click', function () {
      if (tem6) u.demonologia = false;
      u.defumador = false;
      u.mefistofeles = false;
      saveState();
      renderUsosHells(nv, isProg);
    });
    acts.appendChild(dl);
    box.appendChild(acts);
    hellsUsosEl.appendChild(box);
  }

  condensadoSelect.addEventListener('change', function () {
    state.condensadoRaridade = condensadoSelect.value;
    state.condensadoDias = 0;
    saveState();
    updateEspecialidades();
  });

  function updateEspecialidades() {
    buildBarrilUI();
    syncBarrilVisibilidade();
    var isProg = state.modoProgressao !== false;
    var hab = habilidadesArquetipoAtivas(state);

    if (especSubEl) {
      especSubEl.textContent = isProg
        ? 'Exibe apenas os recursos liberados do seu arquétipo e nível atual (use o switch Progressão no topo para ver tudo)'
        : 'Modo completo ativo: todos os 4 arquétipos e ferramentas liberados';
    }

    if (isProg && hab.arquetipos.length === 0) {
      if (especSegEl) especSegEl.hidden = true;
      Object.keys(especViews).forEach(function (k) {
        if (especViews[k]) especViews[k].hidden = true;
      });
      if (especVazioEl) {
        especVazioEl.hidden = false;
        if (especVazioMsgEl) {
          especVazioMsgEl.textContent = state.iniciado
            ? 'O talento Iniciado em Cozinha Mágica (p. 215) não concede Arquétipo Culinário.'
            : (clampNivel(state.nivel) < 3
              ? 'O Arquétipo Culinário libera a partir do 3º nível (seu nível atual é ' + clampNivel(state.nivel) + ').'
              : 'Nenhum arquétipo selecionado. Escolha um Arquétipo Culinário na aba Cozinha.');
        }
      }
      var resActionsEsp = document.querySelector('.result-actions');
      if (resActionsEsp) resActionsEsp.hidden = true;
      resultLabel.textContent = 'Especialidades';
      resultEl.textContent = 'Sem arquétipo';
      cbLabel.textContent = 'Especialidades';
      cbValue.textContent = 'Sem arquétipo';
      kpiTimeLabelEl.textContent = 'Modo';
      resultTimeEl.textContent = 'Progressão';
      resultTimeSubEl.textContent = '· nv. 3+';
      cbTime.textContent = 'Modo Progressão';
      resultPropsEl.innerHTML = '';
      resultPropsEl.hidden = true;
      breakdownEl.innerHTML = '';
      breakdownEl.appendChild(bRow('Arquétipo Culinário', 'Libera no 3º nível'));
      return;
    }

    if (especVazioEl) especVazioEl.hidden = true;
    var resActionsOk = document.querySelector('.result-actions');
    if (resActionsOk) resActionsOk.hidden = false;
    var disponiveis = isProg ? hab.arquetipos : ['mixologista', 'exotico', 'acougueiro', 'hells_kitchen'];
    if (disponiveis.indexOf(especAtual) === -1) especAtual = disponiveis[0];

    if (especSegEl) {
      especSegEl.hidden = disponiveis.length <= 1;
      especSegEl.classList.remove('seg-1', 'seg-2', 'seg-3', 'seg-4');
      especSegEl.classList.add('seg-' + Math.min(4, Math.max(1, disponiveis.length)));
    }
    especBtns.forEach(function (b) {
      var vis = disponiveis.indexOf(b.dataset.espec) !== -1;
      b.hidden = !vis;
      var on = b.dataset.espec === especAtual;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    Object.keys(especViews).forEach(function (k) {
      if (especViews[k]) especViews[k].hidden = k !== especAtual;
    });

    // Ocultação granular por habilidade desbloqueada no Modo Progressão
    if (secBarrilBox) secBarrilBox.hidden = isProg && !hab.tem('mixologista', 3);
    if (secCondensadoBox) secCondensadoBox.hidden = isProg && !hab.tem('mixologista', 6);
    if (secMiniChefBox) secMiniChefBox.hidden = isProg && !hab.tem('exotico', 3);
    if (secCaosBox) secCaosBox.hidden = isProg && !hab.tem('exotico', 10) && !hab.tem('exotico', 14);

    var barrilRes = calcBarril(state.barril);
    var limPo = barrilRes.limitePoDia || BARRIL_LIMITE_PO_DIA;
    var pct = Math.min(100, (barrilRes.totalPoDia / limPo) * 100);
    barrilCounterEl.textContent = fmtMoeda(barrilRes.totalPoDia) + ' / ' + fmtMoeda(limPo) + '/dia';
    barrilCounterEl.classList.toggle('is-over', barrilRes.excedeuLimite);
    barrilBarEl.classList.toggle('is-over', barrilRes.excedeuLimite);
    barrilBarFill.style.transform = 'scaleX(' + (pct / 100) + ')';
    barrilMetaEl.textContent = 'Peso atual: ' + fmtKg(barrilRes.pesoKg) + ' (' + fmt(barrilRes.litrosTotais) + ' / 40 L) · Restam ' + fmtMoeda(barrilRes.restantePoDia) + ' no limite diário · Só líquidos não mágicos; sem efeito em antimagia.';

    if (barrilCheioAlertEl) {
      var alCheio = alertasBarrilCheio(barrilRes, 1);
      barrilCheioAlertEl.hidden = !alCheio.length;
      if (alCheio.length) {
        barrilCheioAlertEl.textContent = 'Barril (5 L): ' + alCheio.map(function (a) {
          return a.nome + (a.jaCheio ? ' já está cheio (5 L)' : ' enche em ' + a.diasParaEncher + ' dia');
        }).join(' · ') + '.';
      }
    }

    if (barrilRes.excedeuLimite) {
      barrilWarnEl.hidden = false;
      barrilWarnEl.innerHTML = '<div class="mw-head">' + ICON_WARN + '<span>Limite diário do barril excedido (' + fmtMoeda(barrilRes.totalPoDia) + ' / 50 PO)</span></div>';
    } else {
      barrilWarnEl.hidden = true;
      barrilWarnEl.innerHTML = '';
    }

    barrilRes.compartimentos.forEach(function (d, i) {
      var ref = barrilRefs[i];
      if (!ref) return;
      ref.card.classList.toggle('is-full', d.cheio);
      var partes = [];
      if (d.bebidaMagica) {
        partes.push(d.bebidaPronta ? 'Bebida Mágica pronta!' : 'Bebida Mágica (' + d.diasBebida + '/1 dia)');
      } else {
        if (d.cheio) partes.push('Cheio (produção pausada)');
        else if (d.diasUnidade != null) partes.push(d.diasUnidade + (d.diasUnidade === 1 ? ' dia/un.' : ' dias/un.'));
        if (d.diasParaEncher != null) partes.push('enche em ' + d.diasParaEncher + 'd');
        if (!partes.length) partes.push(fmt(d.litros) + ' / 5 L');
      }
      ref.statusSpan.textContent = partes.join(' · ');

      if (ref.acumSpan) {
        if (d.bebidaMagica) {
          ref.acumSpan.textContent = d.bebidaPronta ? 'Pronta para retirar (não consome 50 PO/dia)' : '1 dia/compartimento (não consome 50 PO/dia)';
          ref.retirarBtn.hidden = !d.bebidaPronta;
          ref.zerarAcumBtn.hidden = !d.bebidaPronta;
        } else if (d.poAcumulado > 0 || (d.precoPo > 0 && d.poDiaPo > 0)) {
          var txtAc = 'Acumulado: ' + fmtMoeda(d.poAcumulado);
          if (d.precoPo > 0) {
            txtAc += ' / ' + fmtMoeda(d.precoPo);
            if (d.unidadesProntas > 0) txtAc += ' (' + d.unidadesProntas + ' un. pronta' + (d.unidadesProntas > 1 ? 's' : '') + ')';
            else if (d.diasFaltamUnidade != null) txtAc += ' · faltam ' + d.diasFaltamUnidade + 'd';
          }
          ref.acumSpan.textContent = txtAc;
          ref.retirarBtn.hidden = d.unidadesProntas <= 0;
          ref.zerarAcumBtn.hidden = d.poAcumulado <= 0;
        } else {
          ref.acumSpan.textContent = '';
          ref.retirarBtn.hidden = true;
          ref.zerarAcumBtn.hidden = true;
        }
      }
    });

    // Condensado Arcano
    var condProg = avancarDiasCondensado(state.condensadoRaridade || 'comum', state.condensadoDias || 0, 0);
    var cond = condProg.raridade;
    condensadoSelect.value = cond.id;
    if (condensadoCounterEl) {
      condensadoCounterEl.textContent = condProg.pronto ? 'Pronta! (' + cond.dias + '/' + cond.dias + 'd)' : (condProg.diasDepois + ' / ' + cond.dias + ' dias');
    }
    if (condGuardarBtn) condGuardarBtn.hidden = !condProg.pronto;
    condensadoInfoEl.innerHTML = '';
    var cBox = document.createElement('div');
    cBox.className = 'coz-sel-card';
    cBox.innerHTML = '<div class="coz-sel-head"><span class="coz-sel-title">Poção ' + cond.nome + '</span><span class="coz-grau">' + (condProg.pronto ? 'Pronta para retirar' : 'Faltam ' + condProg.restante + 'd') + '</span></div>' +
      '<p class="coz-sel-desc">Tempo total: <strong>' + cond.texto + '</strong>. Apenas 1 poção replicada por vez. Após retirar do barril, precisa ser ingerida em até <strong>10 minutos</strong> ou perde o efeito mágico (p. 38).</p>';
    condensadoInfoEl.appendChild(cBox);

    // Mini Chef + Menu do Caos
    var mc = calcMiniChef(state.nivel);
    if (miniChefLimparBtn) miniChefLimparBtn.hidden = !state.miniChefPrato;
    miniChefCardEl.innerHTML = '';
    var mcBox = document.createElement('div');
    mcBox.className = 'coz-sel-card';
    var statsHtml = '<div class="coz-stats-grid">' +
      Object.keys(mc.atributos).map(function (k) {
        return '<div class="coz-stat-cell"><strong>' + k + '</strong><span>' + mc.atributos[k] + '</span></div>';
      }).join('') + '</div>';
    mcBox.innerHTML = '<div class="coz-sel-head"><span class="coz-sel-title">Homúnculo Culinário (nv. ' + clampNivel(state.nivel) + ')</span><span class="coz-grau">CA ' + mc.ca + ' · ' + mc.pv + ' PV · BP +' + mc.bp + '</span></div>' +
      statsHtml +
      '<p class="coz-sel-desc"><strong>Deslocamento:</strong> ' + mc.deslocamento + ' · <strong>Mordida:</strong> ' + mc.mordida + '</p>' +
      '<p class="coz-sel-desc"><strong>Imunidades:</strong> ' + mc.imunidadesDano + ' (dano); ' + mc.imunidadesCondicao + ' (condição) · <strong>Sentidos:</strong> ' + mc.sentidos + '</p>' +
      '<p class="coz-sel-desc"><strong>Vínculo Telepático:</strong> ' + mc.vinculo + '.</p>' +
      '<p class="coz-sel-desc">Criação: <strong>25 PO</strong>, <strong>4h</strong> e 1 Refeição Mágica (libera um espaço de refeição ativa).</p>';
    if (state.miniChefPrato && state.miniChefPrato.mutacoes && state.miniChefPrato.mutacoes.length) {
      var pPrato = document.createElement('p');
      pPrato.className = 'coz-sel-desc';
      var stPrato = document.createElement('strong');
      stPrato.textContent = 'Prato vinculado (' + String(state.miniChefPrato.nome || 'Refeição Mágica') + '): ';
      pPrato.appendChild(stPrato);
      pPrato.appendChild(document.createTextNode(state.miniChefPrato.mutacoes.join(', ') + ' '));
      var emPrato = document.createElement('em');
      emPrato.textContent = '(permanentes; usos voltam em descanso curto).';
      pPrato.appendChild(emPrato);
      mcBox.appendChild(pPrato);
    }
    var pNotaMc = document.createElement('p');
    pNotaMc.className = 'mao-obra-note';
    pNotaMc.textContent = mc.notaTamanho;
    mcBox.appendChild(pNotaMc);
    miniChefCardEl.appendChild(mcBox);
    renderMenuCaos();

    var nvAtual = clampNivel(state.nivel);
    renderUsosAcougueiro(isProg ? (hab.tem('acougueiro', 10) ? nvAtual : 0) : nvAtual);
    renderTaticoArquetipo(acougueiroTaticoEl, 'acougueiro');
    renderArquetipoCard(acougueiroCardEl, 'acougueiro', isProg);
    renderUsosHells(nvAtual, isProg);
    renderTaticoArquetipo(hellsTaticoEl, 'hells_kitchen');
    renderArquetipoCard(hellsCardEl, 'hells_kitchen', isProg);

    // Painel lateral contextual para a Aba 3
    if (especAtual === 'mixologista') {
      resultLabel.textContent = 'Barril Arcano (cota diária)';
      resultEl.innerHTML = htmlMoeda(barrilRes.totalPoDia);
      cbLabel.textContent = 'Barril Arcano';
      cbValue.textContent = fmtMoeda(barrilRes.totalPoDia);
      kpiTimeLabelEl.textContent = 'Peso do barril';
      resultTimeEl.textContent = fmtKg(barrilRes.pesoKg);
      resultTimeSubEl.textContent = '· ' + fmt(barrilRes.litrosTotais) + ' / 40 L';
      cbTime.textContent = fmtKg(barrilRes.pesoKg) + ' · ' + fmt(barrilRes.litrosTotais) + ' L';
      resultPropsEl.innerHTML = '';
      resultPropsEl.hidden = false;
      resultPropsEl.appendChild(propChip('Restante/dia', fmtMoeda(barrilRes.restantePoDia)));
      resultPropsEl.appendChild(propChip('Condensado (' + cond.nome + ')', cond.texto));
      breakdownEl.innerHTML = '';
      breakdownEl.appendChild(bRow('Limite diário compartilhado', '50 PO'));
      breakdownEl.appendChild(bRow('Alocado nos 8 compartimentos', fmtMoeda(barrilRes.totalPoDia)));
      breakdownEl.appendChild(bRow('Peso total (1 kg/L)', fmtKg(barrilRes.pesoKg), true));
    } else if (especAtual === 'exotico') {
      resultLabel.textContent = 'Mini Chef (nv. ' + clampNivel(state.nivel) + ')';
      resultEl.textContent = 'CA ' + mc.ca + ' · ' + mc.pv + ' PV';
      cbLabel.textContent = 'Mini Chef';
      cbValue.textContent = 'CA ' + mc.ca + ' · ' + mc.pv + ' PV';
      kpiTimeLabelEl.textContent = 'Criação';
      resultTimeEl.textContent = '25 PO';
      resultTimeSubEl.textContent = '· 4h + 1 refeição';
      cbTime.textContent = '25 PO · 4h';
      resultPropsEl.innerHTML = '';
      resultPropsEl.hidden = false;
      resultPropsEl.appendChild(propChip('Bônus Prof.', '+' + mc.bp));
      resultPropsEl.appendChild(propChip('Gororoba', '2–3 (+1) · 4–5 (+2) · 6+ (+3)'));
      breakdownEl.innerHTML = '';
      breakdownEl.appendChild(bRow('Custo do Mini Chef', '25 PO'));
      breakdownEl.appendChild(bRow('Tempo de criação', '4h'));
      breakdownEl.appendChild(bRow('Espaço de refeição', 'Liberado ao criar', true));
    } else {
      var resArq = calcArquetipoResumo(especAtual, state.nivel, isProg ? state : null);
      var isAc = especAtual === 'acougueiro';
      resultLabel.textContent = resArq.arquetipo.nome + ' (nv. ' + resArq.nivel + ')';
      resultEl.textContent = isAc ? ('Crítico ' + resArq.numeros.critico) : (resArq.numeros.danoFogoChurrasco ? ('Churrasco ' + resArq.numeros.danoFogoChurrasco + ' fogo') : 'Demonologia');
      cbLabel.textContent = resArq.arquetipo.nome;
      cbValue.textContent = resultEl.textContent;
      kpiTimeLabelEl.textContent = 'Habilidades ativas';
      resultTimeEl.textContent = resArq.ativas.length + ' / 4';
      resultTimeSubEl.textContent = '· ' + resArq.arquetipo.pagina;
      cbTime.textContent = resultTimeEl.textContent;
      resultPropsEl.innerHTML = '';
      resultPropsEl.hidden = false;
      resultPropsEl.appendChild(propChip('CD Degustação', String(cdDegustacao(state))));
      if (isAc && resArq.numeros.esquentarMetalUsos) resultPropsEl.appendChild(propChip('Esquentar Metal', '3×/DL'));
      if (!isAc && resArq.numeros.demonologiaRecarga) resultPropsEl.appendChild(propChip('Demonologia', resArq.numeros.demonologiaRecarga));
      breakdownEl.innerHTML = '';
      resArq.ativas.forEach(function (h) { breakdownEl.appendChild(bRow('Nv. ' + h.nivel, h.nome)); });
    }
  }
