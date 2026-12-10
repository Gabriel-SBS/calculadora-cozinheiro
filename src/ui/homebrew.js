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
    safeStorageSet(HOMEBREW_KEY, JSON.stringify(homebrewCriaturas));
  }
  function todasCriaturasCatalogo() {
    var hb = homebrewCriaturas.map(function (c) {
      return Object.assign({}, c, { grupo: 'Homebrew da mesa' });
    });
    var oficiais = (typeof CRIATURAS_SUGESTOES !== 'undefined' ? CRIATURAS_SUGESTOES : []).map(function (c) {
      return typeof aplicarOverrideCriatura === 'function' ? aplicarOverrideCriatura(c) : c;
    });
    return hb.concat(oficiais);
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
