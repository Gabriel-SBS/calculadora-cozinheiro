  // Histórico de atualizações exibido no modal "O que tem de novo".
  // Ao lançar uma nova versão, basta adicionar um objeto no topo desta lista
  // e atualizar NOVIDADES_VERSAO — o selo e o aviso de novidade mudam sozinhos.
  var NOVIDADES_VERSAO = 'v2.4';

  var NOVIDADES = [
    {
      versao: 'v2.4',
      titulo: 'Janela de novidades, busca na despensa e acertos visuais',
      novo: [
        'Janela "O que tem de novo" no topo e no rodapé com o histórico desde a v1.0.',
        'O campo "Criatura abatida" na Despensa agora usa a mesma busca das 308+ criaturas (SRD e Homebrew), preenche tamanho e tipo sozinho e ainda aceita texto livre.',
        'Filtro de busca no Livro de Receitas (Favoritos) para achar pratos salvos sem rolar a lista inteira.',
        'Barra rápida no topo de Temperos e Despensa e de Especialidades mostrando seu Nível e Arquétipo com atalho para editar.'
      ],
      alterado: [
        'O botão "+ Adicionar ao cardápio" ficou legível ao confirmar sobre o fundo verde.',
        'Padronizei os campos de busca, alinhei os contadores à direita nos blocos recolhíveis, deixei o rodapé em largura total e escondi os botões de ação quando a aba está travada pela Progressão.',
        'Corrigi uma cor quebrada nos avisos e atualizei o cache offline.'
      ]
    },
    {
      versao: 'v2.3',
      titulo: 'Correções gerais e buscas abrindo no clique',
      novo: [
        'Todas as buscas (criaturas, mutações e temperos) agora abrem a lista inteira quando você clica no campo vazio.'
      ],
      alterado: [
        'Consertei 8 bugs de regras, salvamento e interface encontrados na revisão geral.'
      ]
    },
    {
      versao: 'v2.2',
      titulo: '308 criaturas do SRD em português e Criador Homebrew',
      novo: [
        'Catálogo com 308 criaturas do SRD em português (também acha pelo nome em inglês), já trazendo tamanho, tipo e mutações sugeridas.',
        'Bloco de Criaturas Homebrew para cadastrar monstros da mesa e levar junto no backup.'
      ],
      alterado: [
        'A busca de criaturas agora encontra por nome, tipo, grupo ou detalhe da mutação.'
      ]
    },
    {
      versao: 'v2.1',
      titulo: 'Descanso curto/longo e Lista de Compras de ramos',
      novo: [
        'Botões de descanso curto e descanso longo para controlar pratos ativos, petiscos e usos de arquétipo na sessão.',
        'Lista de Compras automática dos ramos que faltam para os pratos pendentes do Cardápio, com botão de copiar pro chat.'
      ],
      alterado: [
        'O estoque dos 8 ramos agora desconta direto quando você prepara pratos do cardápio.'
      ]
    },
    {
      versao: 'v2.0',
      titulo: 'Modo Progressão, Talentos de Arquétipo e ferramentas de mesa',
      novo: [
        'Modo Progressão (nível 1 a 20 e arquétipo) para mostrar só mutações, temperos e especialidades que o personagem já liberou.',
        'Suporte a Talentos de Arquétipo, Livro de Receitas (Favoritos), Efeitos Ativos no Grupo e Backup em .json.'
      ],
      alterado: [
        'A tabela de referência da classe agora destaca o nível escolhido.'
      ]
    },
    {
      versao: 'v1.1',
      titulo: 'Modo offline, partículas por aba e acabamentos',
      novo: [
        'Ícone, suporte offline para abrir sem internet e exemplos clicáveis nas buscas.',
        'Animações de fundo próprias para cada aba (Cozinha, Temperos e Despensa, e Especialidades).'
      ],
      alterado: [
        'Paleta azul azulejo na aba Cozinha e ajustes nos campos do Barril Arcano.'
      ]
    },
    {
      versao: 'v1.0',
      titulo: 'Primeira versão da Cozinha do Cozinheiro',
      novo: [
        'Cálculo de Refeições Mágicas, Petiscos, Mutações e Temperos Metamágicos do Guia de Xyleff Sualky (p. 28–42).',
        'Abas de Cozinha, Temperos e Despensa e Especialidades, Cardápio da sessão com link compartilhável e tema claro/escuro.'
      ],
      alterado: []
    }
  ];
