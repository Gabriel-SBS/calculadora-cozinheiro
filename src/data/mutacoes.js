  // 21 Mutações do Cozinheiro (Guia completo, p. 34 e 39–42)
  var MUTACOES_DB = [
    // 13 Benéficas
    {
      id: 'pericia_selvagem',
      nome: 'Perícia Selvagem',
      tipo: 'benefica',
      grau: 'fraco',
      repetivel: true,
      repetivelNota: 'perícias diferentes',
      duracao: '1 hora',
      prerequisito: 'A criatura deve possuir proficiência ou relação óbvia com a perícia escolhida (ex.: falcão → Percepção).',
      efeito: 'Escolha 1 perícia ligada à criatura: sem proficiência ganha proficiência; já proficiente dobra o BP; já com bônus dobrado ganha Vantagem. Não concede proficiência em ferramentas.'
    },
    {
      id: 'sentidos_selvagens',
      nome: 'Sentidos Selvagens',
      tipo: 'benefica',
      grau: 'variavel',
      grausDisponiveis: ['fraco', 'medio'],
      repetivel: true,
      repetivelNota: 'sentidos diferentes',
      duracao: '1 hora',
      prerequisito: 'A criatura deve possuir o sentido listado ou característica que o justifique (ex.: morcego → Percepção às Cegas).',
      efeito: 'Fraco: Visão no Escuro 18 m, Percepção às Cegas 3 m, Sismoconsciência 3 m ou Percepção Passiva igual à da criatura. Médio: Sentidos Aprimorados (mesmo sentido e alcance da criatura).'
    },
    {
      id: 'deslocamentos_selvagens',
      nome: 'Deslocamentos Selvagens',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: true,
      repetivelNota: 'tipos de deslocamento diferentes',
      duracao: '1 hora',
      prerequisito: 'A criatura-fonte deve possuir o deslocamento pretendido (ex.: peixe → natação; aranha → escalada; ave/dragão → voo).',
      efeito: 'Escolha 1 tipo de deslocamento que a criatura-fonte possua. Você adquire o mesmo deslocamento pela duração.'
    },
    {
      id: 'resistencia_selvagem',
      nome: 'Resistência Selvagem',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: true,
      repetivelNota: 'atributos diferentes',
      duracao: '1 hora',
      prerequisito: 'A criatura deve possuir proficiência no teste de resistência escolhido.',
      efeito: 'Escolha 1 TR associado à criatura (For, Des, Con, Int, Sab ou Car): sem proficiência ganha proficiência; já proficiente dobra o BP no teste; já com bônus dobrado ganha Vantagem.'
    },
    {
      id: 'resistencia_dano',
      nome: 'Resistência a Dano',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: false,
      duracao: '1 hora',
      prerequisito: 'A criatura deve ter resistência a um tipo de dano.',
      efeito: 'Escolha 1 tipo de dano ao qual a criatura resista. Você adquire Resistência a esse tipo de dano pela duração.'
    },
    {
      id: 'armas_naturais',
      nome: 'Armas Naturais',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: false,
      duracao: '1 hora',
      escala: 'armasNaturais',
      prerequisito: 'A criatura deve possuir ataques naturais (garras, presas, espinhos, tentáculos ou similares).',
      efeito: 'Substitui ataques desarmados (For ou Des + proficiência, alcance 1,5 m). Dano escala por nível: 1d8 (1–4), 1d10 (5–10), 2d6 (11–16), 2d8 (17–20). Não mágicas salvo se a criatura tiver ataques naturalmente mágicos.'
    },
    {
      id: 'resiliencia_condicao',
      nome: 'Resiliência a Condição',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: false,
      duracao: '1 hora',
      prerequisito: 'A criatura deve ter imunidade à condição (ex.: Deva → Imunidade a Enfeitiçado).',
      efeito: 'Escolha 1 condição (envenenado, amedrontado, cego, paralisado etc.). Você recebe Vantagem em TR para evitar ou encerrar essa condição pela duração.'
    },
    {
      id: 'imunidade_elemental',
      nome: 'Imunidade Elemental',
      tipo: 'benefica',
      grau: 'forte',
      repetivel: false,
      duracao: 'Até o final da próxima rodada',
      prerequisito: 'A criatura deve ter imunidade a um tipo de dano (ex.: Anomalia da Água → Imunidade a Veneno).',
      efeito: 'Escolha 1 tipo de dano ao qual a criatura seja imune. Ao ingerir a refeição ou petisco, você adquire Imunidade a esse tipo de dano.'
    },
    {
      id: 'efeito_area_ofensivo',
      nome: 'Efeito em Área Ofensivo',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: false,
      duracao: '1 hora (encerra ao usar)',
      escala: 'areaOfensivo',
      prerequisito: 'A criatura-fonte deve possuir um ataque em área (ex.: Dragão ou Quimera → Sopro).',
      efeito: 'Usa 1 vez como ação com a mesma geometria/alcance da criatura. TR igual ao ataque original contra sua CD de Degustação (metade no sucesso). Dano: 2d6 (1–4), 3d6 (5–10), 4d6 (11–16), 5d6 (17–20).'
    },
    {
      id: 'homeostase_adaptativa',
      nome: 'Homeostase Adaptativa',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: true,
      duracao: '1 hora',
      prerequisito: 'A criatura-fonte deve possuir adaptação natural a privação ou ambiente extremo (ex.: camelo, urso-polar).',
      efeito: 'Não faz TR nem acumula exaustão por clima severo, marcha forçada, fome ou sede pela duração; ao ingerir, cura 1 nível de exaustão causado pelo clima em questão.'
    },
    {
      id: 'respiracao_adaptativa',
      nome: 'Respiração Adaptativa',
      tipo: 'benefica',
      grau: 'fraco',
      repetivel: true,
      duracao: '1 hora',
      prerequisito: 'A criatura-fonte deve respirar de modo distinto (aquática, anfíbia, meio exótico ou sem respiração).',
      efeito: 'Adquire respiração Aquática (só respira embaixo d\'água, perdendo respiração aérea), Anfíbia, em meios não usuais não mágicos (cinzas, enxofre, fumaça, poeira) ou Sem respiração pela duração.'
    },
    {
      id: 'forca_superior',
      nome: 'Força Superior',
      tipo: 'benefica',
      grau: 'fraco',
      repetivel: false,
      duracao: '1 hora',
      prerequisito: 'A criatura-fonte deve ter façanhas de carga/força desproporcionais ao tamanho (ex.: formiga, besouro-rinoceronte).',
      efeito: 'Dobra sua capacidade de carga e seus limites de empurrar, arrastar e levantar pela duração.'
    },
    {
      id: 'pele_escamosa',
      nome: 'Pele Escamosa',
      tipo: 'benefica',
      grau: 'medio',
      repetivel: false,
      duracao: '1 hora',
      prerequisito: 'A criatura-fonte deve ter escamas espessas ou pele rígida/protetora.',
      efeito: 'Armadura Natural sem armadura: CA base 12 + DES. Pode usar escudo normalmente.'
    },

    // 7 Maléficas (TR de Constituição contra CD no fim de cada turno para encerrar, p. 41)
    {
      id: 'vulnerabilidade_induzida',
      nome: 'Vulnerabilidade Induzida',
      tipo: 'malefica',
      grau: 'medio',
      repetivel: false,
      duracao: 'Até 10 minutos',
      prerequisito: 'A criatura-fonte deve ter vulnerabilidade a um tipo de dano (ex.: Serpente de Fogo → Frio).',
      efeito: 'O alvo sofre Vulnerabilidade ao tipo de dano escolhido. Se tinha Resistência, perde a Resistência; se tinha Imunidade, passa a ter Resistência.'
    },
    {
      id: 'empecilho',
      nome: 'Empecilho',
      tipo: 'malefica',
      grau: 'fraco',
      repetivel: true,
      repetivelNota: 'perícias diferentes',
      duracao: 'Até 10 minutos',
      prerequisito: 'A criatura-fonte deve ter desempenho notoriamente ruim na perícia escolhida (ex.: bicho-preguiça → Acrobacia).',
      efeito: 'Escolha 1 perícia. O alvo realiza testes dessa perícia com Desvantagem pela duração.'
    },
    {
      id: 'sem_polegares',
      nome: 'Sem Polegares',
      tipo: 'malefica',
      grau: 'forte',
      repetivel: false,
      duracao: 'Até o final da próxima rodada',
      prerequisito: 'A criatura-fonte deve ter membros superiores incomuns (asas, nadadeiras, tentáculos, garras exageradas).',
      efeito: 'Um membro superior vira análogo da criatura e não funciona como mão: não empunha com duas mãos, empurrar/puxar cai pela metade e não realiza componentes somáticos.'
    },
    {
      id: 'impedimento',
      nome: 'Impedimento',
      tipo: 'malefica',
      grau: 'fraco',
      repetivel: true,
      repetivelNota: 'impedimentos diferentes',
      duracao: 'Até 10 minutos',
      prerequisito: 'A criatura-fonte deve justificar o impedimento (ex.: toupeira → cegueira; crustáceo → marcha desengonçada).',
      efeito: 'Escolha: Manco (−3 m deslocamento e Desvantagem em Acrobacia), Ofuscado (cego), Voz Falha (Desvantagem em Carisma falado e sem componentes verbais) ou Surdez Parcial (surdo).'
    },
    {
      id: 'marcado_cheiro',
      nome: 'Marcado pelo Cheiro',
      tipo: 'malefica',
      grau: 'fraco',
      repetivel: false,
      duracao: 'Até 10 minutos',
      prerequisito: 'A criatura-fonte deve possuir glândulas odoríferas (ex.: gambá).',
      efeito: 'Criaturas têm Vantagem em Percepção e Sobrevivência para localizar ou rastrear o alvo; alvo tem Desvantagem em Furtividade contra olfato.'
    },
    {
      id: 'reflexos_lentos',
      nome: 'Reflexos Lentos',
      tipo: 'malefica',
      grau: 'medio',
      repetivel: true,
      repetivelNota: 'atributos diferentes',
      duracao: 'Até 10 minutos',
      prerequisito: 'A criatura-fonte deve ser notoriamente lerda ou ter coordenação ruim (ex.: bicho-preguiça, água-viva gigante).',
      efeito: 'Escolha 1 tipo de Teste de Resistência (For, Des, Con, Int, Sab ou Car). O alvo faz esse TR com Desvantagem pela duração.'
    },
    {
      id: 'bioluminescencia',
      nome: 'Bioluminescência Indiscreta',
      tipo: 'malefica',
      grau: 'fraco',
      repetivel: false,
      duracao: 'Até 10 minutos',
      prerequisito: 'A criatura-fonte deve possuir bioluminescência ou órgãos luminosos (ex.: peixe-lanterna, fungo luminescente).',
      efeito: 'Emite luz fraca em 3 m (penumbra +3 m); não pode se esconder no escuro, tem Desvantagem em Furtividade e ataques contra ele ignoram penalidades por escuridão.'
    },

    // 1 Incalculável (Adamantine Chef, nv. 20, p. 34)
    {
      id: 'creme_de_la_creme',
      nome: 'Crème de la Crème',
      tipo: 'benefica',
      grau: 'incalculavel',
      repetivel: false,
      duracao: '1 hora',
      prerequisito: 'A criatura deve possuir uma Ação Lendária ou Resistência Lendária (ex.: Dragão Ancião).',
      efeito: 'Adamantine Chef (nv. 20): concede 1 uso de uma Ação Lendária ou Resistência Lendária da criatura pela duração. Não conta no limite de mutações e pode coexistir com uma Forte.'
    }
  ];

  function mutacaoById(id) {
    for (var i = 0; i < MUTACOES_DB.length; i++) {
      if (MUTACOES_DB[i].id === id) {
        return typeof aplicarOverrideMutacao === 'function' ? aplicarOverrideMutacao(MUTACOES_DB[i]) : MUTACOES_DB[i];
      }
    }
    return null;
  }
