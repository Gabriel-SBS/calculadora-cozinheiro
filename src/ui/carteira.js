  // Carteira (PO/PP/PC), Caderno da Cozinha, Resumo pro Mestre e Exportações (.md / .csv)
  var CARTEIRA_KEY = 'cozinheiro-carteira-v1';
  var CADERNO_KEY = 'cozinheiro-caderno-v1';
  var carteira = carteiraPadrao();
  var caderno = cadernoPadrao();
  var cartHistFiltro = 'todos';

  var cartSaldoEl = document.getElementById('coz-carteira-saldo');
  var cartPoIn = document.getElementById('coz-cart-po');
  var cartPpIn = document.getElementById('coz-cart-pp');
  var cartPcIn = document.getElementById('coz-cart-pc');
  var cartTrocoBtn = document.getElementById('coz-cart-troco-btn');
  var cartQuickBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-cart-quick-bar [data-cart-delta]'));
  var cartDeltaVal = document.getElementById('coz-cart-delta-val');
  var cartDeltaMotivo = document.getElementById('coz-cart-delta-motivo');
  var cartDeltaAdd = document.getElementById('coz-cart-delta-add');
  var cartDeltaSub = document.getElementById('coz-cart-delta-sub');
  var cartSaqueVal = document.getElementById('coz-cart-saque-val');
  var cartSaqueN = document.getElementById('coz-cart-saque-n');
  var cartSaqueBtn = document.getElementById('coz-cart-saque-btn');
  var cartSaqueOut = document.getElementById('coz-cart-saque-out');
  var cartHistFiltros = Array.prototype.slice.call(document.querySelectorAll('#coz-cart-hist-filtros [data-cart-filtro]'));
  var cartHistList = document.getElementById('coz-cart-hist-list');

  var cadernoCountEl = document.getElementById('coz-caderno-count');
  var cadernoCharsEl = document.getElementById('coz-caderno-chars');
  var cadernoCopyBtn = document.getElementById('coz-caderno-copy-btn');
  var cadernoToolbarEl = document.getElementById('coz-caderno-toolbar');
  var cadernoPreviewEl = document.getElementById('coz-caderno-preview');
  var cadernoPreviewBtn = document.getElementById('coz-caderno-preview-btn');
  var cadernoNotasEl = document.getElementById('coz-caderno-notas');
  var cadernoEditorCtrl = typeof ligarEditorNotas === 'function' ? ligarEditorNotas({
    textarea: cadernoNotasEl,
    toolbar: cadernoToolbarEl,
    preview: cadernoPreviewEl,
    toggleBtn: cadernoPreviewBtn
  }) : null;
  var cadernoCkIn = document.getElementById('coz-caderno-ck-input');
  var cadernoCkAdd = document.getElementById('coz-caderno-ck-add');
  var cadernoCkList = document.getElementById('coz-caderno-ck-list');

  var resumoMestreBtn = document.getElementById('resumo-mestre-btn');
  var pagarPratoBtn = document.getElementById('coz-pagar-prato-btn');
  var despPagarBtn = document.getElementById('coz-desp-pagar-btn');
  var comprasPagarBtn = document.getElementById('coz-compras-pagar-btn');
  var barrilPagarBtn = document.getElementById('coz-barril-pagar-btn');
  var miniChefPagarBtn = document.getElementById('coz-minichef-pagar-btn');
  var exportMdBtn = document.getElementById('export-md-btn');
  var listaCsvBtn = document.getElementById('lista-csv-btn');
  var despCsvBtn = document.getElementById('coz-desp-csv-btn');

  function loadCarteira() {
    try {
      var raw = localStorage.getItem(CARTEIRA_KEY);
      return raw ? sanitizarCarteira(JSON.parse(raw)) : carteiraPadrao();
    } catch (e) { return carteiraPadrao(); }
  }
  function saveCarteira() {
    safeStorageSet(CARTEIRA_KEY, JSON.stringify(carteira));
  }
  function loadCaderno() {
    try {
      var raw = localStorage.getItem(CADERNO_KEY);
      return raw ? sanitizarCaderno(JSON.parse(raw)) : cadernoPadrao();
    } catch (e) { return cadernoPadrao(); }
  }
  function saveCaderno() {
    safeStorageSet(CADERNO_KEY, JSON.stringify(caderno));
  }

  function renderCarteira() {
    carteira = sanitizarCarteira(carteira);
    var saldoTxt = fmtMoeda(carteiraTotalPo(carteira));
    if (cartSaldoEl) cartSaldoEl.textContent = saldoTxt;
    var fichaOuroEl = document.getElementById('ficha-btn-ouro');
    if (fichaOuroEl) fichaOuroEl.textContent = saldoTxt;
    if (cartPoIn && document.activeElement !== cartPoIn) cartPoIn.value = String(carteira.po);
    if (cartPpIn && document.activeElement !== cartPpIn) cartPpIn.value = String(carteira.pp);
    if (cartPcIn && document.activeElement !== cartPcIn) cartPcIn.value = String(carteira.pc);

    if (!cartHistList) return;
    cartHistList.innerHTML = '';
    var lista = carteira.historico.filter(function (h) {
      return cartHistFiltro === 'todos' || h.tipo === cartHistFiltro;
    });
    if (!lista.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.style.margin = '0';
      p.textContent = 'Nenhuma movimentação registrada ainda.';
      cartHistList.appendChild(p);
      return;
    }
    lista.slice(0, 15).forEach(function (h) {
      var row = document.createElement('div');
      row.className = 'cart-hist-row ' + (h.deltaPo >= 0 ? 'is-ganho' : 'is-gasto');
      var mot = document.createElement('span');
      mot.textContent = h.motivo || (h.deltaPo >= 0 ? 'Entrada' : 'Gasto');
      var val = document.createElement('span');
      val.className = 'ch-val';
      val.textContent = (h.deltaPo >= 0 ? '+' : '−') + fmtMoeda(Math.abs(h.deltaPo));
      row.appendChild(mot);
      row.appendChild(val);
      cartHistList.appendChild(row);
    });
  }

  function aplicarAjusteCarteira(deltaPo, motivo, tipo) {
    var prev = JSON.parse(JSON.stringify(carteira));
    var res = ajustarCarteira(carteira, deltaPo, motivo, tipo);
    if (!res.ok) {
      showToast('Saldo insuficiente na Carteira (faltam ' + fmtMoeda(res.faltaPo) + ').');
      return false;
    }
    carteira = res.carteira;
    saveCarteira();
    renderCarteira();
    showToast(
      (deltaPo >= 0 ? '+' : '−') + fmtMoeda(Math.abs(deltaPo)) + ' (' + motivo + ').',
      'Desfazer',
      function () {
        carteira = prev;
        saveCarteira();
        renderCarteira();
      }
    );
    return true;
  }

  function syncCoinInputs() {
    carteira.po = Math.max(0, Math.floor(num(cartPoIn ? cartPoIn.value : 0, 0)));
    carteira.pp = Math.max(0, Math.floor(num(cartPpIn ? cartPpIn.value : 0, 0)));
    carteira.pc = Math.max(0, Math.floor(num(cartPcIn ? cartPcIn.value : 0, 0)));
    saveCarteira();
    if (cartSaldoEl) cartSaldoEl.textContent = fmtMoeda(carteiraTotalPo(carteira));
  }
  [cartPoIn, cartPpIn, cartPcIn].forEach(function (inp) {
    if (inp) inp.addEventListener('input', syncCoinInputs);
  });

  if (cartTrocoBtn) {
    cartTrocoBtn.addEventListener('click', function () {
      var prev = JSON.parse(JSON.stringify(carteira));
      carteira = converterTrocoCarteira(carteira);
      saveCarteira();
      renderCarteira();
      showToast('Troco convertido: ' + carteira.po + ' PO, ' + carteira.pp + ' PP, ' + carteira.pc + ' PC.', 'Desfazer', function () {
        carteira = prev;
        saveCarteira();
        renderCarteira();
      });
    });
  }

  cartQuickBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = num(btn.dataset.cartDelta, 0);
      aplicarAjusteCarteira(d, d >= 0 ? 'Ajuste rápido' : 'Gasto rápido');
    });
  });

  function runCustomDelta(sinal) {
    var v = num(cartDeltaVal ? cartDeltaVal.value : 0, 0);
    if (v <= 0) { showToast('Informe um valor maior que zero.'); return; }
    var mot = (cartDeltaMotivo && cartDeltaMotivo.value ? cartDeltaMotivo.value.trim() : '') || (sinal > 0 ? 'Ganho' : 'Gasto');
    if (aplicarAjusteCarteira(v * sinal, mot)) {
      if (cartDeltaVal) cartDeltaVal.value = '';
      if (cartDeltaMotivo) cartDeltaMotivo.value = '';
    }
  }
  if (cartDeltaAdd) cartDeltaAdd.addEventListener('click', function () { runCustomDelta(1); });
  if (cartDeltaSub) cartDeltaSub.addEventListener('click', function () { runCustomDelta(-1); });

  if (cartSaqueBtn) {
    cartSaqueBtn.addEventListener('click', function () {
      var tot = num(cartSaqueVal ? cartSaqueVal.value : 0, 0);
      var n = num(cartSaqueN ? cartSaqueN.value : 4, 4);
      if (tot <= 0) { showToast('Informe o valor total do saque em PO.'); return; }
      var div = dividirSaqueCarteira(tot, n);
      if (cartSaqueOut) {
        cartSaqueOut.hidden = false;
        cartSaqueOut.textContent = fmtMoeda(tot) + ' ÷ ' + div.pessoas + ' = ' + fmtMoeda(div.partePo) + ' por pessoa' + (div.restoPc ? ' (sobra ' + div.restoPc + ' PC)' : '') + '.';
      }
      if (div.partePo > 0) {
        aplicarAjusteCarteira(div.partePo, 'Saque dividido (÷' + div.pessoas + ')', 'ganho');
      }
    });
  }

  cartHistFiltros.forEach(function (btn) {
    btn.addEventListener('click', function () {
      cartHistFiltro = btn.dataset.cartFiltro || 'todos';
      cartHistFiltros.forEach(function (x) { x.classList.toggle('active', x === btn); });
      renderCarteira();
    });
  });

  // Caderno da Cozinha
  function renderCaderno() {
    caderno = sanitizarCaderno(caderno);
    if (cadernoNotasEl && document.activeElement !== cadernoNotasEl) cadernoNotasEl.value = caderno.notas;
    if (cadernoCharsEl) cadernoCharsEl.textContent = caderno.notas.length + (caderno.notas.length === 1 ? ' caractere' : ' caracteres');
    if (cadernoEditorCtrl) cadernoEditorCtrl.syncPreview();
    var pend = caderno.checklist.filter(function (it) { return !it.feito; }).length;
    if (cadernoCountEl) cadernoCountEl.textContent = caderno.checklist.length + (caderno.checklist.length === 1 ? ' item' : ' itens') + (pend ? ' (' + pend + ' pendentes)' : '');
    if (!cadernoCkList) return;
    cadernoCkList.innerHTML = '';
    if (!caderno.checklist.length) {
      var li0 = document.createElement('li');
      li0.className = 'mao-obra-note';
      li0.style.margin = '0';
      li0.textContent = 'Nenhum item no checklist ainda.';
      cadernoCkList.appendChild(li0);
      return;
    }
    caderno.checklist.forEach(function (it, idx) {
      var li = document.createElement('li');
      li.className = 'cad-ck-item' + (it.feito ? ' is-done' : '');
      var lbl = document.createElement('label');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!it.feito;
      cb.addEventListener('change', function () {
        caderno.checklist[idx].feito = cb.checked;
        saveCaderno();
        renderCaderno();
      });
      var sp = document.createElement('span');
      sp.textContent = it.texto;
      lbl.appendChild(cb);
      lbl.appendChild(sp);

      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'btn-remove';
      rm.style.height = '26px';
      rm.style.width = '26px';
      rm.innerHTML = ICON_X;
      rm.setAttribute('aria-label', 'Remover lembrete');
      rm.addEventListener('click', function () {
        var rem = caderno.checklist.splice(idx, 1)[0];
        saveCaderno();
        renderCaderno();
        showToast('Item removido do Caderno.', 'Desfazer', function () {
          caderno.checklist.splice(idx, 0, rem);
          saveCaderno();
          renderCaderno();
        });
      });

      li.appendChild(lbl);
      li.appendChild(rm);
      cadernoCkList.appendChild(li);
    });
  }

  if (cadernoNotasEl) {
    cadernoNotasEl.addEventListener('input', function () {
      caderno.notas = cadernoNotasEl.value;
      if (cadernoCharsEl) cadernoCharsEl.textContent = caderno.notas.length + (caderno.notas.length === 1 ? ' caractere' : ' caracteres');
      saveCaderno();
    });
  }
  if (cadernoCopyBtn) {
    cadernoCopyBtn.addEventListener('click', function () {
      var partes = [];
      if (caderno.notas && caderno.notas.trim()) partes.push(caderno.notas.trim());
      if (caderno.checklist && caderno.checklist.length) {
        partes.push('Checklist:\n' + caderno.checklist.map(function (it) { return (it.feito ? '[✓] ' : '[ ] ') + it.texto; }).join('\n'));
      }
      if (!partes.length) { showToast('O caderno está vazio.'); return; }
      copyText(partes.join('\n\n'), cadernoCopyBtn, 'Anotações copiadas.');
    });
  }
  function addChecklistItem() {
    var txt = cadernoCkIn ? cadernoCkIn.value.trim() : '';
    if (!txt) return;
    caderno.checklist.push({ id: 'ck-' + Date.now().toString(36), texto: txt, feito: false });
    if (cadernoCkIn) cadernoCkIn.value = '';
    saveCaderno();
    renderCaderno();
  }
  if (cadernoCkAdd) cadernoCkAdd.addEventListener('click', addChecklistItem);
  if (cadernoCkIn) {
    cadernoCkIn.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); addChecklistItem(); }
    });
  }

  // Botões de pagamento integrado às 3 abas
  if (pagarPratoBtn) {
    pagarPratoBtn.addEventListener('click', function () {
      var calc = calcCozinha(state);
      var custo = calc.custoTemperos.final || 0;
      if (custo <= 0) { showToast('Este prato não tem custo de ramos para pagar.'); return; }
      aplicarAjusteCarteira(-custo, 'Ramos: ' + calc.formatoInfo.nome + (state.criaturaNome ? ' de ' + state.criaturaNome : ''), 'gasto');
    });
  }
  if (despPagarBtn) {
    despPagarBtn.addEventListener('click', function () {
      var c = calcTempero(state.tempId, {
        qtd: state.tempQtd || 1,
        origem: state.tempOrigem || 'comprar-ramos',
        artesao: state.tempArtesao !== false,
        nectarRamos: state.tempNectarRamos
      });
      if (!c || c.final <= 0) { showToast('Este tempero está sem custo em PO na origem atual.'); return; }
      aplicarAjusteCarteira(-c.final, 'Tempero: ' + c.qtd + '× ' + c.tempero.nome, 'gasto');
    });
  }
  if (comprasPagarBtn) {
    comprasPagarBtn.addEventListener('click', function () {
      var listaC = typeof cardapio !== 'undefined' ? cardapio : [];
      var res = calcListaComprasRamos(listaC, estoqueRamos, state ? state.tempArtesao !== false : true);
      if (!res.comprar.length || res.final <= 0) return;
      var prevCart = JSON.parse(JSON.stringify(carteira));
      var prevEst = Object.assign({}, estoqueRamos);
      var pag = ajustarCarteira(carteira, -res.final, 'Compra de ramos p/ Cardápio', 'gasto');
      if (!pag.ok) {
        showToast('Saldo insuficiente na Carteira (faltam ' + fmtMoeda(pag.faltaPo) + ').');
        return;
      }
      carteira = pag.carteira;
      res.comprar.forEach(function (rm) {
        estoqueRamos[rm.id] = (estoqueRamos[rm.id] || 0) + rm.falta;
      });
      saveCarteira();
      saveEstoqueRamos();
      renderCarteira();
      renderEstoqueRamos();
      if (typeof updateCozinha === 'function') updateCozinha();
      showToast('Ramos comprados (' + fmtMoeda(res.final) + ') e somados ao estoque.', 'Desfazer', function () {
        carteira = prevCart;
        estoqueRamos = prevEst;
        saveCarteira();
        saveEstoqueRamos();
        renderCarteira();
        renderEstoqueRamos();
        if (typeof updateCozinha === 'function') updateCozinha();
      }, 8000);
    });
  }
  if (barrilPagarBtn) {
    barrilPagarBtn.addEventListener('click', function () {
      aplicarAjusteCarteira(-50, 'Criação do Barril Arcano (p. 37)', 'gasto');
    });
  }
  if (miniChefPagarBtn) {
    miniChefPagarBtn.addEventListener('click', function () {
      aplicarAjusteCarteira(-25, 'Criação do Mini Chef (p. 35)', 'gasto');
    });
  }

  // Resumo p/ Mestre (Discord)
  if (resumoMestreBtn) {
    resumoMestreBtn.addEventListener('click', function () {
      var txt = gerarResumoMestre({
        state: state,
        carteira: carteira,
        caderno: caderno,
        cardapio: typeof cardapio !== 'undefined' ? cardapio : [],
        grupo: typeof grupo !== 'undefined' ? grupo : [],
        frascos: typeof frascos !== 'undefined' ? frascos : []
      });
      copyText(txt, resumoMestreBtn, 'Resumo pro Mestre copiado!');
    });
  }

  // Exportações Ficha .md e CSV
  function dataArquivoHoje() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  if (exportMdBtn) {
    exportMdBtn.addEventListener('click', function () {
      var md = gerarFichaMarkdown({
        state: state,
        carteira: carteira,
        caderno: caderno,
        cardapio: typeof cardapio !== 'undefined' ? cardapio : [],
        despensa: typeof despensa !== 'undefined' ? despensa : [],
        estoqueRamos: typeof estoqueRamos !== 'undefined' ? estoqueRamos : estoqueRamosVazio(),
        receitas: typeof receitas !== 'undefined' ? receitas : [],
        grupo: typeof grupo !== 'undefined' ? grupo : [],
        frascos: typeof frascos !== 'undefined' ? frascos : []
      });
      baixarArquivo(new Blob([md], { type: 'text/markdown;charset=utf-8' }), 'ficha-cozinheiro-' + dataArquivoHoje() + '.md');
      showToast('Ficha .md exportada.');
    });
  }
  if (listaCsvBtn) {
    listaCsvBtn.addEventListener('click', function () {
      if (!cardapio || !cardapio.length) { showToast('O Cardápio está vazio.'); return; }
      baixarArquivo(new Blob([gerarCsvCardapio(cardapio)], { type: 'text/csv;charset=utf-8' }), 'cardapio-cozinheiro-' + dataArquivoHoje() + '.csv');
      showToast('Cardápio exportado em CSV.');
    });
  }
  if (despCsvBtn) {
    despCsvBtn.addEventListener('click', function () {
      if (!despensa || !despensa.length) { showToast('A Despensa está vazia.'); return; }
      baixarArquivo(new Blob([gerarCsvDespensa(despensa)], { type: 'text/csv;charset=utf-8' }), 'despensa-cozinheiro-' + dataArquivoHoje() + '.csv');
      showToast('Despensa exportada em CSV.');
    });
  }
