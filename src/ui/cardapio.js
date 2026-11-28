  var CARDAPIO_KEY = 'cozinheiro-cardapio-v1';
  var cardapio = [];

  var listaSection = document.getElementById('lista-section');
  var listaItemsEl = document.getElementById('lista-items');
  var listaTotalEl = document.getElementById('lista-total');
  var addListaBtn = document.getElementById('add-lista-btn');
  var listaCopyBtn = document.getElementById('lista-copy-btn');
  var listaShareBtn = document.getElementById('lista-share-btn');
  var listaClearDoneBtn = document.getElementById('lista-clear-done-btn');
  var listaClearBtn = document.getElementById('lista-clear-btn');

  function loadCardapio() {
    try {
      var raw = localStorage.getItem(CARDAPIO_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveCardapio() {
    try { localStorage.setItem(CARDAPIO_KEY, JSON.stringify(cardapio)); } catch (e) {}
  }

  function pratoAtualResumo() {
    var calc = calcCozinha(state);
    var nome = calc.formatoInfo.nome + (state.criaturaNome ? ' de ' + state.criaturaNome : '');
    var muts = (state.mutacoes || []).map(function (x) {
      var m = x.id ? mutacaoById(x.id) : null;
      return m ? m.nome : (x.customNome || 'Personalizada');
    });
    var temps = calc.custoTemperos.itens.map(function (ct) { return ct.tempero.nome; });
    return {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      nome: nome,
      cd: calc.cd,
      valor: calc.custoTemperos.final,
      rende: calc.formatoInfo.quantidade,
      detalhes: (muts.length ? 'Mutações: ' + muts.join(', ') : 'Sem mutações') + (temps.length ? ' · Temperos: ' + temps.join(', ') : ''),
      qtd: 1,
      feito: false,
      snapshot: JSON.parse(JSON.stringify(state))
    };
  }

  function renderCardapio() {
    listaSection.hidden = !cardapio.length;
    if (!cardapio.length) return;
    listaItemsEl.innerHTML = '';

    var totalPo = 0, pendPo = 0, feitos = 0;
    cardapio.forEach(function (it, idx) {
      var q = it.qtd || 1;
      var sub = (it.valor || 0) * q;
      totalPo += sub;
      if (it.feito) feitos++; else pendPo += sub;

      var li = document.createElement('li');
      li.className = 'lista-item' + (it.feito ? ' is-done' : '');

      var chk = document.createElement('button');
      chk.type = 'button';
      chk.className = 'li-check' + (it.feito ? ' checked' : '');
      chk.setAttribute('aria-label', it.feito ? 'Desmarcar consumido' : 'Marcar como consumido');
      chk.innerHTML = it.feito ? ICON_CHECK : '';
      chk.addEventListener('click', function () {
        cardapio[idx].feito = !cardapio[idx].feito;
        saveCardapio();
        renderCardapio();
      });

      var info = document.createElement('div');
      info.className = 'li-info';
      var top = document.createElement('div');
      top.className = 'li-name';
      top.textContent = it.nome + ' · CD ' + it.cd;
      if (it.snapshot) {
        var openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn-ghost li-open-btn';
        openBtn.textContent = 'Abrir';
        openBtn.addEventListener('click', function () {
          state = Object.assign(estadoPadrao(), JSON.parse(JSON.stringify(it.snapshot)));
          saveState();
          hydrateForm();
          showToast('Prato carregado: ' + it.nome);
        });
        top.appendChild(openBtn);
      }
      var subEl = document.createElement('div');
      subEl.className = 'li-sub';
      subEl.textContent = it.rende + ' · ' + it.detalhes;
      info.appendChild(top);
      info.appendChild(subEl);

      var qtyWrap = document.createElement('div');
      qtyWrap.className = 'li-right';
      var qtyCtrl = document.createElement('span');
      qtyCtrl.className = 'li-qty';
      var minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'li-qty-btn';
      minus.textContent = '−';
      minus.disabled = q <= 1;
      minus.addEventListener('click', function () {
        if (cardapio[idx].qtd > 1) { cardapio[idx].qtd--; saveCardapio(); renderCardapio(); }
      });
      var qSpan = document.createElement('span');
      qSpan.className = 'li-qty-val';
      qSpan.textContent = String(q);
      var plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'li-qty-btn';
      plus.textContent = '+';
      plus.addEventListener('click', function () {
        cardapio[idx].qtd = (cardapio[idx].qtd || 1) + 1;
        saveCardapio();
        renderCardapio();
      });
      qtyCtrl.appendChild(minus);
      qtyCtrl.appendChild(qSpan);
      qtyCtrl.appendChild(plus);
      var valEl = document.createElement('span');
      valEl.className = 'li-val';
      valEl.textContent = fmtMoeda(sub);
      qtyWrap.appendChild(qtyCtrl);
      qtyWrap.appendChild(valEl);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-remove';
      del.innerHTML = ICON_X;
      del.setAttribute('aria-label', 'Remover do cardápio');
      del.addEventListener('click', function () {
        var removed = cardapio.splice(idx, 1)[0];
        saveCardapio();
        renderCardapio();
        showToast('Removido: ' + removed.nome, 'Desfazer', function () {
          cardapio.splice(idx, 0, removed);
          saveCardapio();
          renderCardapio();
        });
      });

      li.appendChild(chk);
      li.appendChild(info);
      li.appendChild(qtyWrap);
      li.appendChild(del);
      listaItemsEl.appendChild(li);
    });

    listaClearDoneBtn.hidden = feitos === 0;
    listaTotalEl.innerHTML = '';
    var tLbl = document.createElement('span');
    tLbl.textContent = 'Total do cardápio (' + cardapio.length + (cardapio.length === 1 ? ' prato)' : ' pratos)');
    var tVal = document.createElement('span');
    tVal.className = 'lt-val';
    tVal.textContent = fmtMoeda(totalPo);
    listaTotalEl.appendChild(tLbl);
    listaTotalEl.appendChild(tVal);
    if (feitos > 0 && feitos < cardapio.length) {
      var pend = document.createElement('span');
      pend.className = 'lt-pend';
      pend.textContent = 'Pendente: ' + fmtMoeda(pendPo);
      listaTotalEl.appendChild(pend);
    }
  }

  addListaBtn.addEventListener('click', function () {
    cardapio.push(pratoAtualResumo());
    saveCardapio();
    renderCardapio();
    addListaBtn.classList.add('is-confirmed');
    setTimeout(function () { addListaBtn.classList.remove('is-confirmed'); }, 900);
    showToast('Prato adicionado ao cardápio da sessão.');
  });

  listaCopyBtn.addEventListener('click', function () {
    var lines = ['**Cardápio da sessão — Cozinheiro**'];
    var total = 0;
    cardapio.forEach(function (it) {
      var q = it.qtd || 1;
      total += (it.valor || 0) * q;
      lines.push((it.feito ? '✅ ' : '• ') + (q > 1 ? q + '× ' : '') + it.nome + ' (CD ' + it.cd + ') — ' + fmtMoeda((it.valor || 0) * q) + ' | ' + it.detalhes);
    });
    lines.push('**Total em ramos:** ' + fmtMoeda(total));
    copyText(lines.join('\n'), listaCopyBtn, 'Cardápio copiado!');
  });

  listaShareBtn.addEventListener('click', function () {
    var payload = {
      app: APP_ID,
      v: APP_LINK_V,
      itens: cardapio.map(function (it) {
        return { n: it.nome, cd: it.cd, v: it.valor, r: it.rende, d: it.detalhes, q: it.qtd || 1, f: !!it.feito };
      })
    };
    var base = /^https?:$/.test(location.protocol) ? (location.origin + location.pathname) : SITE_URL;
    copyText(base + '?l=' + encodeJsonB64(payload), listaShareBtn, 'Link do cardápio copiado!');
  });

  listaClearDoneBtn.addEventListener('click', function () {
    var prev = cardapio.slice();
    cardapio = cardapio.filter(function (it) { return !it.feito; });
    saveCardapio();
    renderCardapio();
    showToast('Pratos consumidos removidos.', 'Desfazer', function () {
      cardapio = prev;
      saveCardapio();
      renderCardapio();
    });
  });

  listaClearBtn.addEventListener('click', function () {
    var prev = cardapio.slice();
    cardapio = [];
    saveCardapio();
    renderCardapio();
    showToast('Cardápio limpo.', 'Desfazer', function () {
      cardapio = prev;
      saveCardapio();
      renderCardapio();
    });
  });

  function checkSharedCardapio() {
    var q = window.location.search || '';
    var m = q.match(/[?&]l=([A-Za-z0-9_-]+)/);
    if (!m) return;
    var parsed = decodeJsonB64(m[1]);
    if (!parsed) return;
    if (!linkDesteApp(parsed)) {
      showToast('Este link pertence a outra calculadora e não foi carregado.');
      return;
    }
    var arr = Array.isArray(parsed.itens) ? parsed.itens : [];
    if (!arr.length) return;
    cardapio = arr.map(function (x, i) {
      return {
        id: 'sh-' + i,
        nome: x.n || 'Prato',
        cd: x.cd || 12,
        valor: x.v || 0,
        rende: x.r || '',
        detalhes: x.d || '',
        qtd: x.q || 1,
        feito: !!x.f
      };
    });
    saveCardapio();
    renderCardapio();
    showToast('Cardápio compartilhado carregado.');
  }
