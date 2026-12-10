  // Guia visual interativo com prints das funcionalidades da Cozinha do Cozinheiro
  var TUT_PASSOS = [
    {
      curto: '1. Cozinha',
      titulo: 'As 3 abas no topo',
      onde: 'Abas do topo: Cozinha · Temperos e Despensa · Especialidades',
      img: './assets/tutorial/01-cozinha.jpg',
      alt: 'Tela inicial da Cozinha do Cozinheiro com as 3 abas e montagem de prato',
      texto: 'Alterne entre Cozinha, Temperos e Despensa e Especialidades pelas abas no topo (ou teclas 1 a 3). Escolha a criatura, adicione mutações e temperos, veja a CD de degustação e gere o Cartão PNG ou Cardápio da sessão.',
      acaoLabel: 'Ir para a Cozinha',
      acao: function () { if (typeof setOficina === 'function') setOficina('cozinha'); }
    },
    {
      curto: '2. Personagens',
      titulo: 'Múltiplos Personagens e transferências',
      onde: 'Barra do personagem → seletor de nome (Alt+P)',
      img: './assets/tutorial/02-personagens.jpg',
      alt: 'Janela Personagens e Mesas mostrando a aba Personagens',
      texto: 'Cada Cozinheiro tem a própria Carteira, Despensa, Estoque de Ramos, Cardápio, Frascos e Caderno. Clique no nome do personagem na barra superior (ou aperte Alt+P) para criar perfis, duplicar ou transferir ouro, pratos e frascos entre eles.',
      acaoLabel: 'Abrir Personagens',
      acao: function () { if (typeof abrirPersonagens === 'function') abrirPersonagens('personagens'); }
    },
    {
      curto: '3. Mesas & Editor',
      titulo: 'Regras da Casa, Homebrew e Modo Editor',
      onde: 'Personagens & Mesas (Alt+P) → aba Mesas locais',
      img: './assets/tutorial/03-mesas-editor.jpg',
      alt: 'Aba Mesas locais com Regras da Casa, Criaturas Homebrew e Modo Editor do Catálogo',
      texto: 'As configurações da campanha ficam dentro da aba Mesas locais. Lá você ajusta Regras da Casa, cadastra Criaturas Homebrew e usa o Modo Editor para mudar grau, duração, preço de temperos ou acrescentar vantagens e desvantagens em qualquer item do livro (com restauração em um clique).',
      acaoLabel: 'Abrir Mesas e Modo Editor',
      acao: function () {
        if (typeof abrirModoEditorCatalogo === 'function') abrirModoEditorCatalogo();
        else if (typeof abrirPersonagens === 'function') abrirPersonagens('mesas');
      }
    },
    {
      curto: '4. Ficha & Carteira',
      titulo: 'Ficha do Cozinheiro, Carteira e Grupo',
      onde: 'Barra do personagem → botão Ficha (Alt+F)',
      img: './assets/tutorial/04-ficha-carteira.jpg',
      alt: 'Janela Ficha do Cozinheiro com Carteira, Grupo e Tabela 1 a 20',
      texto: 'O botão Ficha já mostra quanto ouro você tem e reúne Carteira (PO, PP e PC com histórico e Desfazer), Efeitos Ativos no Grupo, Economia de Ação, Estatísticas e a tabela completa dos níveis 1 a 20.',
      acaoLabel: 'Abrir Ficha',
      acao: function () { if (typeof abrirFicha === 'function') abrirFicha(); }
    },
    {
      curto: '5. Caderno & Diário',
      titulo: 'Caderno Formatado e Diário de Campanha',
      onde: 'Ficha (Alt+F) → Caderno da Cozinha / Modo Sessão & Diário',
      img: './assets/tutorial/05-caderno-diario.jpg',
      alt: 'Caderno da Cozinha com barra de formatação e pré-visualização',
      texto: 'Use a barra de formatação (ou Ctrl+B, Ctrl+I e Enter automático em listas) para anotar monstros, receitas e pedidos do grupo com títulos, tópicos e quebras de linha. Abaixo fica o Diário de Campanha com os resumos das sessões prontos para o Discord.',
      acaoLabel: 'Abrir Caderno',
      acao: function () { if (typeof abrirFicha === 'function') abrirFicha('coz-caderno-details'); }
    },
    {
      curto: '6. Combate & Encic.',
      titulo: 'Modo Combate e Enciclopédia',
      onde: 'Barra do personagem → Combate (Alt+B) e Enciclopédia',
      img: './assets/tutorial/06-enciclopedia-combate.jpg',
      alt: 'Enciclopédia de Criaturas e Mutações do Cozinheiro',
      texto: 'No Modo Combate (Alt+B) você usa Frascos Prontos e Petiscos com um clique durante o turno. Na Enciclopédia você consulta todas as criaturas do SRD (308+) e as 21 mutações com busca rápida.',
      acaoLabel: 'Abrir Enciclopédia',
      acao: function () { var b = document.getElementById('enciclopedia-btn'); if (b) b.click(); }
    },
    {
      curto: '7. Busca & Backup',
      titulo: 'Busca Rápida (Ctrl+K), Backup e Ponte',
      onde: 'Ícone de lupa no canto superior direito (Ctrl+K) e rodapé',
      img: './assets/tutorial/07-paleta-backup.jpg',
      alt: 'Paleta de comandos Ctrl+K aberta no topo da página',
      texto: 'Aperte Ctrl+K (ou toque na lupa no topo) para ir direto a qualquer tela sem procurar nos menus. No rodapé ficam o Backup .json e o Diagnóstico, onde você também troca ouro e ramos com a Oficina do Forjador.',
      acaoLabel: 'Abrir Busca (Ctrl+K)',
      acao: function () { var b = document.getElementById('paleta-btn'); if (b) b.click(); }
    }
  ];

  var tutBtn = document.getElementById('tutorial-btn');
  var tutDlg = document.getElementById('tutorial-dialog');
  var tutClose = document.getElementById('tutorial-close');
  var tutNav = document.getElementById('tut-nav');
  var tutStepLbl = document.getElementById('tut-step-lbl');
  var tutTitleEl = document.getElementById('tut-step-title');
  var tutOndeEl = document.getElementById('tut-onde');
  var tutImgEl = document.getElementById('tut-img');
  var tutImgFallback = document.getElementById('tut-img-fallback');
  var tutTextoEl = document.getElementById('tut-texto');
  var tutPrevBtn = document.getElementById('tut-prev-btn');
  var tutNextBtn = document.getElementById('tut-next-btn');
  var tutGoBtn = document.getElementById('tut-go-btn');
  var tutIdx = 0;

  function renderTutorialPasso(i) {
    tutIdx = Math.max(0, Math.min(TUT_PASSOS.length - 1, i));
    var p = TUT_PASSOS[tutIdx];
    if (tutStepLbl) tutStepLbl.textContent = (tutIdx + 1) + ' de ' + TUT_PASSOS.length;
    if (tutTitleEl) tutTitleEl.textContent = p.titulo;
    if (tutOndeEl) tutOndeEl.textContent = 'Onde fica: ' + p.onde;
    if (tutTextoEl) tutTextoEl.textContent = p.texto;
    if (tutGoBtn) tutGoBtn.textContent = p.acaoLabel || 'Abrir agora';
    if (tutPrevBtn) tutPrevBtn.disabled = tutIdx === 0;
    if (tutNextBtn) tutNextBtn.disabled = tutIdx === TUT_PASSOS.length - 1;
    if (tutImgEl && tutImgFallback) {
      tutImgFallback.hidden = true;
      tutImgEl.hidden = false;
      tutImgEl.alt = p.alt;
      tutImgEl.src = p.img;
    }
    if (tutNav) {
      var btns = tutNav.querySelectorAll('button');
      btns.forEach(function (b, bi) {
        var on = bi === tutIdx;
        b.classList.toggle('active', on);
        b.setAttribute('aria-current', on ? 'step' : 'false');
      });
    }
  }

  function abrirTutorial(passoIdx) {
    if (!tutDlg) return;
    if (tutNav && !tutNav.childElementCount) {
      TUT_PASSOS.forEach(function (p, idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-chip';
        b.textContent = p.curto;
        b.addEventListener('click', function () { renderTutorialPasso(idx); });
        tutNav.appendChild(b);
      });
    }
    renderTutorialPasso(typeof passoIdx === 'number' ? passoIdx : tutIdx);
    if (!tutDlg.open) tutDlg.showModal();
  }

  function fecharTutorial() {
    if (tutDlg && tutDlg.open) tutDlg.close();
  }

  if (tutImgEl) {
    tutImgEl.addEventListener('error', function () {
      tutImgEl.hidden = true;
      if (tutImgFallback) tutImgFallback.hidden = false;
    });
  }
  if (tutBtn) tutBtn.addEventListener('click', function () { abrirTutorial(0); });
  if (tutClose) tutClose.addEventListener('click', fecharTutorial);
  if (tutDlg) {
    tutDlg.addEventListener('click', function (ev) {
      if (ev.target === tutDlg) fecharTutorial();
    });
  }
  if (tutPrevBtn) tutPrevBtn.addEventListener('click', function () { renderTutorialPasso(tutIdx - 1); });
  if (tutNextBtn) tutNextBtn.addEventListener('click', function () { renderTutorialPasso(tutIdx + 1); });
  if (tutGoBtn) {
    tutGoBtn.addEventListener('click', function () {
      var p = TUT_PASSOS[tutIdx];
      fecharTutorial();
      if (p && typeof p.acao === 'function') p.acao();
    });
  }
