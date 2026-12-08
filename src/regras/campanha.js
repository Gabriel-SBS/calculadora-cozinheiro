// Regras puras da v3.0: Múltiplos Personagens, Mesas locais, Pacote da Mesa, link ?p=, Modo Sessão e Diário.

var PERSONAGEM_CORES = ['#2b6cb0', '#2f855a', '#805ad5', '#c53030', '#c07a1a', '#0d9488'];

function criarMesaObj(nome, homebrewCriaturas, rc) {
  return {
    id: 'mesa-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
    nome: String(nome || 'Mesa Principal').trim() || 'Mesa Principal',
    criadoEm: new Date().toISOString(),
    homebrewCriaturas: Array.isArray(homebrewCriaturas) ? homebrewCriaturas : [],
    regrasCasa: typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(rc) : (rc || {})
  };
}

function sanitizarMesas(raw) {
  var lista = Array.isArray(raw) ? raw.filter(function (m) { return m && typeof m === 'object' && m.id; }) : [];
  if (!lista.length) return [criarMesaObj('Mesa Principal', [], null)];
  return lista.map(function (m) {
    return {
      id: String(m.id),
      nome: String(m.nome || 'Mesa').trim() || 'Mesa',
      criadoEm: String(m.criadoEm || ''),
      homebrewCriaturas: Array.isArray(m.homebrewCriaturas) ? m.homebrewCriaturas : [],
      regrasCasa: typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(m.regrasCasa) : (m.regrasCasa || {})
    };
  });
}

function montarPacoteMesa(mesa) {
  var m = mesa || criarMesaObj('Mesa Principal', [], null);
  var corpo = {
    nome: m.nome,
    homebrewCriaturas: Array.isArray(m.homebrewCriaturas) ? m.homebrewCriaturas : [],
    regrasCasa: typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(m.regrasCasa) : (m.regrasCasa || {})
  };
  var str = JSON.stringify(corpo);
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return {
    app: APP_ID,
    tipo: 'pacote-mesa',
    v: 1,
    exportadoEm: new Date().toISOString(),
    checksum: ('00000000' + (h >>> 0).toString(16)).slice(-8),
    nome: corpo.nome,
    homebrewCriaturas: corpo.homebrewCriaturas,
    regrasCasa: corpo.regrasCasa
  };
}

function validarPacoteMesa(data) {
  if (!data || typeof data !== 'object' || data.app !== APP_ID || data.tipo !== 'pacote-mesa') {
    return { ok: false, erro: 'Arquivo inválido ou não é um Pacote da Mesa da Cozinha do Cozinheiro.' };
  }
  return {
    ok: true,
    nome: String(data.nome || 'Mesa Importada').trim() || 'Mesa Importada',
    homebrewCriaturas: Array.isArray(data.homebrewCriaturas) ? data.homebrewCriaturas.filter(function (x) { return x && typeof x === 'object'; }) : [],
    regrasCasa: typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(data.regrasCasa) : (data.regrasCasa || {})
  };
}

function sanitizarDiario(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(function (e) { return e && typeof e === 'object'; })
    .slice(0, 60)
    .map(function (e, i) {
      return {
        id: String(e.id || ('dia-' + i)),
        titulo: String(e.titulo || 'Sessão').trim() || 'Sessão',
        data: String(e.data || ''),
        resumo: String(e.resumo || ''),
        notas: String(e.notas || '')
      };
    });
}

function criarPersonagemObj(nome, cor, mesaId, dados) {
  return {
    id: 'pers-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
    nome: String(nome || 'Cozinheiro Principal').trim() || 'Cozinheiro Principal',
    cor: PERSONAGEM_CORES.indexOf(cor) !== -1 ? cor : PERSONAGEM_CORES[0],
    mesaId: String(mesaId || ''),
    criadoEm: new Date().toISOString(),
    dados: dados && typeof dados === 'object' ? dados : {}
  };
}

function sanitizarPersonagens(raw, mesaPadraoId) {
  var lista = Array.isArray(raw) ? raw.filter(function (p) { return p && typeof p === 'object' && p.id; }) : [];
  if (!lista.length) return [criarPersonagemObj('Cozinheiro Principal', PERSONAGEM_CORES[0], mesaPadraoId, {})];
  return lista.map(function (p) {
    return {
      id: String(p.id),
      nome: String(p.nome || 'Cozinheiro').trim() || 'Cozinheiro',
      cor: PERSONAGEM_CORES.indexOf(p.cor) !== -1 ? p.cor : PERSONAGEM_CORES[0],
      mesaId: String(p.mesaId || mesaPadraoId || ''),
      criadoEm: String(p.criadoEm || ''),
      dados: p.dados && typeof p.dados === 'object' ? p.dados : {}
    };
  });
}

