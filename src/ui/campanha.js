  // Múltiplos Personagens, Mesas locais, Pacote da Mesa, link ?p=, Trava entre abas, Modo Sessão e Diário
  var PERSONAGENS_KEY = 'cozinheiro-personagens-v1';
  var MESAS_KEY = 'cozinheiro-mesas-v1';
  var PERS_ATIVO_KEY = 'cozinheiro-personagem-ativo-v1';
  var DIARIO_KEY = 'cozinheiro-diario-v1';
  var SESSAO_KEY = 'cozinheiro-sessao-ativa-v1';

  var mesas = [];
  var personagens = [];
  var personagemAtivoId = '';
  var diario = [];
  var sessaoAtiva = null;
  var persTab = 'personagens';
  var persCorNova = PERSONAGEM_CORES[0];
  var ultimoFocoPers = null;

  var persBtn = document.getElementById('pers-btn');
  var persDotEl = document.getElementById('pers-dot');
  var persBtnNomeEl = document.getElementById('pers-btn-nome');
  var sessaoBtn = document.getElementById('sessao-btn');
  var persDlg = document.getElementById('personagens-dialog');
  var persClose = document.getElementById('personagens-close');
  var persTabBtns = Array.prototype.slice.call(document.querySelectorAll('#pers-tabs [data-pers-tab]'));
  var persViewPers = document.getElementById('pers-view-personagens');
  var persViewMesas = document.getElementById('pers-view-mesas');
  var persShareBtn = document.getElementById('pers-share-btn');
  var persCartaoBtn = document.getElementById('pers-cartao-btn');
  var persNovoNomeIn = document.getElementById('pers-novo-nome');
  var persNovoCorBtns = Array.prototype.slice.call(document.querySelectorAll('#pers-novo-cores [data-pers-cor]'));
  var persNovoAddBtn = document.getElementById('pers-novo-add-btn');
  var persListEl = document.getElementById('pers-list');
  var persTransfBox = document.getElementById('pers-transf-box');
  var persTransfDest = document.getElementById('pers-transf-dest');
  var persTransfOuro = document.getElementById('pers-transf-ouro');
  var persTransfPrato = document.getElementById('pers-transf-prato');
  var persTransfFrasco = document.getElementById('pers-transf-frasco');
  var persTransfBtn = document.getElementById('pers-transf-btn');

  var mesaNovaNomeIn = document.getElementById('mesa-nova-nome');
  var mesaNovaAddBtn = document.getElementById('mesa-nova-add-btn');
  var mesaExportBtn = document.getElementById('mesa-export-btn');
  var mesaImportBtn = document.getElementById('mesa-import-btn');
  var mesaImportFile = document.getElementById('mesa-import-file');
  var mesaListEl = document.getElementById('mesa-list');
  var campanhaExportBtn = document.getElementById('campanha-export-btn');
  var campanhaImportBtn = document.getElementById('campanha-import-btn');
  var campanhaImportFile = document.getElementById('campanha-import-file');
  var statsBodyEl = document.getElementById('coz-stats-body');
  var statsBadgeEl = document.getElementById('coz-stats-badge');

  var diarioCountEl = document.getElementById('coz-diario-count');
  var sessaoStatusEl = document.getElementById('coz-sessao-status');
  var sessaoToggleBtn = document.getElementById('coz-sessao-toggle-btn');
  var diarioTituloIn = document.getElementById('coz-diario-titulo');
  var diarioNotasIn = document.getElementById('coz-diario-notas');
  var diarioAddBtn = document.getElementById('coz-diario-add-btn');
  var diarioListEl = document.getElementById('coz-diario-list');

  // Trava entre abas: evita sobrescrever dados editados em outra aba aberta
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', function (ev) {
      if (!ev || !ev.key) return;
      if (ev.key === PERSONAGENS_KEY || ev.key === MESAS_KEY || ev.key === PERS_ATIVO_KEY) {
        window._storageFrozen = true;
        showToast(
          'Personagens ou Mesas foram alterados em outra aba. Recarregue para sincronizar.',
          'Recarregar',
          function () { window.location.reload(); },
          15000
        );
      }
    });
  }

  function personagemAtivo() {
    for (var i = 0; i < personagens.length; i++) {
      if (personagens[i].id === personagemAtivoId) return personagens[i];
    }
    return personagens[0] || null;
  }

  function mesaPorId(id) {
    for (var i = 0; i < mesas.length; i++) {
      if (mesas[i].id === id) return mesas[i];
    }
    return mesas[0] || null;
  }

  function mesaAtiva() {
    var p = personagemAtivo();
    return mesaPorId(p ? p.mesaId : '');
  }

  function coletarDadosPersonagemAtual() {
    return {
      state: JSON.parse(JSON.stringify(state)),
      cardapio: JSON.parse(JSON.stringify(cardapio)),
      despensa: JSON.parse(JSON.stringify(despensa)),
      estoqueRamos: JSON.parse(JSON.stringify(estoqueRamos)),
      receitas: JSON.parse(JSON.stringify(receitas)),
      grupo: JSON.parse(JSON.stringify(grupo)),
      carteira: JSON.parse(JSON.stringify(carteira)),
      caderno: JSON.parse(JSON.stringify(caderno)),
      frascos: typeof frascos !== 'undefined' ? JSON.parse(JSON.stringify(frascos)) : [],
      diario: JSON.parse(JSON.stringify(diario)),
      sessaoAtiva: sessaoAtiva ? JSON.parse(JSON.stringify(sessaoAtiva)) : null
    };
  }

  function persistirCampanha() {
    var p = personagemAtivo();
    if (p) p.dados = coletarDadosPersonagemAtual();
    var m = mesaAtiva();
    if (m) {
      m.homebrewCriaturas = JSON.parse(JSON.stringify(homebrewCriaturas));
      m.regrasCasa = JSON.parse(JSON.stringify(regrasCasa));
      if (typeof EDITOR_OVERRIDES !== 'undefined') m.editorOverrides = JSON.parse(JSON.stringify(EDITOR_OVERRIDES));
    }
    safeStorageSet(MESAS_KEY, JSON.stringify(mesas));
    safeStorageSet(PERSONAGENS_KEY, JSON.stringify(personagens));
    if (p) safeStorageSet(PERS_ATIVO_KEY, p.id);
    safeStorageSet(DIARIO_KEY, JSON.stringify(diario));
    if (sessaoAtiva) safeStorageSet(SESSAO_KEY, JSON.stringify(sessaoAtiva));
    else { try { localStorage.removeItem(SESSAO_KEY); } catch (e) {} }
  }

  function aplicarPersonagemNaTela(p) {
    if (!p) return;
    personagemAtivoId = p.id;
    var d = p.dados || {};
    state = mergeEstado(d.state || estadoPadrao());
    cardapio = Array.isArray(d.cardapio) ? JSON.parse(JSON.stringify(d.cardapio)) : [];
    despensa = Array.isArray(d.despensa) ? JSON.parse(JSON.stringify(d.despensa)) : [];
    estoqueRamos = Object.assign(estoqueRamosVazio(), d.estoqueRamos || {});
    receitas = Array.isArray(d.receitas) ? JSON.parse(JSON.stringify(d.receitas)) : [];
    grupo = Array.isArray(d.grupo) ? JSON.parse(JSON.stringify(d.grupo)) : [];
    carteira = sanitizarCarteira(d.carteira || carteiraPadrao());
    caderno = sanitizarCaderno(d.caderno || cadernoPadrao());
    if (typeof frascos !== 'undefined') frascos = sanitizarFrascos(d.frascos || []);
    diario = sanitizarDiario(d.diario || []);
    sessaoAtiva = d.sessaoAtiva || null;

    var m = mesaPorId(p.mesaId);
    if (m) {
      p.mesaId = m.id;
      homebrewCriaturas = Array.isArray(m.homebrewCriaturas) ? JSON.parse(JSON.stringify(m.homebrewCriaturas)) : [];
      regrasCasa = sanitizarRegrasCasa(m.regrasCasa || regrasCasaPadrao());
      if (typeof EDITOR_OVERRIDES !== 'undefined' && typeof sanitizarEditorOverrides === 'function') {
        EDITOR_OVERRIDES = sanitizarEditorOverrides(m.editorOverrides || editorOverridesVazio());
      }
    }

    saveState();
    saveCardapio();
    saveDespensa();
    saveEstoqueRamos();
    saveReceitas();
    saveGrupo();
    saveHomebrewCriaturas();
    saveCarteira();
    saveCaderno();
    if (typeof saveFrascos === 'function') saveFrascos();
    saveRegrasCasa();
    if (typeof saveEditorOverrides === 'function') saveEditorOverrides();
    safeStorageSet(PERS_ATIVO_KEY, p.id);
    safeStorageSet(DIARIO_KEY, JSON.stringify(diario));
    if (sessaoAtiva) safeStorageSet(SESSAO_KEY, JSON.stringify(sessaoAtiva));
    else { try { localStorage.removeItem(SESSAO_KEY); } catch (e) {} }

    hydrateForm();
    renderCardapio();
    renderDespensaLista();
    renderEstoqueRamos();
    renderReceitas();
    renderGrupo();
    renderHomebrewLista();
    renderCarteira();
    renderCaderno();
    if (typeof renderFrascos === 'function') renderFrascos();
    renderRegrasCasa();
    if (typeof renderEditorUI === 'function') renderEditorUI();
    renderCampanhaUI();
  }

  function loadCampanha() {
    try {
      var rawD = localStorage.getItem(DIARIO_KEY);
      diario = rawD ? sanitizarDiario(JSON.parse(rawD)) : [];
    } catch (e) { diario = []; }
    try {
      var rawS = localStorage.getItem(SESSAO_KEY);
      sessaoAtiva = rawS ? JSON.parse(rawS) : null;
    } catch (e) { sessaoAtiva = null; }

    var rawMesas = null;
    var rawPers = null;
    var rawAtivo = '';
    try {
      rawMesas = JSON.parse(localStorage.getItem(MESAS_KEY) || 'null');
      rawPers = JSON.parse(localStorage.getItem(PERSONAGENS_KEY) || 'null');
      rawAtivo = localStorage.getItem(PERS_ATIVO_KEY) || '';
    } catch (e) {}

    if (!Array.isArray(rawMesas) || !rawMesas.length) {
      mesas = [criarMesaObj('Mesa Principal', homebrewCriaturas, regrasCasa, typeof EDITOR_OVERRIDES !== 'undefined' ? EDITOR_OVERRIDES : null)];
    } else {
      mesas = sanitizarMesas(rawMesas);
    }

    if (!Array.isArray(rawPers) || !rawPers.length) {
      var p0 = criarPersonagemObj('Cozinheiro Principal', PERSONAGEM_CORES[0], mesas[0].id, coletarDadosPersonagemAtual());
      personagens = [p0];
      personagemAtivoId = p0.id;
      persistirCampanha();
    } else {
      personagens = sanitizarPersonagens(rawPers, mesas[0].id);
      personagemAtivoId = rawAtivo && personagens.some(function (x) { return x.id === rawAtivo; })
        ? rawAtivo
        : personagens[0].id;
    }
    renderCampanhaUI();
  }

  function renderCampanhaUI() {
    var p = personagemAtivo();
    var m = mesaAtiva();
    if (persBtnNomeEl && p) persBtnNomeEl.textContent = p.nome;
    if (persDotEl && p) {
      persDotEl.style.setProperty('--pers-cor', p.cor);
      persDotEl.textContent = (String(p.nome || '').trim().charAt(0) || '?').toUpperCase();
    }
    var persMetaEl = document.getElementById('pers-btn-meta');
    if (persMetaEl) {
      var nvMeta = typeof clampNivel === 'function' && state ? clampNivel(state.nivel) : 1;
      persMetaEl.textContent = (mesas.length > 1 && m ? m.nome + ' · ' : '') + 'Nv ' + nvMeta;
    }
    if (persBtn && p) {
      persBtn.style.setProperty('--pers-cor', p.cor);
      persBtn.title = p.nome + (m ? ' · ' + m.nome : '') + ' (Alt+P)';
    }

    var ativa = !!sessaoAtiva;
    if (sessaoBtn) {
      sessaoBtn.classList.toggle('is-active', ativa);
      sessaoBtn.textContent = ativa ? 'Sessão ativa' : 'Iniciar sessão';
    }
    if (sessaoToggleBtn) {
      sessaoToggleBtn.textContent = ativa ? 'Encerrar sessão' : 'Iniciar sessão';
    }
    if (sessaoStatusEl) {
      sessaoStatusEl.textContent = ativa
        ? ('Sessão iniciada em ' + (fmtDataBackup(sessaoAtiva.tsInicio) || 'agora') + '. Clique em Encerrar para gerar o resumo automático.')
        : 'Nenhuma sessão ativa no momento.';
    }

    renderDiario();
    renderEstatisticas();
    if (persDlg && persDlg.open) {
      renderPersonagensLista();
      renderMesasLista();
    }
  }

  function renderEstatisticas() {
    if (!statsBodyEl) return;
    var st = calcEstatisticasCozinheiro({
      state: state,
      carteira: carteira,
      diario: diario,
      cardapio: cardapio,
      receitas: receitas,
      despensa: despensa,
      estoqueRamos: estoqueRamos,
      frascos: typeof frascos !== 'undefined' ? frascos : []
    });
    if (statsBadgeEl) statsBadgeEl.textContent = st.sessoes + (st.sessoes === 1 ? ' sessão' : ' sessões');
    var linhas = [
      ['Sessões no Diário', String(st.sessoes)],
      ['Total ganho / gasto na Carteira', '+' + fmtMoeda(st.totalGanhosPo) + ' / −' + fmtMoeda(st.totalGastosPo)],
      ['Cardápio / Receitas favoritas', st.pratosCardapio + ' / ' + st.receitasSalvas],
      ['Despensa / Ramos / Frascos', st.criaturasDespensa + ' criaturas · ' + st.totalRamos + ' ramos · ' + st.totalFrascos + ' frascos'],
      ['Criatura mais usada', st.topCriatura],
      ['Mutação favorita', st.topMutacao]
    ];
    statsBodyEl.innerHTML = '';
    linhas.forEach(function (pair) {
      var r = document.createElement('div');
      r.className = 'diag-row';
      var s1 = document.createElement('span');
      s1.textContent = pair[0];
      var s2 = document.createElement('strong');
      s2.textContent = pair[1];
      r.appendChild(s1);
      r.appendChild(s2);
      statsBodyEl.appendChild(r);
    });
  }

  function renderDiario() {
    if (diarioCountEl) diarioCountEl.textContent = diario.length + (diario.length === 1 ? ' sessão' : ' sessões');
    if (!diarioListEl) return;
    diarioListEl.innerHTML = '';
    if (!diario.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.style.margin = '0';
      p.textContent = 'Nenhuma sessão registrada ainda. Use "Iniciar sessão" acima ou registre manualmente.';
      diarioListEl.appendChild(p);
      return;
    }
    diario.forEach(function (entry, idx) {
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';
      var title = document.createElement('span');
      title.className = 'coz-sel-title';
      title.textContent = entry.titulo + (entry.data ? ' · ' + entry.data : '');

      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      var edBtn = document.createElement('button');
      edBtn.type = 'button';
      edBtn.className = 'btn-ghost li-open-btn';
      edBtn.textContent = 'Editar';
      edBtn.addEventListener('click', function () {
        var existing = card.querySelector('.diario-edit-form');
        if (existing) { existing.remove(); return; }
        var form = document.createElement('div');
        form.className = 'coz-inline-form diario-edit-form';
        form.style.marginTop = '6px';
        var inTit = document.createElement('input');
        inTit.type = 'text';
        inTit.value = entry.titulo || '';
        inTit.setAttribute('aria-label', 'Editar título da sessão');
        var inNot = document.createElement('input');
        inNot.type = 'text';
        inNot.value = entry.notas || '';
        inNot.placeholder = 'Notas da sessão...';
        inNot.setAttribute('aria-label', 'Editar notas da sessão');
        var svBtn = document.createElement('button');
        svBtn.type = 'button';
        svBtn.className = 'btn-ghost btn-strong li-open-btn';
        svBtn.textContent = 'Salvar';
        svBtn.addEventListener('click', function () {
          var prev = JSON.parse(JSON.stringify(diario[idx]));
          diario[idx].titulo = inTit.value.trim() || prev.titulo;
          diario[idx].notas = inNot.value.trim();
          persistirCampanha();
          renderDiario();
          showToast('Sessão atualizada no Diário.', 'Desfazer', function () {
            diario[idx] = prev;
            persistirCampanha();
            renderDiario();
          });
        });
        form.appendChild(inTit);
        form.appendChild(inNot);
        form.appendChild(svBtn);
        card.appendChild(form);
        inTit.focus();
      });
      var cpBtn = document.createElement('button');
      cpBtn.type = 'button';
      cpBtn.className = 'btn-ghost li-open-btn';
      cpBtn.textContent = 'Copiar';
      cpBtn.addEventListener('click', function () {
        var txt = '**' + entry.titulo + '**' + (entry.data ? ' (' + entry.data + ')' : '') +
          (entry.resumo ? '\n• ' + entry.resumo : '') + (entry.notas ? '\n• ' + entry.notas : '');
        copyText(txt, cpBtn, 'Registro copiado!');
      });
      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn-remove';
      rmBtn.style.height = '26px';
      rmBtn.style.width = '26px';
      rmBtn.innerHTML = ICON_X;
      rmBtn.setAttribute('aria-label', 'Remover registro do diário');
      rmBtn.addEventListener('click', function () {
        var rem = diario.splice(idx, 1)[0];
        persistirCampanha();
        renderDiario();
        showToast('Registro removido do Diário.', 'Desfazer', function () {
          diario.splice(idx, 0, rem);
          persistirCampanha();
          renderDiario();
        });
      });
      acts.appendChild(edBtn);
      acts.appendChild(cpBtn);
      acts.appendChild(rmBtn);
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);
      if (entry.resumo) {
        var r = document.createElement('p');
        r.className = 'coz-sel-desc';
        r.textContent = entry.resumo;
        card.appendChild(r);
      }
      if (entry.notas) {
        var n = document.createElement('p');
        n.className = 'coz-sel-desc';
        n.textContent = entry.notas;
        card.appendChild(n);
      }
      diarioListEl.appendChild(card);
    });
  }

  function alternarModoSessao() {
    var ctx = {
      state: state,
      cardapio: cardapio,
      despensa: despensa,
      estoqueRamos: estoqueRamos,
      carteira: carteira
    };
    if (!sessaoAtiva) {
      sessaoAtiva = capturarFotoSessao(ctx);
      persistirCampanha();
      renderCampanhaUI();
      showToast('Modo Sessão iniciado! Quando terminar, clique em "Sessão ativa" para gerar o resumo.');
      return;
    }
    var p = personagemAtivo();
    var res = resumirSessao(sessaoAtiva, ctx, p ? p.nome : 'Cozinheiro');
    var agora = new Date();
    var dataFmt = String(agora.getDate()).padStart(2, '0') + '/' + String(agora.getMonth() + 1).padStart(2, '0') + '/' + agora.getFullYear();
    diario.unshift({
      id: 'dia-' + Date.now().toString(36),
      titulo: 'Sessão #' + (diario.length + 1),
      data: dataFmt,
      resumo: res.resumoTexto,
      notas: ''
    });
    sessaoAtiva = null;
    persistirCampanha();
    renderCampanhaUI();
    showToast('Sessão encerrada: ' + res.resumoTexto, 'Copiar Discord', function () {
      copyText(res.discordTexto, sessaoBtn, 'Resumo da sessão copiado!');
    }, 9000);
  }

  if (sessaoBtn) sessaoBtn.addEventListener('click', alternarModoSessao);
  if (sessaoToggleBtn) sessaoToggleBtn.addEventListener('click', alternarModoSessao);

  if (diarioAddBtn) {
    diarioAddBtn.addEventListener('click', function () {
      var tit = diarioTituloIn ? diarioTituloIn.value.trim() : '';
      var nts = diarioNotasIn ? diarioNotasIn.value.trim() : '';
      if (!tit && !nts) { showToast('Informe um título ou nota para registrar.'); return; }
      var agora = new Date();
      var dataFmt = String(agora.getDate()).padStart(2, '0') + '/' + String(agora.getMonth() + 1).padStart(2, '0') + '/' + agora.getFullYear();
      diario.unshift({
        id: 'dia-' + Date.now().toString(36),
        titulo: tit || ('Sessão #' + (diario.length + 1)),
        data: dataFmt,
        resumo: '',
        notas: nts
      });
      if (diarioTituloIn) diarioTituloIn.value = '';
      if (diarioNotasIn) diarioNotasIn.value = '';
      persistirCampanha();
      renderDiario();
      showToast('Registro adicionado ao Diário.');
    });
  }

  // Modal Personagens & Mesas
  function renderPersonagensLista() {
    if (!persListEl) return;
    persListEl.innerHTML = '';
    personagens.forEach(function (p, idx) {
      var isAtivo = p.id === personagemAtivoId;
      var card = document.createElement('div');
      card.className = 'coz-sel-card' + (isAtivo ? ' pers-card-active' : '');
      var head = document.createElement('div');
      head.className = 'coz-sel-head';

      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      var dot = document.createElement('span');
      dot.className = 'pers-dot';
      dot.style.setProperty('--pers-cor', p.cor);
      title.appendChild(dot);
      title.appendChild(document.createTextNode(p.nome + (isAtivo ? ' (ativo)' : '')));

      var mObj = mesaPorId(p.mesaId);
      var stP = isAtivo ? state : ((p.dados && p.dados.state) || estadoPadrao());
      var tag = document.createElement('span');
      tag.className = 'coz-grau';
      tag.textContent = 'Nv. ' + clampNivel(stP.nivel) + (mObj ? ' · ' + mObj.nome : '');
      title.appendChild(tag);

      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      if (!isAtivo) {
        var useBtn = document.createElement('button');
        useBtn.type = 'button';
        useBtn.className = 'btn-ghost li-open-btn';
        useBtn.textContent = 'Usar';
        useBtn.addEventListener('click', function () {
          persistirCampanha();
          aplicarPersonagemNaTela(p);
          fecharPersonagens();
          showToast('Personagem ativo: ' + p.nome);
        });
        acts.appendChild(useBtn);
      }
      var renBtn = document.createElement('button');
      renBtn.type = 'button';
      renBtn.className = 'btn-ghost li-open-btn';
      renBtn.textContent = 'Editar';
      renBtn.addEventListener('click', function () {
        var existing = card.querySelector('.pers-edit-form');
        if (existing) { existing.remove(); return; }
        var form = document.createElement('div');
        form.className = 'coz-inline-form pers-edit-form';
        form.style.marginTop = '6px';
        var inNm = document.createElement('input');
        inNm.type = 'text';
        inNm.value = p.nome;
        inNm.setAttribute('aria-label', 'Renomear personagem');
        var corBtn = document.createElement('button');
        corBtn.type = 'button';
        corBtn.className = 'btn-ghost li-open-btn';
        var corIdx = Math.max(0, PERSONAGEM_CORES.indexOf(p.cor));
        corBtn.textContent = 'Trocar cor';
        corBtn.addEventListener('click', function () {
          corIdx = (corIdx + 1) % PERSONAGEM_CORES.length;
          dot.style.setProperty('--pers-cor', PERSONAGEM_CORES[corIdx]);
        });
        var svB = document.createElement('button');
        svB.type = 'button';
        svB.className = 'btn-ghost btn-strong li-open-btn';
        svB.textContent = 'Salvar';
        svB.addEventListener('click', function () {
          var prevNm = p.nome;
          var prevCor = p.cor;
          p.nome = inNm.value.trim() || prevNm;
          p.cor = PERSONAGEM_CORES[corIdx];
          persistirCampanha();
          renderCampanhaUI();
          showToast('Personagem atualizado: ' + p.nome, 'Desfazer', function () {
            p.nome = prevNm;
            p.cor = prevCor;
            persistirCampanha();
            renderCampanhaUI();
          });
        });
        form.appendChild(inNm);
        form.appendChild(corBtn);
        form.appendChild(svB);
        card.appendChild(form);
        inNm.focus();
      });
      acts.appendChild(renBtn);
      var dupBtn = document.createElement('button');
      dupBtn.type = 'button';
      dupBtn.className = 'btn-ghost li-open-btn';
      dupBtn.textContent = 'Duplicar';
      dupBtn.addEventListener('click', function () {
        persistirCampanha();
        var copiaDados = JSON.parse(JSON.stringify(isAtivo ? coletarDadosPersonagemAtual() : (p.dados || {})));
        var copia = criarPersonagemObj(p.nome + ' (Cópia)', p.cor, p.mesaId, copiaDados);
        personagens.push(copia);
        persistirCampanha();
        renderPersonagensLista();
        showToast('Personagem duplicado: ' + copia.nome);
      });
      acts.appendChild(dupBtn);
      if (personagens.length > 1) {
        var rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'btn-remove';
        rmBtn.style.height = '26px';
        rmBtn.style.width = '26px';
        rmBtn.innerHTML = ICON_X;
        rmBtn.setAttribute('aria-label', 'Remover personagem ' + p.nome);
        rmBtn.addEventListener('click', function () {
          var prevList = JSON.parse(JSON.stringify(personagens));
          var prevId = personagemAtivoId;
          personagens.splice(idx, 1);
          if (isAtivo) aplicarPersonagemNaTela(personagens[0]);
          persistirCampanha();
          renderPersonagensLista();
          showToast('Personagem removido: ' + p.nome, 'Desfazer', function () {
            personagens = prevList;
            personagemAtivoId = prevId;
            aplicarPersonagemNaTela(personagemAtivo());
            persistirCampanha();
            renderPersonagensLista();
          });
        });
        acts.appendChild(rmBtn);
      }
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);
      persListEl.appendChild(card);
    });
    if (persTransfBox && persTransfDest) {
      var outros = personagens.filter(function (x) { return x.id !== personagemAtivoId; });
      persTransfBox.hidden = !outros.length;
      persTransfDest.innerHTML = '';
      outros.forEach(function (o) {
        var op = document.createElement('option');
        op.value = o.id;
        op.textContent = o.nome;
        persTransfDest.appendChild(op);
      });
      if (persTransfPrato) {
        persTransfPrato.innerHTML = '<option value="">Sem prato</option>';
        (cardapio || []).forEach(function (it, idxC) {
          var opP = document.createElement('option');
          opP.value = String(idxC);
          opP.textContent = it.nome + ' (CD ' + it.cd + ')';
          persTransfPrato.appendChild(opP);
        });
      }
      if (persTransfFrasco) {
        persTransfFrasco.innerHTML = '<option value="">Sem frasco</option>';
        (typeof frascos !== 'undefined' ? frascos : []).forEach(function (fr) {
          var opF = document.createElement('option');
          opF.value = fr.id;
          opF.textContent = fr.nome + ' (' + fr.qtd + '×)';
          persTransfFrasco.appendChild(opF);
        });
      }
    }
  }

  function renderMesasLista() {
    if (!mesaListEl) return;
    mesaListEl.innerHTML = '';
    var pAtivo = personagemAtivo();
    mesas.forEach(function (m) {
      var isAtiva = pAtivo && pAtivo.mesaId === m.id;
      var card = document.createElement('div');
      card.className = 'coz-sel-card' + (isAtiva ? ' pers-card-active' : '');
      var head = document.createElement('div');
      head.className = 'coz-sel-head';
      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      title.textContent = m.nome + (isAtiva ? ' (vinculada)' : '');
      var hbN = isAtiva ? homebrewCriaturas.length : (m.homebrewCriaturas ? m.homebrewCriaturas.length : 0);
      var rcN = regrasCasaAlteradas(isAtiva ? regrasCasa : m.regrasCasa).length;
      var edN = typeof contarEdicoesEditor === 'function' ? contarEdicoesEditor(isAtiva ? EDITOR_OVERRIDES : m.editorOverrides) : 0;
      var tag = document.createElement('span');
      tag.className = 'coz-grau';
      tag.textContent = hbN + ' homebrew · ' + (rcN ? rcN + ' regra(s)' : 'Guia padrão') + (edN ? (' · ' + edN + ' ed.') : '');
      title.appendChild(tag);

      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      if (!isAtiva) {
        var linkBtn = document.createElement('button');
        linkBtn.type = 'button';
        linkBtn.className = 'btn-ghost li-open-btn';
        linkBtn.textContent = 'Usar nesta conta';
        linkBtn.addEventListener('click', function () {
          persistirCampanha();
          if (pAtivo) pAtivo.mesaId = m.id;
          aplicarPersonagemNaTela(pAtivo);
          persistirCampanha();
          renderMesasLista();
          showToast('Personagem vinculado à mesa: ' + m.nome);
        });
        acts.appendChild(linkBtn);
      }
      var renMesaBtn = document.createElement('button');
      renMesaBtn.type = 'button';
      renMesaBtn.className = 'btn-ghost li-open-btn';
      renMesaBtn.textContent = 'Renomear';
      renMesaBtn.addEventListener('click', function () {
        var existing = card.querySelector('.mesa-edit-form');
        if (existing) { existing.remove(); return; }
        var form = document.createElement('div');
        form.className = 'coz-inline-form mesa-edit-form';
        form.style.marginTop = '6px';
        var inNm = document.createElement('input');
        inNm.type = 'text';
        inNm.value = m.nome;
        inNm.setAttribute('aria-label', 'Renomear mesa');
        var svB = document.createElement('button');
        svB.type = 'button';
        svB.className = 'btn-ghost btn-strong li-open-btn';
        svB.textContent = 'Salvar';
        svB.addEventListener('click', function () {
          var prevNm = m.nome;
          m.nome = inNm.value.trim() || prevNm;
          persistirCampanha();
          renderCampanhaUI();
          showToast('Mesa renomeada: ' + m.nome, 'Desfazer', function () {
            m.nome = prevNm;
            persistirCampanha();
            renderCampanhaUI();
          });
        });
        form.appendChild(inNm);
        form.appendChild(svB);
        card.appendChild(form);
        inNm.focus();
      });
      acts.appendChild(renMesaBtn);
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);
      mesaListEl.appendChild(card);
    });
  }

  function setPersTab(t) {
    persTab = t === 'mesas' ? 'mesas' : 'personagens';
    persTabBtns.forEach(function (b) {
      var on = b.dataset.persTab === persTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (persViewPers) persViewPers.hidden = persTab !== 'personagens';
    if (persViewMesas) persViewMesas.hidden = persTab !== 'mesas';
    if (persTab === 'personagens') renderPersonagensLista();
    else renderMesasLista();
  }
  persTabBtns.forEach(function (b) {
    b.addEventListener('click', function () { setPersTab(b.dataset.persTab); });
  });

  function abrirPersonagens(tab, secaoId) {
    if (!persDlg) return;
    persistirCampanha();
    ultimoFocoPers = document.activeElement;
    setPersTab(tab || 'personagens');
    if (!persDlg.open) persDlg.showModal();
    if (secaoId) {
      var det = document.getElementById(secaoId);
      if (det) {
        det.open = true;
        det.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }
  function fecharPersonagens() {
    if (persDlg && persDlg.open) persDlg.close();
  }

  if (persBtn) persBtn.addEventListener('click', function () { abrirPersonagens('personagens'); });
  if (persClose) persClose.addEventListener('click', fecharPersonagens);
  if (persDlg) {
    persDlg.addEventListener('close', function () {
      if (ultimoFocoPers && typeof ultimoFocoPers.focus === 'function') ultimoFocoPers.focus();
    });
    persDlg.addEventListener('click', function (ev) {
      if (ev.target === persDlg) fecharPersonagens();
    });
  }

  persNovoCorBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      persCorNova = b.dataset.persCor || PERSONAGEM_CORES[0];
      persNovoCorBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
    });
  });

  if (persNovoAddBtn) {
    persNovoAddBtn.addEventListener('click', function () {
      var nome = persNovoNomeIn ? persNovoNomeIn.value.trim() : '';
      if (!nome) { showToast('Informe o nome do novo personagem.'); return; }
      persistirCampanha();
      var mAtual = mesaAtiva();
      var novo = criarPersonagemObj(nome, persCorNova, mAtual ? mAtual.id : mesas[0].id, {
        state: estadoPadrao(),
        cardapio: [],
        despensa: [],
        estoqueRamos: estoqueRamosVazio(),
        receitas: [],
        grupo: [],
        carteira: carteiraPadrao(),
        caderno: cadernoPadrao(),
        diario: [],
        sessaoAtiva: null
      });
      personagens.push(novo);
      if (persNovoNomeIn) persNovoNomeIn.value = '';
      aplicarPersonagemNaTela(novo);
      persistirCampanha();
      renderPersonagensLista();
      showToast('Personagem criado e ativado: ' + nome);
    });
  }

  if (mesaNovaAddBtn) {
    mesaNovaAddBtn.addEventListener('click', function () {
      var nome = mesaNovaNomeIn ? mesaNovaNomeIn.value.trim() : '';
      if (!nome) { showToast('Informe o nome da nova Mesa.'); return; }
      persistirCampanha();
      var nova = criarMesaObj(nome, [], regrasCasaPadrao());
      mesas.push(nova);
      if (mesaNovaNomeIn) mesaNovaNomeIn.value = '';
      var pAt = personagemAtivo();
      if (pAt) pAt.mesaId = nova.id;
      aplicarPersonagemNaTela(pAt);
      persistirCampanha();
      renderMesasLista();
      showToast('Mesa criada e vinculada: ' + nome);
    });
  }

  if (mesaExportBtn) {
    mesaExportBtn.addEventListener('click', function () {
      persistirCampanha();
      var m = mesaAtiva();
      var pkt = montarPacoteMesa(m);
      baixarArquivo(new Blob([JSON.stringify(pkt, null, 2)], { type: 'application/json;charset=utf-8' }), 'pacote-mesa-' + normalizeSearch(m.nome).replace(/[^a-z0-9]+/g, '-') + '.json');
      showToast('Pacote da Mesa exportado: ' + m.nome);
    });
  }

  if (mesaImportBtn && mesaImportFile) {
    mesaImportBtn.addEventListener('click', function () { mesaImportFile.click(); });
    mesaImportFile.addEventListener('change', function () {
      var file = mesaImportFile.files && mesaImportFile.files[0];
      mesaImportFile.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var val = validarPacoteMesa(JSON.parse(String(reader.result || '')));
          if (!val.ok) { showToast(val.erro); return; }
          persistirCampanha();
          var nova = criarMesaObj(val.nome, val.homebrewCriaturas, val.regrasCasa, val.editorOverrides);
          mesas.push(nova);
          var pAt = personagemAtivo();
          if (pAt) pAt.mesaId = nova.id;
          aplicarPersonagemNaTela(pAt);
          persistirCampanha();
          renderMesasLista();
          showToast('Pacote da Mesa importado: ' + val.nome);
        } catch (e) {
          showToast('Não foi possível ler o Pacote da Mesa.');
        }
      };
      reader.readAsText(file);
    });
  }

  if (persShareBtn) {
    persShareBtn.addEventListener('click', function () {
      persistirCampanha();
      var p = personagemAtivo();
      var base = /^https?:$/.test(location.protocol) ? (location.origin + location.pathname) : SITE_URL;
      var url = base + '?p=' + codificarLinkPersonagem(p, coletarDadosPersonagemAtual());
      var msg = url.length > 4000
        ? 'Link copiado (longo: ' + url.length + ' caracteres; prefira backup .json).'
        : 'Link do personagem (?p=) copiado!';
      copyText(url, persShareBtn, msg);
    });
  }

  if (persTransfBtn) {
    persTransfBtn.addEventListener('click', function () {
      var destId = persTransfDest ? persTransfDest.value : '';
      var valorPo = num(persTransfOuro ? persTransfOuro.value : 0, 0);
      var pratoVal = persTransfPrato ? persTransfPrato.value : '';
      var frascoVal = persTransfFrasco ? persTransfFrasco.value : '';
      var opts = {};
      if (valorPo > 0) opts.ouroPo = valorPo;
      if (pratoVal !== '') opts.pratoIdx = Number(pratoVal);
      if (frascoVal) opts.frascoId = frascoVal;
      if (!opts.ouroPo && opts.pratoIdx == null && !opts.frascoId) {
        showToast('Escolha um valor em PO, um prato ou um frasco para transferir.');
        return;
      }
      persistirCampanha();
      var origIdx = -1, destIdx = -1;
      personagens.forEach(function (p, i) {
        if (p.id === personagemAtivoId) origIdx = i;
        if (p.id === destId) destIdx = i;
      });
      if (origIdx < 0 || destIdx < 0) return;
      var prevPers = JSON.parse(JSON.stringify(personagens));
      var res = transferirEntrePersonagens(personagens[origIdx], personagens[destIdx], opts);
      if (!res.ok) { showToast(res.erro); return; }
      personagens[origIdx] = res.origem;
      personagens[destIdx] = res.destino;
      carteira = sanitizarCarteira(res.origem.dados.carteira);
      cardapio = Array.isArray(res.origem.dados.cardapio) ? res.origem.dados.cardapio : [];
      if (typeof frascos !== 'undefined') frascos = sanitizarFrascos(res.origem.dados.frascos);
      saveCarteira();
      saveCardapio();
      if (typeof saveFrascos === 'function') saveFrascos();
      renderCarteira();
      renderCardapio();
      if (typeof renderFrascos === 'function') renderFrascos();
      persistirCampanha();
      renderPersonagensLista();
      if (persTransfOuro) persTransfOuro.value = '';
      if (persTransfPrato) persTransfPrato.value = '';
      if (persTransfFrasco) persTransfFrasco.value = '';
      showToast(res.resumo, 'Desfazer', function () {
        personagens = prevPers;
        aplicarPersonagemNaTela(personagemAtivo());
        persistirCampanha();
      }, 8000);
    });
  }

  if (persCartaoBtn) {
    persCartaoBtn.addEventListener('click', function () {
      fecharPersonagens();
      if (typeof abrirCartaoPersonagem === 'function') abrirCartaoPersonagem();
    });
  }

  if (campanhaExportBtn) {
    campanhaExportBtn.addEventListener('click', function () {
      persistirCampanha();
      var pkt = montarPacoteCampanha(personagens, mesas, personagemAtivoId);
      baixarArquivo(new Blob([JSON.stringify(pkt, null, 2)], { type: 'application/json;charset=utf-8' }), 'campanha-cozinheiro-' + Date.now().toString(36) + '.json');
      showToast('Pacote Completo de Campanha exportado (' + personagens.length + ' personagem(ns), ' + mesas.length + ' mesa(s)).');
    });
  }
  if (campanhaImportBtn && campanhaImportFile) {
    campanhaImportBtn.addEventListener('click', function () { campanhaImportFile.click(); });
    campanhaImportFile.addEventListener('change', function () {
      var file = campanhaImportFile.files && campanhaImportFile.files[0];
      campanhaImportFile.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var val = validarPacoteCampanha(JSON.parse(String(reader.result || '')));
          if (!val.ok) { showToast(val.erro); return; }
          if (typeof salvarPontoRecuperacao === 'function') salvarPontoRecuperacao('Antes de importar Pacote de Campanha');
          var prevPers = JSON.parse(JSON.stringify(personagens));
          var prevMesas = JSON.parse(JSON.stringify(mesas));
          var prevAtivo = personagemAtivoId;
          mesas = val.mesas;
          personagens = val.personagens;
          personagemAtivoId = val.personagemAtivoId;
          aplicarPersonagemNaTela(personagemAtivo());
          persistirCampanha();
          renderPersonagensLista();
          renderMesasLista();
          showToast(
            'Campanha importada (' + personagens.length + ' pers., ' + mesas.length + ' mesas)' + (val.checksumOk ? '.' : ' — aviso: checksum alterado.'),
            'Desfazer',
            function () {
              mesas = prevMesas;
              personagens = prevPers;
              personagemAtivoId = prevAtivo;
              aplicarPersonagemNaTela(personagemAtivo());
              persistirCampanha();
              renderPersonagensLista();
              renderMesasLista();
            },
            9000
          );
        } catch (e) {
          showToast('Não foi possível ler o Pacote de Campanha.');
        }
      };
      reader.readAsText(file);
    });
  }

  function checkSharedPersonagem() {
    var q = window.location.search || '';
    var m = q.match(/[?&]p=([^&]*)/);
    if (!m) return;
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch (e) {}
    if (!m[1]) { showToast('Link de personagem inválido ou cortado.'); return; }
    var res = decodificarLinkPersonagem(m[1]);
    if (!res.ok) {
      showToast(res.motivo === 'foreign' ? 'Este link de personagem pertence a outra calculadora.' : 'Link de personagem inválido ou cortado.');
      return;
    }
    var prevPers = JSON.parse(JSON.stringify(personagens));
    var prevId = personagemAtivoId;
    persistirCampanha();
    var mAtual = mesaAtiva();
    var novo = criarPersonagemObj(res.nome, res.cor, mAtual ? mAtual.id : mesas[0].id, {
      state: mergeEstado(res.dados.state),
      cardapio: [],
      despensa: [],
      estoqueRamos: Object.assign(estoqueRamosVazio(), res.dados.estoqueRamos || {}),
      receitas: res.dados.receitas || [],
      grupo: [],
      carteira: sanitizarCarteira(res.dados.carteira),
      caderno: cadernoPadrao(),
      diario: [],
      sessaoAtiva: null
    });
    personagens.push(novo);
    aplicarPersonagemNaTela(novo);
    persistirCampanha();
    showToast('Personagem importado do link: ' + novo.nome, 'Desfazer', function () {
      personagens = prevPers;
      personagemAtivoId = prevId;
      aplicarPersonagemNaTela(personagemAtivo());
      persistirCampanha();
    }, 9000);
  }
