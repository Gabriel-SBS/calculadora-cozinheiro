  // Regras das Especialidades: Barril Arcano, Condensado Arcano, Mini Chef e Arquétipos (p. 35–39)
  var BARRIL_COMPARTIMENTOS = 8;
  var BARRIL_LITROS_COMP = 5;
  var BARRIL_LITROS_TOTAL = 40;
  var BARRIL_LIMITE_PO_DIA = 50;
  var BARRIL_LIMITE_LITROS_DIA_BARATO = 3;
  var BARRIL_CUSTO_CRIACAO_PO = 50;
  var BARRIL_HORAS_CRIACAO = 1;

  function calcBarril(compartimentos, rcOpt) {
    var rc = rcOpt || (typeof regrasCasa !== 'undefined' ? regrasCasa : null);
    var limPoDia = rc ? rc.barrilLimitePoDia : BARRIL_LIMITE_PO_DIA;
    var limLitBarato = rc ? rc.barrilLimiteLitrosBarato : BARRIL_LIMITE_LITROS_DIA_BARATO;
    var volPadrao = rc ? rc.barrilVolumeFrascoL : 0;
    var lista = Array.isArray(compartimentos) ? compartimentos.slice(0, BARRIL_COMPARTIMENTOS) : [];
    var totalPoDia = 0;
    var litrosTotais = 0;
    var detalhes = [];

    for (var i = 0; i < BARRIL_COMPARTIMENTOS; i++) {
      var c = lista[i] || compartimentoVazio();
      var bebidaMagica = !!c.bebidaMagica;
      var diasBebida = Math.max(0, Math.floor(num(c.diasBebida, 0)));
      var precoPo = Math.max(0, num(c.preco, 0));
      var poDiaPo = bebidaMagica ? 0 : Math.max(0, num(c.poDia, 0));
      var poAcumulado = Math.max(0, num(c.poAcumulado, 0));
      var litros = Math.max(0, Math.min(BARRIL_LITROS_COMP, num(c.litros, 0)));
      var volUn = num(c.volumeUnidade, 0);
      if (volUn <= 0 && volPadrao > 0) volUn = volPadrao;
      var cheio = bebidaMagica ? (diasBebida >= 1 || litros >= BARRIL_LITROS_COMP) : (litros >= BARRIL_LITROS_COMP);

      totalPoDia += poDiaPo;
      litrosTotais += litros;

      var diasUnidade = (!bebidaMagica && precoPo > 0 && poDiaPo > 0) ? Math.ceil(precoPo / poDiaPo) : null;
      var poFaltamUnidade = (!bebidaMagica && precoPo > 0) ? Math.max(0, Math.round((precoPo - poAcumulado) * 100) / 100) : null;
      var diasFaltamUnidade = (!bebidaMagica && precoPo > 0 && poDiaPo > 0) ? (poFaltamUnidade <= 0 ? 0 : Math.ceil(poFaltamUnidade / poDiaPo)) : null;
      var unidadesProntas = (!bebidaMagica && precoPo > 0 && poAcumulado >= precoPo) ? Math.floor(poAcumulado / precoPo) : 0;

      var litrosPorDia = null;
      if (!bebidaMagica) {
        if (volUn > 0 && precoPo > 0 && poDiaPo > 0) {
          litrosPorDia = (poDiaPo / precoPo) * volUn;
          if (c.barato && litrosPorDia > limLitBarato) {
            litrosPorDia = limLitBarato;
          }
        } else if (c.barato && poDiaPo > 0) {
          litrosPorDia = limLitBarato;
        }
      }

      var litrosFaltam = Math.max(0, BARRIL_LITROS_COMP - litros);
      var diasParaEncher = (!cheio && litrosPorDia && litrosPorDia > 0) ? Math.ceil(litrosFaltam / litrosPorDia) : null;

      detalhes.push({
        indice: i,
        nome: c.nome || '',
        bebidaMagica: bebidaMagica,
        diasBebida: diasBebida,
        bebidaPronta: bebidaMagica && diasBebida >= 1,
        precoPo: precoPo,
        precoMinimoPc: minimoPc(precoPo),
        poDiaPo: poDiaPo,
        poAcumulado: Math.round(poAcumulado * 100) / 100,
        poFaltamUnidade: poFaltamUnidade,
        diasFaltamUnidade: diasFaltamUnidade,
        unidadesProntas: unidadesProntas,
        litros: litros,
        litrosFaltam: litrosFaltam,
        cheio: cheio,
        barato: !!c.barato,
        volumeDefinido: volUn > 0,
        diasUnidade: diasUnidade,
        litrosPorDia: litrosPorDia,
        diasParaEncher: diasParaEncher
      });
    }

    totalPoDia = Math.round(totalPoDia * 1e8) / 1e8;
    var restantePoDia = Math.max(0, Math.round((limPoDia - totalPoDia) * 1e8) / 1e8);
    var excedeu = totalPoDia > limPoDia + 1e-9;

    return {
      compartimentos: detalhes,
      totalPoDia: totalPoDia,
      limitePoDia: limPoDia,
      restantePoDia: restantePoDia,
      excedeuLimite: excedeu,
      litrosTotais: Math.round(litrosTotais * 100) / 100,
      capacidadeTotal: BARRIL_LITROS_TOTAL,
      pesoKg: litrosTotais > 0 ? Math.round(litrosTotais * 100) / 100 : 0
    };
  }

  function avancarDiasBarril(compartimentos, dias) {
    var nDias = Math.max(1, Math.floor(num(dias, 1)));
    var res = calcBarril(compartimentos);
    var orig = Array.isArray(compartimentos) ? compartimentos : [];
    var novos = [];
    var litrosProduzidos = 0;
    var poProduzido = 0;
    var cheiosNovos = [];

    for (var i = 0; i < BARRIL_COMPARTIMENTOS; i++) {
      var c = Object.assign(compartimentoVazio(), orig[i] || {});
      var d = res.compartimentos[i];
      if (d.bebidaMagica) {
        if (!d.bebidaPronta) {
          c.diasBebida = Math.min(1, d.diasBebida + nDias);
          if (c.diasBebida >= 1) cheiosNovos.push((c.nome || ('Comp. ' + (i + 1))) + ' (Bebida Mágica pronta)');
        }
      } else if (!d.cheio && d.poDiaPo > 0) {
        var ganhoPo = d.poDiaPo * nDias;
        poProduzido += ganhoPo;
        c.poAcumulado = Math.round((d.poAcumulado + ganhoPo) * 100) / 100;
        if (d.litrosPorDia != null && d.litrosPorDia > 0) {
          var ganho = Math.min(d.litrosFaltam, d.litrosPorDia * nDias);
          c.litros = Math.round((d.litros + ganho) * 100) / 100;
          litrosProduzidos += ganho;
          if (c.litros >= BARRIL_LITROS_COMP) {
            c.litros = BARRIL_LITROS_COMP;
            cheiosNovos.push(c.nome || ('Compartimento ' + (i + 1)));
          }
        }
      }
      novos.push(c);
    }

    return {
      compartimentos: novos,
      dias: nDias,
      litrosProduzidos: Math.round(litrosProduzidos * 100) / 100,
      poProduzido: Math.round(poProduzido * 100) / 100,
      cheiosNovos: cheiosNovos
    };
  }

  function calcCondensado(raridadeId) {
    for (var i = 0; i < CONDENSADO_TABELA.length; i++) {
      if (CONDENSADO_TABELA[i].id === raridadeId) return CONDENSADO_TABELA[i];
    }
    return CONDENSADO_TABELA[0];
  }

  function avancarDiasCondensado(raridadeId, diasAtual, diasAvancar) {
    var cond = calcCondensado(raridadeId);
    var antes = Math.max(0, Math.floor(num(diasAtual, 0)));
    var add = Math.max(0, Math.floor(num(diasAvancar, 0)));
    var depois = Math.min(cond.dias, antes + add);
    return {
      raridade: cond,
      diasAntes: antes,
      diasDepois: depois,
      alvo: cond.dias,
      restante: Math.max(0, cond.dias - depois),
      pronto: depois >= cond.dias
    };
  }

  // Ficha dinâmica do Mini Chef (Exótico nv. 3, p. 35–36)
  function calcMiniChef(nivel) {
    var prog = progressoNivel(nivel, false);
    return {
      ca: 10 + prog.bp,
      pv: 5 * prog.nivel,
      bp: prog.bp,
      deslocamento: '9 m',
      atributos: {
        FOR: '4 (−3)',
        DES: '15 (+2)',
        CON: '11 (+0)',
        INT: '10 (+0)',
        SAB: '10 (+0)',
        CAR: '7 (−2)'
      },
      imunidadesDano: 'Veneno',
      imunidadesCondicao: 'Enfeitiçado, envenenado',
      sentidos: 'Visão no escuro 18 m, Percepção passiva 10',
      mordida: '+4 para atingir, alcance 1,5 m, 1 de dano perfurante',
      vinculo: 'Comunicação telepática e compartilhamento de sentidos no mesmo plano',
      custoPo: 25,
      horas: 4,
      liberaEspacoRefeicao: true,
      notaTamanho: 'O texto da habilidade chama o Mini Chef de Pequeno, mas a ficha indica Miúdo (p. 35–36).'
    };
  }

  function calcArquetipoResumo(arquetipoId, nivel, s) {
    var arq = arquetipoById(arquetipoId);
    if (!arq) return null;
    var prog = progressoNivel(nivel, false);
    var nv = prog.nivel;
    var hab = s ? habilidadesArquetipoAtivas(s) : null;
    function tem(marco) {
      return hab ? hab.tem(arquetipoId, marco) : nv >= marco;
    }
    var ativas = arq.niveis.filter(function (h) { return tem(h.nivel); });
    var numeros = {};

    if (arquetipoId === 'acougueiro') {
      numeros.critico = tem(10) ? '18–20' : (tem(3) ? '19–20' : '20');
      numeros.esquentarMetalUsos = tem(10) ? 3 : 0;
      numeros.resistenciaFogo = tem(10);
    } else if (arquetipoId === 'hells_kitchen') {
      numeros.demonologiaRecarga = tem(6) ? '1 vez por dia' : (tem(3) ? '1 vez a cada 7 dias' : null);
      numeros.danoFogoChurrasco = tem(6) ? '+' + prog.bp : null;
      numeros.defumador = tem(10) ? '1×/DL · 6 m · 8h' : null;
      numeros.mefistofeles = tem(14) ? '10d10 psíquico · 1×/descanso curto' : null;
    } else if (arquetipoId === 'exotico') {
      numeros.miniChef = tem(3) ? calcMiniChef(nv) : null;
      numeros.menuCaos = tem(10);
      numeros.gororoba = tem(14);
    } else if (arquetipoId === 'mixologista') {
      numeros.barril = tem(3);
      numeros.condensado = tem(6);
      numeros.bebidasMagicas = tem(10);
      numeros.sommelier = tem(14);
    }

    return {
      arquetipo: arq,
      nivel: nv,
      bp: prog.bp,
      ativas: ativas,
      trocados: hab ? hab.trocados : {},
      origens: hab ? hab.origens : {},
      numeros: numeros
    };
  }

  // Aplica Descanso Curto ou Descanso Longo nos recursos do Cozinheiro (p. 31, 35–39)
  function aplicarDescanso(s, tipo) {
    var clone = JSON.parse(JSON.stringify(s || estadoPadrao()));
    if (!clone.usosArquetipo || typeof clone.usosArquetipo !== 'object') {
      clone.usosArquetipo = { esquentarMetal: 0, demonologia: false, defumador: false, mefistofeles: false };
    }
    var hab = habilidadesArquetipoAtivas(clone);
    var resumo = [];

    if (tipo === 'curto') {
      if (clone.usosArquetipo.mefistofeles) {
        clone.usosArquetipo.mefistofeles = false;
        resumo.push('Cozinha de Mefistófeles recuperada');
      }
      if (hab.tem('exotico', 3)) {
        resumo.push('Usos das mutações do Mini Chef recuperados');
      }
      return { estado: clone, resumo: resumo };
    }

    // Descanso Longo (passa 1 dia)
    if (clone.usosArquetipo.esquentarMetal > 0) {
      clone.usosArquetipo.esquentarMetal = 0;
      resumo.push('Esquentar Metal (3/3)');
    }
    if (clone.usosArquetipo.defumador) {
      clone.usosArquetipo.defumador = false;
      resumo.push('Defumador recuperado');
    }
    if (clone.usosArquetipo.mefistofeles) {
      clone.usosArquetipo.mefistofeles = false;
      resumo.push('Cozinha de Mefistófeles recuperada');
    }
    if (hab.tem('hells_kitchen', 6) && clone.usosArquetipo.demonologia) {
      clone.usosArquetipo.demonologia = false;
      resumo.push('Demonologia (1×/dia) recuperada');
    }
    if (hab.tem('mixologista', 3)) {
      var resB = avancarDiasBarril(clone.barril, 1);
      clone.barril = resB.compartimentos;
      if (resB.litrosProduzidos > 0 || resB.poProduzido > 0 || resB.cheiosNovos.length) {
        resumo.push('Barril avançou +1 dia');
      }
    }
    if (hab.tem('mixologista', 6)) {
      var antesC = clone.condensadoDias || 0;
      var resC = avancarDiasCondensado(clone.condensadoRaridade || 'comum', antesC, 1);
      clone.condensadoDias = resC.diasDepois;
      if (resC.pronto && antesC < resC.alvo) resumo.push('Condensado Arcano pronto!');
      else if (resC.diasDepois > antesC) resumo.push('Condensado +1 dia (' + resC.diasDepois + '/' + resC.alvo + ')');
    }
    return { estado: clone, resumo: resumo };
  }

  // v3.3: Sugestor de combinações do Exótico usando a Despensa
  function sugerirCombinacaoDespensa(despensaLista, st) {
    var s = st || estadoPadrao();
    var disp = (Array.isArray(despensaLista) ? despensaLista : []).filter(function (d) {
      return d && d.tipo && (d.porcoes == null || num(d.porcoes, 0) > 0);
    });
    var porTipo = {};
    var tipos = [];
    var criaturas = [];
    disp.forEach(function (d) {
      if (!porTipo[d.tipo]) {
        porTipo[d.tipo] = d;
        tipos.push(d.tipo);
        criaturas.push(d);
      }
    });
    var teste = Object.assign({}, s, { criaturaTipos: tipos.length ? tipos : ['Besta'] });
    var bonus = typeof bonusExoticoTipos === 'function' ? bonusExoticoTipos(teste) : 0;
    return {
      tipos: tipos,
      criaturas: criaturas,
      bonusMutacoes: bonus,
      metaTexto: tipos.length
        ? (tipos.length + ' tipo(s) distinto(s) na Despensa → +' + bonus + ' mutação(ões) extra(s)')
        : 'Nenhuma carne disponível na Despensa.'
    };
  }

  // v3.3: Alertas de compartimentos cheios ou prestes a encher (5 L) no Barril Arcano
  function alertasBarrilCheio(barrilRes, dias) {
    var dMax = Math.max(1, Math.floor(num(dias, 1)));
    var comps = (barrilRes && Array.isArray(barrilRes.compartimentos)) ? barrilRes.compartimentos : [];
    var alertas = [];
    comps.forEach(function (c) {
      if (!c.nome && !c.poDiaPo && !c.litros && !c.bebidaMagica) return;
      if (c.cheio) {
        alertas.push({ indice: c.indice, nome: c.nome || ('Comp. ' + (c.indice + 1)), jaCheio: true, diasParaEncher: 0 });
      } else if (c.diasParaEncher != null && c.diasParaEncher <= dMax) {
        alertas.push({ indice: c.indice, nome: c.nome || ('Comp. ' + (c.indice + 1)), jaCheio: false, diasParaEncher: c.diasParaEncher });
      }
    });
    return alertas;
  }

  // v3.3: Resumos táticos vivos para Açougueiro e Hell's Kitchen
  function resumoTaticoArquetipo(arqId, st) {
    var s = st || estadoPadrao();
    var nv = clampNivel(s.nivel);
    var cd = calcCozinha(s).cd;
    var prog = progressoNivel(nv, s.iniciado);
    if (arqId === 'acougueiro') {
      var itensA = [
        { titulo: 'Crítico Ampliado (nv. 3)', texto: 'Margem de crítico 19–20 com armas de corte/perfuração e leitura de carne (p. 35).' }
      ];
      if (nv >= 10) itensA.push({ titulo: 'Esquentar Metal (nv. 10)', texto: '3×/descanso longo · CD ' + cd + ' (CON) · 2d8 fogo + desvantagem em ataques/testes.' });
      if (nv >= 14) itensA.push({ titulo: 'Arranca Pedaço (nv. 14)', texto: 'No crítico ou golpe certeiro, retira carne fresca na hora para cozinhar (BP +' + prog.bp + ').' });
      return itensA;
    }
    if (arqId === 'hells_kitchen') {
      var itensH = [
        { titulo: 'Tempero Infernal (nv. 3)', texto: 'Resistência a dano de fogo e controle térmico na cozinha (p. 38).' }
      ];
      if (nv >= 6) itensH.push({ titulo: 'Demonologia (nv. 6)', texto: '1×/dia · CD ' + cd + ' · vantagem contra efeitos de Corruptores.' });
      if (nv >= 10) itensH.push({ titulo: 'Defumador (nv. 10)', texto: '1×/descanso longo · área de fumaça de 6 m por 8h ao preparar refeição com Corruptor.' });
      if (nv >= 14) itensH.push({ titulo: 'Cozinha de Mefistófeles (nv. 14)', texto: '1×/descanso curto · CD ' + cd + ' · explosão culinária em área.' });
      return itensH;
    }
    return [];
  }
