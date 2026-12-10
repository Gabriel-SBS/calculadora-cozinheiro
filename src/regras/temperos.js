  // Custo e ramos de um Tempero Metamágico (seção 1.7; p. 32–33 e 148)
  function ramosDoTempero(tempero, nectarRamos) {
    if (!tempero) return [];
    if (tempero.ramosEscolha) {
      var escolhidos = Array.isArray(nectarRamos) ? nectarRamos : [];
      var vistos = {};
      var lista = [];
      escolhidos.forEach(function (id) {
        if (RAMOS_MAP[id] && !vistos[id] && lista.length < tempero.ramosEscolha) {
          vistos[id] = 1;
          lista.push({ id: id, qtd: 1 });
        }
      });
      return lista;
    }
    return tempero.ramos.slice();
  }

  function calcTempero(id, opts) {
    var t = temperoById(id);
    if (!t) return null;
    opts = opts || {};
    var qtd = Math.max(1, Math.floor(num(opts.qtd, 1)));
    var origem = opts.origem || 'comprar-ramos';
    var artesao = opts.artesao !== false;
    var ramos = ramosDoTempero(t, opts.nectarRamos);
    var nectarValido = !t.ramosEscolha || ramos.length === t.ramosEscolha;

    var rc = opts.regrasCasa || (typeof regrasCasa !== 'undefined' ? regrasCasa : null);
    var descPct = rc ? rc.artesaoDescPct : ARTESAO_DESCONTO;
    var multEco = rc ? rc.multEconomia : 1;

    var baseRamos = ramos.reduce(function (acc, rm) {
      var r = RAMOS_MAP[rm.id];
      return acc + (r ? r.preco : 5) * rm.qtd;
    }, 0);
    var baseUnit = (typeof t.precoOverride === 'number' && isFinite(t.precoOverride)) ? t.precoOverride : baseRamos;
    var cheioUnit = baseUnit * multEco;
    var cheioTotal = cheioUnit * qtd;
    var disc = (artesao && origem === 'comprar-ramos') ? (1 - descPct / 100) : 1;
    var bruto = origem === 'comprar-ramos' ? cheioTotal * disc : 0;
    var final = minimoPc(bruto);

    return {
      tempero: t,
      qtd: qtd,
      origem: origem,
      artesao: artesao,
      ramos: ramos,
      nectarValido: nectarValido,
      cheioUnit: cheioUnit,
      cheioTotal: cheioTotal,
      bruto: bruto,
      final: final,
      aplicouMinimoPc: bruto > 0 && bruto < MENOR_VALOR_PO
    };
  }

  function calcTemperosLista(ids, opts) {
    var lista = Array.isArray(ids) ? ids : [];
    var vistos = {};
    var itens = [];
    var cheioTotal = 0;
    var brutoTotal = 0;
    var ramosAgregados = {};

    lista.forEach(function (id) {
      if (!id || vistos[id]) return;
      vistos[id] = 1;
      var c = calcTempero(id, opts);
      if (!c) return;
      itens.push(c);
      cheioTotal += c.cheioTotal;
      brutoTotal += c.bruto;
      c.ramos.forEach(function (rm) {
        ramosAgregados[rm.id] = (ramosAgregados[rm.id] || 0) + rm.qtd * c.qtd;
      });
    });

    var final = minimoPc(brutoTotal);
    return {
      itens: itens,
      cheioTotal: cheioTotal,
      brutoTotal: brutoTotal,
      final: final,
      aplicouMinimoPc: brutoTotal > 0 && brutoTotal < MENOR_VALOR_PO,
      ramosAgregados: ramosAgregados
    };
  }

  // Kit inicial de ramos do Cozinheiro nv. 1 (p. 29)
  var RAMOS_KIT_INICIAL = {
    amarelo: 2,
    verde: 2,
    laranja: 2,
    roxo: 2
  };

  function estoqueRamosVazio() {
    var est = {};
    RAMOS_DB.forEach(function (r) { est[r.id] = 0; });
    return est;
  }

  function descontarRamosEstoque(estoque, ramosAgregados) {
    var base = estoqueRamosVazio();
    if (estoque && typeof estoque === 'object') {
      Object.keys(base).forEach(function (k) {
        base[k] = Math.max(0, Math.floor(num(estoque[k], 0)));
      });
    }
    var req = ramosAgregados && typeof ramosAgregados === 'object' ? ramosAgregados : {};
    var faltando = [];
    var novo = Object.assign({}, base);
    Object.keys(req).forEach(function (id) {
      var precisa = Math.max(0, Math.floor(num(req[id], 0)));
      if (!precisa) return;
      var tem = novo[id] || 0;
      if (tem < precisa) {
        faltando.push({ id: id, falta: precisa - tem, precisa: precisa, tem: tem });
        novo[id] = 0;
      } else {
        novo[id] = tem - precisa;
      }
    });
    return {
      ok: faltando.length === 0,
      faltando: faltando,
      novoEstoque: novo
    };
  }

  // Lista de compras de ramos para os pratos pendentes do Cardápio (subtraindo o estoque atual)
  function calcListaComprasRamos(cardapioItens, estoque, artesao) {
    var itens = Array.isArray(cardapioItens) ? cardapioItens : [];
    var necessarios = {};
    var pratosContados = 0;

    itens.forEach(function (it) {
      if (!it || it.feito || !it.snapshot) return;
      var snap = it.snapshot;
      var q = Math.max(1, Math.floor(num(it.qtd, 1)));
      var temps = Array.isArray(snap.temperos) ? snap.temperos : [];
      if (!temps.length) return;
      pratosContados++;
      var res = calcTemperosLista(temps, {
        origem: 'comprar-ramos',
        artesao: false,
        nectarRamos: snap.nectarRamos
      });
      Object.keys(res.ramosAgregados).forEach(function (id) {
        necessarios[id] = (necessarios[id] || 0) + res.ramosAgregados[id] * q;
      });
    });

    var est = estoqueRamosVazio();
    if (estoque && typeof estoque === 'object') {
      Object.keys(est).forEach(function (k) {
        est[k] = Math.max(0, Math.floor(num(estoque[k], 0)));
      });
    }

    var comprar = [];
    var cheioTotal = 0;
    RAMOS_DB.forEach(function (r) {
      var nec = necessarios[r.id] || 0;
      if (!nec) return;
      var tem = est[r.id] || 0;
      var falta = Math.max(0, nec - tem);
      if (falta > 0) {
        cheioTotal += falta * r.preco;
        comprar.push({ id: r.id, nome: r.nome, necessario: nec, emEstoque: tem, falta: falta, precoUnit: r.preco, subtotalCheio: falta * r.preco });
      }
    });

    var usarArtesao = artesao !== false;
    var bruto = usarArtesao ? cheioTotal * (1 - ARTESAO_DESCONTO / 100) : cheioTotal;
    var final = minimoPc(bruto);
    return {
      pratosContados: pratosContados,
      necessarios: necessarios,
      comprar: comprar,
      cheioTotal: cheioTotal,
      final: final,
      artesao: usarArtesao
    };
  }
