// Regras da Casa da Cozinha (100% igual ao Guia por padrão) e exportação JSON (VTT) do Prato.

function regrasCasaPadrao() {
  return {
    artesaoDescPct: 20,
    multEconomia: 1,
    barrilVolumeFrascoL: 0,
    barrilLimitePoDia: 50,
    barrilLimiteLitrosBarato: 3,
    limiteAtivasModo: 'bp',
    limiteAtivasCustom: 2
  };
}

var regrasCasa = regrasCasaPadrao();

function sanitizarRegrasCasa(raw) {
  var def = regrasCasaPadrao();
  if (!raw || typeof raw !== 'object') return def;
  return {
    artesaoDescPct: Math.max(0, Math.min(50, Math.round(num(raw.artesaoDescPct, def.artesaoDescPct)))),
    multEconomia: Math.max(0.5, Math.min(2, Math.round(num(raw.multEconomia, def.multEconomia) * 20) / 20)),
    barrilVolumeFrascoL: Math.max(0, Math.min(5, Math.round(num(raw.barrilVolumeFrascoL, def.barrilVolumeFrascoL) * 100) / 100)),
    barrilLimitePoDia: Math.max(5, Math.min(500, Math.round(num(raw.barrilLimitePoDia, def.barrilLimitePoDia)))),
    barrilLimiteLitrosBarato: Math.max(0.5, Math.min(10, Math.round(num(raw.barrilLimiteLitrosBarato, def.barrilLimiteLitrosBarato) * 10) / 10)),
    limiteAtivasModo: raw.limiteAtivasModo === 'custom' ? 'custom' : 'bp',
    limiteAtivasCustom: Math.max(1, Math.min(20, Math.floor(num(raw.limiteAtivasCustom, def.limiteAtivasCustom))))
  };
}

function regrasCasaAlteradas(rc) {
  var c = sanitizarRegrasCasa(rc);
  var def = regrasCasaPadrao();
  var lista = [];
  if (c.artesaoDescPct !== def.artesaoDescPct) lista.push('Artesão −' + c.artesaoDescPct + '%');
  if (Math.abs(c.multEconomia - def.multEconomia) > 1e-6) lista.push('Economia ×' + c.multEconomia);
  if (c.barrilVolumeFrascoL > 0) lista.push('Frasco ' + c.barrilVolumeFrascoL + ' L');
  if (c.barrilLimitePoDia !== def.barrilLimitePoDia) lista.push('Barril ' + c.barrilLimitePoDia + ' PO/dia');
  if (Math.abs(c.barrilLimiteLitrosBarato - def.barrilLimiteLitrosBarato) > 1e-6) lista.push('Barato ' + c.barrilLimiteLitrosBarato + ' L/dia');
  if (c.limiteAtivasModo === 'custom') lista.push('Ativas máx. ' + c.limiteAtivasCustom);
  return lista;
}

function gerarJsonVttPrato(st, calc) {
  var s = st || estadoPadrao();
  var c = calc || calcCozinha(s);
  var semMut = !!c.formatoInfo.semMutacoes;
  var nome = c.formatoInfo.nome + (!semMut && s.criaturaNome ? ' de ' + s.criaturaNome : '');
  var muts = semMut ? [] : (s.mutacoes || []).map(function (x) {
    var m = x.id ? mutacaoById(x.id) : null;
    return {
      nome: m ? m.nome : (x.customNome || 'Personalizada'),
      grau: m ? m.grau : (x.grau || 'fraco'),
      detalhe: (x.detalhe || '').trim(),
      efeito: m ? m.efeito : ''
    };
  });
  var temps = c.custoTemperos.itens.map(function (ct) {
    return {
      nome: ct.tempero.nome,
      efeitoRefeicao: ct.tempero.efeitoRefeicao,
      efeitoPetisco: ct.tempero.efeitoPetisco
    };
  });
  var descLinhas = [
    '<p><strong>' + nome + '</strong> — CD de Degustação ' + c.cd + '</p>',
    '<p>Rende: ' + c.formatoInfo.quantidade + ' · Consumo: ' + c.formatoInfo.consumo + ' · Duração: ' + c.formatoInfo.duracao + '</p>'
  ];
  if (muts.length) {
    descLinhas.push('<ul>' + muts.map(function (m) {
      return '<li><strong>' + m.nome + '</strong>' + (m.detalhe ? ' (' + m.detalhe + ')' : '') + (m.efeito ? ': ' + m.efeito : '') + '</li>';
    }).join('') + '</ul>');
  }
  if (temps.length) {
    descLinhas.push('<p><strong>Temperos:</strong> ' + temps.map(function (t) { return t.nome; }).join(', ') + '</p>');
  }
  return {
    name: nome,
    type: 'consumable',
    system: {
      description: { value: descLinhas.join('') },
      quantity: 1,
      price: { value: Math.round((c.custoTemperos.final || 0) * 100) / 100, denomination: 'gp' },
      consumableType: c.formatoInfo.formato === 'bebida' ? 'potion' : 'food',
      save: { ability: 'con', dc: c.cd, scaling: 'flat' }
    },
    flags: {
      'cozinha-do-cozinheiro': {
        versao: typeof NOVIDADES_VERSAO !== 'undefined' ? NOVIDADES_VERSAO : 'v2.9',
        cd: c.cd,
        formato: c.formatoInfo.formato,
        mutacoes: muts,
        temperos: temps
      }
    }
  };
}
