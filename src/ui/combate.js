  // v3.4: Modo Combate — Turno do Cozinheiro (Alt+B)
  var combateBtn = document.getElementById('combate-btn');
  var combateDlg = document.getElementById('combate-dialog');
  var combateClose = document.getElementById('combate-close');
  var combateBodyEl = document.getElementById('combate-body');
  var ultimoFocoCombate = null;

  function renderCombate() {
    if (!combateBodyEl) return;
    combateBodyEl.innerHTML = '';
    var hab = habilidadesArquetipoAtivas(state);
    var isProg = state.modoProgressao !== false;

    // 1. Mini Chef PV atual / máximo (se Exótico nv. 3+ ou Progressão desligada)
    if (!isProg || hab.tem('exotico', 3)) {
      var mc = calcMiniChef(state.nivel);
      var pvAtual = state.miniChefPvAtual == null ? mc.pv : Math.max(0, Math.min(mc.pv, Math.floor(num(state.miniChefPvAtual, mc.pv))));
      var boxMc = document.createElement('div');
      boxMc.className = 'diag-box';
      boxMc.innerHTML = '<h3>Mini Chef (CA ' + mc.ca + ' · BP +' + mc.bp + ')</h3>';
      var rowMc = document.createElement('div');
      rowMc.className = 'coz-sel-head';
      var pvTxt = document.createElement('strong');
      pvTxt.id = 'comb-minichef-pv';
      pvTxt.textContent = pvAtual + ' / ' + mc.pv + ' PV';
      var btnsMc = document.createElement('div');
      btnsMc.className = 'coz-inline-actions';
      [
        { lbl: '−5', d: -5 },
        { lbl: '−1', d: -1 },
        { lbl: '+5', d: 5 },
        { lbl: 'Curar total', d: mc.pv }
      ].forEach(function (op) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-chip';
        b.textContent = op.lbl;
        b.addEventListener('click', function () {
          var novo = Math.max(0, Math.min(mc.pv, pvAtual + op.d));
          state.miniChefPvAtual = novo === mc.pv ? null : novo;
          saveState();
          renderCombate();
        });
        btnsMc.appendChild(b);
      });
      rowMc.appendChild(pvTxt);
      rowMc.appendChild(btnsMc);
      boxMc.appendChild(rowMc);
      combateBodyEl.appendChild(boxMc);
    }

    // 2. Petiscos prontos com -1 rápido
    var boxPet = document.createElement('div');
    boxPet.className = 'diag-box';
    boxPet.innerHTML = '<h3>Petiscos Mágicos na mochila</h3>';
    var petiscos = (cardapio || []).map(function (it, idx) { return { it: it, idx: idx }; }).filter(function (e) {
      return !e.it.feito && (e.it.formato === 'petisco' || /^Petiscos/i.test(e.it.nome || ''));
    });
    if (!petiscos.length) {
      var p0 = document.createElement('p');
      p0.className = 'mao-obra-note';
      p0.style.margin = '0';
      p0.textContent = 'Nenhum lote de petiscos pendente no Cardápio.';
      boxPet.appendChild(p0);
    } else {
      petiscos.forEach(function (e) {
        var row = document.createElement('div');
        row.className = 'diag-row';
        var rest = e.it.petiscosRestantes != null ? e.it.petiscosRestantes : 1;
        var sp = document.createElement('span');
        sp.textContent = e.it.nome + ' (' + rest + ' un. · CD ' + e.it.cd + ')';
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-ghost li-open-btn';
        b.textContent = '−1 usado';
        b.addEventListener('click', function () {
          var prev = JSON.parse(JSON.stringify(cardapio[e.idx]));
          cardapio[e.idx].petiscosRestantes = Math.max(0, rest - 1);
          if (cardapio[e.idx].petiscosRestantes === 0) cardapio[e.idx].feito = true;
          saveCardapio();
          renderCardapio();
          renderCombate();
          showToast('1 petisco usado (' + e.it.nome + ').', 'Desfazer', function () {
            cardapio[e.idx] = prev;
            saveCardapio();
            renderCardapio();
            if (combateDlg && combateDlg.open) renderCombate();
          });
        });
        row.appendChild(sp);
        row.appendChild(b);
        boxPet.appendChild(row);
      });
    }
    combateBodyEl.appendChild(boxPet);

    // 3. Frascos Prontos com -1 rápido
    var boxFr = document.createElement('div');
    boxFr.className = 'diag-box';
    boxFr.innerHTML = '<h3>Frascos Prontos (Barril / Condensado)</h3>';
    if (!frascos || !frascos.length) {
      var pF = document.createElement('p');
      pF.className = 'mao-obra-note';
      pF.style.margin = '0';
      pF.textContent = 'Nenhum frasco pronto na mochila.';
      boxFr.appendChild(pF);
    } else {
      frascos.forEach(function (fr) {
        var row = document.createElement('div');
        row.className = 'diag-row';
        var sp = document.createElement('span');
        sp.textContent = fr.qtd + '× ' + fr.nome + ' (' + fr.origem + ')';
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-ghost li-open-btn';
        b.textContent = '−1 usado';
        b.addEventListener('click', function () {
          var prev = JSON.parse(JSON.stringify(frascos));
          frascos = usarFrascoLista(frascos, fr.id);
          saveFrascos();
          renderFrascos();
          renderCombate();
          showToast('1× ' + fr.nome + ' usado.', 'Desfazer', function () {
            frascos = prev;
            saveFrascos();
            renderFrascos();
            if (combateDlg && combateDlg.open) renderCombate();
          });
        });
        row.appendChild(sp);
        row.appendChild(b);
        boxFr.appendChild(row);
      });
    }
    combateBodyEl.appendChild(boxFr);

    // 4. Efeitos Ativos no Grupo com remoção rápida
    var boxGrp = document.createElement('div');
    boxGrp.className = 'diag-box';
    boxGrp.innerHTML = '<h3>Efeitos Ativos no Grupo</h3>';
    var ativos = (grupo || []).map(function (al, idx) { return { al: al, idx: idx }; }).filter(function (e) {
      return e.al.prato || e.al.bebida;
    });
    if (!ativos.length) {
      var pG = document.createElement('p');
      pG.className = 'mao-obra-note';
      pG.style.margin = '0';
      pG.textContent = 'Nenhum aliado sob efeito de prato ou bebida no momento.';
      boxGrp.appendChild(pG);
    } else {
      ativos.forEach(function (e) {
        var row = document.createElement('div');
        row.className = 'diag-row';
        var sp = document.createElement('span');
        sp.textContent = e.al.nome + ': ' + [e.al.prato, e.al.bebida ? ('Bebida: ' + e.al.bebida) : ''].filter(Boolean).join(' · ');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-reset';
        b.textContent = 'limpar';
        b.addEventListener('click', function () {
          var prev = JSON.parse(JSON.stringify(grupo[e.idx]));
          grupo[e.idx].prato = '';
          grupo[e.idx].pratoDuracao = '';
          grupo[e.idx].bebida = '';
          grupo[e.idx].bebidaDuracao = '';
          saveGrupo();
          renderGrupo();
          renderCombate();
          showToast('Efeitos de ' + e.al.nome + ' removidos.', 'Desfazer', function () {
            grupo[e.idx] = prev;
            saveGrupo();
            renderGrupo();
            if (combateDlg && combateDlg.open) renderCombate();
          });
        });
        row.appendChild(sp);
        row.appendChild(b);
        boxGrp.appendChild(row);
      });
    }
    combateBodyEl.appendChild(boxGrp);
  }

  function abrirCombate() {
    if (!combateDlg) return;
    ultimoFocoCombate = document.activeElement;
    renderCombate();
    combateDlg.showModal();
  }
  function fecharCombate() {
    if (combateDlg && combateDlg.open) combateDlg.close();
  }
  if (combateBtn) combateBtn.addEventListener('click', abrirCombate);
  if (combateClose) combateClose.addEventListener('click', fecharCombate);
  if (combateDlg) {
    combateDlg.addEventListener('close', function () {
      if (ultimoFocoCombate && typeof ultimoFocoCombate.focus === 'function') ultimoFocoCombate.focus();
    });
    combateDlg.addEventListener('click', function (ev) { if (ev.target === combateDlg) fecharCombate(); });
  }
