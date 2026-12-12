  var STORAGE_KEY = 'cozinheiro-calc-v1';
  var SITE_URL = 'https://gabriel-sbs.github.io/calculadora-cozinheiro/';
  var state = null;
  var loadedFromShare = false;
  var foreignShareRejected = false;
  var brokenShareLink = false;
  var contaAnteriorShare = null;

  var GRAU_LABEL = {
    fraco: 'Fraco',
    medio: 'Médio',
    forte: 'Forte',
    incalculavel: 'Incalculável'
  };

  function saveState() {
    safeStorageSet(STORAGE_KEY, JSON.stringify(state));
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
    var m = q.match(/[?&]s=([^&]*)/);
    if (!m) return null;
    if (!m[1]) {
      brokenShareLink = true;
      return null;
    }
    var parsed = decodeJsonB64(m[1]);
    if (!parsed || typeof parsed !== 'object') {
      brokenShareLink = true;
      return null;
    }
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
    var salvo = null;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) salvo = JSON.parse(raw);
    } catch (e) {
      salvo = null;
    }
    var shared = decodeShareState();
    if (shared) {
      loadedFromShare = true;
      if (salvo && typeof salvo === 'object') contaAnteriorShare = mergeEstado(salvo);
      return mergeEstado(shared);
    }
    return salvo ? mergeEstado(salvo) : estadoPadrao();
  }

  // Toast com ação opcional ("Desfazer")
  var toastEl = document.getElementById('toast');
  var toastMsg = document.getElementById('toast-msg');
  var toastAction = document.getElementById('toast-undo');
  var toastFn = null, toastTimer = 0;

  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove('show');
    toastTimer = setTimeout(function () {
      try { if (toastEl.hidePopover) toastEl.hidePopover(); } catch (e) {}
      toastEl.hidden = true;
      if (toastEl.parentNode !== document.body) document.body.appendChild(toastEl);
    }, 220);
    toastFn = null;
  }

  function showToast(msg, actionLabel, actionFn, ms) {
    clearTimeout(toastTimer);
    var host = document.querySelector('dialog[open]') || document.body;
    if (toastEl.parentNode !== host) host.appendChild(toastEl);
    toastMsg.textContent = msg;
    toastFn = actionFn || null;
    toastAction.hidden = !actionFn;
    toastAction.textContent = actionLabel || '';
    toastEl.hidden = false;
    try {
      if (toastEl.hidePopover) toastEl.hidePopover();
      if (toastEl.showPopover) toastEl.showPopover();
    } catch (e) {}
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
      var baseM = typeof todasMutacoes === 'function' ? todasMutacoes() : MUTACOES_DB;
      return baseM.filter(function (m) {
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
      var baseT = typeof todosTemperos === 'function' ? todosTemperos() : TEMPEROS_DB;
      return baseT.filter(function (t) {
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
    // Invocação e Extra pedem nível 4 de personagem (p. 211-212), que pode vir de multiclasse
    var show = !state.iniciado;
    talentosArqDetails.hidden = !show;
    if (!show) return;
    var extrasWrap = document.getElementById('coz-arq-extras-wrap');
    if (extrasWrap) extrasWrap.hidden = nv < 3;

    var principal = state.arquetipo || '';
    if (!Array.isArray(state.arquetiposExtras)) state.arquetiposExtras = [];
    if (!state.arquetipoVersatil || typeof state.arquetipoVersatil !== 'object') {
      state.arquetipoVersatil = { '6': '', '10': '', '14': '' };
    }

    // 1. Arquétipo Extra (nível 4 de personagem, repetível)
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

    var cozInvChk = document.getElementById('coz-invocacao-chk');
    if (cozInvChk) cozInvChk.checked = !!state.cozInvocacao;

    // Badge resumo
    if (talentosArqBadge) {
      var partes = [];
      if (state.cozInvocacao) partes.push('Invocação');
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
  var cozInvocacaoChk = document.getElementById('coz-invocacao-chk');
  if (cozInvocacaoChk) {
    cozInvocacaoChk.addEventListener('change', function () {
      state.cozInvocacao = !!cozInvocacaoChk.checked;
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

    // Estoque de ramos e pagamento na Aba Cozinha
    if (tempEstoqueBar) {
      var showEst = state.origemRamos === 'estoque' && calc.custoTemperos.itens.length > 0 && typeof estoqueRamos !== 'undefined';
      var showPay = state.origemRamos === 'comprar-ramos' && calc.custoTemperos.final > 0;
      tempEstoqueBar.hidden = !showEst && !showPay;
      if (tempDescontarBtn) tempDescontarBtn.hidden = !showEst;
      if (typeof pagarPratoBtn !== 'undefined' && pagarPratoBtn) {
        pagarPratoBtn.hidden = !showPay;
        if (showPay) pagarPratoBtn.textContent = 'Pagar ' + fmtMoeda(calc.custoTemperos.final) + ' da Carteira';
      }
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
      } else if (showPay) {
        tempEstoqueBar.classList.remove('is-warn');
        tempEstoqueMsg.textContent = 'Ramos comprados para este prato (' + fmtMoeda(calc.custoTemperos.final) + ').';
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
  // d12 digitado ou rolado escolhe a linha; o 12 deixa você escolher qualquer tempero
  var caosD12El = document.getElementById('coz-caos-d12');
  if (caosD12El && caosSelectEl) caosD12El.addEventListener('change', function () {
    var n = Math.floor(Number(caosD12El.value));
    var row = MENU_CAOS_DB.filter(function (r) { return r.d12 === n; })[0];
    if (!row) return;
    caosD12El.setAttribute('data-resultado', row.nome);
    if (row.temperoId) {
      caosSelectEl.value = row.temperoId;
      caosSelectEl.dispatchEvent(new Event('change'));
    } else {
      showToast('d12 = 12: escolha qualquer tempero da lista.');
      caosSelectEl.focus();
    }
  });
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
    var url = base + '?s=' + encodeShareState();
    var msg = url.length > 4000
      ? 'Link copiado (longo: ' + url.length + ' caracteres; alguns apps podem cortar).'
      : 'Link copiado!';
    copyText(url, shareBtn, msg);
  });
  resetBtn.addEventListener('click', function () {
    if (typeof salvarPontoRecuperacao === 'function') salvarPontoRecuperacao('Antes de restaurar padrão');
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

