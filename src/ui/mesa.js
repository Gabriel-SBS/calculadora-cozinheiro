  // Estoque na Aba Cozinha, Economia de Ação, Livro de Receitas e Efeitos no Grupo
  var RECEITAS_KEY = 'cozinheiro-receitas-v1';
  var GRUPO_KEY = 'cozinheiro-grupo-v1';
  var receitas = [];
  var grupo = [];

  var tempEstoqueBar = document.getElementById('coz-temp-estoque-bar');
  var tempEstoqueMsg = document.getElementById('coz-temp-estoque-msg');
  var tempDescontarBtn = document.getElementById('coz-temp-descontar-btn');
  var economiaBodyEl = document.getElementById('coz-economia-body');
  var receitaNomeInput = document.getElementById('coz-receita-nome');
  var receitaSaveBtn = document.getElementById('coz-receita-save-btn');
  var receitasListEl = document.getElementById('coz-receitas-list');
  var receitasCountEl = document.getElementById('coz-receitas-count');
  var receitasBuscaInput = document.getElementById('coz-receitas-busca');
  if (receitasBuscaInput) receitasBuscaInput.addEventListener('input', renderReceitas);
  var grupoNoteEl = document.getElementById('coz-grupo-note');
  var grupoNomeInput = document.getElementById('coz-grupo-nome');
  var grupoAddBtn = document.getElementById('coz-grupo-add-btn');
  var grupoClearAllBtn = document.getElementById('coz-grupo-clear-all');
  var grupoListEl = document.getElementById('coz-grupo-list');
  var grupoCountEl = document.getElementById('coz-grupo-count');

  function renderRefTabela() {
    if (!refTbodyEl || !state) return;
    var nvAtual = clampNivel(state.nivel);
    refTbodyEl.innerHTML = '';
    COZINHEIRO_NIVEIS.forEach(function (lin) {
      var tr = document.createElement('tr');
      if (lin.nivel === nvAtual) tr.className = 'is-cur';
      tr.innerHTML = '<td>' + lin.nivel + 'º</td><td>+' + lin.bp + '</td><td>' + lin.petiscos + '</td><td>' + (lin.recursos || '—') + '</td>';
      refTbodyEl.appendChild(tr);
    });
  }

  function executarDescanso(tipo) {
    var prevState = JSON.stringify(state);
    var prevGrupo = JSON.stringify(grupo);
    var res = aplicarDescanso(state, tipo);
    state = res.estado;
    var notas = res.resumo.slice();
    if (tipo === 'longo') {
      var limpouGrupo = false;
      grupo.forEach(function (al) {
        if (al.prato || al.bebida) {
          al.prato = '';
          al.pratoDuracao = '';
          al.bebida = '';
          al.bebidaDuracao = '';
          limpouGrupo = true;
        }
      });
      if (limpouGrupo) { saveGrupo(); notas.push('efeitos do grupo limpos'); }
      if (Array.isArray(cardapio)) {
        var petAtivos = cardapio.filter(function (it) { return !it.feito && (it.formato === 'petisco' || /^Petiscos/i.test(it.nome || '')); }).length;
        if (petAtivos > 0) notas.push(petAtivos + ' lote(s) de petiscos no Cardápio (lembre da validade de 24h)');
      }
    }
    saveState();
    hydrateForm();
    renderGrupo();
    var titulo = tipo === 'curto' ? 'Descanso curto aplicado' : 'Descanso longo aplicado (+1 dia)';
    showToast(titulo + (notas.length ? ': ' + notas.join(' · ') + '.' : '.'), 'Desfazer', function () {
      state = JSON.parse(prevState);
      grupo = JSON.parse(prevGrupo);
      saveState();
      saveGrupo();
      hydrateForm();
      renderGrupo();
    }, 8000);
  }
  if (descansoCurtoBtn) descansoCurtoBtn.addEventListener('click', function () { executarDescanso('curto'); });
  if (descansoLongoBtn) descansoLongoBtn.addEventListener('click', function () { executarDescanso('longo'); });

  if (tempDescontarBtn) {
    tempDescontarBtn.addEventListener('click', function () {
      var calc = calcCozinha(state);
      if (!calc.custoTemperos.itens.length || typeof estoqueRamos === 'undefined') return;
      var prev = Object.assign({}, estoqueRamos);
      var res = descontarRamosEstoque(estoqueRamos, calc.custoTemperos.ramosAgregados);
      if (!res.ok) {
        var faltas = res.faltando.map(function (f) {
          var r = RAMOS_MAP[f.id];
          return f.falta + '× ' + (r ? r.nome : f.id);
        }).join(', ');
        showToast('Faltam ramos no estoque: ' + faltas);
        return;
      }
      estoqueRamos = res.novoEstoque;
      if (typeof saveEstoqueRamos === 'function') saveEstoqueRamos();
      if (typeof renderEstoqueRamos === 'function') renderEstoqueRamos();
      updateCozinha();
      showToast('Ramos do prato descontados do estoque.', 'Desfazer', function () {
        estoqueRamos = prev;
        if (typeof saveEstoqueRamos === 'function') saveEstoqueRamos();
        if (typeof renderEstoqueRamos === 'function') renderEstoqueRamos();
        updateCozinha();
      });
    });
  }

  function renderEconomiaAcao() {
    if (!economiaBodyEl || !state) return;
    var eco = calcEconomiaAcao(state);
    economiaBodyEl.innerHTML = '';
    var blocos = [
      { titulo: 'Ação', itens: eco.acao },
      { titulo: 'Ação Bônus', itens: eco.bonus },
      { titulo: 'Ação Livre', itens: eco.livre },
      { titulo: 'Passivo / Crítico', itens: eco.passivo }
    ];
    blocos.forEach(function (bl) {
      if (!bl.itens || !bl.itens.length) return;
      var wrap = document.createElement('div');
      wrap.className = 'coz-eco-group';
      var t = document.createElement('span');
      t.className = 'coz-eco-title';
      t.textContent = bl.titulo;
      var ul = document.createElement('ul');
      ul.className = 'coz-eco-list';
      bl.itens.forEach(function (txt) {
        var li = document.createElement('li');
        li.textContent = txt;
        ul.appendChild(li);
      });
      wrap.appendChild(t);
      wrap.appendChild(ul);
      economiaBodyEl.appendChild(wrap);
    });
  }

  function loadReceitas() {
    try {
      var raw = localStorage.getItem(RECEITAS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function saveReceitas() {
    safeStorageSet(RECEITAS_KEY, JSON.stringify(receitas));
  }
  function renderReceitas() {
    if (!receitasListEl) return;
    if (receitasCountEl) receitasCountEl.textContent = receitas.length + (receitas.length === 1 ? ' salva' : ' salvas');
    if (receitasBuscaInput) receitasBuscaInput.hidden = receitas.length < 2;
    receitasListEl.innerHTML = '';
    if (!receitas.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.textContent = 'Nenhuma receita favorita ainda. Monte um prato acima e salve para reutilizar em 1 clique.';
      receitasListEl.appendChild(p);
      return;
    }
    var termoRec = receitasBuscaInput && receitasBuscaInput.value ? normalizeSearch(receitasBuscaInput.value) : '';
    var filtradas = [];
    receitas.forEach(function (rec, idx) {
      if (!termoRec) { filtradas.push({ rec: rec, idx: idx }); return; }
      var hay = normalizeSearch((rec.nome || '') + ' ' + (rec.resumo || ''));
      if (hay.indexOf(termoRec) !== -1) filtradas.push({ rec: rec, idx: idx });
    });
    if (!filtradas.length) {
      var p2 = document.createElement('p');
      p2.className = 'mao-obra-note';
      p2.textContent = 'Nenhuma receita encontrada para "' + receitasBuscaInput.value.trim() + '".';
      receitasListEl.appendChild(p2);
      return;
    }
    filtradas.forEach(function (entry) {
      var rec = entry.rec;
      var idx = entry.idx;
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';
      var title = document.createElement('span');
      title.className = 'coz-sel-title';
      title.textContent = rec.nome;
      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      var openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn-ghost li-open-btn';
      openBtn.textContent = 'Carregar';
      openBtn.addEventListener('click', function () {
        var keepNivel = state.nivel, keepCon = state.modCon, keepArq = state.arquetipo, keepCam = state.caminho7, keepIni = state.iniciado;
        state = mergeEstado(JSON.parse(JSON.stringify(rec.snapshot)));
        state.nivel = keepNivel;
        state.modCon = keepCon;
        state.arquetipo = keepArq;
        state.caminho7 = keepCam;
        state.iniciado = keepIni;
        saveState();
        hydrateForm();
        showToast('Receita carregada: ' + rec.nome);
      });
      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn-remove';
      rmBtn.style.height = '28px';
      rmBtn.style.width = '28px';
      rmBtn.innerHTML = ICON_X;
      rmBtn.setAttribute('aria-label', 'Remover receita ' + rec.nome);
      rmBtn.addEventListener('click', function () {
        var rem = receitas.splice(idx, 1)[0];
        saveReceitas();
        renderReceitas();
        showToast('Receita removida: ' + rem.nome, 'Desfazer', function () {
          receitas.splice(idx, 0, rem);
          saveReceitas();
          renderReceitas();
        });
      });
      acts.appendChild(openBtn);
      if (typeof adicionarSnapshotAoCardapio === 'function') {
        var addCardBtn = document.createElement('button');
        addCardBtn.type = 'button';
        addCardBtn.className = 'btn-ghost li-open-btn';
        addCardBtn.textContent = '+ Cardápio';
        addCardBtn.addEventListener('click', function () {
          var snap = mergeEstado(JSON.parse(JSON.stringify(rec.snapshot)));
          snap.nivel = state.nivel;
          snap.modCon = state.modCon;
          snap.arquetipo = state.arquetipo;
          snap.caminho7 = state.caminho7;
          snap.iniciado = state.iniciado;
          adicionarSnapshotAoCardapio(snap, rec.nome);
        });
        acts.appendChild(addCardBtn);
      }
      if (rec.snapshot && typeof abrirCartaoPrato === 'function') {
        var recCardBtn = document.createElement('button');
        recCardBtn.type = 'button';
        recCardBtn.className = 'btn-ghost li-open-btn';
        recCardBtn.textContent = 'Cartão';
        recCardBtn.addEventListener('click', function () {
          var snap = mergeEstado(JSON.parse(JSON.stringify(rec.snapshot)));
          snap.nivel = state.nivel;
          snap.modCon = state.modCon;
          snap.arquetipo = state.arquetipo;
          snap.caminho7 = state.caminho7;
          snap.iniciado = state.iniciado;
          abrirCartaoPrato(snap);
        });
        acts.appendChild(recCardBtn);
      }
      acts.appendChild(rmBtn);
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);
      if (rec.resumo) {
        var desc = document.createElement('p');
        desc.className = 'coz-sel-desc';
        desc.textContent = rec.resumo;
        card.appendChild(desc);
      }
      receitasListEl.appendChild(card);
    });
  }
  if (receitaSaveBtn) {
    receitaSaveBtn.addEventListener('click', function () {
      var calc = calcCozinha(state);
      var nome = (receitaNomeInput && receitaNomeInput.value ? receitaNomeInput.value : '').trim();
      if (!nome) nome = calc.formatoInfo.nome + (state.criaturaNome ? ' de ' + state.criaturaNome : '');
      var muts = (state.mutacoes || []).map(function (x) {
        var m = x.id ? mutacaoById(x.id) : null;
        var b = m ? m.nome : (x.customNome || 'Personalizada');
        return x.detalhe && x.detalhe.trim() ? b + ' (' + x.detalhe.trim() + ')' : b;
      });
      var temps = calc.custoTemperos.itens.map(function (ct) { return ct.tempero.nome; });
      receitas.push({
        id: Date.now().toString(36),
        nome: nome,
        resumo: calc.formatoInfo.nome + (muts.length ? ' · ' + muts.join(', ') : '') + (temps.length ? ' · Temperos: ' + temps.join(', ') : ''),
        snapshot: JSON.parse(JSON.stringify(state))
      });
      if (receitaNomeInput) receitaNomeInput.value = '';
      saveReceitas();
      renderReceitas();
      showToast('Receita salva: ' + nome);
    });
  }

  function loadGrupo() {
    try {
      var raw = localStorage.getItem(GRUPO_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function saveGrupo() {
    safeStorageSet(GRUPO_KEY, JSON.stringify(grupo));
  }
  function resumoPratoCurto() {
    var calc = calcCozinha(state);
    var muts = (state.mutacoes || []).map(function (x) {
      var m = x.id ? mutacaoById(x.id) : null;
      var b = m ? m.nome : (x.customNome || 'Personalizada');
      return x.detalhe && x.detalhe.trim() ? b + ' (' + x.detalhe.trim() + ')' : b;
    });
    var nome = calc.formatoInfo.nome + (state.criaturaNome ? ' de ' + state.criaturaNome : '');
    return nome + (muts.length ? ': ' + muts.join(', ') : '');
  }
  function servirPratoNoGrupo(idx, txt, duracao, formato) {
    if (!grupo[idx]) return;
    var sommelier = habilidadesArquetipoAtivas(state).tem('mixologista', 14);
    if (sommelier && formato === 'bebida') {
      grupo[idx].bebida = txt;
      grupo[idx].bebidaDuracao = duracao || '';
    } else {
      grupo[idx].prato = txt;
      grupo[idx].pratoDuracao = duracao || '';
    }
    saveGrupo();
    renderGrupo();
    showToast('Servido para ' + grupo[idx].nome + '.');
  }

  function renderGrupo() {
    if (!grupoListEl || !state) return;
    var sommelier = habilidadesArquetipoAtivas(state).tem('mixologista', 14);
    if (grupoCountEl) grupoCountEl.textContent = grupo.length + (grupo.length === 1 ? ' aliado' : ' aliados');
    if (grupoClearAllBtn) {
      var temAlgumAtivo = grupo.some(function (al) { return !!(al.prato || al.bebida); });
      grupoClearAllBtn.hidden = !temAlgumAtivo;
    }
    if (grupoNoteEl) {
      grupoNoteEl.textContent = sommelier
        ? 'Sommelier ativo (nv. 14+): cada aliado pode manter 1 Refeição/Petisco e 1 Bebida Mágica ao mesmo tempo (p. 38).'
        : 'Quem está sob efeito de qual prato agora — a 2ª refeição substitui a 1ª (p. 31).';
    }
    grupoListEl.innerHTML = '';
    if (!grupo.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.textContent = 'Adicione os membros da party para acompanhar quem está sob efeito de qual prato.';
      grupoListEl.appendChild(p);
      return;
    }
    grupo.forEach(function (al, idx) {
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';
      var title = document.createElement('span');
      title.className = 'coz-sel-title';
      title.textContent = al.nome;
      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      var applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'btn-ghost li-open-btn';
      applyBtn.textContent = 'Servir prato atual';
      applyBtn.addEventListener('click', function () {
        var calc = calcCozinha(state);
        servirPratoNoGrupo(idx, resumoPratoCurto(), calc.formatoInfo.duracao, calc.formatoInfo.formato);
      });
      if (al.prato || al.bebida) {
        var clrBtn = document.createElement('button');
        clrBtn.type = 'button';
        clrBtn.className = 'btn-reset';
        clrBtn.textContent = 'limpar';
        clrBtn.addEventListener('click', function () {
          grupo[idx].prato = '';
          grupo[idx].pratoDuracao = '';
          grupo[idx].bebida = '';
          grupo[idx].bebidaDuracao = '';
          saveGrupo();
          renderGrupo();
        });
        acts.appendChild(clrBtn);
      }
      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn-remove';
      rmBtn.style.height = '28px';
      rmBtn.style.width = '28px';
      rmBtn.innerHTML = ICON_X;
      rmBtn.setAttribute('aria-label', 'Remover aliado ' + al.nome);
      rmBtn.addEventListener('click', function () {
        var rem = grupo.splice(idx, 1)[0];
        saveGrupo();
        renderGrupo();
        if (typeof renderCardapio === 'function' && Array.isArray(cardapio) && cardapio.length) renderCardapio();
        showToast('Aliado removido: ' + rem.nome, 'Desfazer', function () {
          grupo.splice(idx, 0, rem);
          saveGrupo();
          renderGrupo();
          if (typeof renderCardapio === 'function' && Array.isArray(cardapio) && cardapio.length) renderCardapio();
        });
      });
      acts.appendChild(applyBtn);
      acts.appendChild(rmBtn);
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);

      var d1 = document.createElement('p');
      d1.className = 'coz-sel-desc';
      d1.innerHTML = '<strong>Refeição/Petisco:</strong> ';
      d1.appendChild(document.createTextNode(al.prato ? (al.prato + (al.pratoDuracao ? ' · ' + al.pratoDuracao : '')) : 'Nenhum efeito ativo'));
      card.appendChild(d1);
      if (sommelier || al.bebida) {
        var d2 = document.createElement('p');
        d2.className = 'coz-sel-desc';
        d2.innerHTML = '<strong>Bebida (Sommelier):</strong> ';
        d2.appendChild(document.createTextNode(al.bebida ? (al.bebida + (al.bebidaDuracao ? ' · ' + al.bebidaDuracao : '')) : 'Nenhuma bebida ativa'));
        card.appendChild(d2);
      }
      grupoListEl.appendChild(card);
    });
  }
  if (grupoClearAllBtn) {
    grupoClearAllBtn.addEventListener('click', function () {
      var prev = JSON.stringify(grupo);
      grupo.forEach(function (al) {
        al.prato = '';
        al.pratoDuracao = '';
        al.bebida = '';
        al.bebidaDuracao = '';
      });
      saveGrupo();
      renderGrupo();
      showToast('Efeitos ativos de todo o grupo limpos.', 'Desfazer', function () {
        grupo = JSON.parse(prev);
        saveGrupo();
        renderGrupo();
      });
    });
  }
  if (grupoAddBtn) {
    grupoAddBtn.addEventListener('click', function () {
      var nome = (grupoNomeInput && grupoNomeInput.value ? grupoNomeInput.value : '').trim();
      if (!nome) { showToast('Informe o nome do aliado.'); return; }
      grupo.push({ id: Date.now().toString(36), nome: nome, prato: '', pratoDuracao: '', bebida: '', bebidaDuracao: '' });
      if (grupoNomeInput) grupoNomeInput.value = '';
      saveGrupo();
      renderGrupo();
      if (typeof renderCardapio === 'function' && cardapio.length) renderCardapio();
    });
  }
