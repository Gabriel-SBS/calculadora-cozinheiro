  // 11 Temperos Metamágicos (Guia completo, p. 32–33)
  var TEMPEROS_DB = [
    {
      id: 'essencia_mutagenica',
      nome: 'Essência Mutagênica',
      categoria: 'Refeições e Petiscos',
      escopo: 'magico',
      ramos: [{ id: 'amarelo', qtd: 1 }, { id: 'verde', qtd: 1 }, { id: 'roxo', qtd: 1 }, { id: 'laranja', qtd: 1 }],
      efeitoRefeicao: 'Adiciona +1 mutação Fraca ou Média extra à refeição mágica (não permite mutação Forte).',
      efeitoPetisco: 'Adiciona +1 mutação Fraca ou Média extra aos petiscos mágicos (não permite mutação Forte).'
    },
    {
      id: 'fermento_arcanogastrico',
      nome: 'Fermento Arcanogástrico',
      categoria: 'Refeições e Petiscos',
      escopo: 'magico',
      ramos: [{ id: 'vermelho', qtd: 1 }, { id: 'azul', qtd: 1 }, { id: 'branco', qtd: 1 }, { id: 'preto', qtd: 1 }],
      efeitoRefeicao: 'Ultrapassa o limite de grau: nv. 1–4 libera 1 Média; nv. 5–12 libera 1 Forte; nv. 13+ permite 2 Fortes no mesmo prato.',
      efeitoPetisco: 'Aplica o mesmo avanço de grau (nv. 1–4 Média; nv. 5–12 Forte; nv. 13+ até 2 Fortes).'
    },
    {
      id: 'nectar_desejo',
      nome: 'Néctar do Desejo',
      categoria: 'Refeições e Petiscos',
      escopo: 'magico',
      ramosEscolha: 3,
      ramos: [{ id: 'qualquer', qtd: 3, label: '3 ramos diferentes à escolha' }],
      efeitoRefeicao: 'Aumenta a CD de Degustação da refeição em +1.',
      efeitoPetisco: 'Aumenta a CD de Degustação do petisco em +1.'
    },
    {
      id: 'condimento_persistente',
      nome: 'Condimento Persistente',
      categoria: 'Refeições e Petiscos',
      escopo: 'magico',
      ramos: [{ id: 'roxo', qtd: 1 }, { id: 'laranja', qtd: 1 }, { id: 'verde', qtd: 1 }],
      efeitoRefeicao: 'Dobra a duração dos efeitos da refeição mágica. Se um efeito tiver usos, ganha +1 uso.',
      efeitoPetisco: 'Aumenta a duração do petisco para 3 rodadas (em vez de 2).'
    },
    {
      id: 'tempero_fartura',
      nome: 'Tempero da Fartura',
      categoria: 'Refeições',
      escopo: 'refeicao',
      ramos: [{ id: 'vermelho', qtd: 1 }, { id: 'amarelo', qtd: 1 }, { id: 'verde', qtd: 1 }],
      efeitoRefeicao: 'Ao transformar a refeição mágica em petiscos, adiciona +1 dado de petiscos extra ao resultado.',
      efeitoPetisco: 'Efeito ativado apenas ao fracionar uma refeição mágica temperada em petiscos.'
    },
    {
      id: 'condimento_aerodinamico',
      nome: 'Condimento Aerodinâmico',
      categoria: 'Só Petiscos',
      escopo: 'petisco',
      ramos: [{ id: 'azul', qtd: 1 }, { id: 'roxo', qtd: 1 }, { id: 'verde', qtd: 1 }],
      efeitoRefeicao: 'Válido apenas para Petiscos Mágicos (p. 33).',
      efeitoPetisco: 'Vantagem no ataque à distância ao arremessar em alvo hostil e +9 m de alcance (total 18 m).'
    },
    {
      id: 'essencia_curativa',
      nome: 'Essência Curativa',
      categoria: 'Qualquer Alimento ou Bebida',
      escopo: 'qualquer',
      ramos: [{ id: 'vermelho', qtd: 1 }, { id: 'azul', qtd: 1 }],
      efeitoRefeicao: 'Recupera pontos de vida iguais ao seu Bônus de Proficiência.',
      efeitoPetisco: 'Recupera pontos de vida iguais ao seu Bônus de Proficiência.'
    },
    {
      id: 'essencia_protetora',
      nome: 'Essência Protetora',
      categoria: 'Qualquer Alimento ou Bebida',
      escopo: 'qualquer',
      ramos: [{ id: 'amarelo', qtd: 1 }, { id: 'laranja', qtd: 1 }],
      efeitoRefeicao: 'Concede pontos de vida temporários iguais ao seu Bônus de Proficiência.',
      efeitoPetisco: 'Concede pontos de vida temporários iguais ao seu Bônus de Proficiência.'
    },
    {
      id: 'pimenta_ardida',
      nome: 'Pimenta Ardida',
      categoria: 'Qualquer Alimento ou Bebida',
      escopo: 'qualquer',
      danoTipo: 'fogo',
      ramos: [{ id: 'vermelho', qtd: 1 }, { id: 'laranja', qtd: 1 }],
      efeitoRefeicao: 'Causa 1d12 de dano de fogo no início de cada turno do alvo durante um número de rodadas igual ao seu BP.',
      efeitoPetisco: 'Causa 1d8 + seu BP de dano de fogo imediatamente ao ingerir o petisco.'
    },
    {
      id: 'menta_fria',
      nome: 'Menta Fria',
      categoria: 'Qualquer Alimento ou Bebida',
      escopo: 'qualquer',
      danoTipo: 'frio',
      ramos: [{ id: 'azul', qtd: 1 }, { id: 'roxo', qtd: 1 }],
      efeitoRefeicao: 'Causa 1d12 de dano de frio no início de cada turno do alvo durante um número de rodadas igual ao seu BP.',
      efeitoPetisco: 'Causa 1d8 + seu BP de dano de frio imediatamente ao ingerir o petisco.'
    },
    {
      id: 'aroma_toxico',
      nome: 'Aroma Tóxico',
      categoria: 'Qualquer Alimento ou Bebida',
      escopo: 'qualquer',
      danoTipo: 'veneno',
      ramos: [{ id: 'amarelo', qtd: 1 }, { id: 'verde', qtd: 1 }],
      efeitoRefeicao: 'Causa 1d12 de dano de veneno no início de cada turno do alvo durante um número de rodadas igual ao seu BP.',
      efeitoPetisco: 'Causa 1d8 + seu BP de dano de veneno imediatamente ao ingerir o petisco.'
    }
  ];

  // Menu do Caos — Exótico nv. 10 (1d12, p. 36)
  var MENU_CAOS_DB = [
    { d12: 1, temperoId: 'essencia_mutagenica', nome: 'Essência Mutagênica' },
    { d12: 2, temperoId: 'fermento_arcanogastrico', nome: 'Fermento Arcanogástrico' },
    { d12: 3, temperoId: 'nectar_desejo', nome: 'Néctar do Desejo' },
    { d12: 4, temperoId: 'condimento_persistente', nome: 'Condimento Persistente' },
    { d12: 5, temperoId: 'tempero_fartura', nome: 'Tempero da Fartura' },
    { d12: 6, temperoId: 'condimento_aerodinamico', nome: 'Condimento Aerodinâmico' },
    { d12: 7, temperoId: 'essencia_curativa', nome: 'Essência Curativa' },
    { d12: 8, temperoId: 'essencia_protetora', nome: 'Essência Protetora' },
    { d12: 9, temperoId: 'pimenta_ardida', nome: 'Pimenta Ardida' },
    { d12: 10, temperoId: 'menta_fria', nome: 'Menta Fria' },
    { d12: 11, temperoId: 'aroma_toxico', nome: 'Aroma Tóxico' },
    { d12: 12, temperoId: null, nome: 'Escolha qualquer tempero da lista' }
  ];

  function temperoById(id) {
    for (var i = 0; i < TEMPEROS_DB.length; i++) {
      if (TEMPEROS_DB[i].id === id) {
        return typeof aplicarOverrideTempero === 'function' ? aplicarOverrideTempero(TEMPEROS_DB[i]) : TEMPEROS_DB[i];
      }
    }
    return null;
  }
