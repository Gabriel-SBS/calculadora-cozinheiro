// Regras puras dos Frascos Prontos do Mixologista (Barril Arcano + Condensado Arcano).

function sanitizarFrascos(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(function (f) { return f && typeof f === 'object' && String(f.nome || '').trim(); })
    .map(function (f, i) {
      return {
        id: String(f.id || ('fr-' + i)),
        nome: String(f.nome).trim(),
        qtd: Math.max(1, Math.floor(num(f.qtd, 1))),
        origem: String(f.origem || 'Barril'),
        pesoUnitKg: Math.max(0, Math.round(num(f.pesoUnitKg, 0.5) * 100) / 100)
      };
    });
}

function adicionarFrascoLista(lista, nome, qtd, origem, pesoUnitKg) {
  var limpo = sanitizarFrascos(lista);
  var nm = String(nome || '').trim();
  if (!nm) return limpo;
  var addQ = Math.max(1, Math.floor(num(qtd, 1)));
  var pKg = Math.max(0, Math.round(num(pesoUnitKg, 0.5) * 100) / 100);
  var key = normalizeSearch(nm);
  for (var i = 0; i < limpo.length; i++) {
    if (normalizeSearch(limpo[i].nome) === key) {
      limpo[i].qtd += addQ;
      return limpo;
    }
  }
  limpo.push({
    id: 'fr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
    nome: nm,
    qtd: addQ,
    origem: String(origem || 'Barril'),
    pesoUnitKg: pKg
  });
  return limpo;
}

function usarFrascoLista(lista, id) {
  var limpo = sanitizarFrascos(lista);
  var out = [];
  for (var i = 0; i < limpo.length; i++) {
    if (limpo[i].id === id) {
      if (limpo[i].qtd > 1) {
        var copia = Object.assign({}, limpo[i], { qtd: limpo[i].qtd - 1 });
        out.push(copia);
      }
    } else {
      out.push(limpo[i]);
    }
  }
  return out;
}

function resumoFrascos(lista) {
  var limpo = sanitizarFrascos(lista);
  var totalUn = 0;
  var totalKg = 0;
  limpo.forEach(function (f) {
    totalUn += f.qtd;
    totalKg += f.qtd * f.pesoUnitKg;
  });
  totalKg = Math.round(totalKg * 100) / 100;
  var texto = limpo.map(function (f) { return f.qtd + '× ' + f.nome; }).join(', ');
  return {
    totalUnidades: totalUn,
    totalPesoKg: totalKg,
    resumoTexto: texto
  };
}
