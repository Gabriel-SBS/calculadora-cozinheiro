// v3.7: Ponte Cozinheiro <-> Forjador (bancada-pacote-v1)
// Compartilha Carteira (PO/PP/PC), Estoque dos 8 Ramos (Herbalismo) e Regras de Economia/Artesão.

var BANCADA_PACOTE_TIPO = 'bancada-pacote-v1';

function calcBancadaChecksum(corpo) {
  var str = JSON.stringify(corpo || {});
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ('00000000' + (h >>> 0).toString(16)).slice(-8);
}

function montarPacoteBancada(ctx) {
  var cart = sanitizarCarteira(ctx && ctx.carteira);
  var est = sanitizarRamos(ctx && ctx.estoqueRamos);
  var rc = typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(ctx && ctx.regrasCasa) : regrasCasaPadrao();
  var corpo = {
    carteira: { po: cart.po, pp: cart.pp, pc: cart.pc },
    estoqueRamos: est,
    regrasEconomia: {
      artesaoDescPct: rc.artesaoDescPct,
      multEconomia: rc.multEconomia
    }
  };
  return {
    tipo: BANCADA_PACOTE_TIPO,
    v: 1,
    origem: APP_ID,
    exportadoEm: new Date().toISOString(),
    checksum: calcBancadaChecksum(corpo),
    carteira: corpo.carteira,
    estoqueRamos: corpo.estoqueRamos,
    regrasEconomia: corpo.regrasEconomia
  };
}

function validarPacoteBancada(data) {
  if (!data || typeof data !== 'object') {
    return { ok: false, erro: 'Arquivo JSON inválido.' };
  }
  var isPonte = data.tipo === BANCADA_PACOTE_TIPO;
  var isForjador = data.app === 'forjador' || data.origem === 'forjador';
  if (!isPonte && !isForjador) {
    return { ok: false, erro: 'Use um pacote bancada-pacote-v1 ou um backup do Forjador.' };
  }

  var rawCart = data.carteira || (data.dados && data.dados.carteira) || null;
  var rawRamos = data.estoqueRamos || (data.dados && data.dados.estoqueRamos) || data.ramos || null;
  var rawEco = data.regrasEconomia || data.regrasCasa || (data.dados && data.dados.regrasCasa) || null;

  if (!rawCart && !rawRamos && !rawEco) {
    return { ok: false, erro: 'O arquivo não traz Carteira, Estoque de Ramos nem Regras de Economia.' };
  }

  var cart = rawCart ? sanitizarCarteira(rawCart) : null;
  var est = rawRamos ? sanitizarRamos(rawRamos) : null;
  var eco = rawEco && typeof rawEco === 'object' ? {
    artesaoDescPct: Math.max(0, Math.min(50, Math.round(num(rawEco.artesaoDescPct, 20)))),
    multEconomia: Math.max(0.5, Math.min(2, Math.round(num(rawEco.multEconomia, 1) * 20) / 20))
  } : null;

  var checksumOk = true;
  if (isPonte && data.checksum) {
    var esperado = calcBancadaChecksum({
      carteira: data.carteira,
      estoqueRamos: data.estoqueRamos,
      regrasEconomia: data.regrasEconomia
    });
    checksumOk = String(data.checksum) === esperado;
  }

  return {
    ok: true,
    origem: String(data.origem || data.app || 'bancada'),
    checksumOk: checksumOk,
    carteira: cart,
    estoqueRamos: est,
    regrasEconomia: eco
  };
}

function aplicarPacoteBancada(atual, pacote, modo) {
  var isMerge = modo === 'merge';
  var cartAt = sanitizarCarteira(atual && atual.carteira);
  var estAt = sanitizarRamos(atual && atual.estoqueRamos);
  var rcAt = typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(atual && atual.regrasCasa) : regrasCasaPadrao();

  var novaCart = cartAt;
  if (pacote.carteira) {
    novaCart = isMerge
      ? {
          po: cartAt.po + pacote.carteira.po,
          pp: cartAt.pp + pacote.carteira.pp,
          pc: cartAt.pc + pacote.carteira.pc,
          historico: cartAt.historico.slice()
        }
      : { po: pacote.carteira.po, pp: pacote.carteira.pp, pc: pacote.carteira.pc, historico: cartAt.historico.slice() };
  }

  var novoEst = Object.assign({}, estAt);
  if (pacote.estoqueRamos) {
    Object.keys(pacote.estoqueRamos).forEach(function (k) {
      novoEst[k] = isMerge ? ((novoEst[k] || 0) + (pacote.estoqueRamos[k] || 0)) : (pacote.estoqueRamos[k] || 0);
    });
  }

  var novoRc = Object.assign({}, rcAt);
  if (pacote.regrasEconomia) {
    novoRc.artesaoDescPct = pacote.regrasEconomia.artesaoDescPct;
    novoRc.multEconomia = pacote.regrasEconomia.multEconomia;
  }

  return {
    carteira: novaCart,
    estoqueRamos: novoEst,
    regrasCasa: novoRc
  };
}
