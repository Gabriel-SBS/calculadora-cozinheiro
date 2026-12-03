  // Histórico de atualizações exibido no modal "O que tem de novo".
  // Ao lançar uma nova versão, basta adicionar um objeto no topo desta lista
  // e atualizar NOVIDADES_VERSAO — o selo e o aviso de novidade mudam sozinhos.
  var NOVIDADES_VERSAO = 'v2.4';

  var NOVIDADES = [
    {
      versao: 'v2.4',
      titulo: 'Janela de novidades, busca na despensa e correções visuais',
      novo: [
        'Janela "O que tem de novo" acessível pelo topo e pelo rodapé, com o histórico completo desde a v1.0 separado entre novidades e alterações.',
        'Busca padrão das 308+ criaturas (SRD e Homebrew) direto no campo "Criatura abatida" da Despensa, preenchendo tamanho e tipo automaticamente (e ainda aceitando texto livre).',
        'Campo de filtro no Livro de Receitas (Favoritos) para encontrar receitas salvas rapidamente.',
        'Barra rápida de perfil (Nível, Arquétipo e atalho para editar) no topo de Temperos e Despensa e de Especialidades.'
      ],
      alterado: [
        'Corrigido contraste do botão "+ Adicionar ao cardápio" ao confirmar (agora exibe o texto legível sobre o fundo verde).',
        'Campos de busca padronizados, contadores alinhados à direita nos blocos recolhíveis, rodapé em largura total e botões de ação escondidos quando a aba está bloqueada pela Progressão.',
        'Corrigido token de cor indefinido em avisos e atualizado o cache offline (PWA) para puxar a versão nova imediatamente.'
      ]
    },
    {
      versao: 'v2.3',
      titulo: 'Auditoria completa e buscas abrindo no clique',
      novo: [
        'Todos os campos de busca (criaturas, mutações e temperos) agora abrem a lista completa de sugestões ao clicar no campo vazio.'
      ],
      alterado: [
        'Corrigidos 8 bugs levantados na auditoria geral de regras, persistência e interface.'
      ]
    },
    {
      versao: 'v2.2',
      titulo: '308 criaturas do SRD em português e Criador Homebrew',
      novo: [
        'Catálogo com 308 criaturas do SRD traduzidas para português (com busca também pelo nome em inglês), já ligadas a tamanho, tipo e mutações sugeridas.',
        'Criador de criaturas Homebrew para cadastrar monstros próprios da mesa e incluir no backup.'
      ],
      alterado: [
        'Busca de criaturas agora aceita nome, tipo, grupo ou detalhe da mutação.'
      ]
    },
    {
      versao: 'v2.1',
      titulo: 'Descanso curto/longo e Lista de Compras de ramos',
      novo: [
        'Controles de descanso curto e descanso longo para gerenciar pratos ativos, petiscos e duração na sessão.',
        'Lista de Compras automática de ramos faltantes para os pratos pendentes do Cardápio, com botão de copiar pronto para o chat.'
      ],
      alterado: [
        'Integração direta entre o estoque dos 8 ramos e o desconto automático ao adicionar pratos ao cardápio.'
      ]
    },
    {
      versao: 'v2.0',
      titulo: 'Modo Progressão, Talentos de Arquétipo e ferramentas de mesa',
      novo: [
        'Modo Progressão por nível (1–20) e arquétipo, exibindo só mutações, temperos e especialidades já liberadas pelo personagem.',
        'Suporte a Talentos de Arquétipo, Livro de Receitas (Favoritos), Controle do Grupo e Backup completo em .json.'
      ],
      alterado: [
        'Tabela de referência da classe atualizada acompanhando o nível selecionado.'
      ]
    },
    {
      versao: 'v1.1',
      titulo: 'PWA offline, partículas por aba e polimento visual',
      novo: [
        'Ícone, manifest PWA para uso sem internet e exemplos clicáveis nas buscas.',
        'Partículas animadas exclusivas para cada aba (Cozinha, Temperos e Despensa, Especialidades).'
      ],
      alterado: [
        'Paleta azul azulejo na aba Cozinha e ajustes de acabamento nos campos do Barril.'
      ]
    },
    {
      versao: 'v1.0',
      titulo: 'Primeira versão da Cozinha do Cozinheiro',
      novo: [
        'Cálculo completo de Refeições Mágicas, Petiscos, Mutações e Temperos Metamágicos do Guia de Xyleff Sualky (p. 28–42).',
        'Abas de Cozinha, Temperos e Despensa e Especialidades, Cardápio da sessão com link compartilhável e tema claro/escuro.'
      ],
      alterado: []
    }
  ];
