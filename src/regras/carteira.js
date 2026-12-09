// Regras puras da Carteira (PO/PP/PC), Caderno da Cozinha, Resumo pro Mestre, Ficha .md e CSV.

function carteiraPadrao() {
  return { po: 0, pp: 0, pc: 0, historico: [] };
}

function sanitizarCarteira(raw) {
  var base = carteiraPadrao();
  if (!raw || typeof raw !== 'object') return base;
  base.po = Math.max(0, Math.floor(num(raw.po, 0)));
  base.pp = Math.max(0, Math.floor(num(raw.pp, 0)));
  base.pc = Math.max(0, Math.floor(num(raw.pc, 0)));
  if (Array.isArray(raw.historico)) {
    base.historico = raw.historico
      .filter(function (h) { return h && typeof h === 'object'; })
      .slice(0, 40)
      .map(function (h) {
        return {
          ts: String(h.ts || ''),
          deltaPo: num(h.deltaPo, 0),
          motivo: String(h.motivo || ''),
          tipo: h.tipo === 'ganho' || h.tipo === 'gasto' ? h.tipo : (num(h.deltaPo, 0) >= 0 ? 'ganho' : 'gasto')
        };
      });
  }
  return base;
}

function carteiraTotalPc(c) {
  var s = sanitizarCarteira(c);
  return s.po * 100 + s.pp * 10 + s.pc;
}

function carteiraTotalPo(c) {
  return carteiraTotalPc(c) / 100;
}

function pcParaMoedas(totalPc) {
  var t = Math.max(0, Math.round(num(totalPc, 0)));
  var po = Math.floor(t / 100);
  var resto = t % 100;
  var pp = Math.floor(resto / 10);
  var pc = resto % 10;
  return { po: po, pp: pp, pc: pc };
}

function converterTrocoCarteira(c) {
  var s = sanitizarCarteira(c);
  var m = pcParaMoedas(carteiraTotalPc(s));
  return { po: m.po, pp: m.pp, pc: m.pc, historico: s.historico.slice() };
}

function ajustarCarteira(c, deltaPo, motivo, tipo) {
  var s = sanitizarCarteira(c);
  var deltaPc = Math.round(num(deltaPo, 0) * 100);
  if (deltaPc === 0) return { ok: true, carteira: s };
  var totalAntes = carteiraTotalPc(s);
  var totalDepois = totalAntes + deltaPc;
  if (totalDepois < 0) {
    return { ok: false, faltaPo: (-totalDepois) / 100, carteira: s };
  }
  var m = pcParaMoedas(totalDepois);
  var hist = s.historico.slice();
  hist.unshift({
    ts: new Date().toISOString(),
    deltaPo: deltaPc / 100,
    motivo: String(motivo || (deltaPc > 0 ? 'Entrada' : 'Gasto')),
    tipo: tipo || (deltaPc > 0 ? 'ganho' : 'gasto')
  });
  if (hist.length > 40) hist = hist.slice(0, 40);
  return {
    ok: true,
    carteira: { po: m.po, pp: m.pp, pc: m.pc, historico: hist }
  };
}

function dividirSaqueCarteira(totalPo, pessoas) {
  var n = Math.max(2, Math.min(12, Math.floor(num(pessoas, 2))));
  var totalPc = Math.max(0, Math.round(num(totalPo, 0) * 100));
  var partePc = Math.floor(totalPc / n);
  var restoPc = totalPc - partePc * n;
  return {
    pessoas: n,
    partePc: partePc,
    partePo: partePc / 100,
    moedas: pcParaMoedas(partePc),
    restoPc: restoPc
  };
}

function cadernoPadrao() {
  return { notas: '', checklist: [] };
}

function sanitizarCaderno(raw) {
  var base = cadernoPadrao();
  if (!raw || typeof raw !== 'object') return base;
  base.notas = typeof raw.notas === 'string' ? raw.notas : '';
  if (Array.isArray(raw.checklist)) {
    base.checklist = raw.checklist
      .filter(function (it) { return it && typeof it === 'object' && String(it.texto || '').trim(); })
      .map(function (it, idx) {
        return {
          id: String(it.id || ('ck-' + idx)),
          texto: String(it.texto).trim(),
          feito: !!it.feito
        };
      });
  }
  return base;
}

