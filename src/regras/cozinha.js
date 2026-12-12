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

  var MARCOS_ARQUETIPO = [3, 6, 10, 14];

  // Resolve quais habilidades de arquétipo o personagem realmente possui,
  // combinando arquétipo principal + Arquétipo Extra (p. 211) + Arquétipo Versátil (p. 211) + Arquétipo Duplo (p. 214)
  function habilidadesArquetipoAtivas(s) {
    var mapa = {};
    var trocados = {};
    var origens = {};
    var nv = clampNivel(s && s.nivel);
    if (!s || s.iniciado || nv < 3) {
      return {
        mapa: mapa,
        trocados: trocados,
        origens: origens,
        arquetipos: [],
        tem: function () { return false; },
        temAlguma: function () { return false; }
      };
    }

    var principal = s.arquetipo && arquetipoById(s.arquetipo) ? s.arquetipo : '';
    if (principal) {
      MARCOS_ARQUETIPO.forEach(function (m) {
        if (nv >= m) {
          mapa[principal + ':' + m] = true;
          origens[principal + ':' + m] = 'principal';
        }
      });
    }

    // Arquétipo Versátil (nv. 6+, p. 211): troca 1 habilidade de nv. 6, 10 ou 14 por uma de nível inferior de outro arquétipo
    if (principal && nv >= 6 && s.arquetipoVersatil && typeof s.arquetipoVersatil === 'object') {
      [6, 10, 14].forEach(function (marco) {
        if (nv < marco) return;
        var val = String(s.arquetipoVersatil[String(marco)] || '');
        if (!val) return;
        var parts = val.split(':');
        var outroId = parts[0];
        var outroNv = Number(parts[1]);
        if (!outroId || outroId === principal || !arquetipoById(outroId)) return;
        if (MARCOS_ARQUETIPO.indexOf(outroNv) === -1 || outroNv >= marco) return;
        delete mapa[principal + ':' + marco];
        trocados[principal + ':' + marco] = val;
        mapa[outroId + ':' + outroNv] = true;
        if (!origens[outroId + ':' + outroNv]) origens[outroId + ':' + outroNv] = 'versatil';
      });
    }

    // Arquétipo Extra (nível 4 de personagem, repetível, p. 211): libera a habilidade de nv. 3 de outro(s) arquétipo(s).
    // O app só sabe o nível de Cozinheiro; basta ter arquétipo próprio (nv. 3), o nível de personagem fica com a ficha.
    if (Array.isArray(s.arquetiposExtras)) {
      s.arquetiposExtras.forEach(function (ex) {
        if (ex && ex !== principal && arquetipoById(ex)) {
          mapa[ex + ':3'] = true;
          if (!origens[ex + ':3']) origens[ex + ':3'] = 'extra';
        }
      });
    }

    // Dádiva Épica: Arquétipo Duplo (nv. 19+, p. 214): adquire todas as habilidades de um segundo arquétipo
    if (nv >= 19 && s.arquetipoDuplo && s.arquetipoDuplo !== principal && arquetipoById(s.arquetipoDuplo)) {
      MARCOS_ARQUETIPO.forEach(function (m) {
        mapa[s.arquetipoDuplo + ':' + m] = true;
        if (!origens[s.arquetipoDuplo + ':' + m]) origens[s.arquetipoDuplo + ':' + m] = 'duplo';
      });
    }

    var arquetipos = [];
    function hasAny(id) {
      return MARCOS_ARQUETIPO.some(function (m) { return !!mapa[id + ':' + m]; });
    }
    if (principal && hasAny(principal)) arquetipos.push(principal);
    ARQUETIPOS_DB.forEach(function (a) {
      if (a.id !== principal && hasAny(a.id)) arquetipos.push(a.id);
    });

    return {
      mapa: mapa,
      trocados: trocados,
      origens: origens,
      arquetipos: arquetipos,
      tem: function (arqId, marco) { return !!mapa[arqId + ':' + marco]; },
      temAlguma: function (arqId) { return arquetipos.indexOf(arqId) !== -1; }
    };
  }

  function contarTiposUnicos(criaturaTipos) {
    var tipos = Array.isArray(criaturaTipos) ? criaturaTipos : [];
    var unicos = {};
    var qtd = 0;
    tipos.forEach(function (t) {
      var k = normalizeSearch(t);
      if (k && !unicos[k]) { unicos[k] = 1; qtd++; }
    });
    return qtd;
  }

  // Defumador (Hell's Kitchen nv. 10+, Refeição Mágica de carne de corruptor, p. 38)
  function defumadorElegivel(s) {
    var hab = habilidadesArquetipoAtivas(s);
    if (!hab.tem('hells_kitchen', 10)) return false;
    if ((s.formato || 'refeicao') !== 'refeicao') return false;
    var tipos = Array.isArray(s.criaturaTipos) ? s.criaturaTipos : [];
    return tipos.some(function (t) { return normalizeSearch(t) === 'corruptor'; });
  }

  // Cozinha do Caos (Exótico nv. 10+, Refeição Mágica com 2+ criaturas, p. 36)
  function caosElegivel(s) {
    var hab = habilidadesArquetipoAtivas(s);
    if (!hab.tem('exotico', 10)) return false;
    if ((s.formato || 'refeicao') !== 'refeicao') return false;
    return contarTiposUnicos(s.criaturaTipos) >= 2;
  }

  // Lista efetiva de temperos (pagos + tempero gratuito da Cozinha do Caos)
  function temperosEfetivos(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var pagos = prog.maxTemperos > 0 && Array.isArray(s.temperos) ? s.temperos.slice(0, prog.maxTemperos) : [];
    var lista = pagos.slice();
    if (caosElegivel(s) && s.caosAtivo && s.caosTemperoId && temperoById(s.caosTemperoId)) {
      if (lista.indexOf(s.caosTemperoId) === -1) lista.push(s.caosTemperoId);
    }
    return lista;
  }

  // CD de Degustação = 8 + BP + mod. CON (+1 com Néctar do Desejo em Refeição/Petisco Mágico, p. 30 e 32)
  function cdDegustacao(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var con = Math.floor(num(s.modCon, 0));
    var temps = temperosEfetivos(s);
    var formato = s.formato || 'refeicao';
    var bonusNectar = (formato !== 'comum' && temps.indexOf('nectar_desejo') !== -1) ? 1 : 0;
    return 8 + prog.bp + con + bonusNectar;
  }

  // Iniciado em Magia (nv. 1, p. 30): 3 truques + 1 magia de 1º nível (INT ou SAB)
  function calcIniciadoMagia(s) {
    if (s.iniciado) return null;
    var prog = progressoNivel(s.nivel, false);
    var atrib = s.magiaAtrib === 'sab' ? 'SAB' : 'INT';
    var mod = Math.floor(num(s.magiaMod, 0));
    return {
      atributo: atrib,
      mod: mod,
      cd: 8 + prog.bp + mod,
      ataque: prog.bp + mod
    };
  }

  // Bônus de mutações Fracas/Médias do Exótico (Mestre das Combinações nv. 6 e Gororoba nv. 14, p. 36)
  // As faixas não somam entre si: vale a maior.
  function bonusExoticoTipos(s) {
    var hab = habilidadesArquetipoAtivas(s);
    var temMestre = hab.tem('exotico', 6);
    var temGororoba = hab.tem('exotico', 14);
    if (!temMestre && !temGororoba) return 0;
    var qtd = contarTiposUnicos(s.criaturaTipos);
    if (temGororoba && qtd >= 6) return 3;
    if (temGororoba && qtd >= 4) return 2;
    if ((temMestre || temGororoba) && qtd >= 2) return 1;
    return 0;
  }

  // Limites de mutações no prato (seção 1.3 do plano; p. 30, 34 e 36)
  function limitesMutacoes(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var temps = temperosEfetivos(s);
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
      // Fermento nos níveis 1–4 (p. 32): libera só UMA mutação média; null = sem limite próprio
      maxMedias: temFermento && prog.grauMax === 'fraco' ? 1 : null,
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
    var medias = 0;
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
      if (grau === 'medio') medias++;
      if ((GRAU_ORDEM[grau] || 1) > (GRAU_ORDEM[lim.grauMax] || 1)) {
        erros.push('Mutação de grau ' + grau + ' acima do limite atual (' + lim.grauMax + ').');
      }
    });

    if (usadas > lim.totalMax) {
      erros.push('Limite de ' + lim.totalMax + (lim.totalMax === 1 ? ' mutação' : ' mutações') + ' excedido (' + usadas + '/' + lim.totalMax + ').');
    }
    if (lim.maxMedias !== null && medias > lim.maxMedias) {
      erros.push('Nos níveis 1 a 4 o Fermento Arcanogástrico libera só 1 mutação Média (p. 32).');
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

  // Avisa quando um tempero escolhido não combina com o formato do prato (p. 32–33)
  function avaliarTemperosFormato(s) {
    var formato = s.formato || 'refeicao';
    var hab = habilidadesArquetipoAtivas(s);
    var podeBebida = hab.tem('mixologista', 10);
    if (formato === 'bebida' && !podeBebida) formato = 'refeicao';
    var temps = temperosEfetivos(s);
    var avisos = [];
    temps.forEach(function (id) {
      var t = temperoById(id);
      if (!t) return;
      if (formato === 'comum' && t.escopo !== 'qualquer') {
        avisos.push(t.nome + ' exige Refeição ou Petisco Mágico; em alimento comum/poção valem apenas os 5 temperos gerais (p. 32–33).');
      } else if (t.escopo === 'petisco' && formato !== 'petisco') {
        avisos.push(t.nome + ' só funciona em Petiscos Mágicos (p. 33).');
      } else if (t.escopo === 'refeicao' && formato !== 'refeicao' && formato !== 'petisco') {
        avisos.push(t.nome + ' só ativa ao fracionar uma Refeição Mágica em petiscos (p. 33).');
      }
    });
    return avisos;
  }

  // Regras do formato escolhido (seções 1.4 e 1.5; p. 30–33 e 38)
  function infoFormato(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var hab = habilidadesArquetipoAtivas(s);
    var temps = temperosEfetivos(s);
    var temPersistente = temps.indexOf('condimento_persistente') !== -1;
    var temFartura = temps.indexOf('tempero_fartura') !== -1;
    var temAero = temps.indexOf('condimento_aerodinamico') !== -1;
    var podeBebida = hab.tem('mixologista', 10);
    var formato = s.formato === 'bebida' && !podeBebida ? 'refeicao' : (s.formato || 'refeicao');

    if (formato === 'comum') {
      return {
        formato: 'comum',
        nome: 'Alimento Comum / Poção',
        consumo: 'Conforme o item (trata como refeição para o tempero)',
        quantidade: '1 alimento, bebida ou poção',
        contaLimiteAtivas: false,
        alcance: null,
        validade: 'Conforme o item',
        duracao: 'Apenas efeito dos temperos gerais (p. 32–33)',
        semMutacoes: true
      };
    }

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
        sommelier: hab.tem('mixologista', 14)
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
    var elegivelCaos = caosElegivel(s);
    var caosTempero = (elegivelCaos && s.caosAtivo && s.caosTemperoId) ? temperoById(s.caosTemperoId) : null;
    var elegivelDefumador = defumadorElegivel(s);
    var defumadorAtivo = !!(elegivelDefumador && s.defumadorAtivo);
    var temperosAvisos = avaliarTemperosFormato(s);
    var iniciadoMagia = calcIniciadoMagia(s);
    var buffetInfo = prog.buffetDebuffet ? {
      caminho: s.caminho7 === 'debuffet' ? 'debuffet' : 'buffet',
      infusao: (s.buffetInfusao || '').trim(),
      ativoNoFormato: formatoInfo.formato === 'petisco'
    } : null;

    return {
      prog: prog,
      cd: cd,
      limiteAtivas: prog.bp,
      limites: limites,
      avaliacao: avaliacao,
      escalas: escalas,
      formatoInfo: formatoInfo,
      tamanho: tam,
      custoTemperos: custoTemperos,
      caosElegivel: elegivelCaos,
      caosTempero: caosTempero,
      defumadorElegivel: elegivelDefumador,
      defumadorAtivo: defumadorAtivo,
      temperosAvisos: temperosAvisos,
      iniciadoMagia: iniciadoMagia,
      buffetInfo: buffetInfo
    };
  }

  // Resumo de Economia de Ação em combate pelo nível e arquétipo (p. 29–39)
  function calcEconomiaAcao(s) {
    var prog = progressoNivel(s.nivel, s.iniciado);
    var hab = habilidadesArquetipoAtivas(s);
    var nv = prog.nivel;
    var acao = [
      'Transformar comida em Refeição Mágica ou criar Petiscos Mágicos (1,5 m)'
    ];
    if (!s.iniciado && nv >= 5) {
      acao.push('Ataque Extra: 2 ataques por ação de Ataque (arremesso de petisco: ' + (prog.garcom ? '2 por ataque · Garçom' : '1 por ataque') + ')');
    } else {
      acao.push('Arremessar ' + (prog.garcom ? '2 petiscos' : '1 petisco') + ' (9 m · 18 m com Aerodinâmico; crítico = falha automática no TR)');
    }
    if (prog.maxTemperos > 0) acao.push('Preparar 1 Tempero Metamágico (Kit de Herbalismo)');
    if (prog.fastFood) acao.push('Fast Food: consumir Refeição Mágica em 1 ação (em vez de 1 min)');

    var bonus = [
      'Consumir 1 Petisco Mágico'
    ];
    if (prog.especialDoChef) {
      bonus.push('Especial do Chef: comer ou arremessar ' + (prog.garcom ? '2 petiscos (Garçom)' : '1 petisco'));
    }
    if (prog.maxTemperos > 0) bonus.push('Aplicar 1 Tempero Metamágico em um prato ou petisco');
    if (hab.tem('mixologista', 3)) {
      bonus.push('Barril Arcano: abrir tampa, manifestar torneira ou esvaziar compartimento');
    }
    if (hab.tem('mixologista', 10)) {
      bonus.push('Consumir 1 Bebida Mágica');
    }

    var livre = [];
    if (prog.buffetDebuffet) {
      var cam = s.caminho7 === 'debuffet' ? 'Debuffet (poção maléfica ou veneno)' : 'Buffet (poção benéfica)';
      livre.push('1×/rodada: infundir 1 petisco com ' + cam);
    }
    livre.push('Aliado voluntário abocanha petisco arremessado como ação livre');

    var passivo = [];
    if (hab.tem('acougueiro', 3)) {
      passivo.push('Crítico natural ' + (hab.tem('acougueiro', 10) ? '18–20' : '19–20') + ' · ao acertar crítico corpo a corpo, arremessa 1 petisco como parte da ação');
    }
    if (hab.tem('acougueiro', 6)) passivo.push('Conhecimento da Carne: crítico revela 1 resistência/imunidade/vulnerabilidade');
    if (hab.tem('acougueiro', 10)) passivo.push('Esquentar Metal (3×/DL) e resistência a fogo');
    if (hab.tem('acougueiro', 14)) passivo.push('Arranca Pedaço: crítico com Esquentar Metal gera petisco ou refeição pronta');
    if (hab.tem('hells_kitchen', 6)) passivo.push('Churrasco: resistência a fogo e +' + prog.bp + ' de dano de fogo em ataques');
    if (hab.tem('hells_kitchen', 14)) passivo.push('Cozinha de Mefistófeles (1×/DC): 10d10 psíquico ao acertar ataque');
    if (hab.tem('mixologista', 14)) passivo.push('Sommelier: alvo pode ter 1 Refeição/Petisco e 1 Bebida Mágica seus ao mesmo tempo');
    if (hab.tem('exotico', 3)) passivo.push('Mini Chef age logo após seu turno e pode cozinhar usando sua CD e limite compartilhado');

    return { acao: acao, bonus: bonus, livre: livre, passivo: passivo };
  }
