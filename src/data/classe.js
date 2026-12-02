  // Progressão do Cozinheiro (Guia completo, p. 29)
  var COZINHEIRO_NIVEIS = [
    { nivel: 1, bp: 2, petiscos: '1d4', dadosPetiscos: 1, recursos: 'Iniciado em Magia, Gastronomia Monstruosa, Petiscos Mágicos' },
    { nivel: 2, bp: 2, petiscos: '1d4', dadosPetiscos: 1, recursos: 'Especial do Chef, Temperos Metamágicos' },
    { nivel: 3, bp: 2, petiscos: '1d4', dadosPetiscos: 1, recursos: 'Arquétipo Culinário' },
    { nivel: 4, bp: 2, petiscos: '2d4', dadosPetiscos: 2, recursos: 'Incremento no Valor de Habilidade (IVH)' },
    { nivel: 5, bp: 3, petiscos: '2d4', dadosPetiscos: 2, recursos: 'Ataque Extra, Mutações Médias' },
    { nivel: 6, bp: 3, petiscos: '2d4', dadosPetiscos: 2, recursos: 'Arquétipo Culinário' },
    { nivel: 7, bp: 3, petiscos: '2d4', dadosPetiscos: 2, recursos: 'Buffet or Debuffet' },
    { nivel: 8, bp: 3, petiscos: '3d4', dadosPetiscos: 3, recursos: 'Incremento no Valor de Habilidade (IVH)' },
    { nivel: 9, bp: 4, petiscos: '3d4', dadosPetiscos: 3, recursos: 'Spice Bae (2 temperos)' },
    { nivel: 10, bp: 4, petiscos: '3d4', dadosPetiscos: 3, recursos: 'Arquétipo Culinário' },
    { nivel: 11, bp: 4, petiscos: '3d4', dadosPetiscos: 3, recursos: 'Master Chef (2 mutações)' },
    { nivel: 12, bp: 4, petiscos: '4d4', dadosPetiscos: 4, recursos: 'Incremento no Valor de Habilidade (IVH)' },
    { nivel: 13, bp: 5, petiscos: '4d4', dadosPetiscos: 4, recursos: 'Mutações Fortes' },
    { nivel: 14, bp: 5, petiscos: '4d4', dadosPetiscos: 4, recursos: 'Arquétipo Culinário' },
    { nivel: 15, bp: 5, petiscos: '4d4', dadosPetiscos: 4, recursos: 'Garçom (2 petiscos/arremesso)' },
    { nivel: 16, bp: 5, petiscos: '5d4', dadosPetiscos: 5, recursos: 'Incremento no Valor de Habilidade (IVH)' },
    { nivel: 17, bp: 6, petiscos: '5d4', dadosPetiscos: 5, recursos: 'Fast Food (refeição em 1 ação)' },
    { nivel: 18, bp: 6, petiscos: '5d4', dadosPetiscos: 5, recursos: 'Iron Chef (3 mutações)' },
    { nivel: 19, bp: 6, petiscos: '5d4', dadosPetiscos: 5, recursos: 'IVH (ou Epic Boon em D&D 2024)' },
    { nivel: 20, bp: 6, petiscos: '5d4', dadosPetiscos: 5, recursos: 'Adamantine Chef (Crème de la Crème)' }
  ];

  // Tamanhos de criatura e porções aproveitáveis (p. 31)
  var TAMANHOS_CRIATURA = [
    { id: 'miudo', nome: 'Miúdo', exemplos: 'Rato, Pseudodragão', porcoes: 1 },
    { id: 'pequeno', nome: 'Pequeno', exemplos: 'Polvo, Cocatriz', porcoes: 3 },
    { id: 'medio', nome: 'Médio', exemplos: 'Caranguejo Gigante, Cabra', porcoes: 8 },
    { id: 'grande', nome: 'Grande', exemplos: 'Hipogrifo, Alce', porcoes: 20 },
    { id: 'enorme', nome: 'Enorme', exemplos: 'Dragão Adulto, Elefante', porcoes: 100 },
    { id: 'imenso', nome: 'Imenso', exemplos: 'Kraken, Tarrasque', porcoes: null, texto: 'Incontável' }
  ];

  // Tipos de criatura válidos para Gastronomia Monstruosa (Constructos e Mortos-Vivos excluídos, p. 30)
  var TIPOS_CRIATURA = [
    'Aberração', 'Besta', 'Celestial', 'Corruptor', 'Dragão',
    'Elemental', 'Fada', 'Gigante', 'Humanoide', 'Limo', 'Monstruosidade', 'Planta'
  ];

  // Arquétipos Culinários (p. 35–39)
  var ARQUETIPOS_DB = [
    {
      id: 'acougueiro',
      nome: 'Açougueiro',
      pagina: 'p. 35',
      resumo: 'Especialista em corte e combate corpo a corpo, com crítico ampliado e Esquentar Metal.',
      niveis: [
        { nivel: 3, nome: 'Afiado', desc: 'Proficiência em armas marciais; crítico em 19–20; ao acertar crítico corpo a corpo, pode arremessar 1 Petisco Mágico como parte da ação.' },
        { nivel: 6, nome: 'Conhecimento da Carne', desc: 'Ao acertar um crítico, o Mestre revela uma resistência, imunidade ou vulnerabilidade da criatura.' },
        { nivel: 10, nome: 'Chapa Quente', desc: 'Crítico em 18–20; aprende Esquentar Metal (3 usos por descanso longo sem espaço) e ganha resistência a fogo sem precisar de teste para segurar armas que aqueceu.' },
        { nivel: 14, nome: 'Arranca Pedaço', desc: 'Em crítico com arma em criatura de carne: Pequena/Média/Grande inutiliza um membro até receber cura mágica equivalente ao dano (com Esquentar Metal, rende 1 petisco pronto); Enorme/Imensa com Esquentar Metal rende 1 Refeição Mágica.' }
      ]
    },
    {
      id: 'exotico',
      nome: 'Exótico',
      pagina: 'p. 35–36',
      resumo: 'Mistura tipos diferentes de criaturas, cria o Mini Chef e domina a Cozinha do Caos.',
      niveis: [
        { nivel: 3, nome: 'Qualquer Um Pode Cozinhar e Mini Chef', desc: 'Invocações podem cozinhar usando sua CD e limite compartilhado. Cria 1 Mini Chef (25 PO, 4h e 1 refeição mágica, liberando o espaço de refeição).' },
        { nivel: 6, nome: 'Mestre das Combinações', desc: 'Pratos com 2 ou 3 tipos diferentes de criaturas escolhem efeitos de ambos e ganham +1 mutação Fraca ou Média extra.' },
        { nivel: 10, nome: 'Cozinha do Caos', desc: 'Em refeição com 2 criaturas, pode torná-la caótica e rolar 1d12 no Menu do Caos para aplicar 1 tempero grátis.' },
        { nivel: 14, nome: 'Gororoba', desc: 'Pratos com vários tipos de criaturas recebem mutações Fracas ou Médias extras: 2–3 tipos (+1), 4–5 tipos (+2), 6+ tipos (+3, máximo).' }
      ]
    },
    {
      id: 'mixologista',
      nome: 'Mixologista',
      pagina: 'p. 37–38',
      resumo: 'Cria o Barril Arcano de Destilação, replica poções e harmoniza comida com bebida mágica.',
      niveis: [
        { nivel: 3, nome: 'Destilador (Barril Arcano)', desc: 'Cria o Barril Arcano (50 PO, 1h): 8 compartimentos de 5 L (40 L), produz até 50 PO/dia no total (até 3 L/dia em líquidos baratos). Pesa 1 kg/L (0 kg vazio).' },
        { nivel: 6, nome: 'Condensado Arcano', desc: 'Replica 1 poção mágica por vez no barril (Comum 3d, Incomum 1 sem, Rara 2 sem, Muito Rara 3 sem, Lendária 1 mês). Dura 10 min após retirada.' },
        { nivel: 10, nome: 'Mixologia (Bebidas Mágicas)', desc: 'Cria Bebidas Mágicas consumidas com ação bônus (contam no limite de refeições; não viram petiscos). Destilação no barril: 1 dia por compartimento.' },
        { nivel: 14, nome: 'Sommelier', desc: 'Criaturas podem ficar sob efeito de 1 Refeição ou Petisco Mágico e 1 Bebida Mágica seus ao mesmo tempo.' }
      ]
    },
    {
      id: 'hells_kitchen',
      nome: "Hell's Kitchen",
      pagina: 'p. 38–39',
      resumo: 'Culinária infernal com carne de corruptores, fogo, fumaça mágica e banimento ao inferno.',
      niveis: [
        { nivel: 3, nome: 'Demonologia', desc: 'Ritual de 1h trocando carne comum por carne de corruptor na mesma proporção (1 vez a cada 7 dias).' },
        { nivel: 6, nome: 'Churrasco', desc: 'Resistência a fogo, +BP de dano de fogo em ataques com arma ou desarmados, e Demonologia passa a 1 vez por dia.' },
        { nivel: 10, nome: 'Defumador', desc: '1 vez por descanso longo (1h): refeição de corruptor emana fumaça por 8h num raio de 6 m. Efeitos benéficos aplicam ao entrar; maléficos exigem TR no início do turno contra sua CD.' },
        { nivel: 14, nome: 'Cozinha de Mefistófeles', desc: '1 vez por descanso curto ao acertar um ataque: envia o alvo ao inferno até o fim do seu próximo turno. Não-corruptores sofrem 10d10 psíquico; se morrer, volta já pronto como Refeição Mágica.' }
      ]
    }
  ];

  // Condensado Arcano (Mixologista nv. 6, p. 38)
  var CONDENSADO_TABELA = [
    { id: 'comum', nome: 'Comum', dias: 3, texto: '3 dias' },
    { id: 'incomum', nome: 'Incomum', dias: 7, texto: '1 semana (7 dias)' },
    { id: 'rara', nome: 'Rara', dias: 14, texto: '2 semanas (14 dias)' },
    { id: 'muito_rara', nome: 'Muito Rara', dias: 21, texto: '3 semanas (21 dias)' },
    { id: 'lendaria', nome: 'Lendária', dias: 30, texto: '1 mês (30 dias)' }
  ];

  // Predefinições de líquidos oficiais (D&D 5e) para o Barril Arcano (volume fica a combinar com o Mestre)
  var LIQUIDOS_PRESETS = [
    { id: 'agua', nome: 'Água pura', preco: 0, moeda: 'pc', barato: true },
    { id: 'cerveja', nome: 'Cerveja (caneca/jarro)', preco: 4, moeda: 'pc', barato: true },
    { id: 'vinho_comum', nome: 'Vinho comum', preco: 2, moeda: 'pp', barato: true },
    { id: 'vinho_fino', nome: 'Vinho fino', preco: 10, moeda: 'po', barato: false },
    { id: 'oleo', nome: 'Óleo (frasco)', preco: 1, moeda: 'pp', barato: true },
    { id: 'acido', nome: 'Ácido (frasco)', preco: 25, moeda: 'po', barato: false },
    { id: 'fogo_alquimico', nome: 'Fogo Alquímico (frasco)', preco: 50, moeda: 'po', barato: false },
    { id: 'veneno_basico', nome: 'Veneno Básico (frasco)', preco: 100, moeda: 'po', barato: false },
    { id: 'sangue_assassino', nome: 'Sangue de Assassino (ingestão)', preco: 150, moeda: 'po', barato: false },
    { id: 'verme_purpura', nome: 'Veneno de Verme-Púrpura', preco: 2000, moeda: 'po', barato: false }
  ];

  // Kit inicial de carnes preservadas do Cozinheiro nv. 1 (p. 29 — 1 opção de cada grupo, 1 refeição cada)
  var DESPENSA_KIT_INICIAL = [
    { nome: 'Salmão cru preservado (kit nv. 1)', tamanho: 'miudo', tipo: 'Besta', porcoes: 1, notas: 'Grupo A (p. 29: ou Galinha / Perna de Porco). Respiração aquática ou natação.' },
    { nome: 'Coelho abatido (kit nv. 1)', tamanho: 'miudo', tipo: 'Besta', porcoes: 1, notas: 'Grupo B (p. 29: ou Pato gordo / Perna de Cabra). Percepção ou agilidade.' },
    { nome: 'Truta defumada (kit nv. 1)', tamanho: 'miudo', tipo: 'Besta', porcoes: 1, notas: 'Grupo C (p. 29: ou Pombo assado / Costeleta de Javali). Respiração aquática.' }
  ];

  // Catálogo opcional de criaturas clássicas + carnes iniciais para sugerir tamanho, tipo e mutações (p. 29–42)
  var CRIATURAS_SUGESTOES = [
    { id: 'salmao', nome: 'Salmão (kit nv. 1)', tamanho: 'miudo', tipo: 'Besta', mutacoes: [{ id: 'respiracao_adaptativa', detalhe: 'Aquática' }, { id: 'deslocamentos_selvagens', detalhe: 'Natação' }] },
    { id: 'galinha', nome: 'Galinha / Pombo (kit nv. 1)', tamanho: 'miudo', tipo: 'Besta', mutacoes: [{ id: 'pericia_selvagem', detalhe: 'Percepção' }] },
    { id: 'javali', nome: 'Javali / Porco (kit nv. 1)', tamanho: 'medio', tipo: 'Besta', mutacoes: [{ id: 'forca_superior', detalhe: 'Carga dobrada' }, { id: 'armas_naturais', detalhe: 'Presas' }] },
    { id: 'aguia', nome: 'Águia Gigante', tamanho: 'grande', tipo: 'Besta', mutacoes: [{ id: 'pericia_selvagem', detalhe: 'Percepção' }, { id: 'deslocamentos_selvagens', detalhe: 'Voo 24 m' }] },
    { id: 'aranha_gigante', nome: 'Aranha Gigante', tamanho: 'grande', tipo: 'Besta', mutacoes: [{ id: 'deslocamentos_selvagens', detalhe: 'Escalada 9 m' }, { id: 'sentidos_selvagens', detalhe: 'Percepção às Cegas 3 m' }] },
    { id: 'morcego_gigante', nome: 'Morcego Gigante', tamanho: 'grande', tipo: 'Besta', mutacoes: [{ id: 'sentidos_selvagens', detalhe: 'Percepção às Cegas 18 m' }, { id: 'deslocamentos_selvagens', detalhe: 'Voo 18 m' }] },
    { id: 'lobo_atroz', nome: 'Lobo Atroz', tamanho: 'grande', tipo: 'Besta', mutacoes: [{ id: 'pericia_selvagem', detalhe: 'Percepção (olfato/audição)' }, { id: 'armas_naturais', detalhe: 'Mordida' }] },
    { id: 'tubarao', nome: 'Tubarão de Recife', tamanho: 'medio', tipo: 'Besta', mutacoes: [{ id: 'respiracao_adaptativa', detalhe: 'Aquática' }, { id: 'deslocamentos_selvagens', detalhe: 'Natação 12 m' }, { id: 'armas_naturais', detalhe: 'Mordida' }] },
    { id: 'urso_polar', nome: 'Urso-Polar', tamanho: 'grande', tipo: 'Besta', mutacoes: [{ id: 'homeostase_adaptativa', detalhe: 'Frio extremo' }, { id: 'resistencia_dano', detalhe: 'Frio' }, { id: 'armas_naturais', detalhe: 'Garras' }] },
    { id: 'besouro', nome: 'Besouro-Rinoceronte', tamanho: 'pequeno', tipo: 'Besta', mutacoes: [{ id: 'forca_superior', detalhe: 'Carga dobrada' }, { id: 'pele_escamosa', detalhe: 'Carapaça (CA 12 + DES)' }] },
    { id: 'gamba', nome: 'Gambá / Criatura Odorífera', tamanho: 'miudo', tipo: 'Besta', mutacoes: [{ id: 'marcado_cheiro', detalhe: 'Glândula odorífera' }] },
    { id: 'toupeira', nome: 'Toupeira Gigante', tamanho: 'medio', tipo: 'Besta', mutacoes: [{ id: 'sentidos_selvagens', detalhe: 'Sismoconsciência 3 m' }, { id: 'deslocamentos_selvagens', detalhe: 'Escavação' }, { id: 'impedimento', detalhe: 'Ofuscado (cego)' }] },
    { id: 'serpente_fogo', nome: 'Serpente de Fogo', tamanho: 'medio', tipo: 'Elemental', mutacoes: [{ id: 'imunidade_elemental', detalhe: 'Fogo' }, { id: 'vulnerabilidade_induzida', detalhe: 'Frio' }] },
    { id: 'anomalia_agua', nome: 'Anomalia da Água', tamanho: 'grande', tipo: 'Elemental', mutacoes: [{ id: 'imunidade_elemental', detalhe: 'Veneno' }, { id: 'respiracao_adaptativa', detalhe: 'Aquática' }] },
    { id: 'diabrete', nome: 'Diabrete (Corruptor)', tamanho: 'miudo', tipo: 'Corruptor', mutacoes: [{ id: 'resistencia_dano', detalhe: 'Fogo ou Frio' }, { id: 'sentidos_selvagens', detalhe: 'Visão no Escuro 36 m' }, { id: 'imunidade_elemental', detalhe: 'Fogo ou Veneno' }] },
    { id: 'quimera', nome: 'Quimera', tamanho: 'grande', tipo: 'Monstruosidade', mutacoes: [{ id: 'efeito_area_ofensivo', detalhe: 'Sopro de Fogo · Cone 4,5 m · TR DES' }, { id: 'deslocamentos_selvagens', detalhe: 'Voo 18 m' }] },
    { id: 'dragao_vermelho', nome: 'Dragão Vermelho Jovem', tamanho: 'grande', tipo: 'Dragão', mutacoes: [{ id: 'resistencia_dano', detalhe: 'Fogo' }, { id: 'imunidade_elemental', detalhe: 'Fogo' }, { id: 'efeito_area_ofensivo', detalhe: 'Sopro de Fogo · Cone 9 m · TR DES' }, { id: 'deslocamentos_selvagens', detalhe: 'Voo 24 m' }, { id: 'pele_escamosa', detalhe: 'Escamas (CA 12 + DES)' }] },
    { id: 'dragao_anciao', nome: 'Dragão Ancião (Lendário)', tamanho: 'imenso', tipo: 'Dragão', mutacoes: [{ id: 'creme_de_la_creme', detalhe: 'Resistência Lendária ou Ataque com Cauda' }, { id: 'imunidade_elemental', detalhe: 'Elemental do dragão' }, { id: 'efeito_area_ofensivo', detalhe: 'Sopro · TR DES/CON' }] }
  ];

  // Efeitos proibidos em Gastronomia Monstruosa (p. 30)
  var EFEITOS_PROIBIDOS = [
    'Ações extras',
    'Resistência lendária ou ação lendária (exceto Crème de la Crème no nv. 20)',
    'Habilidades de ressurreição',
    'Invisibilidade, teleporte ou forma etérea',
    'Conferir conjuração de magias',
    'Aumentar tamanho da criatura ou aumentar atributos'
  ];

  function arquetipoById(id) {
    for (var i = 0; i < ARQUETIPOS_DB.length; i++) if (ARQUETIPOS_DB[i].id === id) return ARQUETIPOS_DB[i];
    return null;
  }

  function tamanhoById(id) {
    for (var i = 0; i < TAMANHOS_CRIATURA.length; i++) if (TAMANHOS_CRIATURA[i].id === id) return TAMANHOS_CRIATURA[i];
    return null;
  }
