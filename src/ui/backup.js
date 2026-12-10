  // Backup completo (.json) v2, Ponto de Recuperação automático e modal Diagnóstico
  var ULTIMO_BACKUP_KEY = 'cozinheiro-ultimo-backup-v1';
  var AUTOSNAP_KEY = 'cozinheiro-autosnapshot-v1';
  var errosSessao = [];

  if (typeof window !== 'undefined') {
    window.addEventListener('error', function (ev) {
      var msg = (ev && ev.message) ? String(ev.message) : 'Erro inesperado';
      errosSessao.unshift({ ts: new Date().toISOString(), msg: msg.slice(0, 180) });
      if (errosSessao.length > 5) errosSessao.length = 5;
    });
    window.addEventListener('unhandledrejection', function (ev) {
      var r = ev && ev.reason;
      var msg = r && r.message ? String(r.message) : String(r || 'Promessa rejeitada');
      errosSessao.unshift({ ts: new Date().toISOString(), msg: msg.slice(0, 180) });
      if (errosSessao.length > 5) errosSessao.length = 5;
    });
  }

  function coletarSnapshotAtual() {
    return {
      state: JSON.parse(JSON.stringify(state)),
      cardapio: JSON.parse(JSON.stringify(cardapio)),
      despensa: JSON.parse(JSON.stringify(despensa)),
      estoqueRamos: JSON.parse(JSON.stringify(estoqueRamos)),
      receitas: JSON.parse(JSON.stringify(receitas)),
      grupo: JSON.parse(JSON.stringify(grupo)),
      homebrewCriaturas: JSON.parse(JSON.stringify(homebrewCriaturas)),
      carteira: typeof carteira !== 'undefined' ? JSON.parse(JSON.stringify(carteira)) : carteiraPadrao(),
      caderno: typeof caderno !== 'undefined' ? JSON.parse(JSON.stringify(caderno)) : cadernoPadrao(),
      regrasCasa: typeof regrasCasa !== 'undefined' ? JSON.parse(JSON.stringify(regrasCasa)) : regrasCasaPadrao(),
      editorOverrides: typeof EDITOR_OVERRIDES !== 'undefined' ? JSON.parse(JSON.stringify(EDITOR_OVERRIDES)) : editorOverridesVazio(),
      frascos: typeof frascos !== 'undefined' ? JSON.parse(JSON.stringify(frascos)) : []
    };
  }

  function aplicarSnapshotCompleto(snap) {
    if (!snap || typeof snap !== 'object') return;
    if (snap.state && typeof snap.state === 'object') {
      state = mergeEstado(snap.state);
      saveState();
    }
    if (Array.isArray(snap.cardapio)) { cardapio = snap.cardapio; saveCardapio(); }
    if (Array.isArray(snap.despensa)) { despensa = snap.despensa; saveDespensa(); }
    if (snap.estoqueRamos && typeof snap.estoqueRamos === 'object') {
      estoqueRamos = Object.assign(estoqueRamosVazio(), snap.estoqueRamos);
      saveEstoqueRamos();
    }
    if (Array.isArray(snap.receitas)) { receitas = snap.receitas; saveReceitas(); }
    if (Array.isArray(snap.grupo)) { grupo = snap.grupo; saveGrupo(); }
    if (Array.isArray(snap.homebrewCriaturas)) { homebrewCriaturas = snap.homebrewCriaturas; saveHomebrewCriaturas(); }
    if (snap.carteira && typeof snap.carteira === 'object' && typeof carteira !== 'undefined') {
      carteira = sanitizarCarteira(snap.carteira);
      saveCarteira();
    }
    if (snap.caderno && typeof snap.caderno === 'object' && typeof caderno !== 'undefined') {
      caderno = sanitizarCaderno(snap.caderno);
      saveCaderno();
    }
    if (snap.regrasCasa && typeof snap.regrasCasa === 'object' && typeof regrasCasa !== 'undefined') {
      regrasCasa = sanitizarRegrasCasa(snap.regrasCasa);
      if (typeof saveRegrasCasa === 'function') saveRegrasCasa();
    }
    if (snap.editorOverrides && typeof snap.editorOverrides === 'object' && typeof EDITOR_OVERRIDES !== 'undefined') {
      EDITOR_OVERRIDES = sanitizarEditorOverrides(snap.editorOverrides);
      if (typeof saveEditorOverrides === 'function') saveEditorOverrides();
    }
    if (Array.isArray(snap.frascos) && typeof frascos !== 'undefined') {
      frascos = sanitizarFrascos(snap.frascos);
      if (typeof saveFrascos === 'function') saveFrascos();
    }
    hydrateForm();
    renderCardapio();
    renderDespensaLista();
    renderEstoqueRamos();
    renderReceitas();
    renderGrupo();
    renderHomebrewLista();
    if (typeof renderCarteira === 'function') renderCarteira();
    if (typeof renderCaderno === 'function') renderCaderno();
    if (typeof renderEditorUI === 'function') renderEditorUI();
    if (typeof renderRegrasCasa === 'function') renderRegrasCasa();
    if (typeof renderFrascos === 'function') renderFrascos();
  }

  function salvarPontoRecuperacao(motivo, snapCustom) {
    try {
      var registro = {
        ts: new Date().toISOString(),
        motivo: String(motivo || 'Alteração importante'),
        versaoApp: typeof NOVIDADES_VERSAO !== 'undefined' ? NOVIDADES_VERSAO : '',
        snapshot: snapCustom || coletarSnapshotAtual()
      };
      safeStorageSet(AUTOSNAP_KEY, JSON.stringify(registro));
    } catch (e) {}
  }

  function lerPontoRecuperacao() {
    try {
      var raw = localStorage.getItem(AUTOSNAP_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (obj && obj.snapshot && typeof obj.snapshot === 'object') return obj;
    } catch (e) {}
    return null;
  }

  function fmtDataBackup(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return String(d.getDate()).padStart(2, '0') + '/' +
      String(d.getMonth() + 1).padStart(2, '0') + ' às ' +
      String(d.getHours()).padStart(2, '0') + ':' +
      String(d.getMinutes()).padStart(2, '0');
  }

  var backupExportBtn = document.getElementById('backup-export-btn');
  var backupImportBtn = document.getElementById('backup-import-btn');
  var backupFileInput = document.getElementById('backup-file-input');
  var backupLastMetaEl = document.getElementById('backup-last-meta');
  var backupDlg = document.getElementById('backup-import-dialog');
  var backupDlgClose = document.getElementById('backup-import-close');
  var backupDlgMeta = document.getElementById('backup-import-meta');
  var backupDlgWarn = document.getElementById('backup-import-warn');
  var backupDlgList = document.getElementById('backup-import-list');
  var backupSelAllBtn = document.getElementById('backup-sel-all');
  var backupSelColBtn = document.getElementById('backup-sel-col');
  var backupMergeBtn = document.getElementById('backup-apply-merge');
  var backupReplaceBtn = document.getElementById('backup-apply-replace');
  var backupCancelBtn = document.getElementById('backup-apply-cancel');

  var backupPendente = null;
  var ultimoFocoBackup = null;

  function renderUltimoBackupMeta() {
    if (!backupLastMetaEl) return;
    var iso = '';
    try { iso = localStorage.getItem(ULTIMO_BACKUP_KEY) || ''; } catch (e) {}
    var txt = fmtDataBackup(iso);
    backupLastMetaEl.textContent = txt
      ? 'Último backup exportado: ' + txt
      : 'Nenhum backup exportado neste navegador ainda.';
  }
  renderUltimoBackupMeta();

  if (backupExportBtn) {
    backupExportBtn.addEventListener('click', function () {
      var versao = typeof NOVIDADES_VERSAO !== 'undefined' ? NOVIDADES_VERSAO : '';
      var payload = montarPayloadBackup(coletarSnapshotAtual(), versao);
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      baixarArquivo(blob, 'cozinheiro-backup-' + new Date().toISOString().slice(0, 10) + '.json');
      safeStorageSet(ULTIMO_BACKUP_KEY, payload.exportadoEm);
      renderUltimoBackupMeta();
      showToast('Backup v2 exportado com checksum.');
    });
  }

  function fecharBackupDlg() {
    if (backupDlg && backupDlg.open) backupDlg.close();
  }
  if (backupDlg) {
    backupDlg.addEventListener('close', function () {
      backupPendente = null;
      if (ultimoFocoBackup && typeof ultimoFocoBackup.focus === 'function') ultimoFocoBackup.focus();
    });
    backupDlg.addEventListener('click', function (ev) {
      if (ev.target === backupDlg) fecharBackupDlg();
    });
  }
  if (backupDlgClose) backupDlgClose.addEventListener('click', fecharBackupDlg);
  if (backupCancelBtn) backupCancelBtn.addEventListener('click', fecharBackupDlg);

  function abrirModalImportacao(validado) {
    if (!backupDlg || !backupDlgList) return;
    ultimoFocoBackup = document.activeElement;
    backupPendente = validado;
    var dataTxt = fmtDataBackup(validado.exportadoEm);
    var metaPartes = ['Formato v' + validado.backupV];
    if (validado.versaoApp) metaPartes.push('App v' + validado.versaoApp);
    if (dataTxt) metaPartes.push('Exportado em ' + dataTxt);
    if (validado.backupV >= 2) metaPartes.push(validado.checksumOk ? 'Checksum OK' : 'Checksum alterado');
    if (backupDlgMeta) backupDlgMeta.textContent = metaPartes.join(' · ');

    if (backupDlgWarn) {
      if (validado.avisos && validado.avisos.length) {
        backupDlgWarn.textContent = validado.avisos.join(' ');
        backupDlgWarn.hidden = false;
      } else {
        backupDlgWarn.hidden = true;
      }
    }

    backupDlgList.innerHTML = '';
    validado.resumo.forEach(function (item) {
      var lbl = document.createElement('label');
      lbl.className = 'bkp-row';
      var left = document.createElement('span');
      left.className = 'bkp-row-left';
      var chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = true;
      chk.dataset.bkpKey = item.key;
      chk.dataset.bkpCol = item.colecao ? '1' : '0';
      var txt = document.createElement('span');
      txt.textContent = item.label;
      left.appendChild(chk);
      left.appendChild(txt);
      var meta = document.createElement('span');
      meta.className = 'bkp-row-meta';
      meta.textContent = item.detalhe;
      lbl.appendChild(left);
      lbl.appendChild(meta);
      backupDlgList.appendChild(lbl);
    });

    backupDlg.showModal();
  }

  function aplicarImportacaoSelecionada(modo) {
    if (!backupPendente || !backupDlgList) return;
    var blocos = [];
    Array.prototype.forEach.call(backupDlgList.querySelectorAll('input[type="checkbox"]:checked'), function (c) {
      if (c.dataset.bkpKey) blocos.push(c.dataset.bkpKey);
    });
    if (!blocos.length) {
      showToast('Marque ao menos um bloco para importar.');
      return;
    }
    var prev = coletarSnapshotAtual();
    salvarPontoRecuperacao(modo === 'merge' ? 'Antes de mesclar backup' : 'Antes de substituir backup', prev);
    var combinado = mesclarColecoesBackup(prev, backupPendente.dados, blocos, modo);
    fecharBackupDlg();
    aplicarSnapshotCompleto(combinado);
    var msg = modo === 'merge'
      ? 'Backup mesclado (' + blocos.length + ' bloco' + (blocos.length > 1 ? 's' : '') + ').'
      : 'Backup restaurado (' + blocos.length + ' bloco' + (blocos.length > 1 ? 's' : '') + ').';
    showToast(msg, 'Desfazer', function () {
      aplicarSnapshotCompleto(prev);
      showToast('Importação desfeita.');
    });
  }

  if (backupSelAllBtn) {
    backupSelAllBtn.addEventListener('click', function () {
      Array.prototype.forEach.call(backupDlgList.querySelectorAll('input[type="checkbox"]'), function (c) { c.checked = true; });
    });
  }
  if (backupSelColBtn) {
    backupSelColBtn.addEventListener('click', function () {
      Array.prototype.forEach.call(backupDlgList.querySelectorAll('input[type="checkbox"]'), function (c) {
        c.checked = c.dataset.bkpCol === '1';
      });
    });
  }
  if (backupMergeBtn) backupMergeBtn.addEventListener('click', function () { aplicarImportacaoSelecionada('merge'); });
  if (backupReplaceBtn) backupReplaceBtn.addEventListener('click', function () { aplicarImportacaoSelecionada('replace'); });

  if (backupImportBtn && backupFileInput) {
    backupImportBtn.addEventListener('click', function () { backupFileInput.click(); });
    backupFileInput.addEventListener('change', function () {
      var file = backupFileInput.files && backupFileInput.files[0];
      backupFileInput.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result || ''));
          var validado = validarBackupPayload(data);
          if (!validado.ok) {
            showToast(validado.erro);
            return;
          }
          abrirModalImportacao(validado);
        } catch (e) {
          showToast('Não foi possível ler o arquivo JSON de backup.');
        }
      };
      reader.readAsText(file);
    });
  }

  // Modal Diagnóstico
  var diagBtn = document.getElementById('diag-btn');
  var diagDlg = document.getElementById('diag-dialog');
  var diagClose = document.getElementById('diag-close');
  var diagStorageEl = document.getElementById('diag-storage');
  var diagSnapEl = document.getElementById('diag-snap');
  var diagErrorsEl = document.getElementById('diag-errors');
  var diagRepairBtn = document.getElementById('diag-repair-btn');
  var diagClearSessBtn = document.getElementById('diag-clear-sess-btn');
  var ultimoFocoDiag = null;

  var DIAG_KEYS = [
    { key: 'cozinheiro-calc-v1', label: 'Perfil e prato atual' },
    { key: 'cozinheiro-cardapio-v1', label: 'Cardápio da sessão' },
    { key: 'cozinheiro-despensa-v1', label: 'Despensa de criaturas' },
    { key: 'cozinheiro-ramos-v1', label: 'Estoque dos 8 Ramos' },
    { key: 'cozinheiro-receitas-v1', label: 'Livro de Receitas' },
    { key: 'cozinheiro-grupo-v1', label: 'Efeitos Ativos no Grupo' },
    { key: 'cozinheiro-homebrew-criaturas-v1', label: 'Criaturas Homebrew' },
    { key: 'cozinheiro-carteira-v1', label: 'Carteira (PO, PP e PC)' },
    { key: 'cozinheiro-caderno-v1', label: 'Caderno da Cozinha' },
    { key: 'cozinheiro-regras-casa-v1', label: 'Regras da Casa' },
    { key: 'cozinheiro-frascos-v1', label: 'Frascos Prontos' },
    { key: 'cozinheiro-personagens-v1', label: 'Personagens' },
    { key: 'cozinheiro-mesas-v1', label: 'Mesas locais' },
    { key: 'cozinheiro-diario-v1', label: 'Diário de Campanha' },
    { key: AUTOSNAP_KEY, label: 'Ponto de Recuperação' }
  ];

  function renderDiagnostico() {
    if (!diagStorageEl || !diagSnapEl || !diagErrorsEl) return;
    diagStorageEl.innerHTML = '<h3>Uso do armazenamento local</h3>';
    var mapaB = {};
    DIAG_KEYS.forEach(function (item) {
      var val = '';
      try { val = localStorage.getItem(item.key) || ''; } catch (e) {}
      var bytes = val.length * 2;
      mapaB[item.label] = bytes;
      var row = document.createElement('div');
      row.className = 'diag-row';
      row.innerHTML = '<span>' + item.label + '</span><strong>' + (bytes / 1024).toFixed(1) + ' KB</strong>';
      diagStorageEl.appendChild(row);
    });
    var usoSt = avaliarUsoStorage(mapaB);
    var totRow = document.createElement('div');
    totRow.className = 'diag-row';
    totRow.style.borderTop = '1px solid var(--border)';
    totRow.style.paddingTop = '6px';
    totRow.innerHTML = '<span>Total usado (schema v' + COZINHEIRO_SCHEMA_V + ')</span><strong>' + usoSt.totalKb.toFixed(1) + ' KB (' + usoSt.pct + '% de ' + usoSt.limiteMb + ' MB)</strong>';
    diagStorageEl.appendChild(totRow);

    var snap = lerPontoRecuperacao();
    diagSnapEl.innerHTML = '<h3>Ponto de Recuperação</h3>';
    if (snap) {
      var p = document.createElement('p');
      p.style.margin = '0';
      p.style.color = 'var(--text-dim)';
      p.textContent = snap.motivo + ' (' + (fmtDataBackup(snap.ts) || snap.ts) + ').';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-ghost btn-strong';
      btn.id = 'diag-restore-snap-btn';
      btn.textContent = 'Restaurar Ponto de Recuperação';
      btn.addEventListener('click', function () {
        var antes = coletarSnapshotAtual();
        aplicarSnapshotCompleto(snap.snapshot);
        if (diagDlg && diagDlg.open) diagDlg.close();
        showToast('Ponto de Recuperação restaurado.', 'Desfazer', function () {
          aplicarSnapshotCompleto(antes);
        });
      });
      diagSnapEl.appendChild(p);
      diagSnapEl.appendChild(btn);
    } else {
      var p0 = document.createElement('p');
      p0.style.margin = '0';
      p0.style.color = 'var(--text-dim)';
      p0.textContent = 'Nenhum ponto salvo ainda. Ele é criado automaticamente antes de importar backups ou limpar dados.';
      diagSnapEl.appendChild(p0);
    }

    diagErrorsEl.innerHTML = '<h3>Erros nesta sessão</h3>';
    if (!errosSessao.length) {
      var ok = document.createElement('p');
      ok.style.margin = '0';
      ok.style.color = 'var(--text-dim)';
      ok.textContent = 'Nenhum erro registrado nesta sessão.';
      diagErrorsEl.appendChild(ok);
    } else {
      errosSessao.forEach(function (er) {
        var r = document.createElement('div');
        r.className = 'diag-row';
        r.innerHTML = '<span>' + er.msg.replace(/</g, '&lt;') + '</span><strong>' + (fmtDataBackup(er.ts) || '') + '</strong>';
        diagErrorsEl.appendChild(r);
      });
    }
  }

  function fecharDiag() {
    if (diagDlg && diagDlg.open) diagDlg.close();
  }
  if (diagBtn && diagDlg) {
    diagBtn.addEventListener('click', function () {
      ultimoFocoDiag = document.activeElement;
      renderDiagnostico();
      diagDlg.showModal();
    });
    diagDlg.addEventListener('close', function () {
      if (ultimoFocoDiag && typeof ultimoFocoDiag.focus === 'function') ultimoFocoDiag.focus();
    });
    diagDlg.addEventListener('click', function (ev) {
      if (ev.target === diagDlg) fecharDiag();
    });
  }
  if (diagClose) diagClose.addEventListener('click', fecharDiag);

  if (diagRepairBtn) {
    diagRepairBtn.addEventListener('click', function () {
      var prev = coletarSnapshotAtual();
      salvarPontoRecuperacao('Antes de verificar/reparar dados', prev);
      state = mergeEstado(state);
      cardapio = sanitizarListaObjetos(cardapio);
      despensa = sanitizarListaObjetos(despensa);
      estoqueRamos = sanitizarRamos(estoqueRamos);
      receitas = sanitizarListaObjetos(receitas);
      grupo = sanitizarListaObjetos(grupo);
      homebrewCriaturas = sanitizarListaObjetos(homebrewCriaturas);
      if (typeof carteira !== 'undefined') carteira = sanitizarCarteira(carteira);
      if (typeof caderno !== 'undefined') caderno = sanitizarCaderno(caderno);
      aplicarSnapshotCompleto(coletarSnapshotAtual());
      renderDiagnostico();
      showToast('Dados verificados e saneados.');
    });
  }

  if (diagClearSessBtn) {
    diagClearSessBtn.addEventListener('click', function () {
      var prev = coletarSnapshotAtual();
      salvarPontoRecuperacao('Antes de limpar sessão', prev);
      cardapio = [];
      grupo = [];
      saveCardapio();
      saveGrupo();
      renderCardapio();
      renderGrupo();
      fecharDiag();
      showToast('Sessão limpa (Cardápio e Efeitos no Grupo zerados).', 'Desfazer', function () {
        aplicarSnapshotCompleto(prev);
      });
    });
  }

  // Ponte Bancada Multiversal (Cozinheiro <-> Forjador)
  var ponteExportBtn = document.getElementById('ponte-export-btn');
  var ponteImportMergeBtn = document.getElementById('ponte-import-merge-btn');
  var ponteImportReplaceBtn = document.getElementById('ponte-import-replace-btn');
  var ponteImportFile = document.getElementById('ponte-import-file');
  var ponteImportModo = 'merge';

  if (ponteExportBtn) {
    ponteExportBtn.addEventListener('click', function () {
      var pkt = montarPacoteBancada({ carteira: carteira, estoqueRamos: estoqueRamos, regrasCasa: regrasCasa });
      baixarArquivo(new Blob([JSON.stringify(pkt, null, 2)], { type: 'application/json;charset=utf-8' }), 'bancada-pacote-cozinheiro-' + Date.now().toString(36) + '.json');
      showToast('Pacote da Ponte Bancada (.json) exportado.');
    });
  }
  if (ponteImportMergeBtn && ponteImportFile) {
    ponteImportMergeBtn.addEventListener('click', function () { ponteImportModo = 'merge'; ponteImportFile.click(); });
  }
  if (ponteImportReplaceBtn && ponteImportFile) {
    ponteImportReplaceBtn.addEventListener('click', function () { ponteImportModo = 'replace'; ponteImportFile.click(); });
  }
  if (ponteImportFile) {
    ponteImportFile.addEventListener('change', function () {
      var file = ponteImportFile.files && ponteImportFile.files[0];
      ponteImportFile.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var val = validarPacoteBancada(JSON.parse(String(reader.result || '')));
          if (!val.ok) { showToast(val.erro); return; }
          var prev = coletarSnapshotAtual();
          salvarPontoRecuperacao('Antes de importar Ponte Bancada', prev);
          var apl = aplicarPacoteBancada({ carteira: carteira, estoqueRamos: estoqueRamos, regrasCasa: regrasCasa }, val, ponteImportModo);
          carteira = apl.carteira;
          estoqueRamos = apl.estoqueRamos;
          regrasCasa = apl.regrasCasa;
          saveCarteira();
          saveEstoqueRamos();
          saveRegrasCasa();
          renderCarteira();
          renderEstoqueRamos();
          renderRegrasCasa();
          update();
          fecharDiag();
          showToast(
            'Ponte Bancada importada (' + (ponteImportModo === 'merge' ? 'mesclado' : 'substituído') + ' de ' + val.origem + ').',
            'Desfazer',
            function () { aplicarSnapshotCompleto(prev); },
            8000
          );
        } catch (e) {
          showToast('Não foi possível ler o pacote da Ponte Bancada.');
        }
      };
      reader.readAsText(file);
    });
  }