function gerarResumoMestre(ctx) {
  var st = ctx.state || estadoPadrao();
  var calc = calcCozinha(st);
  var cart = sanitizarCarteira(ctx.carteira);
  var cad = sanitizarCaderno(ctx.caderno);
  var card = Array.isArray(ctx.cardapio) ? ctx.cardapio : [];
  var grp = Array.isArray(ctx.grupo) ? ctx.grupo : [];
  var arqObj = arquetipoById(st.arquetipo);

  var nv = clampNivel(st.nivel);
  var con = Math.floor(num(st.modCon, 2));
  var prog = progressoNivel(nv, st.iniciado);
  var linhas = [
    '**Resumo do Cozinheiro (Nv. ' + nv + (arqObj ? ' · ' + arqObj.nome : '') + ')**',
    '• **CD de Degustação:** ' + calc.cd + ' (BP +' + prog.bp + ' · CON ' + (con >= 0 ? '+' : '') + con + ')',
    '• **Carteira:** ' + fmtMoeda(carteiraTotalPo(cart)) + ' (' + cart.po + ' PO, ' + cart.pp + ' PP, ' + cart.pc + ' PC)'
  ];
  if (st.cozInvocacao && nv >= 4) {
    linhas.push('• **Talento:** Cozinheiro de Invocação (p. 212 — pode cozinhar com criaturas invocadas)');
  }

  var pend = card.filter(function (it) { return !it.feito; });
  if (pend.length) {
    var nomesP = pend.slice(0, 6).map(function (it) {
      return (it.qtd > 1 ? it.qtd + '× ' : '') + it.nome + ' (CD ' + it.cd + ')';
    });
    linhas.push('• **Cardápio pendente (' + pend.length + '):** ' + nomesP.join('; '));
  } else {
    linhas.push('• **Cardápio:** nenhum prato pendente');
  }

  var ativosGrp = grp.filter(function (al) { return al.prato || al.bebida; });
  if (ativosGrp.length) {
    linhas.push('• **Efeitos no Grupo:** ' + ativosGrp.map(function (al) {
      var p = [];
      if (al.prato) p.push(al.prato);
      if (al.bebida) p.push('Bebida: ' + al.bebida);
      return al.nome + ' (' + p.join(' + ') + ')';
    }).join('; '));
  }

  var hab = habilidadesArquetipoAtivas(st);
  if (hab.tem('mixologista', 3)) {
    var resB = calcBarril(st.barril);
    var condP = avancarDiasCondensado(st.condensadoRaridade || 'comum', st.condensadoDias || 0, 0);
    linhas.push('• **Barril Arcano:** ' + fmtMoeda(resB.totalPoDia) + ' / ' + (resB.limitePoDia || 50) + ' PO/dia · ' + fmtKg(resB.pesoKg) + ' · Condensado (' + condP.raridade.nome + '): ' + condP.diasDepois + '/' + condP.raridade.dias + ' dias');
  }
  if (typeof resumoFrascos === 'function' && Array.isArray(ctx.frascos) && ctx.frascos.length) {
    var rf = resumoFrascos(ctx.frascos);
    if (rf.totalUnidades > 0) linhas.push('• **Frascos Prontos (' + rf.totalUnidades + ' · ' + fmtKg(rf.totalPesoKg) + '):** ' + rf.resumoTexto);
  }

  var cksPend = cad.checklist.filter(function (it) { return !it.feito; });
  if (cksPend.length) {
    linhas.push('• **Lembretes:** ' + cksPend.slice(0, 5).map(function (it) { return it.texto; }).join(' · '));
  }
  return linhas.join('\n');
}

