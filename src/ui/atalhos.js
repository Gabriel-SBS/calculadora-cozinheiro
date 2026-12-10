  // Ficha do Cozinheiro (Alt+F), Paleta de comandos (Ctrl+K) e Atalhos de teclado (?)
  var fichaBtn = document.getElementById('ficha-btn');
  var fichaDlg = document.getElementById('ficha-dialog');
  var fichaClose = document.getElementById('ficha-close');
  var paletaBtn = document.getElementById('paleta-btn');
  var paletaDlg = document.getElementById('paleta-dialog');
  var paletaClose = document.getElementById('paleta-close');
  var paletaInput = document.getElementById('paleta-input');
  var paletaList = document.getElementById('paleta-list');
  var atalhosFootBtn = document.getElementById('atalhos-foot-btn');
  var atalhosDlg = document.getElementById('atalhos-dialog');
  var atalhosClose = document.getElementById('atalhos-close');

  var ultimoFocoFicha = null;
  var ultimoFocoPaleta = null;
  var ultimoFocoAtalhos = null;

  function abrirFicha(secaoId) {
    if (!fichaDlg) return;
    if (!fichaDlg.open) {
      ultimoFocoFicha = document.activeElement;
      if (typeof renderCarteira === 'function') renderCarteira();
      if (typeof renderGrupo === 'function') renderGrupo();
      if (typeof renderCaderno === 'function') renderCaderno();
      if (typeof renderEconomiaAcao === 'function') renderEconomiaAcao();
      if (typeof renderRefTabela === 'function') renderRefTabela();
      if (typeof renderEstatisticas === 'function') renderEstatisticas();
      fichaDlg.showModal();
    }
    if (secaoId) {
      var det = document.getElementById(secaoId);
      if (det) {
        det.open = true;
        det.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        var firstIn = det.querySelector('input, textarea, button');
        if (firstIn && secaoId === 'coz-carteira-details') {
          setTimeout(function () { firstIn.focus(); }, 30);
        }
      }
    }
  }
  function fecharFicha() {
    if (fichaDlg && fichaDlg.open) fichaDlg.close();
  }
  if (fichaBtn && fichaDlg) {
    fichaBtn.addEventListener('click', function () { abrirFicha(); });
    fichaDlg.addEventListener('close', function () {
      if (ultimoFocoFicha && typeof ultimoFocoFicha.focus === 'function') ultimoFocoFicha.focus();
    });
    fichaDlg.addEventListener('click', function (ev) {
      if (ev.target === fichaDlg) fecharFicha();
    });
  }
  if (fichaClose) fichaClose.addEventListener('click', fecharFicha);

  // Atalhos dialog
  function abrirAtalhos() {
    if (!atalhosDlg) return;
    ultimoFocoAtalhos = document.activeElement;
    atalhosDlg.showModal();
  }
  function fecharAtalhos() {
    if (atalhosDlg && atalhosDlg.open) atalhosDlg.close();
  }
  if (atalhosFootBtn) atalhosFootBtn.addEventListener('click', abrirAtalhos);
  if (atalhosDlg) {
    atalhosDlg.addEventListener('close', function () {
      if (ultimoFocoAtalhos && typeof ultimoFocoAtalhos.focus === 'function') ultimoFocoAtalhos.focus();
    });
    atalhosDlg.addEventListener('click', function (ev) {
      if (ev.target === atalhosDlg) fecharAtalhos();
    });
  }
  if (atalhosClose) atalhosClose.addEventListener('click', fecharAtalhos);

  // Paleta de comandos (Ctrl+K)
  var PALETA_ACOES = [
    { nome: 'Ir para aba Cozinha', atalho: '1', run: function () { setOficina('cozinha'); } },
    { nome: 'Ir para aba Temperos e Despensa', atalho: '2', run: function () { setOficina('despensa'); } },
    { nome: 'Ir para aba Especialidades', atalho: '3', run: function () { setOficina('especialidades'); } },
    { nome: 'Abrir Ficha do Cozinheiro', atalho: 'Alt+F', run: function () { abrirFicha(); } },
    { nome: 'Abrir Modo Combate (Turno do Cozinheiro)', atalho: 'Alt+B', run: function () { if (typeof abrirCombate === 'function') abrirCombate(); } },
    { nome: 'Trocar Personagem ou Mesa', atalho: 'Alt+P', run: function () { if (typeof abrirPersonagens === 'function') abrirPersonagens('personagens'); } },
    { nome: 'Abrir Mesas locais (Homebrew e Regras)', atalho: '', run: function () { if (typeof abrirPersonagens === 'function') abrirPersonagens('mesas'); } },
    { nome: 'Abrir Modo Editor do Catálogo (editar itens do livro)', atalho: '', run: function () { if (typeof abrirModoEditorCatalogo === 'function') abrirModoEditorCatalogo(); } },
    { nome: 'Abrir Guia visual (tutorial com prints)', atalho: '', run: function () { if (typeof abrirTutorial === 'function') abrirTutorial(0); } },
    { nome: 'Iniciar / Encerrar Modo Sessão', atalho: '', run: function () { if (typeof alternarModoSessao === 'function') alternarModoSessao(); } },
    { nome: 'Abrir Diário de Campanha', atalho: '', run: function () { abrirFicha('coz-diario-details'); } },
    { nome: 'Abrir Estatísticas do Cozinheiro', atalho: '', run: function () { abrirFicha('coz-stats-details'); } },
    { nome: 'Adicionar prato atual ao Cardápio', atalho: '', run: function () { var b = document.getElementById('add-lista-btn'); if (b && !b.hidden) b.click(); } },
    { nome: 'Copiar prato atual (Discord)', atalho: '', run: function () { var b = document.getElementById('copy-btn'); if (b) b.click(); } },
    { nome: 'Limpar prato atual', atalho: '', run: function () { var b = document.getElementById('coz-limpar-prato-btn'); if (b) b.click(); } },
    { nome: 'Gerar Cartão PNG do Personagem', atalho: '', run: function () { if (typeof abrirCartaoPersonagem === 'function') abrirCartaoPersonagem(); } },
    { nome: 'Abrir Carteira (PO, PP e PC)', atalho: 'Alt+C', run: function () { abrirFicha('coz-carteira-details'); } },
    { nome: 'Abrir Regras da Casa da mesa', atalho: '', run: function () { if (typeof abrirPersonagens === 'function') abrirPersonagens('mesas', 'coz-regras-casa-details'); } },
    { nome: 'Abrir Criaturas Homebrew da mesa', atalho: '', run: function () { if (typeof abrirPersonagens === 'function') abrirPersonagens('mesas', 'coz-homebrew-details'); } },
    { nome: 'Abrir Enciclopédia de Criaturas e Mutações', atalho: '', run: function () { if (typeof abrirEnciclopedia === 'function') abrirEnciclopedia('criaturas'); } },
    { nome: 'Gerar Cartão PNG 2× HD do Prato', atalho: '', run: function () { if (typeof abrirCartaoPrato === 'function') abrirCartaoPrato(); } },
    { nome: 'Abrir Planejador de Banquete', atalho: '', run: function () { if (typeof abrirBanquete === 'function') abrirBanquete(); } },
    { nome: 'Comparar dois pratos (A vs B)', atalho: '', run: function () { if (typeof abrirComparador === 'function') abrirComparador(); } },
    { nome: 'Imprimir Folha de Mesa / PDF', atalho: '', run: function () { if (typeof imprimirFichaMesa === 'function') imprimirFichaMesa(); } },
    { nome: 'Abrir Efeitos Ativos no Grupo', atalho: '', run: function () { abrirFicha('coz-grupo-details'); } },
    { nome: 'Abrir Caderno da Cozinha', atalho: '', run: function () { abrirFicha('coz-caderno-details'); } },
    { nome: 'Abrir Economia de Ação em Combate', atalho: '', run: function () { abrirFicha('coz-economia-details'); } },
    { nome: 'Abrir Referência da Classe (1–20)', atalho: '', run: function () { abrirFicha('coz-ref-classe-details'); } },
    { nome: 'Copiar Resumo p/ Mestre (Discord)', atalho: 'Alt+R', run: function () { var b = document.getElementById('resumo-mestre-btn'); if (b) b.click(); } },
    { nome: 'Aplicar Descanso Curto', atalho: '', run: function () { if (typeof executarDescanso === 'function') executarDescanso('curto'); } },
    { nome: 'Aplicar Descanso Longo (+1 dia)', atalho: '', run: function () { if (typeof executarDescanso === 'function') executarDescanso('longo'); } },
    { nome: 'Alternar Tema claro/escuro', atalho: '', run: function () { var b = document.getElementById('theme-btn'); if (b) b.click(); } },
    { nome: 'Alternar Modo Progressão', atalho: '', run: function () { var b = document.getElementById('prog-switch'); if (b) b.click(); } },
    { nome: 'Exportar Backup (.json)', atalho: '', run: function () { var b = document.getElementById('backup-export-btn'); if (b) b.click(); } },
    { nome: 'Exportar Ficha em Markdown (.md)', atalho: '', run: function () { var b = document.getElementById('export-md-btn'); if (b) b.click(); } },
    { nome: 'Abrir Diagnóstico e Ponto de Recuperação', atalho: '', run: function () { var b = document.getElementById('diag-btn'); if (b) b.click(); } },
    { nome: 'Ponte Cozinheiro ↔ Forjador (Bancada)', atalho: '', run: function () { var b = document.getElementById('diag-btn'); if (b) b.click(); } },
    { nome: 'Ver Novidades da versão', atalho: '', run: function () { var b = document.getElementById('novidades-btn'); if (b) b.click(); } },
    { nome: 'Ver Atalhos de teclado', atalho: '?', run: function () { abrirAtalhos(); } }
  ];

  var paletaIdx = 0;
  var paletaFiltradas = PALETA_ACOES.slice();

  function renderPaleta() {
    if (!paletaList) return;
    var q = paletaInput ? normalizeSearch(paletaInput.value || '') : '';
    paletaFiltradas = PALETA_ACOES.filter(function (a) {
      return !q || normalizeSearch(a.nome + ' ' + a.atalho).indexOf(q) !== -1;
    });
    if (paletaIdx >= paletaFiltradas.length) paletaIdx = 0;
    paletaList.innerHTML = '';
    if (!paletaFiltradas.length) {
      var p = document.createElement('p');
      p.className = 'mao-obra-note';
      p.style.margin = '6px 0';
      p.textContent = 'Nenhum comando encontrado.';
      paletaList.appendChild(p);
      return;
    }
    paletaFiltradas.forEach(function (a, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'paleta-item' + (i === paletaIdx ? ' is-sel' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', i === paletaIdx ? 'true' : 'false');
      var nm = document.createElement('span');
      nm.textContent = a.nome;
      btn.appendChild(nm);
      if (a.atalho) {
        var kbd = document.createElement('kbd');
        kbd.textContent = a.atalho;
        btn.appendChild(kbd);
      }
      btn.addEventListener('click', function () {
        fecharPaleta(false);
        a.run();
      });
      paletaList.appendChild(btn);
    });
  }

  function abrirPaleta() {
    if (!paletaDlg) return;
    ultimoFocoPaleta = document.activeElement;
    paletaIdx = 0;
    if (paletaInput) paletaInput.value = '';
    renderPaleta();
    paletaDlg.showModal();
    if (paletaInput) setTimeout(function () { paletaInput.focus(); }, 20);
  }
  function fecharPaleta(devolverFoco) {
    if (paletaDlg && paletaDlg.open) {
      if (devolverFoco === false) ultimoFocoPaleta = null;
      paletaDlg.close();
    }
  }
  if (paletaDlg) {
    paletaDlg.addEventListener('close', function () {
      if (ultimoFocoPaleta && typeof ultimoFocoPaleta.focus === 'function') ultimoFocoPaleta.focus();
    });
    paletaDlg.addEventListener('click', function (ev) {
      if (ev.target === paletaDlg) fecharPaleta(true);
    });
  }
  if (paletaBtn) paletaBtn.addEventListener('click', abrirPaleta);
  if (paletaClose) paletaClose.addEventListener('click', function () { fecharPaleta(true); });
  if (paletaInput) {
    paletaInput.addEventListener('input', function () {
      paletaIdx = 0;
      renderPaleta();
    });
    paletaInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (paletaFiltradas.length) { paletaIdx = (paletaIdx + 1) % paletaFiltradas.length; renderPaleta(); }
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (paletaFiltradas.length) { paletaIdx = (paletaIdx - 1 + paletaFiltradas.length) % paletaFiltradas.length; renderPaleta(); }
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        var item = paletaFiltradas[paletaIdx];
        if (item) { fecharPaleta(false); item.run(); }
      }
    });
  }

  // Atalhos globais de teclado
  document.addEventListener('keydown', function (ev) {
    var k = (ev.key || '').toLowerCase();
    // Ctrl+K ou Cmd+K abre a paleta em qualquer lugar
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && k === 'k') {
      ev.preventDefault();
      if (paletaDlg && paletaDlg.open) fecharPaleta(true);
      else abrirPaleta();
      return;
    }
    // Alt+F (Ficha), Alt+C (Carteira), Alt+R (Resumo p/ Mestre)
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey) {
      if (k === 'f') {
        ev.preventDefault();
        if (fichaDlg && fichaDlg.open) fecharFicha();
        else abrirFicha();
        return;
      }
      if (k === 'p') {
        ev.preventDefault();
        if (typeof abrirPersonagens === 'function') abrirPersonagens('personagens');
        return;
      }
      if (k === 'b') {
        ev.preventDefault();
        if (typeof abrirCombate === 'function') abrirCombate();
        return;
      }
      if (k === 'c') {
        ev.preventDefault();
        abrirFicha('coz-carteira-details');
        return;
      }
      if (k === 'r') {
        ev.preventDefault();
        var rb = document.getElementById('resumo-mestre-btn');
        if (rb) rb.click();
        return;
      }
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (ev.key === '1') { ev.preventDefault(); setOficina('cozinha'); }
    else if (ev.key === '2') { ev.preventDefault(); setOficina('despensa'); }
    else if (ev.key === '3') { ev.preventDefault(); setOficina('especialidades'); }
    else if (ev.key === '?') { ev.preventDefault(); abrirAtalhos(); }
  });
