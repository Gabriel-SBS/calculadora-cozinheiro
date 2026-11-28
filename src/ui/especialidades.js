  var especAtual = 'mixologista';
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
  var barrilListEl = document.getElementById('coz-barril-list');
  var condensadoSelect = document.getElementById('coz-condensado-select');
  var condensadoInfoEl = document.getElementById('coz-condensado-info');
  var miniChefCardEl = document.getElementById('coz-minichef-card');
  var rollCaosBtn = document.getElementById('coz-roll-caos');
  var caosResultEl = document.getElementById('coz-caos-result');
  var caosGridEl = document.getElementById('coz-caos-grid');
  var acougueiroCardEl = document.getElementById('coz-acougueiro-card');
  var hellsCardEl = document.getElementById('coz-hells-card');

  var barrilBuilt = false;
  var barrilRefs = [];
  var ultimoCaosD12 = 0;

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
        var statusSpan = document.createElement('span');
        statusSpan.className = 'coz-grau';
        head.appendChild(numSpan);
        head.appendChild(statusSpan);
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

        g2.appendChild(fLit);
        g2.appendChild(fVol);
        g2.appendChild(lblBarato);
        card.appendChild(g2);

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
          state.barril[idx] = c;
          saveState();
          updateEspecialidades();
        }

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

        barrilListEl.appendChild(card);
        barrilRefs.push({
          card: card, statusSpan: statusSpan, inNome: inNome,
          cmPreco: cmPreco, cmDia: cmDia, inLit: inLit, inVol: inVol, chkBarato: chkBarato
        });
      })(i);
    }
  }

  function hydrateBarril() {
    buildBarrilUI();
    if (!Array.isArray(state.barril) || state.barril.length !== BARRIL_COMPARTIMENTOS) {
      state.barril = estadoPadrao().barril;
    }
    barrilRefs.forEach(function (ref, i) {
      var c = state.barril[i] || compartimentoVazio();
      ref.inNome.value = c.nome || '';
      ref.cmPreco.mostrar(c.preco, c.precoMoeda || 'po');
      ref.cmDia.mostrar(c.poDia, c.poDiaMoeda || 'po');
      ref.inLit.value = c.litros || 0;
      ref.inVol.value = c.volumeUnidade || '';
      ref.chkBarato.checked = !!c.barato;
    });
  }

  function renderArquetipoCard(host, arqId) {
    var res = calcArquetipoResumo(arqId, state.nivel);
    if (!res || !host) return;
    host.innerHTML = '';
    var list = document.createElement('div');
    list.className = 'coz-arq-list';
    res.arquetipo.niveis.forEach(function (h) {
      var ok = res.nivel >= h.nivel;
      var box = document.createElement('div');
      box.className = 'coz-arq-feat' + (ok ? '' : ' is-locked');
      var head = document.createElement('div');
      head.className = 'coz-arq-feat-head';
      var nm = document.createElement('span');
      nm.textContent = h.nome;
      var tg = document.createElement('span');
      tg.className = 'coz-grau';
      tg.textContent = 'Nv. ' + h.nivel + (ok ? ' · ativo' : '');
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
      var div = document.createElement('div');
      div.className = 'coz-caos-row' + (ultimoCaosD12 === row.d12 ? ' is-hit' : '');
      var d = document.createElement('span');
      d.className = 'coz-caos-d';
      d.textContent = String(row.d12);
      var n = document.createElement('span');
      n.textContent = row.nome;
      div.appendChild(d);
      div.appendChild(n);
      caosGridEl.appendChild(div);
    });
  }

  rollCaosBtn.addEventListener('click', function () {
    ultimoCaosD12 = Math.floor(Math.random() * 12) + 1;
    var row = MENU_CAOS_DB[ultimoCaosD12 - 1];
    var t = row.temperoId ? temperoById(row.temperoId) : null;
    caosResultEl.hidden = false;
    caosResultEl.innerHTML = '<strong>d12 = ' + ultimoCaosD12 + ' · ' + row.nome + '</strong>' +
      (t ? '<br>' + t.efeitoRefeicao : '<br>Você escolhe qualquer um dos 11 temperos sem custo de ingredientes.');
    renderMenuCaos();
  });

  condensadoSelect.addEventListener('change', function () {
    state.condensadoRaridade = condensadoSelect.value;
    saveState();
    updateEspecialidades();
  });

  function updateEspecialidades() {
    buildBarrilUI();
    var barrilRes = calcBarril(state.barril);
    var pct = Math.min(100, (barrilRes.totalPoDia / BARRIL_LIMITE_PO_DIA) * 100);
    barrilCounterEl.textContent = fmtMoeda(barrilRes.totalPoDia) + ' / 50 PO/dia';
    barrilCounterEl.classList.toggle('is-over', barrilRes.excedeuLimite);
    barrilBarEl.classList.toggle('is-over', barrilRes.excedeuLimite);
    barrilBarFill.style.width = pct + '%';
    barrilMetaEl.textContent = 'Peso atual: ' + fmtKg(barrilRes.pesoKg) + ' (' + fmt(barrilRes.litrosTotais) + ' / 40 L) · Restam ' + fmtMoeda(barrilRes.restantePoDia) + ' no limite diário · Só líquidos não mágicos; sem efeito em antimagia.';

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
      if (d.cheio) partes.push('Cheio (produção pausada)');
      else if (d.diasUnidade != null) partes.push(d.diasUnidade + (d.diasUnidade === 1 ? ' dia/un.' : ' dias/un.'));
      if (d.diasParaEncher != null) partes.push('enche em ' + d.diasParaEncher + 'd');
      if (!partes.length) partes.push(fmt(d.litros) + ' / 5 L');
      ref.statusSpan.textContent = partes.join(' · ');
    });

    // Condensado Arcano
    var cond = calcCondensado(state.condensadoRaridade || 'comum');
    condensadoSelect.value = cond.id;
    condensadoInfoEl.innerHTML = '';
    var cBox = document.createElement('div');
    cBox.className = 'coz-sel-card';
    cBox.innerHTML = '<div class="coz-sel-head"><span class="coz-sel-title">Poção ' + cond.nome + '</span><span class="coz-grau">' + cond.texto + '</span></div>' +
      '<p class="coz-sel-desc">Apenas 1 poção replicada por vez. Após retirar do barril, precisa ser ingerida em até <strong>10 minutos</strong> ou perde o efeito mágico (p. 38).</p>';
    condensadoInfoEl.appendChild(cBox);

    // Mini Chef + Menu do Caos
    var mc = calcMiniChef(state.nivel);
    miniChefCardEl.innerHTML = '';
    var mcBox = document.createElement('div');
    mcBox.className = 'coz-sel-card';
    mcBox.innerHTML = '<div class="coz-sel-head"><span class="coz-sel-title">Homúnculo Culinário (nv. ' + clampNivel(state.nivel) + ')</span><span class="coz-grau">CA ' + mc.ca + ' · ' + mc.pv + ' PV · BP +' + mc.bp + '</span></div>' +
      '<p class="coz-sel-desc">Criação: <strong>25 PO</strong>, <strong>4h</strong> e 1 Refeição Mágica (libera um espaço de refeição ativa). Herda permanentemente as mutações da refeição usada; usos recuperam em descanso curto. Imune a dano de veneno e condições enfeitiçado/envenenado; Visão no Escuro 18 m.</p>' +
      '<p class="mao-obra-note">' + mc.notaTamanho + '</p>';
    miniChefCardEl.appendChild(mcBox);
    renderMenuCaos();

    renderArquetipoCard(acougueiroCardEl, 'acougueiro');
    renderArquetipoCard(hellsCardEl, 'hells_kitchen');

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
      var resArq = calcArquetipoResumo(especAtual, state.nivel);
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
