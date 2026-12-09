// Regras puras da v3.2: Planejador de Banquete e Comparador de Pratos (A vs B).

function calcBanquete(st, qtdAliados, estRamos, rcOpt) {
  var s = st || estadoPadrao();
  var n = Math.max(1, Math.min(20, Math.floor(num(qtdAliados, 4))));
  var calc = calcCozinha(s);
  var prog = progressoNivel(clampNivel(s.nivel), s.iniciado);
  var rc = rcOpt || (typeof regrasCasa !== 'undefined' ? regrasCasa : null);
  var limAtivas = (rc && rc.limiteAtivasModo === 'custom') ? rc.limiteAtivasCustom : prog.bp;
  var isPetisco = calc.formatoInfo.formato === 'petisco';
  var mediaPetiscos = Math.max(1, prog.dadosPetiscos * 2.5);
  var lotes = isPetisco ? Math.max(1, Math.ceil(n / mediaPetiscos)) : n;
  var porcoesCriatura = calc.formatoInfo.semMutacoes ? 0 : lotes;

  var ramosTotais = {};
  Object.keys(calc.custoTemperos.ramosAgregados || {}).forEach(function (rid) {
    ramosTotais[rid] = calc.custoTemperos.ramosAgregados[rid] * lotes;
  });

  var est = estRamos || estoqueRamosVazio();
  var faltandoRamos = [];
  var multEco = rc ? rc.multEconomia : 1;
  var descPct = rc ? rc.artesaoDescPct : ARTESAO_DESCONTO;
  var cheioFalt = 0;

  Object.keys(ramosTotais).forEach(function (rid) {
    var nec = ramosTotais[rid];
    var tem = Math.max(0, Math.floor(num(est[rid], 0)));
    if (nec > tem) {
      var falta = nec - tem;
      var rObj = RAMOS_MAP[rid];
      var precoUnit = (rObj ? rObj.preco : 5) * multEco;
      cheioFalt += falta * precoUnit;
      faltandoRamos.push({ id: rid, nome: rObj ? rObj.nome : rid, falta: falta, subtotalCheio: falta * precoUnit });
    }
  });

  var usaDisc = s.artesao !== false;
  var custoFaltantesPo = cheioFalt > 0 ? minimoPc(cheioFalt * (usaDisc ? (1 - descPct / 100) : 1)) : 0;
  var custoTotalPo = Math.round((calc.custoTemperos.final || 0) * lotes * 100) / 100;

  return {
    qtdAliados: n,
    lotes: lotes,
    formato: calc.formatoInfo.formato,
    formatoNome: calc.formatoInfo.nome,
    porcoesCriatura: porcoesCriatura,
    ramosTotais: ramosTotais,
    faltandoRamos: faltandoRamos,
    custoTotalPo: custoTotalPo,
    custoFaltantesPo: custoFaltantesPo,
    excedeLimiteAtivas: !!calc.formatoInfo.contaLimiteAtivas && lotes > limAtivas,
    limiteAtivas: limAtivas
  };
}

function resumoCurtoPrato(st) {
  var s = st || estadoPadrao();
  var calc = calcCozinha(s);
  var semMut = !!calc.formatoInfo.semMutacoes;
  var nome = calc.formatoInfo.nome + (!semMut && s.criaturaNome ? ' de ' + s.criaturaNome : '');
  return {
    nome: nome,
    formato: calc.formatoInfo.formato,
    formatoNome: calc.formatoInfo.nome,
    cd: calc.cd,
    custoPo: Math.round((calc.custoTemperos.final || 0) * 100) / 100,
    mutacoesCount: semMut ? 0 : (Array.isArray(s.mutacoes) ? s.mutacoes.length : 0),
    temperosCount: calc.custoTemperos.itens.length + (calc.caosTempero ? 1 : 0),
    duracao: calc.formatoInfo.duracao,
    rende: calc.formatoInfo.quantidade
  };
}

function compararPratos(stA, stB) {
  var a = resumoCurtoPrato(stA);
  var b = resumoCurtoPrato(stB);
  return {
    a: a,
    b: b,
    diffCd: b.cd - a.cd,
    diffCustoPo: Math.round((b.custoPo - a.custoPo) * 100) / 100,
    diffMutacoes: b.mutacoesCount - a.mutacoesCount,
    diffTemperos: b.temperosCount - a.temperosCount
  };
}
