  // UI do Modo Editor do Catálogo (toggle na aba Mesas + lápis na Enciclopédia + modal polido de edição)
  var COZ_EDITOR_ATIVO_KEY = 'cozinheiro-editor-ativo-v1';
  var modoEditorAtivo = false;
  try {
    modoEditorAtivo = localStorage.getItem(COZ_EDITOR_ATIVO_KEY) === '1';
  } catch (e) {}

  function isModoEditorAtivo() {
    return !!modoEditorAtivo;
  }

  var edDetails = document.getElementById('editor-catalogo-details');
  var edCountEl = document.getElementById('coz-ed-count');
  var edModeSwitch = document.getElementById('coz-ed-mode-switch');
  var edModePill = document.getElementById('coz-ed-mode-pill');
  var edOpenEncBtn = document.getElementById('coz-ed-open-enc-btn');
  var edEncBanner = document.getElementById('coz-enc-editor-banner');
  var edEncOffBtn = document.getElementById('coz-enc-editor-off-btn');

  var edCatSel = document.getElementById('coz-ed-cat');
  var edItemSel = document.getElementById('coz-ed-item');
  var edOpenItemBtn = document.getElementById('coz-ed-open-item-btn');
  var edRestAllBtn = document.getElementById('coz-ed-restore-all-btn');
  var edListEl = document.getElementById('coz-ed-list');

  // Modal polido de edição do item
  var edDlg = document.getElementById('editor-item-dialog');
  var edDlgClose = document.getElementById('coz-ed-dlg-close');
  var edDlgCancel = document.getElementById('coz-ed-dlg-cancel');
  var edDlgCat = document.getElementById('coz-ed-dlg-cat');
  var edDlgEditedPill = document.getElementById('coz-ed-dlg-edited-pill');
  var edDlgName = document.getElementById('coz-ed-dlg-name');
  var edOrigEl = document.getElementById('coz-ed-orig');
  var edCamposEl = document.getElementById('coz-ed-campos');
  var edSaveBtn = document.getElementById('coz-ed-save-btn');
  var edRestBtn = document.getElementById('coz-ed-restore-btn');

  var edModalCat = 'mutacoes';
  var edModalId = '';

  var _ED_CAT_LABELS = {
    criaturas: 'Criatura',
    mutacoes: 'Mutação',
    temperos: 'Tempero'
  };

  function _edCatalogoBase(cat) {
    if (cat === 'criaturas') return typeof CRIATURAS_SUGESTOES !== 'undefined' ? CRIATURAS_SUGESTOES : [];
    if (cat === 'mutacoes') return typeof MUTACOES_DB !== 'undefined' ? MUTACOES_DB : [];
    if (cat === 'temperos') return typeof TEMPEROS_DB !== 'undefined' ? TEMPEROS_DB : [];
    return [];
  }

  function _edItemOriginal(cat, id) {
    var arr = _edCatalogoBase(cat);
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === id) return arr[i];
    }
    return null;
  }

  function sincronizarToggleModoEditor() {
    var on = isModoEditorAtivo();
    if (edModeSwitch) {
      edModeSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
      edModeSwitch.classList.toggle('is-on', on);
    }
    if (edModePill) {
      edModePill.textContent = on ? 'Ativo' : 'Desligado';
      edModePill.classList.toggle('is-on', on);
    }
    if (edEncBanner) edEncBanner.hidden = !on;
  }

  function setModoEditorAtivo(on, silencioso) {
    modoEditorAtivo = !!on;
    safeStorageSet(COZ_EDITOR_ATIVO_KEY, modoEditorAtivo ? '1' : '0');
    sincronizarToggleModoEditor();
    if (typeof renderEncCriaturas === 'function') renderEncCriaturas();
    if (typeof renderEncMutacoes === 'function') renderEncMutacoes();
    if (!silencioso) {
      showToast(modoEditorAtivo
        ? 'Modo Editor ligado: clique no lápis na Enciclopédia para editar criaturas ou mutações.'
        : 'Modo Editor desligado (as edições já salvas nesta mesa continuam valendo).');
    }
  }

  function _edReaplicarTela() {
    saveEditorOverrides();
    if (typeof persistirCampanha === 'function') persistirCampanha();
    if (typeof renderMesasLista === 'function') renderMesasLista();
    if (typeof update === 'function') update();
    if (typeof renderEncCriaturas === 'function') renderEncCriaturas();
    if (typeof renderEncMutacoes === 'function') renderEncMutacoes();
    renderEditorUI();
  }

  function _edPreencherSelectItens() {
    if (!edCatSel || !edItemSel) return;
    var cat = edCatSel.value || 'temperos';
    var prev = edItemSel.value;
    var base = _edCatalogoBase(cat);
    var ovMap = (EDITOR_OVERRIDES && EDITOR_OVERRIDES[cat]) || {};

    edItemSel.innerHTML = '';
    base.forEach(function (it) {
      var opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.nome + (ovMap[it.id] ? ' · editado' : '');
      edItemSel.appendChild(opt);
    });
    if (prev && base.some(function (it) { return it.id === prev; })) {
      edItemSel.value = prev;
    } else if (base.length) {
      edItemSel.value = base[0].id;
    }
  }

  function _edCampoInput(id, label, valor, placeholder, tipo, extraAttrs) {
    var wrap = document.createElement('div');
    wrap.className = 'field-group';
    var lbl = document.createElement('label');
    lbl.htmlFor = id;
    lbl.textContent = label;
    var inp = document.createElement(tipo === 'textarea' ? 'textarea' : 'input');
    inp.id = id;
    if (tipo === 'textarea') {
      inp.className = 'ed-textarea';
      inp.rows = 3;
    } else {
      inp.type = tipo || 'text';
      inp.autocomplete = 'off';
    }
    inp.value = valor != null ? String(valor) : '';
    if (placeholder) inp.placeholder = placeholder;
    if (extraAttrs) {
      Object.keys(extraAttrs).forEach(function (k) { inp.setAttribute(k, extraAttrs[k]); });
    }
    wrap.appendChild(lbl);
    wrap.appendChild(inp);
    return wrap;
  }

  function _edCampoSelect(id, label, valor, opcoes) {
    var wrap = document.createElement('div');
    wrap.className = 'field-group';
    var lbl = document.createElement('label');
    lbl.htmlFor = id;
    lbl.textContent = label;
    var sel = document.createElement('select');
    sel.id = id;
    opcoes.forEach(function (op) {
      var o = document.createElement('option');
      o.value = op.v;
      o.textContent = op.t;
      if (String(valor || '') === String(op.v)) o.selected = true;
      sel.appendChild(o);
    });
    wrap.appendChild(lbl);
    wrap.appendChild(sel);
    return wrap;
  }

  function abrirModalEditorItem(cat, id) {
    if (!edDlg || !edCamposEl) return;
    var orig = _edItemOriginal(cat, id);
    if (!orig) { showToast('Item não encontrado no catálogo do Guia.'); return; }
    edModalCat = cat;
    edModalId = id;
    var ov = (EDITOR_OVERRIDES && EDITOR_OVERRIDES[cat] && EDITOR_OVERRIDES[cat][id]) || null;

    if (edDlgCat) edDlgCat.textContent = _ED_CAT_LABELS[cat] || cat;
    if (edDlgName) edDlgName.textContent = orig.nome;
    if (edDlgEditedPill) edDlgEditedPill.hidden = !ov;
    if (edRestBtn) edRestBtn.hidden = !ov;

    if (edOrigEl) {
      if (cat === 'criaturas') {
        edOrigEl.innerHTML = '<strong>Padrão do Guia:</strong> Tamanho ' + (orig.tamanho || 'medio') + ' · Tipo ' + (orig.tipo || 'Besta');
      } else if (cat === 'mutacoes') {
        edOrigEl.innerHTML = '<strong>Padrão do Guia:</strong> Grau ' + (orig.grau || 'fraco') + ' · Duração ' + (orig.duracao || '1 hora');
      } else if (cat === 'temperos') {
        var ramosBase = (orig.ramos || []).reduce(function (acc, rm) {
          var r = typeof RAMOS_MAP !== 'undefined' && RAMOS_MAP[rm.id];
          return acc + (r ? r.preco : 5) * (rm.qtd || 1);
        }, 0);
        edOrigEl.innerHTML = '<strong>Padrão do Guia:</strong> ~' + ramosBase + ' PO em ramos · ' + (orig.categoria || '');
      }
    }

    edCamposEl.innerHTML = '';

    var sec1 = document.createElement('div');
    sec1.className = 'ed-dlg-section';
    var t1 = document.createElement('p');
    t1.className = 'ed-dlg-sec-title';
    t1.textContent = 'Ajustes mecânicos';
    sec1.appendChild(t1);

    var grid1 = document.createElement('div');
    grid1.className = 'coz-grid-2';
    if (cat === 'criaturas') {
      grid1.appendChild(_edCampoSelect('coz-ed-f-tam', 'Tamanho', ov && ov.tamanho ? ov.tamanho : '', [
        { v: '', t: 'Manter padrão (' + (orig.tamanho || 'medio') + ')' },
        { v: 'miudo', t: 'Miúdo (1 porção)' },
        { v: 'pequeno', t: 'Pequeno (3 porções)' },
        { v: 'medio', t: 'Médio (8 porções)' },
        { v: 'grande', t: 'Grande (20 porções)' },
        { v: 'enorme', t: 'Enorme (100 porções)' },
        { v: 'imenso', t: 'Imenso (Incontável)' }
      ]));
      grid1.appendChild(_edCampoInput('coz-ed-f-tipo', 'Tipo', ov && ov.tipo ? ov.tipo : '', 'Manter ' + (orig.tipo || 'Besta'), 'text'));
    } else if (cat === 'mutacoes') {
      grid1.appendChild(_edCampoSelect('coz-ed-f-grau', 'Grau', ov && ov.grau ? ov.grau : '', [
        { v: '', t: 'Manter padrão (' + (orig.grau || 'fraco') + ')' },
        { v: 'fraco', t: 'Fraco' },
        { v: 'medio', t: 'Médio' },
        { v: 'forte', t: 'Forte' }
      ]));
      grid1.appendChild(_edCampoInput('coz-ed-f-dur', 'Duração', ov && ov.duracao ? ov.duracao : '', 'Manter ' + (orig.duracao || '1 hora'), 'text'));
    } else if (cat === 'temperos') {
      grid1.appendChild(_edCampoInput('coz-ed-f-preco', 'Preço fixo da mesa (PO)', ov && typeof ov.preco === 'number' ? ov.preco : '', 'Em branco = custo dos ramos', 'number', { min: '0', step: 'any' }));
    }
    sec1.appendChild(grid1);
    edCamposEl.appendChild(sec1);

    var sec2 = document.createElement('div');
    sec2.className = 'ed-dlg-section';
    var t2 = document.createElement('p');
    t2.className = 'ed-dlg-sec-title';
    t2.textContent = 'Regras e efeitos extras da mesa';
    sec2.appendChild(t2);

    var grid2 = document.createElement('div');
    grid2.className = 'coz-grid-2';
    grid2.appendChild(_edCampoInput('coz-ed-f-vant', 'Acrescentar vantagem', ov && ov.vantagemExtra ? ov.vantagemExtra : '', 'Ex.: +1d4 de cura ou vantagem em teste', 'textarea'));
    grid2.appendChild(_edCampoInput('coz-ed-f-desv', 'Acrescentar desvantagem', ov && ov.desvantagemExtra ? ov.desvantagemExtra : '', 'Ex.: exige TR de CON CD 12', 'textarea'));
    sec2.appendChild(grid2);

    if (cat === 'mutacoes' || cat === 'temperos') {
      sec2.appendChild(_edCampoInput('coz-ed-f-efeito', 'Efeito extra da mesa', ov && ov.efeitoExtra ? ov.efeitoExtra : '', 'Texto acrescentado ao efeito original do livro', 'textarea'));
    }
    edCamposEl.appendChild(sec2);

    if (!edDlg.open) edDlg.showModal();
  }

  function fecharModalEditorItem() {
    if (edDlg && edDlg.open) edDlg.close();
  }

  function _edColetarCampos(cat) {
    var raw = {};
    var g = function (id) {
      var el = document.getElementById(id);
      return el ? el.value : '';
    };
    if (cat === 'criaturas') {
      raw.tamanho = g('coz-ed-f-tam');
      raw.tipo = g('coz-ed-f-tipo');
    } else if (cat === 'mutacoes') {
      raw.grau = g('coz-ed-f-grau');
      raw.duracao = g('coz-ed-f-dur');
      raw.efeitoExtra = g('coz-ed-f-efeito');
    } else if (cat === 'temperos') {
      raw.preco = g('coz-ed-f-preco');
      raw.efeitoExtra = g('coz-ed-f-efeito');
    }
    raw.vantagemExtra = g('coz-ed-f-vant');
    raw.desvantagemExtra = g('coz-ed-f-desv');
    return _sanitizarUmOverride(cat, raw);
  }

  function _edResumoCampos(ov) {
    var partes = [];
    if (ov.tamanho) partes.push('Tam: ' + ov.tamanho);
    if (ov.tipo) partes.push('Tipo: ' + ov.tipo);
    if (ov.grau) partes.push('Grau: ' + ov.grau);
    if (ov.duracao) partes.push('Duração: ' + ov.duracao);
    if (typeof ov.preco === 'number') partes.push('Preço: ' + ov.preco + ' PO');
    if (ov.vantagemExtra) partes.push('+Vant: ' + ov.vantagemExtra);
    if (ov.desvantagemExtra) partes.push('+Desv: ' + ov.desvantagemExtra);
    if (ov.efeitoExtra) partes.push('+Mesa: ' + ov.efeitoExtra);
    return partes.join(' · ');
  }

  function renderEditorUI() {
    sincronizarToggleModoEditor();
    var total = contarEdicoesEditor(EDITOR_OVERRIDES);
    if (edCountEl) edCountEl.textContent = total + (total === 1 ? ' edição' : ' edições');
    if (edRestAllBtn) edRestAllBtn.hidden = total === 0;
    _edPreencherSelectItens();

    if (!edListEl) return;
    edListEl.innerHTML = '';
    if (!total) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.textContent = 'Nenhuma edição ativa nesta mesa. Tudo segue o padrão do Guia.';
      edListEl.appendChild(p);
      return;
    }

    ['criaturas', 'mutacoes', 'temperos'].forEach(function (cat) {
      var mapa = (EDITOR_OVERRIDES && EDITOR_OVERRIDES[cat]) || {};
      Object.keys(mapa).forEach(function (id) {
        var ov = mapa[id];
        var orig = _edItemOriginal(cat, id);
        var card = document.createElement('div');
        card.className = 'coz-sel-card';

        var head = document.createElement('div');
        head.className = 'coz-sel-head';
        var title = document.createElement('div');
        title.className = 'coz-sel-title';
        title.textContent = orig ? orig.nome : id;
        var badge = document.createElement('span');
        badge.className = 'coz-grau';
        badge.textContent = _ED_CAT_LABELS[cat] || cat;
        title.appendChild(badge);

        var acts = document.createElement('div');
        acts.className = 'coz-inline-actions';

        var editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-ghost li-open-btn';
        editBtn.textContent = '✎ Editar';
        editBtn.addEventListener('click', function () {
          abrirModalEditorItem(cat, id);
        });

        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-reset';
        delBtn.textContent = 'Restaurar livro';
        delBtn.addEventListener('click', function () {
          var prev = JSON.parse(JSON.stringify(EDITOR_OVERRIDES));
          delete EDITOR_OVERRIDES[cat][id];
          _edReaplicarTela();
          showToast((orig ? orig.nome : id) + ' voltou ao padrão do livro.', 'Desfazer', function () {
            EDITOR_OVERRIDES = prev;
            _edReaplicarTela();
          });
        });

        acts.appendChild(editBtn);
        acts.appendChild(delBtn);
        head.appendChild(title);
        head.appendChild(acts);
        card.appendChild(head);

        var desc = document.createElement('p');
        desc.className = 'mao-obra-note';
        desc.style.margin = '4px 0 0';
        desc.textContent = _edResumoCampos(ov);
        card.appendChild(desc);

        edListEl.appendChild(card);
      });
    });
  }

  if (edModeSwitch) {
    edModeSwitch.addEventListener('click', function () {
      setModoEditorAtivo(!isModoEditorAtivo());
    });
  }
  if (edEncOffBtn) {
    edEncOffBtn.addEventListener('click', function () {
      setModoEditorAtivo(false);
    });
  }
  if (edOpenEncBtn) {
    edOpenEncBtn.addEventListener('click', function () {
      var persDlg = document.getElementById('personagens-dialog');
      if (persDlg && persDlg.open) persDlg.close();
      var encBtn = document.getElementById('enciclopedia-btn');
      if (encBtn) encBtn.click();
    });
  }
  if (edCatSel) edCatSel.addEventListener('change', _edPreencherSelectItens);
  if (edOpenItemBtn) {
    edOpenItemBtn.addEventListener('click', function () {
      var cat = edCatSel ? edCatSel.value : 'temperos';
      var id = edItemSel ? edItemSel.value : '';
      if (!id) { showToast('Selecione um item para editar.'); return; }
      abrirModalEditorItem(cat, id);
    });
  }
  if (edDlgClose) edDlgClose.addEventListener('click', fecharModalEditorItem);
  if (edDlgCancel) edDlgCancel.addEventListener('click', fecharModalEditorItem);
  if (edDlg) {
    edDlg.addEventListener('click', function (ev) {
      if (ev.target === edDlg) fecharModalEditorItem();
    });
  }
  if (edSaveBtn) {
    edSaveBtn.addEventListener('click', function () {
      var cat = edModalCat;
      var id = edModalId;
      var orig = _edItemOriginal(cat, id);
      if (!orig) return;
      var limpo = _edColetarCampos(cat);
      var prev = JSON.parse(JSON.stringify(EDITOR_OVERRIDES));
      if (!limpo) {
        if (EDITOR_OVERRIDES[cat][id]) {
          delete EDITOR_OVERRIDES[cat][id];
          _edReaplicarTela();
          fecharModalEditorItem();
          showToast(orig.nome + ' voltou ao padrão do livro.', 'Desfazer', function () {
            EDITOR_OVERRIDES = prev;
            _edReaplicarTela();
          });
        } else {
          showToast('Preencha ao menos um campo para salvar uma edição.');
        }
        return;
      }
      EDITOR_OVERRIDES[cat][id] = limpo;
      _edReaplicarTela();
      fecharModalEditorItem();
      showToast('Edição salva em ' + orig.nome + '.', 'Desfazer', function () {
        EDITOR_OVERRIDES = prev;
        _edReaplicarTela();
      });
    });
  }
  if (edRestBtn) {
    edRestBtn.addEventListener('click', function () {
      var cat = edModalCat;
      var id = edModalId;
      if (!EDITOR_OVERRIDES[cat] || !EDITOR_OVERRIDES[cat][id]) return;
      var orig = _edItemOriginal(cat, id);
      var prev = JSON.parse(JSON.stringify(EDITOR_OVERRIDES));
      delete EDITOR_OVERRIDES[cat][id];
      _edReaplicarTela();
      fecharModalEditorItem();
      showToast((orig ? orig.nome : id) + ' voltou ao padrão do livro.', 'Desfazer', function () {
        EDITOR_OVERRIDES = prev;
        _edReaplicarTela();
      });
    });
  }
  if (edRestAllBtn) {
    edRestAllBtn.addEventListener('click', function () {
      if (!contarEdicoesEditor(EDITOR_OVERRIDES)) return;
      var prev = JSON.parse(JSON.stringify(EDITOR_OVERRIDES));
      EDITOR_OVERRIDES = editorOverridesVazio();
      _edReaplicarTela();
      showToast('Todas as edições da mesa voltaram ao padrão do livro.', 'Desfazer', function () {
        EDITOR_OVERRIDES = prev;
        _edReaplicarTela();
      });
    });
  }

  function abrirModoEditorCatalogo() {
    if (typeof abrirPersonagens === 'function') abrirPersonagens('mesas');
    if (edDetails) {
      edDetails.open = true;
      edDetails.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
