  // Enciclopédia de Criaturas (308+ SRD + Homebrew) & Mutações (21)
  var encBtn = document.getElementById('enciclopedia-btn');
  var encDlg = document.getElementById('enciclopedia-dialog');
  var encClose = document.getElementById('enciclopedia-close');
  var encTabBtns = Array.prototype.slice.call(document.querySelectorAll('#enc-tabs [data-enc-tab]'));
  var encViewCri = document.getElementById('enc-view-criaturas');
  var encViewMut = document.getElementById('enc-view-mutacoes');
  var encCriBusca = document.getElementById('enc-cri-busca');
  var encCriTipo = document.getElementById('enc-cri-tipo');
  var encCriTam = document.getElementById('enc-cri-tam');
  var encCriDespChk = document.getElementById('enc-cri-desp-chk');
  var encCriCount = document.getElementById('enc-cri-count');
  var encCriList = document.getElementById('enc-cri-list');
  var encMutBusca = document.getElementById('enc-mut-busca');
  var encMutGrau = document.getElementById('enc-mut-grau');
  var encMutTipo = document.getElementById('enc-mut-tipo');
  var encMutList = document.getElementById('enc-mut-list');

  var encTab = 'criaturas';
  var ultimoFocoEnc = null;

  if (encCriTipo && typeof TIPOS_CRIATURA !== 'undefined') {
    TIPOS_CRIATURA.forEach(function (tp) {
      var o = document.createElement('option');
      o.value = tp;
      o.textContent = tp;
      encCriTipo.appendChild(o);
    });
  }

  function mapaDespensaPorNome() {
    var m = {};
    (typeof despensa !== 'undefined' ? despensa : []).forEach(function (d) {
      if (!d || !d.nome) return;
      var k = normalizeSearch(d.nome);
      var prev = m[k];
      if (!prev) m[k] = { porcoes: d.porcoes, item: d };
      else if (prev.porcoes != null && d.porcoes != null) prev.porcoes += d.porcoes;
      else prev.porcoes = null;
    });
    return m;
  }

  function renderEncCriaturas() {
    if (!encCriList) return;
    var q = encCriBusca ? normalizeSearch(encCriBusca.value || '') : '';
    var fTipo = encCriTipo ? encCriTipo.value : '';
    var fTam = encCriTam ? encCriTam.value : '';
    var soDesp = !!(encCriDespChk && encCriDespChk.checked);
    var despMap = mapaDespensaPorNome();

    var todas = typeof todasCriaturasCatalogo === 'function' ? todasCriaturasCatalogo() : (typeof todasCriaturas === 'function' ? todasCriaturas() : CRIATURAS_SUGESTOES);
    var filtradas = todas.filter(function (cr) {
      if (fTipo && cr.tipo !== fTipo) return false;
      if (fTam && cr.tamanho !== fTam) return false;
      var dInfo = despMap[normalizeSearch(cr.nome)];
      if (soDesp && (!dInfo || (dInfo.porcoes != null && dInfo.porcoes <= 0))) return false;
      if (q) {
        var hay = normalizeSearch((cr.nome || '') + ' ' + (cr.nomeEn || '') + ' ' + (cr.tipo || '') + ' ' + (cr.grupo || ''));
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (encCriCount) encCriCount.textContent = filtradas.length + ' de ' + todas.length + ' criaturas';
    encCriList.innerHTML = '';
    if (!filtradas.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.textContent = 'Nenhuma criatura encontrada com esses filtros.';
      encCriList.appendChild(p);
      return;
    }

    filtradas.slice(0, 60).forEach(function (cr) {
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';

      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      title.textContent = cr.nome + (cr.homebrew ? ' [Homebrew]' : '');
      var tamObj = tamanhoById(cr.tamanho);
      var tag = document.createElement('span');
      tag.className = 'coz-grau';
      tag.textContent = (tamObj ? tamObj.nome : cr.tamanho) + ' · ' + cr.tipo;
      title.appendChild(tag);
      if (cr.editado) {
        var edCrTag = document.createElement('span');
        edCrTag.className = 'ed-badge-edited';
        edCrTag.textContent = 'Editado';
        title.appendChild(edCrTag);
      }

      var dInfo = despMap[normalizeSearch(cr.nome)];
      if (dInfo && (dInfo.porcoes == null || dInfo.porcoes > 0)) {
        var dTag = document.createElement('span');
        dTag.className = 'coz-grau';
        dTag.style.marginLeft = '4px';
        dTag.textContent = 'Na Despensa: ' + (dInfo.porcoes == null ? '∞' : dInfo.porcoes + 'p');
        title.appendChild(dTag);
      }

      var acts = document.createElement('div');
      acts.className = 'coz-inline-actions';
      var cozBtn = document.createElement('button');
      cozBtn.type = 'button';
      cozBtn.className = 'btn-ghost li-open-btn';
      cozBtn.textContent = 'Cozinhar com esta';
      cozBtn.addEventListener('click', function () {
        if (typeof aplicarCriaturaSugerida === 'function') aplicarCriaturaSugerida(cr);
        else {
          state.criaturaNome = cr.nome;
          state.criaturaTamanho = cr.tamanho;
          state.criaturaTipos = [cr.tipo];
          saveState();
          hydrateForm();
        }
        fecharEnciclopedia();
        setOficina('cozinha');
        showToast('Criatura carregada na Cozinha: ' + cr.nome);
      });

      var addDBtn = document.createElement('button');
      addDBtn.type = 'button';
      addDBtn.className = 'btn-ghost li-open-btn';
      addDBtn.textContent = '+ Despensa';
      addDBtn.addEventListener('click', function () {
        var prev = despensa.slice();
        despensa.push({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          nome: cr.nome,
          tamanho: cr.tamanho,
          tipo: cr.tipo,
          porcoes: tamObj ? tamObj.porcoes : 8,
          notas: (cr.mutacoes || []).map(function (s) {
            var m = mutacaoById(s.id);
            return m ? m.nome + (s.detalhe ? ' (' + s.detalhe + ')' : '') : '';
          }).filter(Boolean).join(', ')
        });
        saveDespensa();
        renderDespensaLista();
        renderEncCriaturas();
        showToast('Adicionado à Despensa: ' + cr.nome, 'Desfazer', function () {
          despensa = prev;
          saveDespensa();
          renderDespensaLista();
          if (encDlg && encDlg.open) renderEncCriaturas();
        });
      });

      if (typeof isModoEditorAtivo === 'function' && isModoEditorAtivo() && !cr.homebrew) {
        var edCrBtn = document.createElement('button');
        edCrBtn.type = 'button';
        edCrBtn.className = 'ed-pencil-btn' + (cr.editado ? ' is-edited' : '');
        edCrBtn.title = 'Editar ' + cr.nome + ' nesta mesa (Modo Editor)';
        edCrBtn.setAttribute('aria-label', 'Editar ' + cr.nome);
        edCrBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg><span>Editar</span>';
        edCrBtn.addEventListener('click', function () {
          if (typeof abrirModalEditorItem === 'function') abrirModalEditorItem('criaturas', cr.id);
        });
        acts.appendChild(edCrBtn);
      }
      acts.appendChild(cozBtn);
      acts.appendChild(addDBtn);
      head.appendChild(title);
      head.appendChild(acts);
      card.appendChild(head);

      if (cr.mutacoes && cr.mutacoes.length) {
        var sub = document.createElement('p');
        sub.className = 'coz-sel-desc';
        sub.textContent = 'Mutações sugeridas: ' + cr.mutacoes.map(function (s) {
          var m = mutacaoById(s.id);
          return (m ? m.nome : s.id) + (s.detalhe ? ' (' + s.detalhe + ')' : '');
        }).join(' · ');
        card.appendChild(sub);
      }
      encCriList.appendChild(card);
    });
  }

  function renderEncMutacoes() {
    if (!encMutList) return;
    var q = encMutBusca ? normalizeSearch(encMutBusca.value || '') : '';
    var fGrau = encMutGrau ? encMutGrau.value : '';
    var fTipo = encMutTipo ? encMutTipo.value : '';
    var baseMut = typeof todasMutacoes === 'function' ? todasMutacoes() : MUTACOES_DB;
    var lista = baseMut.filter(function (m) {
      if (fGrau && m.grau !== fGrau) return false;
      if (fTipo && m.tipo !== fTipo) return false;
      if (q && normalizeSearch(m.nome + ' ' + m.efeito + ' ' + (m.categoria || '')).indexOf(q) === -1) return false;
      return true;
    });
    encMutList.innerHTML = '';
    if (!lista.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.textContent = 'Nenhuma mutação encontrada.';
      encMutList.appendChild(p);
      return;
    }
    lista.forEach(function (m) {
      var card = document.createElement('div');
      card.className = 'coz-sel-card';
      var head = document.createElement('div');
      head.className = 'coz-sel-head';
      var title = document.createElement('div');
      title.className = 'coz-sel-title';
      title.textContent = m.nome;
      var tag = document.createElement('span');
      tag.className = 'coz-grau';
      tag.textContent = (GRAU_LABEL[m.grau] || m.grau) + ' · ' + (m.tipo === 'malefica' ? 'Maléfica' : 'Benéfica');
      title.appendChild(tag);
      if (m.editado) {
        var edMTag = document.createElement('span');
        edMTag.className = 'ed-badge-edited';
        edMTag.textContent = 'Editado';
        title.appendChild(edMTag);
      }
      head.appendChild(title);
      if (typeof isModoEditorAtivo === 'function' && isModoEditorAtivo()) {
        var edMBtn = document.createElement('button');
        edMBtn.type = 'button';
        edMBtn.className = 'ed-pencil-btn' + (m.editado ? ' is-edited' : '');
        edMBtn.title = 'Editar ' + m.nome + ' nesta mesa (Modo Editor)';
        edMBtn.setAttribute('aria-label', 'Editar ' + m.nome);
        edMBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg><span>Editar</span>';
        edMBtn.addEventListener('click', function () {
          if (typeof abrirModalEditorItem === 'function') abrirModalEditorItem('mutacoes', m.id);
        });
        head.appendChild(edMBtn);
      }
      card.appendChild(head);
      var desc = document.createElement('p');
      desc.className = 'coz-sel-desc';
      desc.textContent = m.efeito;
      card.appendChild(desc);
      encMutList.appendChild(card);
    });
  }

  function setEncTab(t) {
    encTab = t === 'mutacoes' ? 'mutacoes' : 'criaturas';
    encTabBtns.forEach(function (b) {
      var on = b.dataset.encTab === encTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (encViewCri) encViewCri.hidden = encTab !== 'criaturas';
    if (encViewMut) encViewMut.hidden = encTab !== 'mutacoes';
    if (encTab === 'criaturas') renderEncCriaturas();
    else renderEncMutacoes();
  }
  encTabBtns.forEach(function (b) {
    b.addEventListener('click', function () { setEncTab(b.dataset.encTab); });
  });

  function abrirEnciclopedia(tab) {
    if (!encDlg) return;
    ultimoFocoEnc = document.activeElement;
    setEncTab(tab || encTab);
    encDlg.showModal();
    var focusIn = encTab === 'mutacoes' ? encMutBusca : encCriBusca;
    if (focusIn) setTimeout(function () { focusIn.focus(); }, 25);
  }
  function fecharEnciclopedia() {
    if (encDlg && encDlg.open) encDlg.close();
  }

  if (encBtn) encBtn.addEventListener('click', function () { abrirEnciclopedia('criaturas'); });
  if (encClose) encClose.addEventListener('click', fecharEnciclopedia);
  if (encDlg) {
    encDlg.addEventListener('close', function () {
      if (ultimoFocoEnc && typeof ultimoFocoEnc.focus === 'function') ultimoFocoEnc.focus();
    });
    encDlg.addEventListener('click', function (ev) {
      if (ev.target === encDlg) fecharEnciclopedia();
    });
  }
  [encCriBusca, encCriTipo, encCriTam, encCriDespChk].forEach(function (el) {
    if (el) el.addEventListener(el.tagName === 'INPUT' && el.type === 'search' ? 'input' : 'change', renderEncCriaturas);
  });
  [encMutBusca, encMutGrau, encMutTipo].forEach(function (el) {
    if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderEncMutacoes);
  });
