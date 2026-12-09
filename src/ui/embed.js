  // v4.0: Modo Embutido (?embed=1) e protocolo postMessage para a Bancada Multiversal
  var isEmbedMode = /[?&]embed=1(?:&|$)/.test(window.location.search || '');
  if (isEmbedMode) {
    document.documentElement.setAttribute('data-embed', '1');
  }

  function emitirEventoBancada(tipo, dados) {
    if (!isEmbedMode || !window.parent || window.parent === window) return;
    try {
      window.parent.postMessage(montarEventoBancada(tipo, dados), '*');
    } catch (e) {}
  }

  function coletarResumoEmbed() {
    var p = typeof personagemAtivo === 'function' ? personagemAtivo() : null;
    return {
      personagem: p ? p.nome : 'Cozinheiro',
      nivel: clampNivel(state.nivel),
      arquetipo: state.arquetipo || '',
      cd: calcCozinha(state).cd,
      ouroPo: carteiraTotalPo(carteira),
      resumoMestre: gerarResumoMestre({
        state: state,
        carteira: carteira,
        caderno: caderno,
        cardapio: cardapio,
        grupo: grupo,
        frascos: typeof frascos !== 'undefined' ? frascos : []
      })
    };
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('message', function (ev) {
      var msg = ev && ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.tipo === 'bancada:tema' && (msg.tema === 'light' || msg.tema === 'dark')) {
        document.documentElement.setAttribute('data-theme', msg.tema);
        try { localStorage.setItem('cozinheiro-tema', msg.tema); } catch (e) {}
      } else if (msg.tipo === 'bancada:abrir-aba' && (msg.aba === 'cozinha' || msg.aba === 'despensa' || msg.aba === 'especialidades')) {
        if (typeof setOficina === 'function') setOficina(msg.aba);
      } else if (msg.tipo === 'bancada:pedir-resumo') {
        emitirEventoBancada('bancada:resumo', coletarResumoEmbed());
      }
    });
  }
