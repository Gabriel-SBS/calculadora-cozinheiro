  var STORAGE_KEY = 'cozinheiro-calc-v1';
  var SITE_URL = 'https://gabriel-sbs.github.io/calculadora-cozinheiro/';
  var state = null;
  var loadedFromShare = false;
  var foreignShareRejected = false;

  var GRAU_LABEL = {
    fraco: 'Fraco',
    medio: 'Médio',
    forte: 'Forte',
    incalculavel: 'Incalculável'
  };

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function encodeShareState() {
    var diff = { app: APP_ID, v: APP_LINK_V, oficina: state.oficina || 'cozinha' };
    Object.keys(DEFAULTS).forEach(function (k) {
      if (JSON.stringify(state[k]) !== JSON.stringify(DEFAULTS[k])) diff[k] = state[k];
    });
    return encodeJsonB64(diff);
  }

  function decodeShareState() {
    var q = window.location.search || '';
    var m = q.match(/[?&]s=([A-Za-z0-9_-]+)/);
    if (!m) return null;
    var parsed = decodeJsonB64(m[1]);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!linkDesteApp(parsed)) {
      foreignShareRejected = true;
      return null;
    }
    return parsed;
  }

  function loadState() {
    var shared = decodeShareState();
    if (shared) {
      var fromUrl = estadoPadrao();
      Object.keys(shared).forEach(function (k) {
        if (k in DEFAULTS) fromUrl[k] = shared[k];
      });
      if (!Array.isArray(fromUrl.mutacoes)) fromUrl.mutacoes = [];
      if (!Array.isArray(fromUrl.temperos)) fromUrl.temperos = [];
      if (!Array.isArray(fromUrl.criaturaTipos) || !fromUrl.criaturaTipos.length) fromUrl.criaturaTipos = ['Besta'];
      loadedFromShare = true;
      return fromUrl;
    }
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return estadoPadrao();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return estadoPadrao();
      var merged = estadoPadrao();
      Object.keys(parsed).forEach(function (k) {
        if (k in DEFAULTS) merged[k] = parsed[k];
      });
      if (!Array.isArray(merged.mutacoes)) merged.mutacoes = [];
      if (!Array.isArray(merged.temperos)) merged.temperos = [];
      if (!Array.isArray(merged.criaturaTipos) || !merged.criaturaTipos.length) merged.criaturaTipos = ['Besta'];
      return merged;
    } catch (e) {
      return estadoPadrao();
    }
  }

  // Toast com ação opcional ("Desfazer")
  var toastEl = document.getElementById('toast');
  var toastMsg = document.getElementById('toast-msg');
  var toastAction = document.getElementById('toast-undo');
  var toastFn = null, toastTimer = 0;

  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove('show');
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 220);
    toastFn = null;
  }

  function showToast(msg, actionLabel, actionFn, ms) {
    clearTimeout(toastTimer);
    toastMsg.textContent = msg;
    toastFn = actionFn || null;
    toastAction.hidden = !actionFn;
    toastAction.textContent = actionLabel || '';
    toastEl.hidden = false;
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    toastTimer = setTimeout(hideToast, ms || (actionFn ? 7000 : 3000));
  }

  toastAction.addEventListener('click', function () {
    var fn = toastFn;
    hideToast();
    if (fn) fn();
  });

  function copyText(text, btn, okLabel) {
    function done() {
      if (btn) {
        var orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.classList.add('is-confirmed');
        btn.textContent = okLabel || 'Copiado!';
        setTimeout(function () {
          btn.classList.remove('is-confirmed');
          btn.textContent = orig;
        }, 1600);
      }
      showToast(okLabel || 'Copiado para a área de transferência.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        ta.remove();
        done();
      });
    } else {
      done();
    }
  }

  // Elementos da Aba Cozinha e Painel lateral
  var nivelInput = document.getElementById('coz-nivel');
  var conInput = document.getElementById('coz-con');
  var arqSelect = document.getElementById('coz-arquetipo');
  var arqRow = document.getElementById('coz-arq-row');
  var caminho7Wrap = document.getElementById('coz-caminho7-wrap');
  var caminho7Btns = Array.prototype.slice.call(document.querySelectorAll('#coz-caminho7-seg .seg-btn'));
  var iniciadoSwitch = document.getElementById('coz-iniciado-switch');
  var formatoBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-formato-seg .seg-btn'));
  var btnBebida = document.getElementById('coz-btn-bebida');
  var criaturaNomeInput = document.getElementById('coz-criatura-nome');
  var criaturaTamSelect = document.getElementById('coz-criatura-tamanho');
  var tiposWrap = document.getElementById('coz-tipos-wrap');
  var tiposChipsEl = document.getElementById('coz-tipos-chips');
  var tiposBonusEl = document.getElementById('coz-tipos-bonus');
  var mutCounterEl = document.getElementById('coz-mut-counter');
  var mutComboWrap = document.getElementById('coz-mut-combo-wrap');
  var mutSelListEl = document.getElementById('coz-mut-sel-list');
  var mutWarnEl = document.getElementById('coz-mut-warn');
  var customMutNome = document.getElementById('coz-custom-mut-nome');
  var customMutGrau = document.getElementById('coz-custom-mut-grau');
  var addCustomMutBtn = document.getElementById('coz-add-custom-mut');
  var proibidosListEl = document.getElementById('coz-proibidos-list');
  var tempCounterEl = document.getElementById('coz-temp-counter');
  var tempSubEl = document.getElementById('coz-temp-sub');
  var tempBodyEl = document.getElementById('coz-temp-body');
  var tempComboWrap = document.getElementById('coz-temp-combo-wrap');
  var tempSelListEl = document.getElementById('coz-temp-sel-list');
  var nectarWrap = document.getElementById('coz-nectar-wrap');
  var nectarSelects = [
    document.getElementById('coz-nectar-0'),
    document.getElementById('coz-nectar-1'),
    document.getElementById('coz-nectar-2')
  ];
  var origemBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-origem-seg .seg-btn'));
  var artesaoSwitch = document.getElementById('coz-artesao-switch');

  var resultLabel = document.getElementById('result-label');
  var resultEl = document.getElementById('result');
  var kpiTimeLabelEl = document.getElementById('kpi-time-label');
  var resultTimeEl = document.getElementById('result-time');
  var resultTimeSubEl = document.getElementById('result-time-sub');
  var resultPropsEl = document.getElementById('result-props');
  var breakdownEl = document.getElementById('breakdown');
  var cbLabel = document.getElementById('cb-label');
  var cbTime = document.getElementById('cb-time');
  var cbValue = document.getElementById('cb-value');
  var liveEl = document.getElementById('live-result');
  var copyBtn = document.getElementById('copy-btn');
  var shareBtn = document.getElementById('share-btn');
  var resetBtn = document.getElementById('reset-btn');

  // Preenche lista de efeitos proibidos e selects do Néctar
  EFEITOS_PROIBIDOS.forEach(function (txt) {
    var li = document.createElement('li');
    li.textContent = txt;
    proibidosListEl.appendChild(li);
  });

  nectarSelects.forEach(function (sel, idx) {
    RAMOS_DB.forEach(function (r) {
      var opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.nome + ' (' + fmtMoeda(r.preco) + ')';
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () {
      if (!Array.isArray(state.nectarRamos)) state.nectarRamos = ['amarelo', 'verde', 'laranja'];
      state.nectarRamos[idx] = sel.value;
      saveState();
      update();
    });
  });

  function propChip(label, value, cls) {
    var chip = document.createElement('span');
    chip.className = 'prop-chip' + (cls ? ' ' + cls : '');
    var k = document.createElement('span');
    k.className = 'pc-k';
    k.textContent = label;
    var v = document.createElement('span');
    v.className = 'pc-v';
    v.textContent = value;
    chip.appendChild(k);
    chip.appendChild(v);
    return chip;
  }

  function bRow(label, value, total) {
    var row = document.createElement('div');
    row.className = 'b-row' + (total ? ' total' : '');
    var l = document.createElement('span');
    l.textContent = label;
    var v = document.createElement('span');
    v.className = 'b-v';
    v.textContent = value;
    row.appendChild(l);
    row.appendChild(v);
    return row;
  }

  function makeRamoPill(ramoId, qtd) {
    var r = RAMOS_MAP[ramoId];
    var pill = document.createElement('span');
    pill.className = 'ramo-pill';
    if (r) {
      var dot = document.createElement('span');
      dot.className = 'ramo-dot ramo-' + r.id;
      pill.appendChild(dot);
      pill.appendChild(document.createTextNode(qtd + '× ' + r.nome));
    } else {
      pill.textContent = qtd + '× ' + ramoId;
    }
    return pill;
  }

  // Combos de Mutações e Temperos (usando createCombo da Forja)
  var mutCombo = createCombo({
    placeholder: 'Buscar mutação (ex.: resistência, voo, armas naturais, fraco, maléfica)',
    labelId: 'coz-mut-label',
    search: function (q) {
      var nq = normalizeSearch(q);
      if (!nq) return MUTACOES_DB.slice();
      return MUTACOES_DB.filter(function (m) {
        var blob = normalizeSearch(m.nome + ' ' + m.tipo + ' ' + m.grau + ' ' + m.efeito + ' ' + m.prerequisito);
        return blob.indexOf(nq) !== -1;
      });
    },
    group: function (m) {
      if (m.grau === 'incalculavel') return { key: 'Incalculável · nv. 20', tier: 'S' };
      return {
        key: (m.tipo === 'malefica' ? 'Maléficas' : 'Benéficas') + ' — ' + (m.grau === 'variavel' ? 'Fraco / Médio' : GRAU_LABEL[m.grau]),
        tier: m.grau === 'forte' ? 'A' : (m.grau === 'medio' ? 'B' : 'C')
      };
    },
    meta: function (m) {
      return (m.grau === 'variavel' ? 'Fraco/Médio' : GRAU_LABEL[m.grau]) + ' · ' + m.duracao;
    },
    emptyText: 'Nenhuma mutação encontrada.',
    openOnFocus: true,
    onPick: function (m) {
      adicionarMutacao(m);
      mutCombo._input.value = '';
      mutCombo._syncClear();
    }
  });
  mutComboWrap.appendChild(mutCombo);

  var tempCombo = createCombo({
    placeholder: 'Buscar tempero (ex.: fermento, néctar, pimenta, curativa)',
    labelId: 'coz-temp-label',
    search: function (q) {
      var nq = normalizeSearch(q);
      if (!nq) return TEMPEROS_DB.slice();
      return TEMPEROS_DB.filter(function (t) {
        var blob = normalizeSearch(t.nome + ' ' + t.categoria + ' ' + t.efeitoRefeicao + ' ' + t.efeitoPetisco);
        return blob.indexOf(nq) !== -1;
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
    onPick: function (t) {
      adicionarTempero(t.id);
      tempCombo._input.value = '';
      tempCombo._syncClear();
    }
  });
  tempComboWrap.appendChild(tempCombo);

  function adicionarMutacao(m) {
    var grau = m.grau === 'variavel' ? 'fraco' : m.grau;
    if (!m.repetivel && state.mutacoes.some(function (x) { return x.id === m.id; })) {
      showToast(m.nome + ' não é repetível no mesmo prato.');
      return;
    }
    var teste = Object.assign({}, state, {
      mutacoes: state.mutacoes.concat([{ id: m.id, grau: grau }])
    });
    var av = avaliarMutacoes(teste);
    if (!av.valido) {
      showToast(av.erros[0]);
      return;
    }
    state.mutacoes.push({ id: m.id, grau: grau });
    saveState();
    update();
  }

  function adicionarTempero(id) {
    var prog = progressoNivel(state.nivel, state.iniciado);
    if (prog.maxTemperos === 0) {
      showToast('Temperos Metamágicos liberam a partir do 2º nível.');
      return;
    }
    if (state.temperos.indexOf(id) !== -1) {
      showToast('Nenhum tempero metamágico pode ser repetido no mesmo prato.');
      return;
    }
    if (state.temperos.length >= prog.maxTemperos) {
      showToast('Limite de ' + prog.maxTemperos + (prog.maxTemperos === 1 ? ' tempero' : ' temperos') + ' atingido.');
      return;
    }
    state.temperos.push(id);
    saveState();
    update();
  }

  function renderTiposCriatura() {
    var mostrar = !state.iniciado && state.arquetipo === 'exotico' && clampNivel(state.nivel) >= 6;
    tiposWrap.hidden = !mostrar;
    if (!mostrar) return;
    tiposChipsEl.innerHTML = '';
    TIPOS_CRIATURA.forEach(function (tipo) {
      var on = (state.criaturaTipos || []).indexOf(tipo) !== -1;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-chip' + (on ? ' active' : '');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = tipo;
      btn.addEventListener('click', function () {
        var arr = Array.isArray(state.criaturaTipos) ? state.criaturaTipos.slice() : [];
        var i = arr.indexOf(tipo);
        if (i !== -1) {
          if (arr.length > 1) arr.splice(i, 1);
        } else {
          arr.push(tipo);
        }
        state.criaturaTipos = arr;
        saveState();
        update();
      });
      tiposChipsEl.appendChild(btn);
    });
    var bonus = bonusExoticoTipos(state);
    tiposBonusEl.textContent = (state.criaturaTipos || []).length + ' tipo(s)' + (bonus ? ' · +' + bonus + ' mutação' : '');
  }

  function renderMutacoesSelecionadas(calc) {
    mutSelListEl.innerHTML = '';
    (state.mutacoes || []).forEach(function (item, idx) {
      var m = item.id ? mutacaoById(item.id) : null;
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';

      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      var nm = document.createElement('span');
      nm.textContent = m ? m.nome : (item.customNome || 'Mutação personalizada');
      var gr = document.createElement('span');
      gr.className = 'coz-grau';
      gr.dataset.grau = item.grau || 'fraco';
      gr.textContent = GRAU_LABEL[item.grau] || 'Fraco';
      title.appendChild(nm);
      title.appendChild(gr);

      if (m) {
        var tp = document.createElement('span');
        tp.className = 'coz-tipo-tag' + (m.tipo === 'malefica' ? ' is-mal' : '');
        tp.textContent = m.tipo === 'malefica' ? 'Maléfica' : 'Benéfica';
        title.appendChild(tp);
      }

      // Variante Fraco / Médio (Sentidos Selvagens)
      if (m && m.grau === 'variavel') {
        var selG = document.createElement('select');
        selG.style.width = 'auto';
        selG.style.height = '28px';
        selG.style.fontSize = '12px';
        selG.setAttribute('aria-label', 'Grau de ' + m.nome);
        m.grausDisponiveis.forEach(function (g) {
          var opt = document.createElement('option');
          opt.value = g;
          opt.textContent = GRAU_LABEL[g];
          opt.selected = item.grau === g;
          selG.appendChild(opt);
        });
        selG.addEventListener('change', function () {
          state.mutacoes[idx].grau = selG.value;
          saveState();
          update();
        });
        title.appendChild(selG);
      }

      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn-remove';
      rmBtn.style.height = '28px';
      rmBtn.style.width = '28px';
      rmBtn.innerHTML = ICON_X;
      rmBtn.setAttribute('aria-label', 'Remover mutação');
      rmBtn.addEventListener('click', function () {
        state.mutacoes.splice(idx, 1);
        saveState();
        update();
      });

      head.appendChild(title);
      head.appendChild(rmBtn);
      card.appendChild(head);

      var desc = document.createElement('p');
      desc.className = 'coz-sel-desc';
      if (m) {
        var extra = '';
        if (m.escala === 'armasNaturais') extra = ' [Dano atual: ' + calc.escalas.armasNaturais + ']';
        if (m.escala === 'areaOfensivo') extra = ' [Dano atual: ' + calc.escalas.areaOfensivo + ' · CD ' + calc.cd + ']';
        desc.textContent = m.efeito + extra;
      } else {
        desc.textContent = 'Mutação personalizada (sujeita à aprovação do Mestre, p. 30).';
      }
      card.appendChild(desc);
      mutSelListEl.appendChild(card);
    });
  }

  function renderTemperosSelecionados(calc) {
    tempSelListEl.innerHTML = '';
    var temNectar = false;
    calc.custoTemperos.itens.forEach(function (ct) {
      var t = ct.tempero;
      if (t.id === 'nectar_desejo') temNectar = true;
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';

      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      var nm = document.createElement('span');
      nm.textContent = t.nome;
      var cst = document.createElement('span');
      cst.className = 'coz-grau';
      cst.textContent = ct.final > 0 ? fmtMoeda(ct.final) : 'Grátis';
      title.appendChild(nm);
      title.appendChild(cst);

      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn-remove';
      rmBtn.style.height = '28px';
      rmBtn.style.width = '28px';
      rmBtn.innerHTML = ICON_X;
      rmBtn.setAttribute('aria-label', 'Remover tempero ' + t.nome);
      rmBtn.addEventListener('click', function () {
        state.temperos = state.temperos.filter(function (x) { return x !== t.id; });
        saveState();
        update();
      });

      head.appendChild(title);
      head.appendChild(rmBtn);
      card.appendChild(head);

      var pills = document.createElement('div');
      pills.className = 'recipe-ing';
      ct.ramos.forEach(function (rm) { pills.appendChild(makeRamoPill(rm.id, rm.qtd)); });
      card.appendChild(pills);

      var desc = document.createElement('p');
      desc.className = 'coz-sel-desc';
      desc.textContent = calc.formatoInfo.formato === 'petisco' ? t.efeitoPetisco : t.efeitoRefeicao;
      card.appendChild(desc);
      tempSelListEl.appendChild(card);
    });
    nectarWrap.hidden = !temNectar;
    if (temNectar) {
      nectarSelects.forEach(function (sel, i) {
        sel.value = (state.nectarRamos && state.nectarRamos[i]) || 'amarelo';
      });
    }
  }

  function textoPratoDiscord(calc) {
    var nomePrato = calc.formatoInfo.nome + (state.criaturaNome ? ' de ' + state.criaturaNome : '');
    var linhas = [
      '**' + nomePrato + '** (Cozinheiro nv. ' + calc.prog.nivel + (state.iniciado ? ' · Iniciado' : '') + ')',
      '• CD de Degustação: **' + calc.cd + '** | Consumo: ' + calc.formatoInfo.consumo + ' | Duração: ' + calc.formatoInfo.duracao,
      '• Quantidade: ' + calc.formatoInfo.quantidade + ' | Validade: ' + calc.formatoInfo.validade
    ];
    if (calc.formatoInfo.alcance) {
      linhas.push('• Arremesso: ' + calc.formatoInfo.alcance + ' (' + calc.formatoInfo.arremessoPorAcao + ' por ataque; crítico = falha automática no TR)');
    }
    if (state.mutacoes.length) {
      var mTxts = state.mutacoes.map(function (x) {
        var m = x.id ? mutacaoById(x.id) : null;
        return (m ? m.nome : x.customNome) + ' (' + (GRAU_LABEL[x.grau] || x.grau) + ')';
      });
      linhas.push('• Mutações: ' + mTxts.join(', '));
    }
    if (calc.custoTemperos.itens.length) {
      var tTxts = calc.custoTemperos.itens.map(function (ct) { return ct.tempero.nome; });
      linhas.push('• Temperos: ' + tTxts.join(', ') + ' (' + fmtMoeda(calc.custoTemperos.final) + ')');
    }
    return linhas.join('\n');
  }

  function updateCozinha() {
    var calc = calcCozinha(state);
    var podeBebida = !state.iniciado && state.arquetipo === 'mixologista' && calc.prog.nivel >= 10;
    btnBebida.hidden = !podeBebida;
    if (btnBebida.parentElement) {
      btnBebida.parentElement.classList.toggle('seg-3', podeBebida);
      btnBebida.parentElement.classList.toggle('seg-2', !podeBebida);
    }
    if (!podeBebida && state.formato === 'bebida') {
      state.formato = 'refeicao';
    }
    arqRow.hidden = !!state.iniciado;
    caminho7Wrap.hidden = !calc.prog.buffetDebuffet;

    formatoBtns.forEach(function (b) {
      var on = b.dataset.formato === (state.formato || 'refeicao');
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });

    renderTiposCriatura();
    renderMutacoesSelecionadas(calc);

    // Contador e avisos de mutações
    mutCounterEl.textContent = calc.avaliacao.usadas + ' / ' + calc.avaliacao.disponiveis + ' · até ' + GRAU_LABEL[calc.limites.grauMax];
    mutCounterEl.classList.toggle('is-over', !calc.avaliacao.valido);
    if (!calc.avaliacao.valido) {
      mutWarnEl.hidden = false;
      mutWarnEl.innerHTML = '<div class="mw-head">' + ICON_WARN + '<span>Limite de mutações</span></div><ul>' +
        calc.avaliacao.erros.map(function (e) { return '<li>' + e + '</li>'; }).join('') + '</ul>';
    } else {
      mutWarnEl.hidden = true;
      mutWarnEl.innerHTML = '';
    }

    // Temperos
    tempCounterEl.textContent = calc.custoTemperos.itens.length + ' / ' + calc.prog.maxTemperos;
    tempBodyEl.hidden = calc.prog.maxTemperos === 0;
    tempSubEl.textContent = calc.prog.maxTemperos === 0
      ? 'Disponível a partir do 2º nível'
      : (calc.prog.maxTemperos === 2 ? 'Spice Bae (nv. 9+): até 2 temperos diferentes por prato' : 'Até 1 tempero metamágico por prato (2 no nv. 9)');
    renderTemperosSelecionados(calc);

    // Painel lateral
    resultLabel.textContent = 'CD de Degustação';
    resultEl.textContent = 'CD ' + calc.cd;
    cbLabel.textContent = 'CD de Degustação';
    cbValue.textContent = 'CD ' + calc.cd;

    kpiTimeLabelEl.textContent = 'Custo dos temperos';
    resultTimeEl.innerHTML = calc.custoTemperos.final > 0 ? htmlMoeda(calc.custoTemperos.final) : '0 PO';
    resultTimeSubEl.textContent = calc.custoTemperos.itens.length
      ? '· ' + (state.origemRamos === 'forragear' ? 'forrageados' : state.origemRamos === 'estoque' ? 'em estoque' : (state.artesao ? 'Artesão −20%' : 'preço cheio'))
      : '· sem temperos';
    cbTime.textContent = calc.formatoInfo.nome + ' · ' + fmtMoeda(calc.custoTemperos.final);

    resultPropsEl.innerHTML = '';
    resultPropsEl.hidden = false;
    resultPropsEl.appendChild(propChip('Formato', calc.formatoInfo.nome));
    resultPropsEl.appendChild(propChip('Consumo', calc.formatoInfo.consumo));
    resultPropsEl.appendChild(propChip('Rende', calc.formatoInfo.quantidade));
    resultPropsEl.appendChild(propChip('Ativas máx.', calc.limiteAtivas + (calc.formatoInfo.contaLimiteAtivas ? ' (conta)' : ' (não conta)')));
    if (calc.formatoInfo.alcance) {
      resultPropsEl.appendChild(propChip('Arremesso', calc.formatoInfo.alcance));
    }
    if (calc.tamanho) {
      resultPropsEl.appendChild(propChip('Porções da criatura', calc.tamanho.porcoes != null ? calc.tamanho.porcoes + ' refeições' : calc.tamanho.texto));
    }

    // Recibo / Resumo do prato
    breakdownEl.innerHTML = '';
    breakdownEl.appendChild(bRow('Bônus de Proficiência (nv. ' + calc.prog.nivel + ')', '+' + calc.prog.bp));
    breakdownEl.appendChild(bRow('Dado de Petiscos', calc.prog.petiscos));
    breakdownEl.appendChild(bRow('Duração', calc.formatoInfo.duracao));
    breakdownEl.appendChild(bRow('Validade', calc.formatoInfo.validade));
    if (calc.custoTemperos.aplicouMinimoPc) {
      breakdownEl.appendChild(bRow('Menor valor possível (1 PC)', '1 PC'));
    }
    breakdownEl.appendChild(bRow('Custo em ramos', fmtMoeda(calc.custoTemperos.final), true));

    liveEl.textContent = 'CD de Degustação ' + calc.cd + '. Custo dos temperos: ' + fmtMoeda(calc.custoTemperos.final);
  }

  function update() {
    var ofi = state.oficina || 'cozinha';
    if (ofi === 'cozinha') updateCozinha();
    else if (ofi === 'despensa' && typeof updateDespensa === 'function') updateDespensa();
    else if (ofi === 'especialidades' && typeof updateEspecialidades === 'function') updateEspecialidades();
  }

  // Listeners da Aba Cozinha
  nivelInput.addEventListener('input', function () {
    state.nivel = clampNivel(nivelInput.value);
    saveState();
    update();
  });
  conInput.addEventListener('input', function () {
    state.modCon = Math.floor(num(conInput.value, 0));
    saveState();
    update();
  });
  arqSelect.addEventListener('change', function () {
    state.arquetipo = arqSelect.value;
    saveState();
    update();
  });
  caminho7Btns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.caminho7 = b.dataset.caminho;
      caminho7Btns.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      saveState();
      update();
    });
  });
  iniciadoSwitch.addEventListener('click', function () {
    state.iniciado = !state.iniciado;
    iniciadoSwitch.setAttribute('aria-checked', state.iniciado ? 'true' : 'false');
    saveState();
    update();
  });
  formatoBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.formato = b.dataset.formato;
      saveState();
      update();
    });
  });
  criaturaNomeInput.addEventListener('input', function () {
    state.criaturaNome = criaturaNomeInput.value;
    saveState();
    update();
  });
  criaturaTamSelect.addEventListener('change', function () {
    state.criaturaTamanho = criaturaTamSelect.value;
    saveState();
    update();
  });
  addCustomMutBtn.addEventListener('click', function () {
    var nome = (customMutNome.value || '').trim();
    if (!nome) { showToast('Digite o nome da mutação personalizada.'); return; }
    var grau = customMutGrau.value || 'fraco';
    var teste = Object.assign({}, state, { mutacoes: state.mutacoes.concat([{ id: '', customNome: nome, grau: grau }]) });
    var av = avaliarMutacoes(teste);
    if (!av.valido) { showToast(av.erros[0]); return; }
    state.mutacoes.push({ id: '', customNome: nome, grau: grau });
    customMutNome.value = '';
    saveState();
    update();
  });
  origemBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.origemRamos = b.dataset.origem;
      origemBtns.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      saveState();
      update();
    });
  });
  artesaoSwitch.addEventListener('click', function () {
    state.artesao = !state.artesao;
    artesaoSwitch.setAttribute('aria-checked', state.artesao ? 'true' : 'false');
    saveState();
    update();
  });
  function textoTemperoDiscord() {
    var t = temperoById(state.tempId);
    if (!t) return 'Nenhum tempero selecionado.';
    var qtd = Math.max(1, Math.floor(num(state.tempQtd, 1)));
    var ct = calcTempero(t.id, {
      origem: state.tempOrigem || 'comprar-ramos',
      artesao: state.tempArtesao !== false,
      nectarRamos: state.tempNectarRamos
    });
    var custo = ct.final * qtd;
    var ramos = ct.ramos.map(function (r) { return qtd + '× ' + r.nome; }).join(', ');
    return [
      '**' + t.nome + '** (' + qtd + (qtd === 1 ? ' dose' : ' doses') + ' · ' + fmtMoeda(custo) + ')',
      '• Ramos: ' + ramos,
      '• Em Refeição: ' + t.efeitoRefeicao,
      '• Em Petisco: ' + t.efeitoPetisco
    ].join('\n');
  }

  function textoEspecialidadeDiscord() {
    if (especAtual === 'mixologista') {
      var res = calcBarril(state.barril);
      var cond = calcCondensado(state.condensadoRaridade || 'comum');
      var linhas = [
        '**Barril Arcano de Destilação** (' + fmtMoeda(res.totalPoDia) + ' / 50 PO/dia · ' + fmtKg(res.pesoKg) + ')',
        '• Condensado Arcano (' + cond.nome + '): ' + cond.texto
      ];
      res.compartimentos.forEach(function (d, i) {
        if (d.nome || d.poDiaPo > 0 || d.litros > 0) {
          linhas.push('• Comp. ' + (i + 1) + ': ' + (d.nome || 'Sem nome') + ' — ' + fmt(d.litros) + '/5 L · ' + fmtMoeda(d.poDiaPo) + '/dia');
        }
      });
      return linhas.join('\n');
    }
    if (especAtual === 'exotico') {
      var mc = calcMiniChef(state.nivel);
      return '**Mini Chef (Exótico nv. ' + clampNivel(state.nivel) + ')**\n• CA ' + mc.ca + ' · ' + mc.pv + ' PV · BP +' + mc.bp + '\n• Criação: 25 PO, 4h e 1 Refeição Mágica (libera um espaço de refeição).';
    }
    var arq = calcArquetipoResumo(especAtual, state.nivel);
    return '**' + arq.arquetipo.nome + ' (nv. ' + arq.nivel + ')**\n' +
      arq.ativas.map(function (h) { return '• Nv. ' + h.nivel + ' — ' + h.nome + ': ' + h.desc; }).join('\n');
  }

  function syncSideActions() {
    var ofi = state.oficina || 'cozinha';
    if (addListaBtn) addListaBtn.hidden = ofi !== 'cozinha';
    if (copyBtn) {
      copyBtn.textContent = ofi === 'despensa' ? 'Copiar tempero' : (ofi === 'especialidades' ? 'Copiar resumo' : 'Copiar prato');
    }
  }

  copyBtn.addEventListener('click', function () {
    var ofi = state.oficina || 'cozinha';
    if (ofi === 'despensa') copyText(textoTemperoDiscord(), copyBtn, 'Tempero copiado!');
    else if (ofi === 'especialidades') copyText(textoEspecialidadeDiscord(), copyBtn, 'Resumo copiado!');
    else copyText(textoPratoDiscord(calcCozinha(state)), copyBtn, 'Prato copiado!');
  });
  shareBtn.addEventListener('click', function () {
    var base = /^https?:$/.test(location.protocol) ? (location.origin + location.pathname) : SITE_URL;
    copyText(base + '?s=' + encodeShareState(), shareBtn, 'Link copiado!');
  });
  resetBtn.addEventListener('click', function () {
    var snap = JSON.stringify(state);
    var curOfi = state.oficina;
    state = estadoPadrao();
    state.oficina = curOfi;
    saveState();
    hydrateForm();
    showToast('Valores restaurados para o padrão.', 'Desfazer', function () {
      state = JSON.parse(snap);
      saveState();
      hydrateForm();
    });
  });
