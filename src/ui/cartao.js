  // Cartão PNG 2x HD do Prato (5 temas + 6 cores de destaque + Copiar imagem + JSON VTT)
  var cartaoBtn = document.getElementById('cartao-prato-btn');
  var cartaoDlg = document.getElementById('cartao-dialog');
  var cartaoClose = document.getElementById('cartao-close');
  var cartaoCanvas = document.getElementById('cartao-canvas');
  var cartaoTemaBtns = Array.prototype.slice.call(document.querySelectorAll('#cartao-temas [data-cartao-tema]'));
  var cartaoCorBtns = Array.prototype.slice.call(document.querySelectorAll('#cartao-cores [data-cartao-cor]'));
  var cartaoBaixarBtn = document.getElementById('cartao-baixar-btn');
  var cartaoCopiarBtn = document.getElementById('cartao-copiar-btn');
  var cartaoVttBtn = document.getElementById('cartao-vtt-btn');
  var cartaoMacroRoll20Btn = document.getElementById('cartao-macro-roll20-btn');
  var cartaoMacroFoundryBtn = document.getElementById('cartao-macro-foundry-btn');

  var cartaoTema = 'cozinha';
  var cartaoCor = '#2b6cb0';
  var cartaoModo = 'prato';
  var cartaoStateRef = null;
  var ultimoFocoCartao = null;

  var CARTAO_TEMAS = {
    cozinha: { bg1: '#0f1c2e', bg2: '#172b45', card: '#13243b', text: '#f3f7fc', dim: '#9cb3ce', border: 'rgba(130,175,230,0.32)' },
    despensa: { bg1: '#12241b', bg2: '#1a3628', card: '#142b20', text: '#f2faf5', dim: '#9bc4ad', border: 'rgba(120,210,160,0.32)' },
    especialidades: { bg1: '#23132b', bg2: '#351c42', card: '#281533', text: '#faf3fc', dim: '#c6a4d6', border: 'rgba(200,140,235,0.32)' },
    pergaminho: { bg1: '#efe3c6', bg2: '#e1cfa7', card: '#f7efdc', text: '#2b2013', dim: '#6b563c', border: 'rgba(120,88,44,0.35)' },
    mitica: { bg1: '#18130d', bg2: '#2d2112', card: '#1e1710', text: '#fdf6e7', dim: '#d4be92', border: 'rgba(225,180,85,0.48)' }
  };

  function wrapCanvasText(ctx, text, maxW) {
    var words = String(text || '').split(/\s+/);
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? (cur + ' ' + words[i]) : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function desenharCartaoPrato() {
    if (!cartaoCanvas) return;
    var st = cartaoStateRef || state;
    var calc = calcCozinha(st);
    var tm = CARTAO_TEMAS[cartaoTema] || CARTAO_TEMAS.cozinha;
    var acc = cartaoCor || '#2b6cb0';

    var W = 1080, H = 1360;
    cartaoCanvas.width = W;
    cartaoCanvas.height = H;
    var ctx = cartaoCanvas.getContext('2d');

    // Fundo gradiente
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, tm.bg1);
    grad.addColorStop(1, tm.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Brilho suave no topo
    var rad = ctx.createRadialGradient(W * 0.18, H * 0.12, 20, W * 0.18, H * 0.12, 540);
    rad.addColorStop(0, acc + '38');
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // Moldura principal
    var pad = 54;
    ctx.fillStyle = tm.card;
    ctx.strokeStyle = tm.border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 28);
    ctx.fill();
    ctx.stroke();

    // Faixa de destaque no topo do cartão
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, 14, [28, 28, 0, 0]);
    ctx.fill();

    var x = pad + 56;
    var maxW = W - (pad + 56) * 2;
    var y = pad + 88;

    // Cabeçalho superior (selo + CD)
    ctx.font = '700 24px "Work Sans", sans-serif';
    ctx.fillStyle = acc;
    ctx.fillText('COZINHA DO COZINHEIRO · GUIA DE XYLEFF SUALKY', x, y);

    // Pill da CD à direita
    var cdTxt = 'CD ' + calc.cd;
    ctx.font = '700 42px "JetBrains Mono", monospace';
    var cdW = ctx.measureText(cdTxt).width + 52;
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.roundRect(W - pad - 56 - cdW, y - 34, cdW, 66, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cdTxt, W - pad - 56 - cdW + 26, y + 14);

    // Nome do prato
    y += 84;
    var semMut = !!calc.formatoInfo.semMutacoes;
    var nomePrato = calc.formatoInfo.nome + (!semMut && st.criaturaNome ? ' de ' + st.criaturaNome : '');
    ctx.font = '800 58px "Work Sans", sans-serif';
    ctx.fillStyle = tm.text;
    var titleLines = wrapCanvasText(ctx, nomePrato, maxW - 10);
    titleLines.slice(0, 2).forEach(function (ln) {
      ctx.fillText(ln, x, y);
      y += 66;
    });

    // Subtítulo (formato, rende, duração, custo)
    y += 6;
    ctx.font = '600 26px "Work Sans", sans-serif';
    ctx.fillStyle = tm.dim;
    var metaTxt = calc.formatoInfo.quantidade + '  ·  ' + calc.formatoInfo.consumo + '  ·  ' + calc.formatoInfo.duracao;
    ctx.fillText(metaTxt, x, y);
    y += 42;

    // Linha divisória
    ctx.strokeStyle = tm.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(W - pad - 56, y);
    ctx.stroke();
    y += 46;

    // Mutações
    if (!semMut) {
      ctx.font = '700 24px "Work Sans", sans-serif';
      ctx.fillStyle = acc;
      ctx.fillText('MUTAÇÕES DA GASTRONOMIA MONSTRUOSA', x, y);
      y += 38;
      var muts = Array.isArray(st.mutacoes) ? st.mutacoes : [];
      if (!muts.length) {
        ctx.font = '400 26px "Work Sans", sans-serif';
        ctx.fillStyle = tm.dim;
        ctx.fillText('Nenhuma mutação adicionada.', x, y);
        y += 44;
      } else {
        muts.slice(0, 5).forEach(function (item) {
          var m = item.id ? mutacaoById(item.id) : null;
          var nm = (m ? m.nome : (item.customNome || 'Personalizada')) + (item.detalhe ? ' (' + item.detalhe + ')' : '');
          ctx.font = '700 28px "Work Sans", sans-serif';
          ctx.fillStyle = tm.text;
          ctx.fillText('• ' + nm, x, y);
          y += 34;
          if (m && m.efeito) {
            ctx.font = '400 22px "Work Sans", sans-serif';
            ctx.fillStyle = tm.dim;
            var efLines = wrapCanvasText(ctx, m.efeito, maxW - 26).slice(0, 2);
            efLines.forEach(function (l) {
              ctx.fillText(l, x + 22, y);
              y += 28;
            });
          }
          y += 10;
        });
      }
      y += 16;
    }

    // Temperos Metamágicos
    ctx.font = '700 24px "Work Sans", sans-serif';
    ctx.fillStyle = acc;
    ctx.fillText('TEMPEROS METAMÁGICOS', x, y);
    y += 38;
    if (!calc.custoTemperos.itens.length && !calc.caosTempero) {
      ctx.font = '400 26px "Work Sans", sans-serif';
      ctx.fillStyle = tm.dim;
      ctx.fillText('Sem temperos.', x, y);
      y += 40;
    } else {
      calc.custoTemperos.itens.slice(0, 4).forEach(function (ct) {
        ctx.font = '700 28px "Work Sans", sans-serif';
        ctx.fillStyle = tm.text;
        ctx.fillText('• ' + ct.tempero.nome, x, y);
        y += 32;
        var efT = calc.formatoInfo.formato === 'petisco' ? ct.tempero.efeitoPetisco : ct.tempero.efeitoRefeicao;
        ctx.font = '400 22px "Work Sans", sans-serif';
        ctx.fillStyle = tm.dim;
        wrapCanvasText(ctx, efT, maxW - 26).slice(0, 2).forEach(function (l) {
          ctx.fillText(l, x + 22, y);
          y += 28;
        });
        y += 8;
      });
    }

    // Rodapé do cartão (Custo + Nível/Arquétipo)
    var footY = H - pad - 54;
    ctx.strokeStyle = tm.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, footY - 46);
    ctx.lineTo(W - pad - 56, footY - 46);
    ctx.stroke();

    var arqObj = arquetipoById(st.arquetipo);
    ctx.font = '600 24px "Work Sans", sans-serif';
    ctx.fillStyle = tm.dim;
    ctx.fillText('Cozinheiro Nv. ' + clampNivel(st.nivel) + (arqObj ? ' · ' + arqObj.nome : ''), x, footY);

    var custoTxt = 'Custo: ' + fmtMoeda(calc.custoTemperos.final || 0);
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillStyle = acc;
    var cw = ctx.measureText(custoTxt).width;
    ctx.fillText(custoTxt, W - pad - 56 - cw, footY);
  }

  function desenharCartaoPersonagem() {
    if (!cartaoCanvas) return;
    var p = typeof personagemAtivo === 'function' ? personagemAtivo() : null;
    var m = typeof mesaAtiva === 'function' ? mesaAtiva() : null;
    var calc = calcCozinha(state);
    var nv = clampNivel(state.nivel);
    var prog = progressoNivel(nv, state.iniciado);
    var arqObj = arquetipoById(state.arquetipo);
    var tm = CARTAO_TEMAS[cartaoTema] || CARTAO_TEMAS.cozinha;
    var acc = (p && p.cor) || cartaoCor || '#2b6cb0';

    var W = 1080, H = 1360;
    cartaoCanvas.width = W;
    cartaoCanvas.height = H;
    var ctx = cartaoCanvas.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, tm.bg1);
    grad.addColorStop(1, tm.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    var rad = ctx.createRadialGradient(W * 0.82, H * 0.14, 20, W * 0.82, H * 0.14, 520);
    rad.addColorStop(0, acc + '40');
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    var pad = 54;
    ctx.fillStyle = tm.card;
    ctx.strokeStyle = tm.border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, 16, [28, 28, 0, 0]);
    ctx.fill();

    var x = pad + 56;
    var maxW = W - (pad + 56) * 2;
    var y = pad + 90;

    ctx.font = '700 24px "Work Sans", sans-serif';
    ctx.fillStyle = acc;
    ctx.fillText('FICHA DO COZINHEIRO' + (m ? ' · ' + m.nome.toUpperCase() : ''), x, y);

    var cdTxt = 'CD ' + calc.cd;
    ctx.font = '700 42px "JetBrains Mono", monospace';
    var cdW = ctx.measureText(cdTxt).width + 52;
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.roundRect(W - pad - 56 - cdW, y - 34, cdW, 66, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cdTxt, W - pad - 56 - cdW + 26, y + 14);

    y += 88;
    ctx.font = '800 62px "Work Sans", sans-serif';
    ctx.fillStyle = tm.text;
    wrapCanvasText(ctx, p ? p.nome : 'Cozinheiro', maxW).slice(0, 2).forEach(function (ln) {
      ctx.fillText(ln, x, y);
      y += 68;
    });

    y += 8;
    ctx.font = '600 28px "Work Sans", sans-serif';
    ctx.fillStyle = tm.dim;
    ctx.fillText('Nível ' + nv + ' (BP +' + prog.bp + ')' + (arqObj ? '  ·  ' + arqObj.nome : '') + '  ·  Petiscos ' + prog.dadosPetiscos + 'd4', x, y);
    y += 46;

    ctx.strokeStyle = tm.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(W - pad - 56, y);
    ctx.stroke();
    y += 52;

    // Resumo de recursos
    ctx.font = '700 24px "Work Sans", sans-serif';
    ctx.fillStyle = acc;
    ctx.fillText('RECURSOS & ESTOQUE', x, y);
    y += 42;
    var cart = sanitizarCarteira(typeof carteira !== 'undefined' ? carteira : carteiraPadrao());
    var stats = [
      'Carteira: ' + fmtMoeda(carteiraTotalPo(cart)) + ' (' + cart.po + ' PO, ' + cart.pp + ' PP, ' + cart.pc + ' PC)',
      'Estoque de Ramos: ' + contarItensRamos(typeof estoqueRamos !== 'undefined' ? estoqueRamos : {}) + ' ramo(s)',
      'Despensa de Criaturas: ' + (typeof despensa !== 'undefined' ? despensa.length : 0) + ' criatura(s) (' + contarPorcoesDespensa(typeof despensa !== 'undefined' ? despensa : []) + ' porções)',
      'Cardápio da Sessão: ' + (typeof cardapio !== 'undefined' ? cardapio.length : 0) + ' prato(s)  ·  Livro de Receitas: ' + (typeof receitas !== 'undefined' ? receitas.length : 0)
    ];
    ctx.font = '600 26px "Work Sans", sans-serif';
    ctx.fillStyle = tm.text;
    stats.forEach(function (s) {
      ctx.fillText('• ' + s, x, y);
      y += 44;
    });

    // Especialidade ativa (Barril) se Mixologista
    var hab = habilidadesArquetipoAtivas(state);
    if (hab.tem('mixologista', 3)) {
      y += 18;
      var rb = calcBarril(state.barril);
      ctx.font = '700 24px "Work Sans", sans-serif';
      ctx.fillStyle = acc;
      ctx.fillText('BARRIL ARCANO DE DESTILAÇÃO', x, y);
      y += 38;
      ctx.font = '600 25px "Work Sans", sans-serif';
      ctx.fillStyle = tm.dim;
      ctx.fillText(fmtMoeda(rb.totalPoDia) + ' / ' + (rb.limitePoDia || 50) + ' PO/dia  ·  Peso atual: ' + fmtKg(rb.pesoKg), x, y);
      y += 42;
    }

    // Última sessão no Diário
    var ult = (typeof diario !== 'undefined' && diario.length) ? diario[0] : null;
    if (ult) {
      y += 22;
      ctx.font = '700 24px "Work Sans", sans-serif';
      ctx.fillStyle = acc;
      ctx.fillText('ÚLTIMA SESSÃO NO DIÁRIO', x, y);
      y += 38;
      ctx.font = '700 27px "Work Sans", sans-serif';
      ctx.fillStyle = tm.text;
      ctx.fillText(ult.titulo + (ult.data ? ' (' + ult.data + ')' : ''), x, y);
      y += 36;
      ctx.font = '400 23px "Work Sans", sans-serif';
      ctx.fillStyle = tm.dim;
      wrapCanvasText(ctx, ult.resumo || ult.notas || '', maxW).slice(0, 3).forEach(function (ln) {
        ctx.fillText(ln, x, y);
        y += 30;
      });
    }

    var footY = H - pad - 54;
    ctx.strokeStyle = tm.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, footY - 46);
    ctx.lineTo(W - pad - 56, footY - 46);
    ctx.stroke();
    ctx.font = '600 24px "Work Sans", sans-serif';
    ctx.fillStyle = tm.dim;
    ctx.fillText('Cozinha do Cozinheiro · Guia de Xyleff Sualky (p. 28–42)', x, footY);
  }

  function renderCartaoAtual() {
    if (cartaoModo === 'personagem') desenharCartaoPersonagem();
    else desenharCartaoPrato();
  }

  function abrirCartaoPrato(customSt) {
    if (!cartaoDlg) return;
    cartaoModo = 'prato';
    cartaoStateRef = customSt || null;
    if (cartaoVttBtn) cartaoVttBtn.hidden = false;
    if (cartaoMacroRoll20Btn) cartaoMacroRoll20Btn.hidden = false;
    if (cartaoMacroFoundryBtn) cartaoMacroFoundryBtn.hidden = false;
    var tit = document.getElementById('cartao-title');
    if (tit) tit.textContent = 'Cartão PNG 2× HD do Prato';
    ultimoFocoCartao = document.activeElement;
    renderCartaoAtual();
    cartaoDlg.showModal();
  }
  function abrirCartaoPersonagem() {
    if (!cartaoDlg) return;
    cartaoModo = 'personagem';
    if (cartaoVttBtn) cartaoVttBtn.hidden = true;
    if (cartaoMacroRoll20Btn) cartaoMacroRoll20Btn.hidden = true;
    if (cartaoMacroFoundryBtn) cartaoMacroFoundryBtn.hidden = true;
    var tit = document.getElementById('cartao-title');
    if (tit) tit.textContent = 'Cartão PNG 2× HD do Personagem';
    ultimoFocoCartao = document.activeElement;
    renderCartaoAtual();
    cartaoDlg.showModal();
  }
  function fecharCartao() {
    if (cartaoDlg && cartaoDlg.open) cartaoDlg.close();
  }

  if (cartaoBtn) cartaoBtn.addEventListener('click', function () { abrirCartaoPrato(); });
  if (cartaoClose) cartaoClose.addEventListener('click', fecharCartao);
  if (cartaoDlg) {
    cartaoDlg.addEventListener('close', function () {
      if (ultimoFocoCartao && typeof ultimoFocoCartao.focus === 'function') ultimoFocoCartao.focus();
    });
    cartaoDlg.addEventListener('click', function (ev) {
      if (ev.target === cartaoDlg) fecharCartao();
    });
  }

  cartaoTemaBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      cartaoTema = b.dataset.cartaoTema || 'cozinha';
      cartaoTemaBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
      renderCartaoAtual();
    });
  });
  cartaoCorBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      cartaoCor = b.dataset.cartaoCor || '#2b6cb0';
      cartaoCorBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
      renderCartaoAtual();
    });
  });

  if (cartaoBaixarBtn) {
    cartaoBaixarBtn.addEventListener('click', function () {
      if (!cartaoCanvas) return;
      var a = document.createElement('a');
      a.href = cartaoCanvas.toDataURL('image/png');
      a.download = 'prato-cozinheiro-' + Date.now().toString(36) + '.png';
      a.click();
      showToast('Cartão PNG 2× HD baixado.');
    });
  }
  if (cartaoCopiarBtn) {
    cartaoCopiarBtn.addEventListener('click', function () {
      if (!cartaoCanvas || !cartaoCanvas.toBlob || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
        showToast('Seu navegador não suporta copiar imagem direto. Use "Baixar PNG".');
        return;
      }
      cartaoCanvas.toBlob(function (blob) {
        if (!blob) return;
        navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function () {
          showToast('Imagem copiada! Cole com Ctrl+V no Discord.');
        }).catch(function () {
          showToast('Não foi possível copiar a imagem. Use "Baixar PNG".');
        });
      }, 'image/png');
    });
  }
  if (cartaoVttBtn) {
    cartaoVttBtn.addEventListener('click', function () {
      var st = cartaoStateRef || state;
      var json = JSON.stringify(gerarJsonVttPrato(st, calcCozinha(st)), null, 2);
      baixarArquivo('prato-vtt-' + Date.now().toString(36) + '.json', json, 'application/json;charset=utf-8');
      showToast('JSON (VTT) exportado.');
    });
  }
  if (cartaoMacroRoll20Btn) {
    cartaoMacroRoll20Btn.addEventListener('click', function () {
      var st = cartaoStateRef || state;
      copyText(gerarMacrosVtt(st, calcCozinha(st)).roll20, cartaoMacroRoll20Btn, 'Macro Roll20 copiada!');
    });
  }
  if (cartaoMacroFoundryBtn) {
    cartaoMacroFoundryBtn.addEventListener('click', function () {
      var st = cartaoStateRef || state;
      copyText(gerarMacrosVtt(st, calcCozinha(st)).foundry, cartaoMacroFoundryBtn, 'Macro Foundry copiada!');
    });
  }
