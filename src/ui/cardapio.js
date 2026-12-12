  var CARDAPIO_KEY = 'cozinheiro-cardapio-v1';
  var cardapio = [];

  var listaSection = document.getElementById('lista-section');
  var listaItemsEl = document.getElementById('lista-items');
  var listaTotalEl = document.getElementById('lista-total');
  var listaAtivasBadge = document.getElementById('lista-ativas-badge');
  var addListaBtn = document.getElementById('add-lista-btn');
  var listaCopyBtn = document.getElementById('lista-copy-btn');
  var listaShareBtn = document.getElementById('lista-share-btn');
  var listaClearDoneBtn = document.getElementById('lista-clear-done-btn');
  var listaClearPetiscosBtn = document.getElementById('lista-clear-petiscos-btn');
  var listaClearBtn = document.getElementById('lista-clear-btn');

  function loadCardapio() {
    try {
      var raw = localStorage.getItem(CARDAPIO_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveCardapio() {
    safeStorageSet(CARDAPIO_KEY, JSON.stringify(cardapio));
  }

  function pratoAtualResumo(customState, nomeOverride) {
    var st = customState || state;
    var calc = calcCozinha(st);
    var semMut = !!calc.formatoInfo.semMutacoes;
    var nome = nomeOverride || (calc.formatoInfo.nome + (!semMut && st.criaturaNome ? ' de ' + st.criaturaNome : ''));
    var muts = semMut ? [] : (st.mutacoes || []).map(function (x) {
      var m = x.id ? mutacaoById(x.id) : null;
      var base = m ? m.nome : (x.customNome || 'Personalizada');
      return x.detalhe && x.detalhe.trim() ? base + ' (' + x.detalhe.trim() + ')' : base;
    });
    var temps = calc.custoTemperos.itens.map(function (ct) { return ct.tempero.nome; });
    if (calc.caosTempero) temps.push(calc.caosTempero.nome + ' [Caos]');
    var partes = [];
    if (!semMut) partes.push(muts.length ? 'Mutações: ' + muts.join(', ') : 'Sem mutações');
    if (temps.length) partes.push('Temperos: ' + temps.join(', '));
    if (!partes.length) partes.push('Sem temperos');
    if (calc.buffetInfo && calc.buffetInfo.ativoNoFormato && calc.buffetInfo.infusao) {
      partes.push((calc.buffetInfo.caminho === 'debuffet' ? 'Debuffet: ' : 'Buffet: ') + calc.buffetInfo.infusao);
    }
    if (calc.defumadorAtivo) partes.push('Defumador (fumaça 6 m · 8h)');
    return {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      nome: nome,
      formato: calc.formatoInfo.formato,
      contaAtiva: !!calc.formatoInfo.contaLimiteAtivas,
      cd: calc.cd,
      valor: calc.custoTemperos.final,
      rende: calc.formatoInfo.quantidade,
      detalhes: partes.join(' · '),
      qtd: 1,
      feito: false,
      snapshot: JSON.parse(JSON.stringify(st))
    };
  }

  function adicionarSnapshotAoCardapio(snap, nomeOverride) {
    var prev = cardapio.slice();
    var item = pratoAtualResumo(snap, nomeOverride);
    cardapio.push(item);
    saveCardapio();
    renderCardapio();
    showToast('Adicionado ao Cardápio: ' + item.nome, 'Desfazer', function () {
      cardapio = prev;
      saveCardapio();
      renderCardapio();
    });
  }

  function concluirIntegradoCardapio(idx) {
    var it = cardapio[idx];
    if (!it || it.feito) return;
    var q = it.qtd || 1;
    var snap = it.snapshot ? mergeEstado(JSON.parse(JSON.stringify(it.snapshot))) : state;
    var calc = calcCozinha(snap);

    var prevCard = JSON.parse(JSON.stringify(cardapio));
    var prevCart = typeof carteira !== 'undefined' ? JSON.parse(JSON.stringify(carteira)) : null;
    var prevEst = typeof estoqueRamos !== 'undefined' ? Object.assign({}, estoqueRamos) : null;
    var prevDesp = typeof despensa !== 'undefined' ? JSON.parse(JSON.stringify(despensa)) : null;
    var prevGrp = typeof grupo !== 'undefined' ? JSON.parse(JSON.stringify(grupo)) : null;

    var acoes = [];
    // 1. Pagamento ou desconto de ramos
    if (calc.custoTemperos.itens.length > 0) {
      if (snap.origemRamos === 'estoque' && typeof estoqueRamos !== 'undefined') {
        var req = {};
        Object.keys(calc.custoTemperos.ramosAgregados).forEach(function (rid) {
          req[rid] = calc.custoTemperos.ramosAgregados[rid] * q;
        });
        var resEst = descontarRamosEstoque(estoqueRamos, req);
        if (!resEst.ok) {
          var faltas = resEst.faltando.map(function (f) {
            var r = RAMOS_MAP[f.id];
            return f.falta + '× ' + (r ? r.nome : f.id);
          }).join(', ');
          showToast('Faltam ramos no estoque para concluir: ' + faltas);
          return;
        }
        estoqueRamos = resEst.novoEstoque;
        acoes.push('ramos descontados');
      } else if (snap.origemRamos === 'comprar-ramos' && calc.custoTemperos.final > 0 && typeof carteira !== 'undefined') {
        var totalPagar = calc.custoTemperos.final * q;
        var resPag = ajustarCarteira(carteira, -totalPagar, 'Cardápio: ' + it.nome, 'gasto');
        if (!resPag.ok) {
          showToast('Saldo insuficiente na Carteira (faltam ' + fmtMoeda(resPag.faltaPo) + ').');
          return;
        }
        carteira = resPag.carteira;
        acoes.push('−' + fmtMoeda(totalPagar) + ' da Carteira');
      }
    }

    // 2. Descontar porção da Despensa (se veio da Despensa)
    if (snap.despensaOrigemId && typeof despensa !== 'undefined') {
      for (var di = 0; di < despensa.length; di++) {
        if (despensa[di].id === snap.despensaOrigemId && despensa[di].porcoes != null) {
          despensa[di].porcoes = Math.max(0, despensa[di].porcoes - q);
          acoes.push('−' + q + ' porção na Despensa');
          break;
        }
      }
    }

    // 3. Registrar efeito no Grupo se houver exatamente 1 aliado
    if (typeof grupo !== 'undefined' && Array.isArray(grupo) && grupo.length === 1) {
      var dur = infoFormato(snap).duracao || '';
      var isBeb = (it.formato || 'refeicao') === 'bebida';
      if (isBeb) {
        grupo[0].bebida = it.nome + ' — ' + it.detalhes;
        grupo[0].bebidaDuracao = dur;
      } else {
        grupo[0].prato = it.nome + ' — ' + it.detalhes;
        grupo[0].pratoDuracao = dur;
      }
      acoes.push('servido a ' + grupo[0].nome);
    }

    cardapio[idx].feito = true;
    saveCardapio();
    if (typeof saveCarteira === 'function') saveCarteira();
    if (typeof saveEstoqueRamos === 'function') saveEstoqueRamos();
    if (typeof saveDespensa === 'function') saveDespensa();
    if (typeof saveGrupo === 'function') saveGrupo();
    renderCardapio();
    if (typeof renderCarteira === 'function') renderCarteira();
    if (typeof renderEstoqueRamos === 'function') renderEstoqueRamos();
    if (typeof renderDespensaLista === 'function') renderDespensaLista();
    if (typeof renderGrupo === 'function') renderGrupo();
    if (typeof updateCozinha === 'function') updateCozinha();

    showToast(
      'Concluído: ' + it.nome + (acoes.length ? ' (' + acoes.join(' · ') + ').' : '.'),
      'Desfazer',
      function () {
        cardapio = prevCard;
        if (prevCart && typeof carteira !== 'undefined') carteira = prevCart;
        if (prevEst && typeof estoqueRamos !== 'undefined') estoqueRamos = prevEst;
        if (prevDesp && typeof despensa !== 'undefined') despensa = prevDesp;
        if (prevGrp && typeof grupo !== 'undefined') grupo = prevGrp;
        saveCardapio();
        if (typeof saveCarteira === 'function') saveCarteira();
        if (typeof saveEstoqueRamos === 'function') saveEstoqueRamos();
        if (typeof saveDespensa === 'function') saveDespensa();
        if (typeof saveGrupo === 'function') saveGrupo();
        renderCardapio();
        if (typeof renderCarteira === 'function') renderCarteira();
        if (typeof renderEstoqueRamos === 'function') renderEstoqueRamos();
        if (typeof renderDespensaLista === 'function') renderDespensaLista();
        if (typeof renderGrupo === 'function') renderGrupo();
        if (typeof updateCozinha === 'function') updateCozinha();
      },
      9000
    );
  }

  function itemContaAtiva(it) {
    if (typeof it.contaAtiva === 'boolean') return it.contaAtiva;
    if (it.formato) return it.formato !== 'petisco' && it.formato !== 'comum';
    return !/^Petiscos|^Alimento Comum/i.test(it.nome || '');
  }

  function renderCardapio() {
    listaSection.hidden = !cardapio.length;
    listaItemsEl.innerHTML = '';
    if (!cardapio.length) return;

    var totalPo = 0, pendPo = 0, feitos = 0, ativas = 0;
    var progAtual = progressoNivel(state ? state.nivel : 1, state ? state.iniciado : false);
    cardapio.forEach(function (it, idx) {
      var q = it.qtd || 1;
      var sub = (it.valor || 0) * q;
      totalPo += sub;
      if (it.feito) feitos++;
      else {
        pendPo += sub;
        if (itemContaAtiva(it)) ativas += q;
      }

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
      var copyRowBtn = document.createElement('button');
      copyRowBtn.type = 'button';
      copyRowBtn.className = 'btn-ghost li-open-btn';
      copyRowBtn.textContent = 'Copiar';
      copyRowBtn.addEventListener('click', function () {
        var txt = '**' + it.nome + '** (CD ' + it.cd + ') · ' + it.rende + '\n• ' + it.detalhes;
        copyText(txt, copyRowBtn, 'Copiado!');
      });
      top.appendChild(copyRowBtn);
      if (it.snapshot && typeof abrirCartaoPrato === 'function') {
        var cardRowBtn = document.createElement('button');
        cardRowBtn.type = 'button';
        cardRowBtn.className = 'btn-ghost li-open-btn';
        cardRowBtn.textContent = 'Cartão';
        cardRowBtn.addEventListener('click', function () {
          abrirCartaoPrato(mergeEstado(JSON.parse(JSON.stringify(it.snapshot))));
        });
        top.appendChild(cardRowBtn);
      }
      if (!it.feito && it.snapshot) {
        var conclBtn = document.createElement('button');
        conclBtn.type = 'button';
        conclBtn.className = 'btn-ghost li-open-btn';
        conclBtn.textContent = 'Concluir tudo';
        conclBtn.title = 'Desconta Carteira/Ramos/Despensa, serve no grupo (se houver 1 aliado) e marca consumido com 1 Desfazer';
        conclBtn.addEventListener('click', function () { concluirIntegradoCardapio(idx); });
        top.appendChild(conclBtn);
      }
      if (!it.feito && typeof grupo !== 'undefined' && Array.isArray(grupo) && grupo.length > 0 && typeof servirPratoNoGrupo === 'function') {
        if (grupo.length === 1) {
          var srvBtn = document.createElement('button');
          srvBtn.type = 'button';
          srvBtn.className = 'btn-ghost li-open-btn';
          srvBtn.textContent = 'Servir a ' + grupo[0].nome;
          srvBtn.addEventListener('click', function () {
            var dur = it.snapshot ? infoFormato(it.snapshot).duracao : '';
            servirPratoNoGrupo(0, it.nome + ' — ' + it.detalhes, dur, it.formato || 'refeicao');
          });
          top.appendChild(srvBtn);
        } else {
          var srvSel = document.createElement('select');
          srvSel.className = 'coz-comp-preset';
          srvSel.style.maxWidth = '130px';
          srvSel.style.height = '24px';
          srvSel.style.marginLeft = '6px';
          srvSel.setAttribute('aria-label', 'Servir ' + it.nome + ' a um aliado');
          var o0 = document.createElement('option');
          o0.value = '';
          o0.textContent = 'Servir a...';
          srvSel.appendChild(o0);
          grupo.forEach(function (al, gIdx) {
            var o = document.createElement('option');
            o.value = String(gIdx);
            o.textContent = al.nome;
            srvSel.appendChild(o);
          });
          srvSel.addEventListener('change', function () {
            if (srvSel.value === '') return;
            var dur = it.snapshot ? infoFormato(it.snapshot).duracao : '';
            servirPratoNoGrupo(Number(srvSel.value), it.nome + ' — ' + it.detalhes, dur, it.formato || 'refeicao');
            srvSel.value = '';
          });
          top.appendChild(srvSel);
        }
      }
      var isRefeicaoAtiva = !it.feito && (it.formato === 'refeicao' || (!it.formato && /^Refeição/i.test(it.nome || '')));
      if (isRefeicaoAtiva) {
        var fracBtn = document.createElement('button');
        fracBtn.type = 'button';
        fracBtn.className = 'btn-ghost li-open-btn';
        fracBtn.textContent = 'Fracionar em petiscos';
        fracBtn.title = 'Transforma esta Refeição Mágica em Petiscos e libera 1 espaço de refeição ativa (p. 31)';
        fracBtn.addEventListener('click', function () {
          var prevItem = JSON.parse(JSON.stringify(cardapio[idx]));
          var snap = it.snapshot || state;
          var pInfo = progressoNivel(snap.nivel || state.nivel, snap.iniciado);
          var tempsSnap = Array.isArray(snap.temperos) ? snap.temperos : [];
          var temFart = tempsSnap.indexOf('tempero_fartura') !== -1 || (snap.caosAtivo && snap.caosTemperoId === 'tempero_fartura');
          var dados = pInfo.dadosPetiscos + (temFart ? 1 : 0);
          cardapio[idx].formato = 'petisco';
          cardapio[idx].contaAtiva = false;
          cardapio[idx].nome = (cardapio[idx].nome || '').replace(/^Refeição Mágica/i, 'Petiscos Mágicos');
          cardapio[idx].rende = dados + 'd4 petiscos (validade 24h)';
          cardapio[idx].petiscosRestantes = dados * 2;
          if (cardapio[idx].snapshot) cardapio[idx].snapshot.formato = 'petisco';
          saveCardapio();
          renderCardapio();
          showToast('Fracionada em ' + dados + 'd4 petiscos (role ou digite o total; 1 espaço liberado).', 'Desfazer', function () {
            cardapio[idx] = prevItem;
            saveCardapio();
            renderCardapio();
          });
        });
        top.appendChild(fracBtn);
      }
      var isPetiscoItem = !it.feito && (it.formato === 'petisco' || /^Petiscos/i.test(it.nome || ''));
      if (isPetiscoItem) {
        var tag24 = document.createElement('span');
        tag24.className = 'coz-grau petisco-24h';
        tag24.textContent = 'Validade 24h';
        tag24.title = 'Petiscos Mágicos perdem efeito após 24h (p. 31)';
        top.appendChild(tag24);
        var ammoWrap = document.createElement('span');
        ammoWrap.className = 'coz-petisco-ammo';
        ammoWrap.title = 'Petiscos restantes (digite o total rolado na mesa ou role aqui, e clique − ao usar)';
        var aMinus = document.createElement('button');
        aMinus.type = 'button';
        aMinus.className = 'li-qty-btn';
        aMinus.textContent = '−';
        aMinus.setAttribute('aria-label', 'Usar 1 petisco');
        var aIn = document.createElement('input');
        aIn.type = 'number';
        aIn.min = '0';
        aIn.step = '1';
        aIn.placeholder = 'qtd';
        aIn.value = it.petiscosRestantes != null ? String(it.petiscosRestantes) : '';
        aIn.setAttribute('aria-label', 'Petiscos restantes');
        aIn.id = 'coz-pet-' + idx;
        var mPet = /(\d+)d4/.exec(it.rende || '');
        if (mPet) aIn.setAttribute('data-dados', mPet[1] + 'd4');
        aMinus.addEventListener('click', function () {
          var cur = Math.max(0, Math.floor(num(cardapio[idx].petiscosRestantes, 1)));
          cardapio[idx].petiscosRestantes = Math.max(0, cur - 1);
          if (cardapio[idx].petiscosRestantes === 0) cardapio[idx].feito = true;
          saveCardapio();
          renderCardapio();
        });
        aIn.addEventListener('change', function () {
          var v = Math.max(0, Math.floor(num(aIn.value, 0)));
          cardapio[idx].petiscosRestantes = v;
          saveCardapio();
        });
        var aLbl = document.createElement('span');
        aLbl.textContent = 'un.';
        ammoWrap.appendChild(aMinus);
        ammoWrap.appendChild(aIn);
        ammoWrap.appendChild(aLbl);
        if (mPet) ammoWrap.insertAdjacentHTML('beforeend', botaoDado(aIn.id, '', 'Rolar ' + mPet[1] + 'd4 petiscos no app', ('Petiscos de ' + (it.nome || 'refeição')).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; })));
        top.appendChild(ammoWrap);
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

    if (listaAtivasBadge) {
      var limAtivas = (typeof regrasCasa !== 'undefined' && regrasCasa.limiteAtivasModo === 'custom') ? regrasCasa.limiteAtivasCustom : progAtual.bp;
      var lblLim = (typeof regrasCasa !== 'undefined' && regrasCasa.limiteAtivasModo === 'custom') ? ' (regra da casa)' : ' (limite BP)';
      listaAtivasBadge.textContent = 'Ativas: ' + ativas + ' / ' + limAtivas + lblLim;
      listaAtivasBadge.classList.toggle('is-over', ativas > limAtivas);
    }

    listaClearDoneBtn.hidden = feitos === 0;
    if (listaClearPetiscosBtn) {
      var temPetisco = cardapio.some(function (it) { return !it.feito && (it.formato === 'petisco' || /^Petiscos/i.test(it.nome || '')); });
      listaClearPetiscosBtn.hidden = !temPetisco;
    }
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
    if (typeof renderListaComprasRamos === 'function') renderListaComprasRamos();
  }

  addListaBtn.addEventListener('click', function () {
    var calcAtual = calcCozinha(state);
    cardapio.push(pratoAtualResumo());
    saveCardapio();
    renderCardapio();
    addListaBtn.classList.add('is-confirmed');
    setTimeout(function () { addListaBtn.classList.remove('is-confirmed'); }, 900);
    var origemDesp = null;
    if (state.despensaOrigemId && Array.isArray(despensa)) {
      for (var i = 0; i < despensa.length; i++) {
        if (despensa[i].id === state.despensaOrigemId && despensa[i].porcoes != null && despensa[i].porcoes > 0) {
          origemDesp = despensa[i];
          break;
        }
      }
    }
    var temRamosEst = state.origemRamos === 'estoque' && calcAtual.custoTemperos.itens.length > 0 && typeof estoqueRamos !== 'undefined';
    var checkEst = temRamosEst ? descontarRamosEstoque(estoqueRamos, calcAtual.custoTemperos.ramosAgregados) : null;
    var podeDescontarRamos = !!(checkEst && checkEst.ok);

    if (origemDesp && podeDescontarRamos) {
      showToast('Prato adicionado. Descontar 1 porção de ' + origemDesp.nome + ' e os ramos do estoque?', 'Descontar tudo', function () {
        if (origemDesp.porcoes > 0) {
          origemDesp.porcoes--;
          saveDespensa();
          renderDespensaLista();
        }
        estoqueRamos = checkEst.novoEstoque;
        if (typeof saveEstoqueRamos === 'function') saveEstoqueRamos();
        if (typeof renderEstoqueRamos === 'function') renderEstoqueRamos();
        update();
        showToast('Descontado: 1 porção e ramos do estoque.');
      }, 7500);
    } else if (origemDesp) {
      showToast('Prato adicionado. Descontar 1 porção de ' + origemDesp.nome + '?', '−1 porção', function () {
        if (origemDesp.porcoes > 0) {
          origemDesp.porcoes--;
          saveDespensa();
          renderDespensaLista();
          showToast(origemDesp.nome + ': restam ' + origemDesp.porcoes + ' porção(ões) na despensa.');
        }
      }, 7000);
    } else if (podeDescontarRamos) {
      showToast('Prato adicionado. Descontar os ramos usados do estoque?', 'Descontar ramos', function () {
        estoqueRamos = checkEst.novoEstoque;
        if (typeof saveEstoqueRamos === 'function') saveEstoqueRamos();
        if (typeof renderEstoqueRamos === 'function') renderEstoqueRamos();
        update();
        showToast('Ramos do prato descontados do estoque.');
      }, 7000);
    } else {
      showToast('Prato adicionado ao cardápio da sessão.');
    }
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
        var o = { n: it.nome, cd: it.cd, v: it.valor, r: it.rende, d: it.detalhes, q: it.qtd || 1, f: !!it.feito };
        if (it.formato) o.fm = it.formato;
        if (typeof it.contaAtiva === 'boolean') o.ca = it.contaAtiva;
        if (it.petiscosRestantes != null) o.pr = it.petiscosRestantes;
        return o;
      })
    };
    var base = /^https?:$/.test(location.protocol) ? (location.origin + location.pathname) : SITE_URL;
    var url = base + '?l=' + encodeJsonB64(payload);
    var msg = url.length > 4000
      ? 'Link copiado (longo: ' + url.length + ' caracteres; prefira backup .json).'
      : 'Link do cardápio copiado!';
    copyText(url, listaShareBtn, msg);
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

  if (listaClearPetiscosBtn) {
    listaClearPetiscosBtn.addEventListener('click', function () {
      var prev = cardapio.slice();
      cardapio = cardapio.filter(function (it) { return !(!it.feito && (it.formato === 'petisco' || /^Petiscos/i.test(it.nome || ''))); });
      saveCardapio();
      renderCardapio();
      showToast('Petiscos pendentes (24h) removidos do Cardápio.', 'Desfazer', function () {
        cardapio = prev;
        saveCardapio();
        renderCardapio();
      });
    });
  }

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
    var m = q.match(/[?&]l=([^&]*)/);
    if (!m) return;
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch (e) {}
    if (!m[1]) {
      showToast('Link do cardápio inválido ou cortado.');
      return;
    }
    var parsed = decodeJsonB64(m[1]);
    if (!parsed || typeof parsed !== 'object') {
      showToast('Link do cardápio inválido ou cortado.');
      return;
    }
    if (!linkDesteApp(parsed)) {
      showToast('Este link pertence a outra calculadora e não foi carregado.');
      return;
    }
    var arr = Array.isArray(parsed.itens) ? parsed.itens : [];
    if (!arr.length) {
      showToast('O cardápio compartilhado está vazio.');
      return;
    }
    var prev = cardapio.slice();
    var ts = Date.now();
    var novos = arr.map(function (x, i) {
      var item = {
        id: 'sh-' + ts + '-' + i,
        nome: x.n || 'Prato',
        cd: x.cd || 12,
        valor: x.v || 0,
        rende: x.r || '',
        detalhes: x.d || '',
        qtd: x.q || 1,
        feito: !!x.f
      };
      if (x.fm) item.formato = x.fm;
      if (typeof x.ca === 'boolean') item.contaAtiva = x.ca;
      if (x.pr != null) item.petiscosRestantes = x.pr;
      return item;
    });
    cardapio = cardapio.concat(novos);
    saveCardapio();
    renderCardapio();
    showToast(
      novos.length + (novos.length === 1 ? ' prato somado ao Cardápio.' : ' pratos somados ao Cardápio.'),
      'Desfazer',
      function () {
        cardapio = prev;
        saveCardapio();
        renderCardapio();
      }
    );
  }
