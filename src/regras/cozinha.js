  var GRAU_ORDEM = { fraco: 1, medio: 2, forte: 3, incalculavel: 4 };

  function clampNivel(n) {
    var v = Math.floor(num(n, 1));
    return Math.max(1, Math.min(20, v));
  }

  // Progressão da classe (p. 29) e modo Iniciado em Cozinha Mágica (p. 215)
  function progressoNivel(nivel, iniciado) {
    var nv = clampNivel(nivel);
    var linha = COZINHEIRO_NIVEIS[nv - 1];
    if (iniciado) {
      return {
        nivel: nv,
        bp: linha.bp,
        petiscos: '1d4',
        dadosPetiscos: 1,
        grauMax: 'fraco',
        maxMutacoesBase: 1,
        maxTemperos: nv >= 2 ? 1 : 0,
        especialDoChef: false,
        buffetDebuffet: false,
        spiceBae: false,
        masterChef: false,
        garcom: false,
        fastFood: false,
        ironChef: false,
        adamantine: false
      };
    }
    return {
      nivel: nv,
      bp: linha.bp,
      petiscos: linha.petiscos,
      dadosPetiscos: linha.dadosPetiscos,
      grauMax: nv >= 13 ? 'forte' : (nv >= 5 ? 'medio' : 'fraco'),
      maxMutacoesBase: nv >= 18 ? 3 : (nv >= 11 ? 2 : 1),
      maxTemperos: nv >= 9 ? 2 : (nv >= 2 ? 1 : 0),
      especialDoChef: nv >= 2,
      buffetDebuffet: nv >= 7,
      spiceBae: nv >= 9,
      masterChef: nv >= 11,
      garcom: nv >= 15,
      fastFood: nv >= 17,
      ironChef: nv >= 18,
      adamantine: nv >= 20
    };
  }

  // CD de Degustação = 8 + BP + mod. CON (+1 com Néctar do Desejo, p. 30 e 32)
  function cdDegustacao(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var con = Math.floor(num(s.modCon, 0));
    var temps = Array.isArray(s.temperos) ? s.temperos : [];
    var bonusNectar = prog.maxTemperos > 0 && temps.indexOf('nectar_desejo') !== -1 ? 1 : 0;
    return 8 + prog.bp + con + bonusNectar;
  }

  // Bônus de mutações Fracas/Médias do Exótico (Mestre das Combinações nv. 6 e Gororoba nv. 14, p. 36)
  // As faixas não somam entre si: vale a maior.
  function bonusExoticoTipos(s) {
    if (s.iniciado || s.arquetipo !== 'exotico') return 0;
    var nv = clampNivel(s.nivel);
    if (nv < 6) return 0;
    var tipos = Array.isArray(s.criaturaTipos) ? s.criaturaTipos : [];
    var unicos = {};
    var qtd = 0;
    tipos.forEach(function (t) {
      var k = normalizeSearch(t);
      if (k && !unicos[k]) { unicos[k] = 1; qtd++; }
    });
    if (nv >= 14 && qtd >= 6) return 3;
    if (nv >= 14 && qtd >= 4) return 2;
    if (qtd >= 2) return 1;
    return 0;
  }

  // Limites de mutações no prato (seção 1.3 do plano; p. 30, 34 e 36)
  function limitesMutacoes(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var temps = prog.maxTemperos > 0 && Array.isArray(s.temperos) ? s.temperos : [];
    var temMutagenica = temps.indexOf('essencia_mutagenica') !== -1;
    var temFermento = temps.indexOf('fermento_arcanogastrico') !== -1;
    var bonusExotico = bonusExoticoTipos(s);

    var grauMax = prog.grauMax;
    var maxFortes = grauMax === 'forte' ? 1 : 0;
    if (temFermento) {
      if (prog.grauMax === 'fraco') {
        grauMax = 'medio';
      } else if (prog.grauMax === 'medio') {
        grauMax = 'forte';
        maxFortes = 1;
      } else {
        maxFortes = 2;
      }
    }

    var totalMax = prog.maxMutacoesBase + (temMutagenica ? 1 : 0) + bonusExotico;
    return {
      totalMax: totalMax,
      grauMax: grauMax,
      maxFortes: maxFortes,
      bonusMutagenica: temMutagenica ? 1 : 0,
      bonusExotico: bonusExotico,
      temFermento: temFermento,
      permiteCreme: prog.adamantine
    };
  }

  // Avalia se as mutações selecionadas respeitam os limites do prato
  function avaliarMutacoes(s) {
    var lim = limitesMutacoes(s);
    var lista = Array.isArray(s.mutacoes) ? s.mutacoes : [];
    var usadas = 0;
    var fortes = 0;
    var creme = 0;
    var erros = [];

    lista.forEach(function (item) {
      var grau = item.grau;
      if (!grau && item.id) {
        var m = mutacaoById(item.id);
        grau = m ? (m.grau === 'variavel' ? 'fraco' : m.grau) : 'fraco';
      }
      if (grau === 'incalculavel') {
        creme++;
        if (!lim.permiteCreme) erros.push('Crème de la Crème exige Adamantine Chef (nível 20).');
        if (creme > 1) erros.push('Só é possível usar 1 Crème de la Crème por prato.');
        return;
      }
      usadas++;
      if (grau === 'forte') fortes++;
      if ((GRAU_ORDEM[grau] || 1) > (GRAU_ORDEM[lim.grauMax] || 1)) {
        erros.push('Mutação de grau ' + grau + ' acima do limite atual (' + lim.grauMax + ').');
      }
    });

    if (usadas > lim.totalMax) {
      erros.push('Limite de ' + lim.totalMax + (lim.totalMax === 1 ? ' mutação' : ' mutações') + ' excedido (' + usadas + '/' + lim.totalMax + ').');
    }
    if (fortes > lim.maxFortes) {
      erros.push('Máximo de ' + lim.maxFortes + (lim.maxFortes === 1 ? ' mutação Forte' : ' mutações Fortes') + ' neste prato.');
    }

    return {
      usadas: usadas,
      disponiveis: lim.totalMax,
      fortes: fortes,
      maxFortes: lim.maxFortes,
      creme: creme,
      valido: erros.length === 0,
      erros: erros
    };
  }

  // Escalas de dano e cura por nível (seção 1.6; p. 32–33 e 40)
  function escalasNivel(nivel, iniciado) {
    var prog = progressoNivel(nivel, iniciado);
    var nv = prog.nivel;
    var armas = nv >= 17 ? '2d8' : (nv >= 11 ? '2d6' : (nv >= 5 ? '1d10' : '1d8'));
    var area = nv >= 17 ? '5d6' : (nv >= 11 ? '4d6' : (nv >= 5 ? '3d6' : '2d6'));
    return {
      armasNaturais: armas,
      areaOfensivo: area,
      temperoDanoRefeicao: '1d12/turno por ' + prog.bp + ' rodadas',
      temperoDanoPetisco: '1d8 + ' + prog.bp,
      curaProtetora: prog.bp
    };
  }

  // Regras do formato escolhido (seções 1.4 e 1.5)
  function infoFormato(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var temps = prog.maxTemperos > 0 && Array.isArray(s.temperos) ? s.temperos : [];
    var temPersistente = temps.indexOf('condimento_persistente') !== -1;
    var temFartura = temps.indexOf('tempero_fartura') !== -1;
    var temAero = temps.indexOf('condimento_aerodinamico') !== -1;
    var podeBebida = !s.iniciado && s.arquetipo === 'mixologista' && prog.nivel >= 10;
    var formato = s.formato === 'bebida' && !podeBebida ? 'refeicao' : (s.formato || 'refeicao');

    if (formato === 'petisco') {
      var dados = prog.dadosPetiscos + (temFartura ? 1 : 0);
      return {
        formato: 'petisco',
        nome: 'Petiscos Mágicos',
        consumo: 'Ação bônus',
        quantidade: dados + 'd4 petiscos',
        contaLimiteAtivas: false,
        alcance: temAero ? '18 m (vantagem vs hostil)' : '9 m',
        arremessoPorAcao: prog.garcom ? 2 : 1,
        arremessoAcaoBonus: prog.especialDoChef,
        validade: '24 horas',
        duracao: temPersistente ? '3 rodadas (Condimento Persistente)' : '2 rodadas (até o fim da próxima)',
        criticoAutoFalha: true
      };
    }

    if (formato === 'bebida') {
      return {
        formato: 'bebida',
        nome: 'Bebida Mágica',
        consumo: 'Ação bônus',
        quantidade: '1 bebida (barril: 1 dia/compartimento)',
        contaLimiteAtivas: true,
        alcance: null,
        validade: 'Enquanto mágica',
        duracao: temPersistente ? 'Dobrada (+1 uso em efeitos com usos)' : 'Benéfica 1h · Maléfica até 10 min · Forte até fim da próxima rodada',
        sommelier: prog.nivel >= 14
      };
    }

    return {
      formato: 'refeicao',
      nome: 'Refeição Mágica',
      consumo: prog.fastFood ? '1 ação (Fast Food)' : '1 minuto',
      quantidade: '1 refeição',
      contaLimiteAtivas: true,
      alcance: null,
      validade: 'Enquanto mágica',
      duracao: temPersistente ? 'Dobrada (+1 uso em efeitos com usos)' : 'Benéfica 1h · Maléfica até 10 min · Forte até fim da próxima rodada',
      podeVirarPetisco: true
    };
  }

  // Cálculo completo da Aba 1 (Cozinha)
  function calcCozinha(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var cd = cdDegustacao(s);
    var limites = limitesMutacoes(s);
    var avaliacao = avaliarMutacoes(s);
    var escalas = escalasNivel(s.nivel, s.iniciado);
    var formatoInfo = infoFormato(s);
    var tam = tamanhoById(s.criaturaTamanho || 'medio');
    var temps = prog.maxTemperos > 0 && Array.isArray(s.temperos) ? s.temperos.slice(0, prog.maxTemperos) : [];
    var custoTemperos = calcTemperosLista(temps, {
      origem: s.origemRamos || 'comprar-ramos',
      artesao: s.artesao !== false,
      nectarRamos: s.nectarRamos
    });

    return {
      prog: prog,
      cd: cd,
      limiteAtivas: prog.bp,
      limites: limites,
      avaliacao: avaliacao,
      escalas: escalas,
      formatoInfo: formatoInfo,
      tamanho: tam,
      custoTemperos: custoTemperos
    };
  }