function gerarFichaMarkdown(ctx) {
  var st = ctx.state || estadoPadrao();
  var calc = calcCozinha(st);
  var cart = sanitizarCarteira(ctx.carteira);
  var cad = sanitizarCaderno(ctx.caderno);
  var card = Array.isArray(ctx.cardapio) ? ctx.cardapio : [];
  var desp = Array.isArray(ctx.despensa) ? ctx.despensa : [];
  var est = ctx.estoqueRamos || estoqueRamosVazio();
  var recs = Array.isArray(ctx.receitas) ? ctx.receitas : [];
  var grp = Array.isArray(ctx.grupo) ? ctx.grupo : [];
  var arqObj = arquetipoById(st.arquetipo);

  var nv = clampNivel(st.nivel);
  var con = Math.floor(num(st.modCon, 2));
  var prog = progressoNivel(nv, st.iniciado);
  var out = [
    '# Ficha do Cozinheiro',
    '',
    '- **Nível:** ' + nv + ' (BP +' + prog.bp + ')',
    '- **Arquétipo:** ' + (arqObj ? arqObj.nome : 'Nenhum'),
    '- **Mod. Constituição:** ' + (con >= 0 ? '+' : '') + con,
    '- **CD de Degustação:** ' + calc.cd,
    '- **Carteira:** ' + fmtMoeda(carteiraTotalPo(cart)) + ' (' + cart.po + ' PO, ' + cart.pp + ' PP, ' + cart.pc + ' PC)',
    '',
    '## Estoque dos 8 Ramos'
  ];
  RAMOS_DB.forEach(function (r) {
    var q = est[r.id] || 0;
    if (q > 0) out.push('- ' + r.nome + ': ' + q);
  });
  if (out[out.length - 1] === '## Estoque dos 8 Ramos') out.push('- Nenhum ramo em estoque.');

  out.push('', '## Despensa de Criaturas');
  if (!desp.length) {
    out.push('- Nenhuma criatura estocada.');
  } else {
    desp.forEach(function (d) {
      var porc = d.porcoes == null ? '∞' : (d.porcoes + ' porções');
      out.push('- **' + d.nome + '** (' + d.tamanho + ' · ' + d.tipo + ' · ' + porc + ')' + (d.notas ? ' — ' + d.notas : ''));
    });
  }

  out.push('', '## Cardápio da Sessão');
  if (!card.length) {
    out.push('- Nenhum prato no cardápio.');
  } else {
    card.forEach(function (it) {
      out.push('- [' + (it.feito ? 'x' : ' ') + '] **' + it.nome + '** ×' + (it.qtd || 1) + ' (CD ' + it.cd + ' · ' + fmtMoeda((it.valor || 0) * (it.qtd || 1)) + ') — ' + it.detalhes);
    });
  }

  out.push('', '## Livro de Receitas');
  if (!recs.length) {
    out.push('- Nenhuma receita favorita.');
  } else {
    recs.forEach(function (r) {
      out.push('- **' + r.nome + '**' + (r.resumo ? ': ' + r.resumo : ''));
    });
  }

  out.push('', '## Efeitos Ativos no Grupo');
  if (!grp.length) {
    out.push('- Nenhum aliado cadastrado.');
  } else {
    grp.forEach(function (al) {
      out.push('- **' + al.nome + ':** ' + (al.prato || 'Sem prato ativo') + (al.bebida ? ' | Bebida: ' + al.bebida : ''));
    });
  }

  out.push('', '## Caderno da Cozinha');
  if (typeof resumoFrascos === 'function' && Array.isArray(ctx.frascos) && ctx.frascos.length) {
    var rfMd = resumoFrascos(ctx.frascos);
    out.splice(out.length - 2, 0, '', '## Frascos Prontos (' + rfMd.totalUnidades + ' · ' + fmtKg(rfMd.totalPesoKg) + ')', '- ' + rfMd.resumoTexto);
  }
  if (cad.notas.trim()) out.push(cad.notas.trim(), '');
  if (cad.checklist.length) {
    cad.checklist.forEach(function (ck) {
      out.push('- [' + (ck.feito ? 'x' : ' ') + '] ' + ck.texto);
    });
  } else if (!cad.notas.trim()) {
    out.push('- Sem anotações.');
  }

  return out.join('\n') + '\n';
}

function csvEsc(val) {
  var s = String(val == null ? '' : val);
  if (/[",;\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function gerarCsvCardapio(lista) {
  var rows = [['Nome', 'Formato', 'CD', 'Quantidade', 'Valor_Unit_PO', 'Total_PO', 'Rende', 'Consumido', 'Detalhes'].join(';')];
  (Array.isArray(lista) ? lista : []).forEach(function (it) {
    var q = it.qtd || 1;
    var u = num(it.valor, 0);
    rows.push([
      csvEsc(it.nome),
      csvEsc(it.formato || ''),
      csvEsc(it.cd || ''),
      csvEsc(q),
      csvEsc(u.toFixed(2)),
      csvEsc((u * q).toFixed(2)),
      csvEsc(it.rende || ''),
      csvEsc(it.feito ? 'Sim' : 'Não'),
      csvEsc(it.detalhes || '')
    ].join(';'));
  });
  return '\uFEFF' + rows.join('\r\n') + '\r\n';
}

function gerarCsvDespensa(lista) {
  var rows = [['Criatura', 'Tamanho', 'Tipo', 'Porcoes', 'Notas'].join(';')];
  (Array.isArray(lista) ? lista : []).forEach(function (d) {
    rows.push([
      csvEsc(d.nome),
      csvEsc(d.tamanho || ''),
      csvEsc(d.tipo || ''),
      csvEsc(d.porcoes == null ? 'Infinitas' : d.porcoes),
      csvEsc(d.notas || '')
    ].join(';'));
  });
  return '\uFEFF' + rows.join('\r\n') + '\r\n';
}
