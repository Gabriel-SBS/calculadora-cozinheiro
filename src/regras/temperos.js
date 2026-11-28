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

    var cheioUnit = ramos.reduce(function (acc, rm) {
      var r = RAMOS_MAP[rm.id];
      return acc + (r ? r.preco : 5) * rm.qtd;
    }, 0);
    var cheioTotal = cheioUnit * qtd;
    var disc = (artesao && origem === 'comprar-ramos') ? (1 - ARTESAO_DESCONTO / 100) : 1;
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
