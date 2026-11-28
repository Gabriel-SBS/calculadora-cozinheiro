  // Regras das Especialidades: Barril Arcano, Condensado Arcano, Mini Chef e Arquétipos (p. 35–39)
  var BARRIL_COMPARTIMENTOS = 8;
  var BARRIL_LITROS_COMP = 5;
  var BARRIL_LITROS_TOTAL = 40;
  var BARRIL_LIMITE_PO_DIA = 50;
  var BARRIL_LIMITE_LITROS_DIA_BARATO = 3;
  var BARRIL_CUSTO_CRIACAO_PO = 50;
  var BARRIL_HORAS_CRIACAO = 1;

  function calcBarril(compartimentos) {
    var lista = Array.isArray(compartimentos) ? compartimentos.slice(0, BARRIL_COMPARTIMENTOS) : [];
    var totalPoDia = 0;
    var litrosTotais = 0;
    var detalhes = [];

    for (var i = 0; i < BARRIL_COMPARTIMENTOS; i++) {
      var c = lista[i] || compartimentoVazio();
      var precoPo = Math.max(0, num(c.preco, 0));
      var poDiaPo = Math.max(0, num(c.poDia, 0));
      var litros = Math.max(0, Math.min(BARRIL_LITROS_COMP, num(c.litros, 0)));
      var volUn = num(c.volumeUnidade, 0);
      var cheio = litros >= BARRIL_LITROS_COMP;

      totalPoDia += poDiaPo;
      litrosTotais += litros;

      var diasUnidade = (precoPo > 0 && poDiaPo > 0) ? Math.ceil(precoPo / poDiaPo) : null;
      var litrosPorDia = null;
      if (volUn > 0 && precoPo > 0 && poDiaPo > 0) {
        litrosPorDia = (poDiaPo / precoPo) * volUn;
        if (c.barato && litrosPorDia > BARRIL_LIMITE_LITROS_DIA_BARATO) {
          litrosPorDia = BARRIL_LIMITE_LITROS_DIA_BARATO;
        }
      } else if (c.barato && poDiaPo > 0) {
        litrosPorDia = BARRIL_LIMITE_LITROS_DIA_BARATO;
      }

      var litrosFaltam = Math.max(0, BARRIL_LITROS_COMP - litros);
      var diasParaEncher = (!cheio && litrosPorDia && litrosPorDia > 0) ? Math.ceil(litrosFaltam / litrosPorDia) : null;

      detalhes.push({
        indice: i,
        nome: c.nome || '',
        precoPo: precoPo,
        precoMinimoPc: minimoPc(precoPo),
        poDiaPo: poDiaPo,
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
    var restantePoDia = Math.max(0, Math.round((BARRIL_LIMITE_PO_DIA - totalPoDia) * 1e8) / 1e8);
    var excedeu = totalPoDia > BARRIL_LIMITE_PO_DIA + 1e-9;

    return {
      compartimentos: detalhes,
      totalPoDia: totalPoDia,
      restantePoDia: restantePoDia,
      excedeuLimite: excedeu,
      litrosTotais: Math.round(litrosTotais * 100) / 100,
      capacidadeTotal: BARRIL_LITROS_TOTAL,
      pesoKg: litrosTotais > 0 ? Math.round(litrosTotais * 100) / 100 : 0
    };
  }

  function calcCondensado(raridadeId) {
    for (var i = 0; i < CONDENSADO_TABELA.length; i++) {
      if (CONDENSADO_TABELA[i].id === raridadeId) return CONDENSADO_TABELA[i];
    }
    return CONDENSADO_TABELA[0];
  }

  // Ficha dinâmica do Mini Chef (Exótico nv. 3, p. 35–36)
  function calcMiniChef(nivel) {
    var prog = progressoNivel(nivel, false);
    return {
      ca: 10 + prog.bp,
      pv: 5 * prog.nivel,
      bp: prog.bp,
      custoPo: 25,
      horas: 4,
      liberaEspacoRefeicao: true,
      notaTamanho: 'O texto da habilidade chama o Mini Chef de Pequeno, mas a ficha indica Miúdo (p. 35).'
    };
  }

  function calcArquetipoResumo(arquetipoId, nivel) {
    var arq = arquetipoById(arquetipoId);
    if (!arq) return null;
    var prog = progressoNivel(nivel, false);
    var nv = prog.nivel;
    var ativas = arq.niveis.filter(function (h) { return nv >= h.nivel; });
    var numeros = {};

    if (arquetipoId === 'acougueiro') {
      numeros.critico = nv >= 10 ? '18–20' : (nv >= 3 ? '19–20' : '20');
      numeros.esquentarMetalUsos = nv >= 10 ? 3 : 0;
      numeros.resistenciaFogo = nv >= 10;
    } else if (arquetipoId === 'hells_kitchen') {
      numeros.demonologiaRecarga = nv >= 6 ? '1 vez por dia' : (nv >= 3 ? '1 vez a cada 7 dias' : null);
      numeros.danoFogoChurrasco = nv >= 6 ? '+' + prog.bp : null;
      numeros.defumador = nv >= 10 ? '1×/DL · 6 m · 8h' : null;
      numeros.mefistofeles = nv >= 14 ? '10d10 psíquico · 1×/descanso curto' : null;
    } else if (arquetipoId === 'exotico') {
      numeros.miniChef = nv >= 3 ? calcMiniChef(nv) : null;
      numeros.menuCaos = nv >= 10;
      numeros.gororoba = nv >= 14;
    } else if (arquetipoId === 'mixologista') {
      numeros.barril = nv >= 3;
      numeros.condensado = nv >= 6;
      numeros.bebidasMagicas = nv >= 10;
      numeros.sommelier = nv >= 14;
    }

    return {
      arquetipo: arq,
      nivel: nv,
      bp: prog.bp,
      ativas: ativas,
      numeros: numeros
    };
  }