function codificarLinkPersonagem(pers, snapAtual) {
  var p = pers || criarPersonagemObj('Cozinheiro', PERSONAGEM_CORES[0], '', {});
  var d = snapAtual || p.dados || {};
  var st = d.state || estadoPadrao();
  var diffSt = {};
  Object.keys(DEFAULTS).forEach(function (k) {
    if (JSON.stringify(st[k]) !== JSON.stringify(DEFAULTS[k])) diffSt[k] = st[k];
  });
  var payload = {
    app: APP_ID,
    tipo: 'personagem',
    v: 1,
    n: p.nome,
    c: p.cor,
    st: diffSt,
    ca: d.carteira ? { po: d.carteira.po || 0, pp: d.carteira.pp || 0, pc: d.carteira.pc || 0 } : undefined,
    er: d.estoqueRamos || undefined,
    rc: Array.isArray(d.receitas) ? d.receitas.slice(0, 12) : undefined
  };
  return encodeJsonB64(payload);
}

function decodificarLinkPersonagem(b64) {
  var parsed = decodeJsonB64(b64);
  if (!parsed || typeof parsed !== 'object') return { ok: false, motivo: 'broken' };
  if (parsed.app !== APP_ID || parsed.tipo !== 'personagem') return { ok: false, motivo: 'foreign' };
  return {
    ok: true,
    nome: String(parsed.n || 'Cozinheiro Importado').trim() || 'Cozinheiro Importado',
    cor: PERSONAGEM_CORES.indexOf(parsed.c) !== -1 ? parsed.c : PERSONAGEM_CORES[0],
    dados: {
      state: parsed.st && typeof parsed.st === 'object' ? parsed.st : {},
      carteira: parsed.ca && typeof parsed.ca === 'object' ? parsed.ca : carteiraPadrao(),
      estoqueRamos: parsed.er && typeof parsed.er === 'object' ? parsed.er : estoqueRamosVazio(),
      receitas: Array.isArray(parsed.rc) ? parsed.rc : []
    }
  };
}

function contarPorcoesDespensa(desp) {
  return (Array.isArray(desp) ? desp : []).reduce(function (acc, d) {
    return acc + (d && d.porcoes != null ? Math.max(0, Math.floor(num(d.porcoes, 0))) : 0);
  }, 0);
}

function capturarFotoSessao(ctx) {
  var card = Array.isArray(ctx.cardapio) ? ctx.cardapio : [];
  return {
    tsInicio: new Date().toISOString(),
    ouroPo: carteiraTotalPo(ctx.carteira),
    pratosTotal: card.length,
    pratosFeitos: card.filter(function (it) { return !!it.feito; }).length,
    porcoesTotal: contarPorcoesDespensa(ctx.despensa),
    ramosTotal: contarItensRamos(ctx.estoqueRamos),
    condDias: ctx.state ? Math.floor(num(ctx.state.condensadoDias, 0)) : 0
  };
}

function resumirSessao(fotoInicio, ctxFim, nomePers) {
  var fim = capturarFotoSessao(ctxFim);
  var ini = fotoInicio || fim;
  var ms = Math.max(0, new Date(fim.tsInicio).getTime() - new Date(ini.tsInicio).getTime());
  var durMin = Math.round(ms / 60000);
  var deltaOuro = Math.round((fim.ouroPo - ini.ouroPo) * 100) / 100;
  var pratosNovos = Math.max(0, fim.pratosTotal - ini.pratosTotal);
  var pratosConsumidos = Math.max(0, fim.pratosFeitos - ini.pratosFeitos);
  var deltaPorcoes = fim.porcoesTotal - ini.porcoesTotal;
  var deltaRamos = fim.ramosTotal - ini.ramosTotal;
  var deltaCond = Math.max(0, fim.condDias - ini.condDias);

  var partes = [];
  if (pratosNovos > 0) partes.push('+' + pratosNovos + ' prato(s) no Cardápio');
  if (pratosConsumidos > 0) partes.push(pratosConsumidos + ' servido(s)');
  if (deltaPorcoes !== 0) partes.push((deltaPorcoes > 0 ? '+' : '') + deltaPorcoes + ' porção(ões) na Despensa');
  if (deltaRamos !== 0) partes.push((deltaRamos > 0 ? '+' : '') + deltaRamos + ' ramo(s)');
  if (deltaOuro !== 0) partes.push((deltaOuro > 0 ? '+' : '−') + fmtMoeda(Math.abs(deltaOuro)));
  if (deltaCond > 0) partes.push('+' + deltaCond + ' dia(s) no Condensado');
  if (!partes.length) partes.push('Nenhuma alteração registrada nos estoques ou ouro');

  var resumoLinha = partes.join(' · ');
  var discordTexto = [
    '**Resumo da Sessão — ' + (nomePers || 'Cozinheiro') + '**' + (durMin > 0 ? ' (' + durMin + ' min)' : ''),
    '• ' + resumoLinha,
    '• Saldo final: ' + fmtMoeda(fim.ouroPo)
  ].join('\n');

  return {
    duracaoMin: durMin,
    deltaOuroPo: deltaOuro,
    pratosNovos: pratosNovos,
    pratosConsumidos: pratosConsumidos,
    deltaPorcoes: deltaPorcoes,
    deltaRamos: deltaRamos,
    deltaCond: deltaCond,
    resumoTexto: resumoLinha,
    discordTexto: discordTexto
  };
}
