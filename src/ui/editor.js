  // UI do Modo Editor do Catálogo (dentro de Personagens e Mesas -> Mesas)
  var edDetails = document.getElementById('editor-catalogo-details');
  var edCountEl = document.getElementById('coz-ed-count');
  var edCatSel = document.getElementById('coz-ed-cat');
  var edBuscaIn = document.getElementById('coz-ed-busca');
  var edItemSel = document.getElementById('coz-ed-item');
  var edOrigEl = document.getElementById('coz-ed-orig');
  var edCamposEl = document.getElementById('coz-ed-campos');
  var edSaveBtn = document.getElementById('coz-ed-save-btn');
  var edRestBtn = document.getElementById('coz-ed-restore-btn');
  var edRestAllBtn = document.getElementById('coz-ed-restore-all-btn');
  var edListEl = document.getElementById('coz-ed-list');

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
    var cat = edCatSel.value || 'mutacoes';
    var q = edBuscaIn ? normalizeSearch(edBuscaIn.value || '') : '';
    var prev = edItemSel.value;
    var base = _edCatalogoBase(cat);
    var ovMap = (EDITOR_OVERRIDES && EDITOR_OVERRIDES[cat]) || {};

    var filtrados = base.filter(function (it) {
      if (!q) return true;
      var hay = normalizeSearch((it.nome || '') + ' ' + (it.tipo || '') + ' ' + (it.en || ''));
      return hay.indexOf(q) !== -1;
    });

    edItemSel.innerHTML = '';
    if (!filtrados.length) {
      var opt0 = document.createElement('option');
      opt0.value = '';
      opt0.textContent = 'Nenhum item encontrado';
      edItemSel.appendChild(opt0);
      return;
    }

    filtrados.forEach(function (it) {
      var opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.nome + (ovMap[it.id] ? ' (editado)' : '');
      edItemSel.appendChild(opt);
    });

    if (prev && filtrados.some(function (it) { return it.id === prev; })) {
      edItemSel.value = prev;
    } else {
      edItemSel.value = filtrados[0].id;
    }
  }

  function _edCampoInput(id, label, valor, placeholder, tipo, extraAttrs) {
    var wrap = document.createElement('div');
    wrap.className = 'field-group';
    var lbl = document.createElement('label');
    lbl.htmlFor = id;
    lbl.textContent = label;
    var inp = document.createElement('input');
    inp.id = id;
    inp.type = tipo || 'text';
    inp.autocomplete = 'off';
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

  function _edRenderCampos() {
    if (!edCatSel || !edItemSel || !edCamposEl) return;
    var cat = edCatSel.value || 'mutacoes';
    var id = edItemSel.value;
    var orig = _edItemOriginal(cat, id);
    var ov = (EDITOR_OVERRIDES && EDITOR_OVERRIDES[cat] && EDITOR_OVERRIDES[cat][id]) || null;

    edCamposEl.innerHTML = '';
    if (edRestBtn) edRestBtn.hidden = !ov;

    if (!orig) {
      if (edOrigEl) edOrigEl.textContent = 'Selecione um item oficial do livro para editar.';
      return;
    }

    if (edOrigEl) {
      var resumoOrig = orig.nome + ' (nome travado)';
      if (cat === 'criaturas') {
        resumoOrig += ' · Livro: ' + (orig.tamanho || 'medio') + ' · ' + (orig.tipo || 'Besta');
      } else if (cat === 'mutacoes') {
        resumoOrig += ' · Livro: grau ' + (orig.grau || 'fraco') + ' · duração ' + (orig.duracao || '1 hora');
      } else if (cat === 'temperos') {
        var ramosBase = (orig.ramos || []).reduce(function (acc, rm) {
          var r = typeof RAMOS_MAP !== 'undefined' && RAMOS_MAP[rm.id];
          return acc + (r ? r.preco : 5) * (rm.qtd || 1);
        }, 0);
        resumoOrig += ' · Livro: ~' + ramosBase + ' PO em ramos · ' + (orig.categoria || '');
      }
      edOrigEl.textContent = resumoOrig;
    }

    var grid1 = document.createElement('div');
    grid1.className = 'coz-grid-2';

    if (cat === 'criaturas') {
      grid1.appendChild(_edCampoSelect('coz-ed-f-tam', 'Tamanho (opcional)', ov && ov.tamanho ? ov.tamanho : '', [
        { v: '', t: 'Padrão do livro (' + (orig.tamanho || 'medio') + ')' },
        { v: 'miudo', t: 'Miúdo (1 porção)' },
        { v: 'pequeno', t: 'Pequeno (3 porções)' },
        { v: 'medio', t: 'Médio (8 porções)' },
        { v: 'grande', t: 'Grande (20 porções)' },
        { v: 'enorme', t: 'Enorme (100 porções)' },
        { v: 'imenso', t: 'Imenso (Incontável)' }
      ]));
      grid1.appendChild(_edCampoInput('coz-ed-f-tipo', 'Tipo (opcional)', ov && ov.tipo ? ov.tipo : '', orig.tipo || 'Besta', 'text'));
      edCamposEl.appendChild(grid1);
    } else if (cat === 'mutacoes') {
      grid1.appendChild(_edCampoSelect('coz-ed-f-grau', 'Grau (opcional)', ov && ov.grau ? ov.grau : '', [
        { v: '', t: 'Padrão do livro (' + (orig.grau || 'fraco') + ')' },
        { v: 'fraco', t: 'Fraco' },
        { v: 'medio', t: 'Médio' },
        { v: 'forte', t: 'Forte' }
      ]));
      grid1.appendChild(_edCampoInput('coz-ed-f-dur', 'Duração (opcional)', ov && ov.duracao ? ov.duracao : '', orig.duracao || '1 hora', 'text'));
      edCamposEl.appendChild(grid1);
    } else if (cat === 'temperos') {
      grid1.appendChild(_edCampoInput('coz-ed-f-preco', 'Preço fixo da mesa (PO, opcional)', ov && typeof ov.preco === 'number' ? ov.preco : '', 'Em branco = custo dos ramos', 'number', { min: '0', step: 'any' }));
      edCamposEl.appendChild(grid1);
    }

    var grid2 = document.createElement('div');
    grid2.className = 'coz-grid-2';
    grid2.appendChild(_edCampoInput('coz-ed-f-vant', 'Vantagem extra (opcional)', ov && ov.vantagemExtra ? ov.vantagemExtra : '', 'Ex.: +1d4 de cura ou vantagem em teste', 'text'));
    grid2.appendChild(_edCampoInput('coz-ed-f-desv', 'Desvantagem extra (opcional)', ov && ov.desvantagemExtra ? ov.desvantagemExtra : '', 'Ex.: exige TR de CON CD 12', 'text'));
    edCamposEl.appendChild(grid2);

    if (cat === 'mutacoes' || cat === 'temperos') {
      edCamposEl.appendChild(_edCampoInput('coz-ed-f-efeito', 'Efeito extra da mesa (opcional)', ov && ov.efeitoExtra ? ov.efeitoExtra : '', 'Texto acrescentado ao efeito do livro', 'text'));
    }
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
    var total = contarEdicoesEditor(EDITOR_OVERRIDES);
    if (edCountEl) edCountEl.textContent = total + (total === 1 ? ' edição' : ' edições');
    if (edRestAllBtn) edRestAllBtn.hidden = total === 0;
    _edPreencherSelectItens();
    _edRenderCampos();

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
        editBtn.textContent = 'Editar';
        editBtn.addEventListener('click', function () {
          if (edCatSel) edCatSel.value = cat;
          if (edBuscaIn) edBuscaIn.value = '';
          _edPreencherSelectItens();
          if (edItemSel) edItemSel.value = id;
          _edRenderCampos();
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

  if (edCatSel) {
    edCatSel.addEventListener('change', function () {
      if (edBuscaIn) edBuscaIn.value = '';
      _edPreencherSelectItens();
      _edRenderCampos();
    });
  }
  if (edBuscaIn) {
    edBuscaIn.addEventListener('input', function () {
      _edPreencherSelectItens();
      _edRenderCampos();
    });
  }
  if (edItemSel) {
    edItemSel.addEventListener('change', _edRenderCampos);
  }
  if (edSaveBtn) {
    edSaveBtn.addEventListener('click', function () {
      var cat = edCatSel ? edCatSel.value : 'mutacoes';
      var id = edItemSel ? edItemSel.value : '';
      var orig = _edItemOriginal(cat, id);
      if (!orig) { showToast('Selecione um item para editar.'); return; }
      var limpo = _edColetarCampos(cat);
      var prev = JSON.parse(JSON.stringify(EDITOR_OVERRIDES));
      if (!limpo) {
        if (EDITOR_OVERRIDES[cat][id]) {
          delete EDITOR_OVERRIDES[cat][id];
          _edReaplicarTela();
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
      showToast('Edição salva em ' + orig.nome + '.', 'Desfazer', function () {
        EDITOR_OVERRIDES = prev;
        _edReaplicarTela();
      });
    });
  }
  if (edRestBtn) {
    edRestBtn.addEventListener('click', function () {
      var cat = edCatSel ? edCatSel.value : 'mutacoes';
      var id = edItemSel ? edItemSel.value : '';
      if (!EDITOR_OVERRIDES[cat] || !EDITOR_OVERRIDES[cat][id]) return;
      var orig = _edItemOriginal(cat, id);
      var prev = JSON.parse(JSON.stringify(EDITOR_OVERRIDES));
      delete EDITOR_OVERRIDES[cat][id];
      _edReaplicarTela();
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
