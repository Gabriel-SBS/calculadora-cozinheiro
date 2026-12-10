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
  // Backup do Forjador usa artesaoDesconto/economiaMult; o pacote da ponte usa os nomes daqui
  var eco = null;
  if (rawEco && typeof rawEco === 'object') {
    var descRaw = rawEco.artesaoDescPct != null ? rawEco.artesaoDescPct : rawEco.artesaoDesconto;
    var multRaw = rawEco.multEconomia != null ? rawEco.multEconomia : rawEco.economiaMult;
    eco = {
      artesaoDescPct: Math.max(0, Math.min(50, Math.round(num(descRaw, 20)))),
      multEconomia: Math.max(0.5, Math.min(2, Math.round(num(multRaw, 1) * 20) / 20))
    };
  }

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

// v4.0: Transferência de ouro, pratos ou frascos entre Personagens locais
function transferirEntrePersonagens(origem, destino, opts) {
  var o = opts || {};
  if (!origem || !destino || origem.id === destino.id) {
    return { ok: false, erro: 'Escolha um personagem de destino diferente do atual.' };
  }
  var origClone = JSON.parse(JSON.stringify(origem));
  var destClone = JSON.parse(JSON.stringify(destino));
  origClone.dados = origClone.dados || {};
  destClone.dados = destClone.dados || {};
  var acoes = [];

  var valorPo = num(o.ouroPo, 0);
  if (valorPo > 0) {
    var rDeb = ajustarCarteira(origClone.dados.carteira, -valorPo, 'Enviado para ' + destClone.nome, 'gasto');
    if (!rDeb.ok) {
      return { ok: false, erro: 'Saldo insuficiente na Carteira (faltam ' + fmtMoeda(rDeb.faltaPo) + ').' };
    }
    var rCred = ajustarCarteira(destClone.dados.carteira, valorPo, 'Recebido de ' + origClone.nome, 'ganho');
    origClone.dados.carteira = rDeb.carteira;
    destClone.dados.carteira = rCred.carteira;
    acoes.push(fmtMoeda(valorPo));
  }

  if (o.frascoId) {
    var frOrig = sanitizarFrascos(origClone.dados.frascos);
    var alvoFr = null;
    for (var i = 0; i < frOrig.length; i++) {
      if (frOrig[i].id === o.frascoId) { alvoFr = frOrig[i]; break; }
    }
    if (alvoFr) {
      origClone.dados.frascos = usarFrascoLista(frOrig, alvoFr.id);
      destClone.dados.frascos = adicionarFrascoLista(destClone.dados.frascos, alvoFr.nome, 1, 'Recebido de ' + origClone.nome, alvoFr.pesoUnitKg);
      acoes.push('1× ' + alvoFr.nome);
    }
  }

  if (typeof o.pratoIdx === 'number' && Array.isArray(origClone.dados.cardapio) && origClone.dados.cardapio[o.pratoIdx]) {
    var prato = origClone.dados.cardapio.splice(o.pratoIdx, 1)[0];
    if (!Array.isArray(destClone.dados.cardapio)) destClone.dados.cardapio = [];
    destClone.dados.cardapio.push(prato);
    acoes.push(prato.nome);
  }

  if (!acoes.length) {
    return { ok: false, erro: 'Informe um valor em PO, um prato ou um frasco para transferir.' };
  }
  return {
    ok: true,
    origem: origClone,
    destino: destClone,
    resumo: 'Transferido para ' + destClone.nome + ': ' + acoes.join(' · ') + '.'
  };
}

// v4.0: Envelope padrão de eventos postMessage para o Modo Embutido (?embed=1)
function montarEventoBancada(tipo, dados) {
  return {
    fonte: 'bancada-cozinheiro',
    app: APP_ID,
    schemaV: typeof COZINHEIRO_SCHEMA_V !== 'undefined' ? COZINHEIRO_SCHEMA_V : 4,
    tipo: String(tipo || 'info'),
    dados: dados || {},
    ts: new Date().toISOString()
  };
}
