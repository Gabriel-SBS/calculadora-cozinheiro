  // v3.2: Folha de Impressão (@media print), Planejador de Banquete e Comparador A vs B
  var printFichaBtn = document.getElementById('print-ficha-btn');
  var printSheetEl = document.getElementById('print-sheet');
  var banqueteBtn = document.getElementById('banquete-btn');
  var banqueteDlg = document.getElementById('banquete-dialog');
  var banqueteClose = document.getElementById('banquete-close');
  var banqAliadosIn = document.getElementById('banq-aliados');
  var banqPresetBtns = Array.prototype.slice.call(document.querySelectorAll('#banquete-dialog [data-banq-n]'));
  var banqResumoEl = document.getElementById('banq-resumo');
  var banqAddBtn = document.getElementById('banq-add-btn');

  var compararBtn = document.getElementById('comparar-btn');
  var comparadorDlg = document.getElementById('comparador-dialog');
  var comparadorClose = document.getElementById('comparador-close');
  var compFixarABtn = document.getElementById('comp-fixar-a-btn');
  var compCarregarABtn = document.getElementById('comp-carregar-a-btn');
  var compGridEl = document.getElementById('comp-grid');

  var pratoRefA = null;
  var ultimoFocoBanq = null;
  var ultimoFocoComp = null;

  function escPrint(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function montarFolhaImpressao() {
    if (!printSheetEl) return;
    var p = typeof personagemAtivo === 'function' ? personagemAtivo() : null;
    var calc = calcCozinha(state);
    var nv = clampNivel(state.nivel);
    var prog = progressoNivel(nv, state.iniciado);
    var arqObj = arquetipoById(state.arquetipo);
    var cart = sanitizarCarteira(typeof carteira !== 'undefined' ? carteira : carteiraPadrao());
    var frRes = typeof resumoFrascos === 'function' ? resumoFrascos(typeof frascos !== 'undefined' ? frascos : []) : { totalUnidades: 0, resumoTexto: '' };

    var ramosLinhas = RAMOS_DB
      .filter(function (r) { return (estoqueRamos[r.id] || 0) > 0; })
      .map(function (r) { return '<li>' + escPrint(r.nome) + ': <strong>' + estoqueRamos[r.id] + '</strong></li>'; });

    var cardLinhas = (cardapio || []).map(function (it) {
      return '<li>[' + (it.feito ? 'x' : ' ') + '] <strong>' + escPrint(it.nome) + '</strong> ×' + (it.qtd || 1) + ' (CD ' + it.cd + ') — ' + escPrint(it.detalhes) + '</li>';
    });

    var grpLinhas = (grupo || []).map(function (al) {
      return '<li><strong>' + escPrint(al.nome) + ':</strong> ' + escPrint(al.prato || 'Sem prato') + (al.bebida ? ' | Bebida: ' + escPrint(al.bebida) : '') + '</li>';
    });

    printSheetEl.innerHTML =
      '<h1>' + escPrint(p ? p.nome : 'Cozinha do Cozinheiro') + ' — Nv. ' + nv + (arqObj ? ' · ' + escPrint(arqObj.nome) : '') + '</h1>' +
      '<p><strong>CD de Degustação:</strong> ' + calc.cd + ' (BP +' + prog.bp + ') · <strong>Petiscos:</strong> ' + prog.dadosPetiscos + 'd4 · <strong>Carteira:</strong> ' + escPrint(fmtMoeda(carteiraTotalPo(cart))) + ' (' + cart.po + ' PO, ' + cart.pp + ' PP, ' + cart.pc + ' PC)</p>' +
      '<div class="print-cols">' +
        '<div>' +
          '<h2>Cardápio da Sessão</h2>' +
          (cardLinhas.length ? '<ul>' + cardLinhas.join('') + '</ul>' : '<p>Nenhum prato no cardápio.</p>') +
          '<h2>Efeitos Ativos no Grupo</h2>' +
          (grpLinhas.length ? '<ul>' + grpLinhas.join('') + '</ul>' : '<p>Nenhum aliado cadastrado.</p>') +
        '</div>' +
        '<div>' +
          '<h2>Estoque dos 8 Ramos</h2>' +
          (ramosLinhas.length ? '<ul>' + ramosLinhas.join('') + '</ul>' : '<p>Nenhum ramo em estoque.</p>') +
          '<h2>Frascos Prontos</h2>' +
          (frRes.totalUnidades ? '<p>' + escPrint(frRes.resumoTexto) + ' (' + escPrint(fmtKg(frRes.totalPesoKg)) + ')</p>' : '<p>Nenhum frasco pronto.</p>') +
          '<h2>Caderno</h2>' +
          '<p>' + escPrint((caderno && caderno.notas) ? caderno.notas : 'Sem anotações.') + '</p>' +
        '</div>' +
      '</div>';
  }

  function imprimirFichaMesa() {
    montarFolhaImpressao();
    if (typeof fecharFicha === 'function') fecharFicha();
    setTimeout(function () { window.print(); }, 60);
  }
  if (printFichaBtn) printFichaBtn.addEventListener('click', imprimirFichaMesa);

  // Planejador de Banquete
  function renderBanquete() {
    if (!banqResumoEl) return;
    var n = Math.max(1, Math.min(20, Math.floor(num(banqAliadosIn ? banqAliadosIn.value : 4, 4))));
    var res = calcBanquete(state, n, estoqueRamos);
    banqResumoEl.innerHTML = '';
    var linhas = [
      ['Prato base', res.formatoNome + (state.criaturaNome ? ' de ' + state.criaturaNome : '')],
      ['Lotes / pratos necessários', res.lotes + (res.formato === 'petisco' ? ' lote(s) de petiscos' : ' prato(s)')],
      ['Porções da Despensa', res.porcoesCriatura ? (res.porcoesCriatura + ' porção(ões)') : 'Não consome carne'],
      ['Custo total dos ramos', fmtMoeda(res.custoTotalPo)],
      ['Custo só dos ramos faltantes', fmtMoeda(res.custoFaltantesPo)]
    ];
    linhas.forEach(function (pair) {
      var r = document.createElement('div');
      r.className = 'diag-row';
      r.innerHTML = '<span>' + escPrint(pair[0]) + '</span><strong>' + escPrint(pair[1]) + '</strong>';
      banqResumoEl.appendChild(r);
    });
    if (res.faltandoRamos.length) {
      var pf = document.createElement('p');
      pf.className = 'coz-sel-desc';
      pf.style.margin = '4px 0 0';
      pf.textContent = 'Faltam no estoque: ' + res.faltandoRamos.map(function (f) { return f.falta + '× ' + f.nome; }).join(', ') + '.';
      banqResumoEl.appendChild(pf);
    }
    if (res.excedeLimiteAtivas) {
      var pw = document.createElement('p');
      pw.className = 'coz-sel-desc';
      pw.style.margin = '4px 0 0';
      pw.style.color = 'var(--warn, #d69e2e)';
      pw.textContent = 'Atenção: ' + res.lotes + ' refeições passam do seu limite de ' + res.limiteAtivas + ' ativas ao mesmo tempo.';
      banqResumoEl.appendChild(pw);
    }
  }

  function abrirBanquete() {
    if (!banqueteDlg) return;
    ultimoFocoBanq = document.activeElement;
    renderBanquete();
    banqueteDlg.showModal();
  }
  function fecharBanquete() {
    if (banqueteDlg && banqueteDlg.open) banqueteDlg.close();
  }
  if (banqueteBtn) banqueteBtn.addEventListener('click', abrirBanquete);
  if (banqueteClose) banqueteClose.addEventListener('click', fecharBanquete);
  if (banqueteDlg) {
    banqueteDlg.addEventListener('close', function () {
      if (ultimoFocoBanq && typeof ultimoFocoBanq.focus === 'function') ultimoFocoBanq.focus();
    });
    banqueteDlg.addEventListener('click', function (ev) { if (ev.target === banqueteDlg) fecharBanquete(); });
  }
  if (banqAliadosIn) banqAliadosIn.addEventListener('input', renderBanquete);
  banqPresetBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (banqAliadosIn) banqAliadosIn.value = b.dataset.banqN;
      renderBanquete();
    });
  });
  if (banqAddBtn) {
    banqAddBtn.addEventListener('click', function () {
      var n = Math.max(1, Math.min(20, Math.floor(num(banqAliadosIn ? banqAliadosIn.value : 4, 4))));
      var res = calcBanquete(state, n, estoqueRamos);
      var prev = cardapio.slice();
      var item = pratoAtualResumo();
      item.qtd = res.lotes;
      cardapio.push(item);
      saveCardapio();
      renderCardapio();
      fecharBanquete();
      showToast('Banquete adicionado ao Cardápio: ' + res.lotes + '× ' + item.nome + '.', 'Desfazer', function () {
        cardapio = prev;
        saveCardapio();
        renderCardapio();
      });
    });
  }

  // Comparador A vs B
  function renderComparador() {
    if (!compGridEl) return;
    if (!pratoRefA) pratoRefA = JSON.parse(JSON.stringify(state));
    if (compCarregarABtn) compCarregarABtn.hidden = !pratoRefA;
    var cmp = compararPratos(pratoRefA, state);

    function fmtDelta(n, suf, isMoney) {
      if (n === 0) return 'igual';
      var sinal = n > 0 ? '+' : '−';
      return sinal + (isMoney ? fmtMoeda(Math.abs(n)) : (Math.abs(n) + (suf || '')));
    }

    function cardHtml(rotulo, p, deltas) {
      return '<div class="diag-box">' +
        '<h3>' + escPrint(rotulo) + '</h3>' +
        '<p class="coz-sel-title" style="margin:0 0 4px">' + escPrint(p.nome) + '</p>' +
        '<div class="diag-row"><span>CD de Degustação</span><strong>CD ' + p.cd + (deltas ? ' (' + deltas.cd + ')' : '') + '</strong></div>' +
        '<div class="diag-row"><span>Custo em ramos</span><strong>' + escPrint(fmtMoeda(p.custoPo)) + (deltas ? ' (' + deltas.custo + ')' : '') + '</strong></div>' +
        '<div class="diag-row"><span>Mutações</span><strong>' + p.mutacoesCount + (deltas ? ' (' + deltas.mut + ')' : '') + '</strong></div>' +
        '<div class="diag-row"><span>Temperos</span><strong>' + p.temperosCount + '</strong></div>' +
        '<div class="diag-row"><span>Rende</span><strong>' + escPrint(p.rende) + '</strong></div>' +
        '<div class="diag-row"><span>Duração</span><strong>' + escPrint(p.duracao) + '</strong></div>' +
      '</div>';
    }

    compGridEl.innerHTML =
      cardHtml('Prato A (Referência)', cmp.a, null) +
      cardHtml('Prato B (Atual)', cmp.b, {
        cd: fmtDelta(cmp.diffCd),
        custo: fmtDelta(cmp.diffCustoPo, '', true),
        mut: fmtDelta(cmp.diffMutacoes)
      });
  }

  function abrirComparador() {
    if (!comparadorDlg) return;
    ultimoFocoComp = document.activeElement;
    renderComparador();
    comparadorDlg.showModal();
  }
  function fecharComparador() {
    if (comparadorDlg && comparadorDlg.open) comparadorDlg.close();
  }
  if (compararBtn) compararBtn.addEventListener('click', abrirComparador);
  if (comparadorClose) comparadorClose.addEventListener('click', fecharComparador);
  if (comparadorDlg) {
    comparadorDlg.addEventListener('close', function () {
      if (ultimoFocoComp && typeof ultimoFocoComp.focus === 'function') ultimoFocoComp.focus();
    });
    comparadorDlg.addEventListener('click', function (ev) { if (ev.target === comparadorDlg) fecharComparador(); });
  }
  if (compFixarABtn) {
    compFixarABtn.addEventListener('click', function () {
      pratoRefA = JSON.parse(JSON.stringify(state));
      renderComparador();
      showToast('Prato atual fixado como Referência A.');
    });
  }
  if (compCarregarABtn) {
    compCarregarABtn.addEventListener('click', function () {
      if (!pratoRefA) return;
      state = mergeEstado(JSON.parse(JSON.stringify(pratoRefA)));
      saveState();
      hydrateForm();
      fecharComparador();
      showToast('Prato A carregado no formulário.');
    });
  }
