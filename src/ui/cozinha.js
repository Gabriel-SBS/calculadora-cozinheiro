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

  function mergeEstado(raw) {
    var base = estadoPadrao();
    if (!raw || typeof raw !== 'object') return base;
    Object.keys(raw).forEach(function (k) {
      if (k in DEFAULTS) base[k] = raw[k];
    });
    if (!Array.isArray(base.mutacoes)) base.mutacoes = [];
    if (!Array.isArray(base.temperos)) base.temperos = [];
    if (!Array.isArray(base.criaturaTipos) || !base.criaturaTipos.length) base.criaturaTipos = ['Besta'];
    if (!Array.isArray(base.arquetiposExtras)) base.arquetiposExtras = [];
    if (!Array.isArray(base.nectarRamos) || base.nectarRamos.length !== 3) base.nectarRamos = DEFAULTS.nectarRamos.slice();
    if (!Array.isArray(base.tempNectarRamos) || base.tempNectarRamos.length !== 3) base.tempNectarRamos = DEFAULTS.tempNectarRamos.slice();
    base.usosArquetipo = Object.assign({}, DEFAULTS.usosArquetipo, (raw.usosArquetipo && typeof raw.usosArquetipo === 'object') ? raw.usosArquetipo : {});
    base.arquetipoVersatil = Object.assign({}, DEFAULTS.arquetipoVersatil, (raw.arquetipoVersatil && typeof raw.arquetipoVersatil === 'object') ? raw.arquetipoVersatil : {});
    var rawBarril = Array.isArray(raw.barril) ? raw.barril : [];
    base.barril = [];
    for (var bi = 0; bi < 8; bi++) {
      base.barril.push(Object.assign(compartimentoVazio(), (rawBarril[bi] && typeof rawBarril[bi] === 'object') ? rawBarril[bi] : {}));
    }
    return base;
  }

  function loadState() {
    var shared = decodeShareState();
    if (shared) {
      loadedFromShare = true;
      return mergeEstado(shared);
    }
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return estadoPadrao();
      var parsed = JSON.parse(raw);
      return mergeEstado(parsed);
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
  var progSwitch = document.getElementById('prog-switch');
  var arqSelect = document.getElementById('coz-arquetipo');
  var arqRow = document.getElementById('coz-arq-row');
  var secTempBox = document.getElementById('coz-sec-temp-box');
  var talentosArqDetails = document.getElementById('coz-talentos-arq-details');
  var talentosArqBadge = document.getElementById('coz-talentos-arq-badge');
  var arqExtrasChipsEl = document.getElementById('coz-arq-extras-chips');
  var arqVersatilWrapEl = document.getElementById('coz-arq-versatil-wrap');
  var arqVersatilListEl = document.getElementById('coz-arq-versatil-list');
  var arqDuploWrapEl = document.getElementById('coz-arq-duplo-wrap');
  var arqDuploSelect = document.getElementById('coz-arq-duplo');
  var caminho7Wrap = document.getElementById('coz-caminho7-wrap');
  var caminho7Btns = Array.prototype.slice.call(document.querySelectorAll('#coz-caminho7-seg .seg-btn'));
  var iniciadoSwitch = document.getElementById('coz-iniciado-switch');
  var formatoBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-formato-seg .seg-btn'));
  var btnBebida = document.getElementById('coz-btn-bebida');
  var btnComum = document.getElementById('coz-btn-comum');
  var criaturaBlockEl = document.getElementById('coz-criatura-block');
  var criaturaComboWrap = document.getElementById('coz-criatura-combo-wrap');
  var criaturaSugWrap = document.getElementById('coz-criatura-sug-wrap');
  var criaturaSugChips = document.getElementById('coz-criatura-sug-chips');
  var hbCountEl = document.getElementById('coz-hb-count');
  var hbNomeInput = document.getElementById('coz-hb-nome');
  var hbTamSelect = document.getElementById('coz-hb-tam');
  var hbTipoSelect = document.getElementById('coz-hb-tipo');
  var hbMutSel = document.getElementById('coz-hb-mut-sel');
  var hbMutDet = document.getElementById('coz-hb-mut-det');
  var hbMutAddBtn = document.getElementById('coz-hb-mut-add');
  var hbMutChipsEl = document.getElementById('coz-hb-mut-chips');
  var hbSaveBtn = document.getElementById('coz-hb-save-btn');
  var hbExportBtn = document.getElementById('coz-hb-export-btn');
  var hbImportBtn = document.getElementById('coz-hb-import-btn');
  var hbFileInput = document.getElementById('coz-hb-file-input');
  var hbListEl = document.getElementById('coz-hb-list');
  var despNotasViewEl = document.getElementById('coz-desp-notas-view');
  var limparPratoBtn = document.getElementById('coz-limpar-prato-btn');
  var criaturaGuardarDespBtn = document.getElementById('coz-criatura-guardar-desp');
  var descansoCurtoBtn = document.getElementById('coz-descanso-curto-btn');
  var descansoLongoBtn = document.getElementById('coz-descanso-longo-btn');
  var refTbodyEl = document.getElementById('coz-ref-tbody');
  var secMutBox = document.getElementById('coz-sec-mut-box');
  var defumadorWrapEl = document.getElementById('coz-defumador-wrap');
  var defumadorSwitchEl = document.getElementById('coz-defumador-switch');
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
  var tempWarnEl = document.getElementById('coz-temp-warn');
  var nectarWrap = document.getElementById('coz-nectar-wrap');
  var magiaDetailsEl = document.getElementById('coz-magia-details');
  var magiaBadgeEl = document.getElementById('coz-magia-badge');
  var magiaAtribBtns = Array.prototype.slice.call(document.querySelectorAll('#coz-magia-atrib-seg .seg-btn'));
  var magiaModInput = document.getElementById('coz-magia-mod');
  var buffetWrapEl = document.getElementById('coz-buffet-wrap');
  var buffetLabelEl = document.getElementById('coz-buffet-label');
  var buffetInput = document.getElementById('coz-buffet-infusao');
  var buffetNoteEl = document.getElementById('coz-buffet-note');
  var caosWrapEl = document.getElementById('coz-caos-wrap');
  var caosSwitchEl = document.getElementById('coz-caos-switch');
  var caosSelectWrapEl = document.getElementById('coz-caos-select-wrap');
  var caosSelectEl = document.getElementById('coz-caos-select');

  if (caosSelectEl) {
    var optNone = document.createElement('option');
    optNone.value = '';
    optNone.textContent = 'Selecione o tempero rolado no 1d12...';
    caosSelectEl.appendChild(optNone);
    MENU_CAOS_DB.forEach(function (row) {
      if (!row.temperoId) return;
      var opt = document.createElement('option');
      opt.value = row.temperoId;
      opt.textContent = 'd12 = ' + row.d12 + ' · ' + row.nome;
      caosSelectEl.appendChild(opt);
    });
  }

  var MUTACAO_DETALHE_PLACEHOLDER = {
    pericia_selvagem: 'Qual perícia? (ex.: Percepção, Furtividade)',
    sentidos_selvagens: 'Qual sentido? (ex.: Percepção às Cegas 3 m)',
    deslocamentos_selvagens: 'Qual deslocamento? (ex.: Voo 18 m, Natação 9 m)',
    resistencia_selvagem: 'Qual TR? (ex.: Destreza, Sabedoria)',
    resistencia_dano: 'Qual tipo de dano? (ex.: Fogo, Veneno)',
    resiliencia_condicao: 'Qual condição? (ex.: Amedrontado, Envenenado)',
    imunidade_elemental: 'Qual tipo de dano? (ex.: Veneno, Fogo)',
    efeito_area_ofensivo: 'Geometria/dano? (ex.: Cone 4,5 m · Fogo · TR DES)',
    respiracao_adaptativa: 'Qual meio? (ex.: Aquática, Anfíbia, Fumaça)',
    vulnerabilidade_induzida: 'Qual tipo de dano? (ex.: Frio, Radiante)',
    empecilho: 'Qual perícia? (ex.: Acrobacia, Furtividade)',
    impedimento: 'Qual impedimento? (Manco, Ofuscado, Voz Falha, Surdez)',
    reflexos_lentos: 'Qual TR? (ex.: Destreza, Constituição)',
    creme_de_la_creme: 'Qual ação/resistência lendária? (ex.: Ataque com Cauda)'
  };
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
      var isProg = state && state.modoProgressao !== false;
      var lim = isProg ? limitesMutacoes(state) : null;
      return MUTACOES_DB.filter(function (m) {
        if (lim) {
          if (m.grau === 'incalculavel' && !lim.permiteCreme) return false;
          var g = m.grau === 'variavel' ? 'fraco' : m.grau;
          if (g !== 'incalculavel' && (GRAU_ORDEM[g] || 1) > (GRAU_ORDEM[lim.grauMax] || 1)) return false;
        }
        if (!nq) return true;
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
      var base = (m.grau === 'variavel' ? 'Fraco/Médio' : GRAU_LABEL[m.grau]) + ' · ' + m.duracao;
      if (!state) return base;
      var lim = limitesMutacoes(state);
      if (m.grau === 'incalculavel' && !lim.permiteCreme) return base + ' · nv. 20';
      var g = m.grau === 'variavel' ? 'fraco' : m.grau;
      if (g !== 'incalculavel' && (GRAU_ORDEM[g] || 1) > (GRAU_ORDEM[lim.grauMax] || 1)) {
        return base + ' · acima do nível';
      }
      return base;
    },
    emptyText: 'Nenhuma mutação encontrada.',
    openOnFocus: true,
    openEmpty: true,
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
      var isProg = state && state.modoProgressao !== false;
      var fmtAtual = state ? (state.formato || 'refeicao') : 'refeicao';
      return TEMPEROS_DB.filter(function (t) {
        if (isProg) {
          if (fmtAtual === 'comum' && t.escopo !== 'qualquer') return false;
          if (t.escopo === 'petisco' && fmtAtual !== 'petisco') return false;
          if (t.escopo === 'refeicao' && fmtAtual !== 'refeicao') return false;
        }
        if (!nq) return true;
        var blob = normalizeSearch(t.nome + ' ' + t.categoria + ' ' + t.efeitoRefeicao + ' ' + t.efeitoPetisco);
        return blob.indexOf(nq) !== -1;
      });
    },
    group: function (t) { return { key: t.categoria }; },
    meta: function (t) {
      var precoTxt = t.ramosEscolha ? '15–350 PO' : fmtMoeda((calcTempero(t.id, { origem: 'comprar-ramos', artesao: false }) || {}).cheioUnit || 0);
      if (!state) return precoTxt;
      var fmtAtual = state.formato || 'refeicao';
      if (fmtAtual === 'comum' && t.escopo !== 'qualquer') return precoTxt + ' · só prato mágico';
      if (t.escopo === 'petisco' && fmtAtual !== 'petisco') return precoTxt + ' · só petiscos';
      if (t.escopo === 'refeicao' && fmtAtual !== 'refeicao') return precoTxt + ' · só refeição';
      return precoTxt;
    },
    emptyText: 'Nenhum tempero encontrado.',
    openOnFocus: true,
    openEmpty: true,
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
    var hab = habilidadesArquetipoAtivas(state);
    var mostrar = hab.tem('exotico', 6) || hab.tem('exotico', 10) || hab.tem('exotico', 14);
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

      var ph = m ? MUTACAO_DETALHE_PLACEHOLDER[m.id] : 'Detalhe ou observação (opcional)';
      if (ph) {
        var detInput = document.createElement('input');
        detInput.type = 'text';
        detInput.className = 'coz-mut-detalhe';
        detInput.placeholder = ph;
        detInput.value = item.detalhe || '';
        detInput.setAttribute('aria-label', 'Detalhe de ' + (m ? m.nome : (item.customNome || 'mutação')));
        detInput.addEventListener('input', function () {
          state.mutacoes[idx].detalhe = detInput.value;
          saveState();
        });
        card.appendChild(detInput);
      }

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
    if (calc.buffetInfo && calc.buffetInfo.ativoNoFormato && calc.buffetInfo.infusao) {
      linhas.push('• ' + (calc.buffetInfo.caminho === 'debuffet' ? 'Debuffet' : 'Buffet') + ' (ação livre 1×/rodada): ' + calc.buffetInfo.infusao);
    }
    if (calc.defumadorAtivo) {
      linhas.push('• Defumador (Hell\'s Kitchen nv. 10): fumaça por 8h em raio de 6 m (exige carne de Corruptor; não carrega venenos/poções)');
    }
    if (!calc.formatoInfo.semMutacoes && state.mutacoes.length) {
      var mTxts = state.mutacoes.map(function (x) {
        var m = x.id ? mutacaoById(x.id) : null;
        var base = (m ? m.nome : x.customNome) + ' (' + (GRAU_LABEL[x.grau] || x.grau) + ')';
        return x.detalhe && x.detalhe.trim() ? base + ': ' + x.detalhe.trim() : base;
      });
      linhas.push('• Mutações: ' + mTxts.join(', '));
    }
    if (calc.custoTemperos.itens.length || calc.caosTempero) {
      var tTxts = calc.custoTemperos.itens.map(function (ct) { return ct.tempero.nome; });
      if (calc.caosTempero) tTxts.push(calc.caosTempero.nome + ' (Caos · grátis)');
      linhas.push('• Temperos: ' + tTxts.join(', ') + ' (' + fmtMoeda(calc.custoTemperos.final) + ')');
    }
    return linhas.join('\n');
  }

  function renderTalentosArquetipo() {
    if (!talentosArqDetails) return;
    var nv = clampNivel(state.nivel);
    var show = !state.iniciado && nv >= 4;
    talentosArqDetails.hidden = !show;
    if (!show) return;

    var principal = state.arquetipo || '';
    if (!Array.isArray(state.arquetiposExtras)) state.arquetiposExtras = [];
    if (!state.arquetipoVersatil || typeof state.arquetipoVersatil !== 'object') {
      state.arquetipoVersatil = { '6': '', '10': '', '14': '' };
    }

    // 1. Arquétipo Extra (nv. 4+, repetível)
    if (arqExtrasChipsEl) {
      arqExtrasChipsEl.innerHTML = '';
      ARQUETIPOS_DB.forEach(function (a) {
        if (a.id === principal) return;
        var on = state.arquetiposExtras.indexOf(a.id) !== -1;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-chip' + (on ? ' active' : '');
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = a.nome + ' (nv. 3: ' + a.niveis[0].nome.split(' ')[0] + ')';
        btn.title = 'Arquétipo Extra: ' + a.niveis[0].nome;
        btn.addEventListener('click', function () {
          var arr = state.arquetiposExtras.slice();
          var i = arr.indexOf(a.id);
          if (i !== -1) arr.splice(i, 1);
          else arr.push(a.id);
          state.arquetiposExtras = arr;
          saveState();
          update();
        });
        arqExtrasChipsEl.appendChild(btn);
      });
    }

    // 2. Arquétipo Versátil (nv. 6+, repetível)
    var showVers = !!principal && nv >= 6;
    if (arqVersatilWrapEl) arqVersatilWrapEl.hidden = !showVers;
    if (showVers && arqVersatilListEl) {
      arqVersatilListEl.innerHTML = '';
      var arqPrin = arquetipoById(principal);
      [6, 10, 14].forEach(function (marco) {
        if (nv < marco) return;
        var featOrig = null;
        if (arqPrin) {
          for (var k = 0; k < arqPrin.niveis.length; k++) {
            if (arqPrin.niveis[k].nivel === marco) { featOrig = arqPrin.niveis[k]; break; }
          }
        }
        var row = document.createElement('div');
        row.className = 'coz-versatil-row';
        var lbl = document.createElement('span');
        lbl.textContent = 'Nv. ' + marco + (featOrig ? ' (' + featOrig.nome + ')' : '') + ':';
        var sel = document.createElement('select');
        sel.setAttribute('aria-label', 'Trocar habilidade do nível ' + marco);
        var opt0 = document.createElement('option');
        opt0.value = '';
        opt0.textContent = 'Manter habilidade original';
        sel.appendChild(opt0);
        ARQUETIPOS_DB.forEach(function (other) {
          if (other.id === principal) return;
          other.niveis.forEach(function (h) {
            if (h.nivel >= marco) return;
            var opt = document.createElement('option');
            opt.value = other.id + ':' + h.nivel;
            opt.textContent = other.nome + ' nv. ' + h.nivel + ' — ' + h.nome;
            sel.appendChild(opt);
          });
        });
        sel.value = state.arquetipoVersatil[String(marco)] || '';
        sel.addEventListener('change', function () {
          state.arquetipoVersatil[String(marco)] = sel.value;
          saveState();
          update();
        });
        row.appendChild(lbl);
        row.appendChild(sel);
        arqVersatilListEl.appendChild(row);
      });
    }

    // 3. Dádiva Épica: Arquétipo Duplo (nv. 19+)
    var showDuplo = nv >= 19;
    if (arqDuploWrapEl) arqDuploWrapEl.hidden = !showDuplo;
    if (showDuplo && arqDuploSelect) {
      Array.prototype.forEach.call(arqDuploSelect.options, function (opt) {
        opt.disabled = !!opt.value && opt.value === principal;
      });
      if (state.arquetipoDuplo === principal) state.arquetipoDuplo = '';
      arqDuploSelect.value = state.arquetipoDuplo || '';
    }

    // Badge resumo
    if (talentosArqBadge) {
      var partes = [];
      var extrasValidos = state.arquetiposExtras.filter(function (id) { return id && id !== principal; });
      if (extrasValidos.length) partes.push(extrasValidos.length + ' extra');
      var versCount = [6, 10, 14].filter(function (m) { return nv >= m && !!state.arquetipoVersatil[String(m)]; }).length;
      if (versCount) partes.push(versCount + ' versátil');
      if (showDuplo && state.arquetipoDuplo) {
        var ad = arquetipoById(state.arquetipoDuplo);
        partes.push('Duplo: ' + (ad ? ad.nome : state.arquetipoDuplo));
      }
      talentosArqBadge.textContent = partes.length ? partes.join(' · ') : 'nenhum';
    }
  }

  if (arqDuploSelect) {
    arqDuploSelect.addEventListener('change', function () {
      state.arquetipoDuplo = arqDuploSelect.value;
      saveState();
      update();
    });
  }

  function updateCozinha() {
    var calc = calcCozinha(state);
    var hab = habilidadesArquetipoAtivas(state);
    var isProg = state.modoProgressao !== false;
    if (progSwitch) progSwitch.setAttribute('aria-checked', isProg ? 'true' : 'false');
    var podeBebida = hab.tem('mixologista', 10);
    var podeComum = !isProg || calc.prog.maxTemperos > 0;
    btnBebida.hidden = !podeBebida;
    if (btnComum) btnComum.hidden = !podeComum;
    if (btnBebida.parentElement) {
      var visCount = 2 + (podeBebida ? 1 : 0) + (podeComum ? 1 : 0);
      btnBebida.parentElement.classList.remove('seg-2', 'seg-3', 'seg-4');
      btnBebida.parentElement.classList.add('seg-' + visCount);
    }
    if (!podeBebida && state.formato === 'bebida') {
      state.formato = 'refeicao';
    }
    if (!podeComum && state.formato === 'comum') {
      state.formato = 'refeicao';
    }
    var isComum = (state.formato || 'refeicao') === 'comum';
    if (criaturaBlockEl) criaturaBlockEl.hidden = isComum;
    if (secMutBox) secMutBox.hidden = isComum;
    if (defumadorWrapEl) {
      defumadorWrapEl.hidden = !calc.defumadorElegivel;
      if (defumadorSwitchEl) defumadorSwitchEl.setAttribute('aria-checked', state.defumadorAtivo ? 'true' : 'false');
    }
    arqRow.hidden = !!state.iniciado || (isProg && calc.prog.nivel < 3);
    caminho7Wrap.hidden = !calc.prog.buffetDebuffet;
    if (secTempBox) secTempBox.hidden = isProg && calc.prog.maxTemperos === 0;
    renderTalentosArquetipo();
    if (magiaDetailsEl) {
      magiaDetailsEl.hidden = !!state.iniciado;
      if (calc.iniciadoMagia && magiaBadgeEl) {
        var atkSinal = calc.iniciadoMagia.ataque >= 0 ? '+' + calc.iniciadoMagia.ataque : String(calc.iniciadoMagia.ataque);
        magiaBadgeEl.textContent = 'CD ' + calc.iniciadoMagia.cd + ' · ' + atkSinal + ' (' + calc.iniciadoMagia.atributo + ')';
      }
    }

    if (buffetWrapEl) {
      var showBuffet = !!(calc.buffetInfo && calc.buffetInfo.ativoNoFormato);
      buffetWrapEl.hidden = !showBuffet;
      if (showBuffet) {
        var isDeb = calc.buffetInfo.caminho === 'debuffet';
        buffetLabelEl.textContent = isDeb
          ? 'Infusão de Debuffet (poção maléfica ou veneno · ação livre 1×/rodada)'
          : 'Infusão de Buffet (poção benéfica · ação livre 1×/rodada)';
        buffetInput.placeholder = isDeb
          ? 'Ex.: Veneno de Verme-Púrpura, Poção de Sono'
          : 'Ex.: Poção de Cura Maior, Poção de Velocidade';
        buffetNoteEl.textContent = isDeb
          ? 'Venenos em petiscos não secam nem estragam enquanto mágicos (p. 34). Venenos em comida exigem tipo Ingestão (p. 31).'
          : 'A poção benéfica permanece ativa no petisco enquanto ele for mágico (p. 34).';
      }
    }

    if (caosWrapEl) {
      caosWrapEl.hidden = !calc.caosElegivel;
      if (caosSwitchEl) caosSwitchEl.setAttribute('aria-checked', state.caosAtivo ? 'true' : 'false');
      if (caosSelectWrapEl) caosSelectWrapEl.hidden = !state.caosAtivo;
      if (caosSelectEl) caosSelectEl.value = state.caosTemperoId || '';
    }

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
    if (tempWarnEl) {
      var tempAvisos = (calc.temperosAvisos || []).slice();
      if (calc.custoTemperos.itens.some(function (ct) { return ct.nectarValido === false; })) {
        tempAvisos.push('Néctar do Desejo exige 3 ramos diferentes (p. 32).');
      }
      if (tempAvisos.length) {
        tempWarnEl.hidden = false;
        tempWarnEl.innerHTML = '<div class="mw-head">' + ICON_WARN + '<span>Avisos dos temperos</span></div><ul>' +
          tempAvisos.map(function (a) { return '<li>' + a + '</li>'; }).join('') + '</ul>';
      } else {
        tempWarnEl.hidden = true;
        tempWarnEl.innerHTML = '';
      }
    }

    // Estoque de ramos na Aba Cozinha
    if (tempEstoqueBar) {
      var showEst = state.origemRamos === 'estoque' && calc.custoTemperos.itens.length > 0 && typeof estoqueRamos !== 'undefined';
      tempEstoqueBar.hidden = !showEst;
      if (showEst) {
        var checkEst = descontarRamosEstoque(estoqueRamos, calc.custoTemperos.ramosAgregados);
        tempEstoqueBar.classList.toggle('is-warn', !checkEst.ok);
        if (checkEst.ok) {
          tempEstoqueMsg.textContent = 'Todos os ramos necessários estão disponíveis no seu estoque.';
        } else {
          var faltasTxt = checkEst.faltando.map(function (f) {
            var r = RAMOS_MAP[f.id];
            return f.falta + '× ' + (r ? r.nome : f.id);
          }).join(', ');
          tempEstoqueMsg.textContent = 'Faltam no estoque: ' + faltasTxt + '.';
        }
      }
    }

    renderEconomiaAcao();
    renderGrupo();
    renderRefTabela();
    if (despNotasViewEl) {
      var nt = (state.despensaOrigemNotas || '').trim();
      despNotasViewEl.hidden = !nt || isComum;
      if (nt) {
        despNotasViewEl.innerHTML = '<strong>Notas da Despensa:</strong> ';
        despNotasViewEl.appendChild(document.createTextNode(nt));
      }
    }
    if (criaturaSugAtual) renderSugestoesCriatura(criaturaSugAtual);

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
    if (calc.caosTempero) {
      resultPropsEl.appendChild(propChip('Menu do Caos', calc.caosTempero.nome + ' (0 PO)'));
    }
    if (calc.defumadorAtivo) {
      resultPropsEl.appendChild(propChip('Defumador', 'Fumaça 6 m · 8h'));
    }
    if (calc.buffetInfo && calc.buffetInfo.ativoNoFormato && calc.buffetInfo.infusao) {
      resultPropsEl.appendChild(propChip(calc.buffetInfo.caminho === 'debuffet' ? 'Debuffet' : 'Buffet', calc.buffetInfo.infusao));
    }

    // Recibo / Resumo do prato
    breakdownEl.innerHTML = '';
    breakdownEl.appendChild(bRow('Bônus de Proficiência (nv. ' + calc.prog.nivel + ')', '+' + calc.prog.bp));
    breakdownEl.appendChild(bRow('Dado de Petiscos', calc.prog.petiscos));
    if (calc.iniciadoMagia) {
      var atkS = calc.iniciadoMagia.ataque >= 0 ? '+' + calc.iniciadoMagia.ataque : String(calc.iniciadoMagia.ataque);
      breakdownEl.appendChild(bRow('Iniciado em Magia (' + calc.iniciadoMagia.atributo + ')', 'CD ' + calc.iniciadoMagia.cd + ' · ' + atkS));
    }
    breakdownEl.appendChild(bRow('Duração', calc.formatoInfo.duracao));
    breakdownEl.appendChild(bRow('Validade', calc.formatoInfo.validade));
    if (calc.custoTemperos.aplicouMinimoPc) {
      breakdownEl.appendChild(bRow('Menor valor possível (1 PC)', '1 PC'));
    }
    breakdownEl.appendChild(bRow('Custo em ramos', fmtMoeda(calc.custoTemperos.final), true));

    liveEl.textContent = 'CD de Degustação ' + calc.cd + '. Custo dos temperos: ' + fmtMoeda(calc.custoTemperos.final);
    if (typeof renderCardapio === 'function' && Array.isArray(cardapio) && cardapio.length) renderCardapio();
  }

  function update() {
    var ofi = state.oficina || 'cozinha';
    if (ofi === 'cozinha') updateCozinha();
    else if (ofi === 'despensa' && typeof updateDespensa === 'function') updateDespensa();
    else if (ofi === 'especialidades' && typeof updateEspecialidades === 'function') updateEspecialidades();
  }

  // Listeners da Aba Cozinha
  if (progSwitch) {
    progSwitch.addEventListener('click', function () {
      state.modoProgressao = state.modoProgressao === false;
      progSwitch.setAttribute('aria-checked', state.modoProgressao ? 'true' : 'false');
      saveState();
      update();
      showToast(state.modoProgressao ? 'Modo Progressão ativado (exibe só o liberado no seu nível).' : 'Modo Completo ativado (todas as opções visíveis).');
    });
  }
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
    state.despensaOrigemId = '';
    state.despensaOrigemNotas = '';
    saveState();
    update();
  });
  criaturaTamSelect.addEventListener('change', function () {
    state.criaturaTamanho = criaturaTamSelect.value;
    saveState();
    update();
  });
  magiaAtribBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.magiaAtrib = b.dataset.atrib === 'sab' ? 'sab' : 'int';
      magiaAtribBtns.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      saveState();
      update();
    });
  });
  if (magiaModInput) {
    magiaModInput.addEventListener('input', function () {
      state.magiaMod = Math.floor(num(magiaModInput.value, 0));
      saveState();
      update();
    });
  }
  if (buffetInput) {
    buffetInput.addEventListener('input', function () {
      state.buffetInfusao = buffetInput.value;
      saveState();
      update();
    });
  }
  if (caosSwitchEl) {
    caosSwitchEl.addEventListener('click', function () {
      state.caosAtivo = !state.caosAtivo;
      caosSwitchEl.setAttribute('aria-checked', state.caosAtivo ? 'true' : 'false');
      saveState();
      update();
    });
  }
  if (caosSelectEl) {
    caosSelectEl.addEventListener('change', function () {
      state.caosTemperoId = caosSelectEl.value;
      saveState();
      update();
    });
  }
  if (defumadorSwitchEl) {
    defumadorSwitchEl.addEventListener('click', function () {
      state.defumadorAtivo = !state.defumadorAtivo;
      defumadorSwitchEl.setAttribute('aria-checked', state.defumadorAtivo ? 'true' : 'false');
      saveState();
      update();
    });
  }
  if (limparPratoBtn) {
    limparPratoBtn.addEventListener('click', function () {
      var prev = JSON.stringify({
        criaturaNome: state.criaturaNome,
        criaturaTamanho: state.criaturaTamanho,
        criaturaTipos: state.criaturaTipos,
        despensaOrigemId: state.despensaOrigemId,
        despensaOrigemNotas: state.despensaOrigemNotas,
        mutacoes: state.mutacoes,
        temperos: state.temperos,
        buffetInfusao: state.buffetInfusao,
        caosAtivo: state.caosAtivo,
        caosTemperoId: state.caosTemperoId,
        defumadorAtivo: state.defumadorAtivo
      });
      state.criaturaNome = '';
      state.criaturaTamanho = 'medio';
      state.criaturaTipos = ['Besta'];
      state.despensaOrigemId = '';
      state.despensaOrigemNotas = '';
      state.mutacoes = [];
      state.temperos = [];
      state.buffetInfusao = '';
      state.caosAtivo = false;
      state.caosTemperoId = '';
      state.defumadorAtivo = false;
      criaturaSugAtual = null;
      renderSugestoesCriatura(null);
      if (typeof criaturaCombo !== 'undefined' && criaturaCombo && criaturaCombo._input) {
        criaturaCombo._input.value = '';
        criaturaCombo._syncClear();
      }
      saveState();
      hydrateForm();
      showToast('Prato limpo (nível, arquétipo e Barril mantidos).', 'Desfazer', function () {
        Object.assign(state, JSON.parse(prev));
        saveState();
        hydrateForm();
      });
    });
  }

  // Busca de criaturas do SRD (308 em PT-BR + EN) e Criaturas Homebrew
  var HOMEBREW_KEY = 'cozinheiro-homebrew-v1';
  var homebrewCriaturas = [];
  var hbDraftMutacoes = [];
  var hbEditIdx = -1;
  var criaturaSugAtual = null;

  function loadHomebrewCriaturas() {
    try {
      var raw = localStorage.getItem(HOMEBREW_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function saveHomebrewCriaturas() {
    try { localStorage.setItem(HOMEBREW_KEY, JSON.stringify(homebrewCriaturas)); } catch (e) {}
  }
  function todasCriaturasCatalogo() {
    var hb = homebrewCriaturas.map(function (c) {
      return Object.assign({}, c, { grupo: 'Homebrew da mesa' });
    });
    return hb.concat(typeof CRIATURAS_SUGESTOES !== 'undefined' ? CRIATURAS_SUGESTOES : []);
  }

  function selecionarCriaturaCatalogo(cr) {
    if (!cr) { criaturaSugAtual = null; renderSugestoesCriatura(null); return; }
    criaturaSugAtual = cr;
    state.criaturaNome = cr.nome;
    state.criaturaTamanho = cr.tamanho || 'medio';
    state.despensaOrigemId = '';
    state.despensaOrigemNotas = '';
    if (cr.tipo) {
      var hab = habilidadesArquetipoAtivas(state);
      var multiExotico = (hab.tem('exotico', 6) || hab.tem('exotico', 10) || hab.tem('exotico', 14)) && state.criaturaTipos.length > 1;
      if (multiExotico) {
        if (state.criaturaTipos.indexOf(cr.tipo) === -1) state.criaturaTipos = state.criaturaTipos.concat([cr.tipo]);
      } else {
        state.criaturaTipos = [cr.tipo];
      }
    }
    criaturaNomeInput.value = cr.nome;
    criaturaTamSelect.value = state.criaturaTamanho;
    renderSugestoesCriatura(cr);
    saveState();
    update();
    showToast('Criatura selecionada: ' + cr.nome + ' (veja as mutações sugeridas abaixo).');
  }

  function renderSugestoesCriatura(cr) {
    if (!criaturaSugWrap || !criaturaSugChips) return;
    if (!cr || !cr.mutacoes || !cr.mutacoes.length) {
      criaturaSugWrap.hidden = true;
      criaturaSugChips.innerHTML = '';
      return;
    }
    var isProg = state && state.modoProgressao !== false;
    var lim = isProg ? limitesMutacoes(state) : null;
    criaturaSugWrap.hidden = false;
    criaturaSugChips.innerHTML = '';
    var ocultas = 0;
    cr.mutacoes.forEach(function (sug) {
      var m = mutacaoById(sug.id);
      if (!m) return;
      if (lim) {
        if (m.grau === 'incalculavel' && !lim.permiteCreme) { ocultas++; return; }
        var g = m.grau === 'variavel' ? 'fraco' : m.grau;
        if (g !== 'incalculavel' && (GRAU_ORDEM[g] || 1) > (GRAU_ORDEM[lim.grauMax] || 1)) { ocultas++; return; }
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-chip';
      btn.textContent = '+ ' + m.nome + (sug.detalhe ? ' (' + sug.detalhe + ')' : '');
      btn.addEventListener('click', function () {
        var antes = state.mutacoes.length;
        adicionarMutacao(m);
        if (state.mutacoes.length > antes && sug.detalhe) {
          state.mutacoes[state.mutacoes.length - 1].detalhe = sug.detalhe;
          saveState();
          update();
        }
      });
      criaturaSugChips.appendChild(btn);
    });
    if (ocultas > 0) {
      var note = document.createElement('span');
      note.className = 'mao-obra-note';
      note.style.margin = '4px 0 0';
      note.textContent = '+' + ocultas + (ocultas === 1 ? ' mutação de grau superior oculta no modo Progressão.' : ' mutações de grau superior ocultas no modo Progressão.');
      criaturaSugChips.appendChild(note);
    }
  }

  if (criaturaGuardarDespBtn) {
    criaturaGuardarDespBtn.addEventListener('click', function () {
      if (!criaturaSugAtual || typeof despensa === 'undefined') return;
      var cr = criaturaSugAtual;
      var tam = tamanhoById(cr.tamanho);
      var porcoes = (tam && tam.porcoes != null) ? tam.porcoes : 1;
      var notas = (cr.mutacoes || []).map(function (x) {
        var m = mutacaoById(x.id);
        return (m ? m.nome : x.id) + (x.detalhe ? ' (' + x.detalhe + ')' : '');
      }).join(', ');
      var item = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        nome: cr.nome,
        tamanho: tam ? tam.id : 'medio',
        tipo: cr.tipo || 'Besta',
        porcoes: porcoes,
        notas: notas
      };
      despensa.push(item);
      if (typeof saveDespensa === 'function') saveDespensa();
      if (typeof renderDespensaLista === 'function') renderDespensaLista();
      showToast(cr.nome + ' guardada na Despensa (' + porcoes + ' porç.).', 'Desfazer', function () {
        var idx = despensa.indexOf(item);
        if (idx !== -1) despensa.splice(idx, 1);
        if (typeof saveDespensa === 'function') saveDespensa();
        if (typeof renderDespensaLista === 'function') renderDespensaLista();
      });
    });
  }

  if (criaturaComboWrap) {
    var criaturaCombo = createCombo({
      placeholder: 'Buscar monstro em PT-BR ou EN (ex.: dragão, aranha, quimera, fogo, voo)',
      labelId: 'coz-criatura-combo-label',
      search: function (q) {
        var nq = normalizeSearch(q);
        var todas = todasCriaturasCatalogo();
        if (!nq) return todas.slice(0, 40);
        return todas.filter(function (c) {
          var mutBlob = (c.mutacoes || []).map(function (x) { return (x.detalhe || '') + ' ' + (x.id || ''); }).join(' ');
          var blob = normalizeSearch((c.nome || '') + ' ' + (c.en || '') + ' ' + (c.tipo || '') + ' ' + (c.grupo || '') + ' ' + mutBlob);
          return blob.indexOf(nq) !== -1;
        }).slice(0, 50);
      },
      group: function (c) { return { key: c.grupo || c.tipo || 'Criaturas' }; },
      meta: function (c) {
        var tam = tamanhoById(c.tamanho);
        return (tam ? tam.nome : c.tamanho) + ' · ' + (c.mutacoes ? c.mutacoes.length : 0) + ' mut.';
      },
      emptyText: 'Nenhuma criatura encontrada (digite o nome manualmente abaixo ou cadastre em Homebrew).',
      openOnFocus: true,
      openEmpty: true,
      onPick: function (c) {
        selecionarCriaturaCatalogo(c);
        criaturaCombo._input.value = c.nome;
        criaturaCombo._syncClear();
      },
      onClear: function () {
        criaturaSugAtual = null;
        renderSugestoesCriatura(null);
      }
    });
    criaturaComboWrap.appendChild(criaturaCombo);
  }

  // Criador e exportador enxuto de Criaturas Homebrew
  if (hbTipoSelect) {
    TIPOS_CRIATURA.forEach(function (tp) {
      var opt = document.createElement('option');
      opt.value = tp;
      opt.textContent = tp;
      hbTipoSelect.appendChild(opt);
    });
  }
  if (hbMutSel) {
    MUTACOES_DB.forEach(function (m) {
      var opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.nome + ' (' + (m.grau === 'variavel' ? 'Fraco/Médio' : GRAU_LABEL[m.grau]) + ')';
      hbMutSel.appendChild(opt);
    });
  }
  function renderHbDraftChips() {
    if (!hbMutChipsEl) return;
    hbMutChipsEl.innerHTML = '';
    hbDraftMutacoes.forEach(function (it, idx) {
      var m = mutacaoById(it.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-chip active';
      btn.textContent = (m ? m.nome : it.id) + (it.detalhe ? ' (' + it.detalhe + ')' : '') + ' ×';
      btn.title = 'Clique para remover';
      btn.addEventListener('click', function () {
        hbDraftMutacoes.splice(idx, 1);
        renderHbDraftChips();
      });
      hbMutChipsEl.appendChild(btn);
    });
  }
  if (hbMutAddBtn) {
    hbMutAddBtn.addEventListener('click', function () {
      var mid = hbMutSel ? hbMutSel.value : '';
      if (!mid) return;
      hbDraftMutacoes.push({ id: mid, detalhe: (hbMutDet && hbMutDet.value ? hbMutDet.value : '').trim() });
      if (hbMutDet) hbMutDet.value = '';
      renderHbDraftChips();
    });
  }
  function renderHomebrewLista() {
    if (hbCountEl) hbCountEl.textContent = homebrewCriaturas.length + (homebrewCriaturas.length === 1 ? ' salva' : ' salvas');
    if (!hbListEl) return;
    hbListEl.innerHTML = '';
    if (!homebrewCriaturas.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.textContent = 'Nenhuma criatura homebrew cadastrada ainda.';
      hbListEl.appendChild(p);
      return;
    }
    homebrewCriaturas.forEach(function (cr, idx) {
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';
      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      var nm = document.createElement('span');
      nm.textContent = cr.nome;
      var tam = tamanhoById(cr.tamanho);
      var tg = document.createElement('span');
      tg.className = 'coz-grau';
      tg.textContent = (tam ? tam.nome : cr.tamanho) + ' · ' + cr.tipo;
      title.appendChild(nm);
      title.appendChild(tg);
      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-ghost li-open-btn';
      editBtn.textContent = 'Editar';
      editBtn.addEventListener('click', function () {
        hbEditIdx = idx;
        if (hbNomeInput) hbNomeInput.value = cr.nome || '';
        if (hbTamSelect) hbTamSelect.value = tamanhoById(cr.tamanho) ? cr.tamanho : 'medio';
        if (hbTipoSelect) hbTipoSelect.value = cr.tipo || 'Monstruosidade';
        hbDraftMutacoes = Array.isArray(cr.mutacoes) ? cr.mutacoes.map(function (x) { return Object.assign({}, x); }) : [];
        renderHbDraftChips();
        if (hbSaveBtn) hbSaveBtn.textContent = 'Atualizar criatura';
        if (hbNomeInput) hbNomeInput.focus();
      });
      var useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.className = 'btn-ghost li-open-btn';
      useBtn.textContent = 'Usar';
      useBtn.addEventListener('click', function () { selecionarCriaturaCatalogo(cr); });
      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn-remove';
      rmBtn.style.height = '28px';
      rmBtn.style.width = '28px';
      rmBtn.innerHTML = ICON_X;
      rmBtn.setAttribute('aria-label', 'Remover criatura homebrew ' + cr.nome);
      rmBtn.addEventListener('click', function () {
        var rem = homebrewCriaturas.splice(idx, 1)[0];
        if (hbEditIdx === idx) {
          hbEditIdx = -1;
          hbDraftMutacoes = [];
          if (hbNomeInput) hbNomeInput.value = '';
          if (hbSaveBtn) hbSaveBtn.textContent = 'Salvar criatura';
          renderHbDraftChips();
        } else if (hbEditIdx > idx) {
          hbEditIdx--;
        }
        saveHomebrewCriaturas();
        renderHomebrewLista();
        showToast('Criatura removida: ' + rem.nome, 'Desfazer', function () {
          homebrewCriaturas.splice(idx, 0, rem);
          saveHomebrewCriaturas();
          renderHomebrewLista();
        });
      });
      acts.appendChild(editBtn);
      acts.appendChild(useBtn);
      acts.appendChild(rmBtn);
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);
      if (cr.mutacoes && cr.mutacoes.length) {
        var desc = document.createElement('p');
        desc.className = 'coz-sel-desc';
        desc.textContent = 'Mutações: ' + cr.mutacoes.map(function (x) {
          var m = mutacaoById(x.id);
          return (m ? m.nome : x.id) + (x.detalhe ? ' (' + x.detalhe + ')' : '');
        }).join(', ');
        card.appendChild(desc);
      }
      hbListEl.appendChild(card);
    });
  }
  if (hbSaveBtn) {
    hbSaveBtn.addEventListener('click', function () {
      var nome = (hbNomeInput && hbNomeInput.value ? hbNomeInput.value : '').trim();
      if (!nome) { showToast('Informe o nome da criatura homebrew.'); return; }
      var editando = hbEditIdx >= 0 && homebrewCriaturas[hbEditIdx];
      var registro = {
        id: editando ? homebrewCriaturas[hbEditIdx].id : ('hb_' + Date.now().toString(36)),
        nome: nome,
        tamanho: hbTamSelect ? hbTamSelect.value : 'medio',
        tipo: hbTipoSelect ? hbTipoSelect.value : 'Monstruosidade',
        mutacoes: hbDraftMutacoes.slice()
      };
      if (editando) {
        homebrewCriaturas[hbEditIdx] = registro;
        hbEditIdx = -1;
        hbSaveBtn.textContent = 'Salvar criatura';
      } else {
        homebrewCriaturas.push(registro);
      }
      hbDraftMutacoes = [];
      if (hbNomeInput) hbNomeInput.value = '';
      renderHbDraftChips();
      saveHomebrewCriaturas();
      renderHomebrewLista();
      showToast((editando ? 'Criatura homebrew atualizada: ' : 'Criatura homebrew salva e disponível na busca: ') + nome);
    });
  }
  if (hbExportBtn) {
    hbExportBtn.addEventListener('click', function () {
      if (!homebrewCriaturas.length) { showToast('Cadastre ao menos 1 criatura homebrew para exportar.'); return; }
      var payload = { app: APP_ID, tipo: 'homebrew-criaturas', v: APP_LINK_V, criaturas: homebrewCriaturas };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'cozinheiro-homebrew-monstros.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Monstros homebrew exportados em JSON.');
    });
  }
  if (hbImportBtn && hbFileInput) {
    hbImportBtn.addEventListener('click', function () { hbFileInput.click(); });
    hbFileInput.addEventListener('change', function () {
      var file = hbFileInput.files && hbFileInput.files[0];
      hbFileInput.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result || ''));
          var lista = Array.isArray(data) ? data : (data && Array.isArray(data.criaturas) ? data.criaturas : null);
          if (!lista || !lista.length) { showToast('Arquivo JSON sem criaturas válidas.'); return; }
          var added = 0;
          var updated = 0;
          lista.forEach(function (c) {
            if (!c || !c.nome) return;
            var nomeStr = String(c.nome).trim();
            if (!nomeStr) return;
            var normNome = normalizeSearch(nomeStr);
            var existingIdx = -1;
            for (var hi = 0; hi < homebrewCriaturas.length; hi++) {
              if ((c.id && homebrewCriaturas[hi].id === c.id) || normalizeSearch(homebrewCriaturas[hi].nome) === normNome) {
                existingIdx = hi;
                break;
              }
            }
            var entry = {
              id: existingIdx !== -1 ? homebrewCriaturas[existingIdx].id : (c.id || ('hb_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5))),
              nome: nomeStr,
              tamanho: tamanhoById(c.tamanho) ? c.tamanho : 'medio',
              tipo: c.tipo || 'Monstruosidade',
              mutacoes: Array.isArray(c.mutacoes) ? c.mutacoes : []
            };
            if (existingIdx !== -1) {
              homebrewCriaturas[existingIdx] = entry;
              updated++;
            } else {
              homebrewCriaturas.push(entry);
              added++;
            }
          });
          saveHomebrewCriaturas();
          renderHomebrewLista();
          var msg = [];
          if (added) msg.push(added + ' importada(s)');
          if (updated) msg.push(updated + ' atualizada(s)');
          showToast('Criaturas homebrew: ' + (msg.length ? msg.join(', ') : 'nenhuma alteração') + '.');
        } catch (e) {
          showToast('Não foi possível ler o JSON de criaturas.');
        }
      };
      reader.readAsText(file);
    });
  }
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
      nectarRamos: state.tempNectarRamos,
      qtd: qtd
    });
    var ramos = ct.ramos.map(function (rm) {
      var r = RAMOS_MAP[rm.id];
      return (rm.qtd * qtd) + '× ' + (r ? r.nome : rm.id);
    }).join(', ');
    return [
      '**' + t.nome + '** (' + qtd + (qtd === 1 ? ' dose' : ' doses') + ' · ' + fmtMoeda(ct.final) + ')',
      '• Ramos: ' + ramos,
      '• Em Refeição: ' + t.efeitoRefeicao,
      '• Em Petisco: ' + t.efeitoPetisco
    ].join('\n');
  }

  function textoEspecialidadeDiscord() {
    if (especAtual === 'mixologista') {
      var res = calcBarril(state.barril);
      var condProg = avancarDiasCondensado(state.condensadoRaridade || 'comum', state.condensadoDias || 0, 0);
      var cond = condProg.raridade;
      var condTxt = condProg.pronto ? 'Pronta! (' + cond.dias + '/' + cond.dias + ' dias)' : (condProg.diasDepois + '/' + cond.dias + ' dias');
      var linhas = [
        '**Barril Arcano de Destilação** (' + fmtMoeda(res.totalPoDia) + ' / 50 PO/dia · ' + fmtKg(res.pesoKg) + ')',
        '• Condensado Arcano (' + cond.nome + '): ' + condTxt
      ];
      res.compartimentos.forEach(function (d, i) {
        if (d.nome || d.poDiaPo > 0 || d.litros > 0 || d.poAcumulado > 0 || d.bebidaMagica) {
          if (d.bebidaMagica) {
            linhas.push('• Comp. ' + (i + 1) + ': ' + (d.nome || 'Bebida Mágica') + ' — ' + (d.bebidaPronta ? 'Bebida Mágica pronta!' : 'Bebida Mágica (' + d.diasBebida + '/1 dia)'));
          } else {
            var extraAc = d.poAcumulado > 0 ? (' · Acumulado: ' + fmtMoeda(d.poAcumulado) + (d.precoPo > 0 ? '/' + fmtMoeda(d.precoPo) : '')) : '';
            linhas.push('• Comp. ' + (i + 1) + ': ' + (d.nome || 'Sem nome') + ' — ' + fmt(d.litros) + '/5 L · ' + fmtMoeda(d.poDiaPo) + '/dia' + extraAc);
          }
        }
      });
      return linhas.join('\n');
    }
    if (especAtual === 'exotico') {
      return typeof textoMiniChefDiscord === 'function' ? textoMiniChefDiscord() : '';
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
    try { localStorage.setItem(RECEITAS_KEY, JSON.stringify(receitas)); } catch (e) {}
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
    try { localStorage.setItem(GRUPO_KEY, JSON.stringify(grupo)); } catch (e) {}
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
