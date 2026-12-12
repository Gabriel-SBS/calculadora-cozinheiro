  // Histórico de atualizações exibido no modal "O que tem de novo".
  // Ao lançar uma nova versão, basta adicionar um objeto no topo desta lista
  // e atualizar NOVIDADES_VERSAO — o selo e o aviso de novidade mudam sozinhos.
  var NOVIDADES_VERSAO = 'v4.5.1';

  var NOVIDADES = [
    {
      versao: 'v4.5.1',
      titulo: 'Prints do Guia no mesmo padrão',
      alterado: [
        'O primeiro print do Guia foi refeito com o botão Mais, no mesmo padrão de marcações das três calculadoras.'
      ]
    },
    {
      versao: 'v4.5',
      titulo: 'Botões que respondem e menos coisa na tela',
      novo: [
        'Ao salvar, anotar ou adicionar algo, o botão dá um pulso e fica verde por um instante, para você saber que gravou.',
        'A Ficha, as Novidades e as outras janelas crescem a partir do botão que você tocou. Atrás delas o fundo escurece e fica borrado. Abrindo pelo teclado, a janela aparece direto, sem animação.',
        'No fim da página a rolagem estica um pouco e volta.',
        'Copiar resultado, Cartão PNG, Banquete, Comparar e Copiar link foram para o botão Mais. Adicionar ao cardápio continua à vista.'
      ],
      alterado: [
        'Troca de aba e itens da lista aparecem na hora, sem animação, porque você usa isso o tempo todo.',
        'No celular, os botões de + e − e as caixinhas de marcar ficaram com área de toque maior.',
        'O ícone de Copiado e o do tema claro e escuro trocam com um leve desfoque.'
      ]
    },
    {
      versao: 'v4.4',
      titulo: 'Menu do Caos e petiscos com dado, e rolagem para o Discord',
      novo: [
        'Menu do Caos (d12): role aqui ou digite o número, na refeição e na consulta das Especialidades. O tempero sorteado já fica marcado; no 12 você escolhe qualquer um.',
        'Petiscos fracionados: botão Rolar ao lado do contador soma os d4 e anota quantos petiscos rendeu.',
        'Todo botão Rolar copia o resultado pronto para colar no Discord, com cada dado e o total (ex.: 🎲 Menu do Caos: 1d12 = 7 → Essência Curativa). O botão mostra Copiado por um instante.'
      ]
    },
    {
      versao: 'v4.3.1',
      titulo: 'Talentos pelo nível de personagem',
      alterado: [
        'Arquétipo Extra e Cozinheiro de Invocação pedem nível 4 de personagem, não de Cozinheiro (p. 211-212). Quem é multiclasse já pode marcar: Invocação a partir do 1º nível de Cozinheiro, Arquétipo Extra assim que tiver arquétipo (3º). O nível total você confere na ficha.'
      ]
    },
    {
      versao: 'v4.3',
      titulo: 'Ramos iguais nas três, com Forragear e Herbolário',
      novo: [
        'Estoque dos 8 Ramos aberto, igual nas três calculadoras, com a Tabela dos 8 numa gaveta logo abaixo.',
        'Forragear: digite o d20 que tirou na mesa ou role no app, veja a cor e some 2 ramos no estoque, com Desfazer.',
        'Herbolário do dia: role a loja (cada lote é um d20 para a cor e um d4 para a quantidade) ou anote os lotes tirados na mesa. Comprei leva o lote para o estoque; o pagamento você lança na Carteira.',
        'O +1 forrageado da tabela virou +2 em cada cor do estoque, como manda o Guia (p. 148).',
        'Fermento Arcanogástrico nos níveis 1 a 4: libera só uma mutação Média, como diz o livro (p. 32). Antes o app abria o grau Médio inteiro.'
      ]
    },
    {
      versao: 'v4.2.3',
      titulo: 'Ícone e instalação no celular',
      alterado: [
        'Agora dá para instalar no celular pelo Chrome (Instalar app), não só criar atalho. O app ganhou ícone próprio na tela inicial, na aba do navegador e no iPhone.'
      ]
    },
    {
      versao: 'v4.2.2',
      titulo: 'Downloads voltando a funcionar',
      alterado: [
        'Sete botões de baixar arquivo davam erro e não baixavam nada: o pacote da Ponte, a ficha em .md, os CSVs do Cardápio e da Despensa, o JSON do prato para VTT, o pacote da Mesa e o pacote da Campanha. Agora os sete baixam normalmente.',
        'Cache offline atualizado para cozinheiro-v4-2-2.'
      ]
    },
    {
      versao: 'v4.2.1',
      titulo: 'Ponte com o Forjador lendo as Regras da Casa certas',
      alterado: [
        'Importar um backup do Forjador pela ponte agora traz o desconto do Artesão e a Economia da campanha que estavam nele. Antes os dois voltavam para o padrão do Guia (20% e 1×) sem avisar.',
        'O botão ## do Caderno agora transforma um título # em subtítulo ##, igual à Oficina do Forjador.',
        'Cache offline atualizado para cozinheiro-v4-2-1.'
      ]
    },
    {
      versao: 'v4.2',
      titulo: 'Modo Editor na Enciclopédia, Caderno formatado e Guia visual',
      novo: [
        'Modo Editor por mesa: ligue na aba Mesas locais (dentro de Personagens & Mesas) para liberar um ícone de lápis em cada criatura e mutação da Enciclopédia. Dá para mudar grau, duração, preço de tempero ou acrescentar regras da mesa sem mudar o nome do livro, e restaurar ao padrão em um clique.',
        'Caderno da Cozinha com barra de formatação (negrito, itálico, títulos, listas, citações e quebra de linha), Enter automático em listas, Ctrl+B/Ctrl+I, botão Visualizar e Copiar notas.',
        'Botão Guia no topo (e no Ctrl+K): tutorial com prints mostrando onde fica cada recurso e um botão para ir direto até ele.'
      ],
      alterado: [
        'Cache offline atualizado para cozinheiro-v4-2.'
      ]
    },
    {
      versao: 'v4.1',
      titulo: 'Topo e barra do personagem alinhados com o Forjador',
      novo: [
        'Botão de lupa (Ctrl+K) no canto superior direito, ao lado do tema, igual à Calculadora do Forjador.',
        'Botão Ficha em destaque na barra do personagem já exibindo o saldo atual da Carteira (PO/PP/PC).'
      ],
      alterado: [
        'Linha do título limpa (apenas ícone, título e Novidades) e barra do personagem sempre visível abaixo das abas, reunindo Personagem, Nível, Arquétipo, BP, Descansos, Ficha, Resumo p/ Mestre, Sessão, Combate e Enciclopédia na mesma ordem do Forjador, mantendo as cores originais do Cozinheiro.'
      ]
    },
    {
      versao: 'v4.0',
      titulo: 'Motor Portável, Bancada Multiversal e Transferência entre Personagens',
      novo: [
        'Modo Embutido (?embed=1) e protocolo postMessage (bancada:pronto, bancada:tema, bancada:abrir-aba e bancada:pedir-resumo) para rodar a Cozinha do Cozinheiro integrada dentro do site unificado do Segredos do Multiverso / Bancada Multiversal.',
        'Transferência de ouro (PO), pratos do Cardápio e Frascos Prontos entre Personagens locais dentro da janela Personagens & Mesas, registrando a movimentação nos dois lados com Desfazer.'
      ],
      alterado: [
        'Fecha o ciclo v3.1–v4.0 com a arquitetura modular pronta, testes unitários e E2E, ajustes de celular, schema v4 e ponte com a Oficina do Forjador.'
      ]
    },
    {
      versao: 'v3.9',
      titulo: 'Estabilização geral, auditoria de armazenamento e ponte para a v4.0',
      novo: [
        'Contrato de dados cozinheiro-schema-v4 carimbado no Backup v2 (mantendo 100% de compatibilidade com backups antigos v1/v2/v3).',
        'Medidor de cota do localStorage no Diagnóstico mostrando percentual usado sobre 5 MB e versão do schema ativo.'
      ],
      alterado: [
        'Teste de carga com 12 personagens completos e 3 mesas checando checksum, tamanho do backup e ida e volta de links ?p=.'
      ]
    },
    {
      versao: 'v3.8',
      titulo: 'Ícones culinários no Cartão PNG, barra compacta no celular e contraste',
      novo: [
        'Ícones vetoriais culinários por formato (panela, petiscos, cálice arcano e pilão), selo de arquétipo no topo e campo de assinatura opcional no rodapé do Cartão PNG 2× HD.'
      ],
      alterado: [
        'Barra do topo mais compacta em telas de celular (≤ 640 px) e contraste reforçado nos selos de Validade 24h, Regras da Casa e Modo Sessão tanto no tema claro quanto no escuro.'
      ]
    },
    {
      versao: 'v3.7',
      titulo: 'Ponte Cozinheiro ↔ Forjador (bancada-pacote-v1)',
      novo: [
        'Bloco Ponte Bancada Multiversal dentro do Diagnóstico (e na paleta Ctrl+K) para exportar e importar Carteira (PO, PP e PC), Estoque dos 8 Ramos e Regras de Economia/Artesão entre a Cozinha do Cozinheiro e a Calculadora do Forjador.',
        'Suporte a Mesclar (somando moedas e ramos sem apagar o que já está salvo) ou Substituir, com Ponto de Recuperação automático e Desfazer.'
      ],
      alterado: []
    },
    {
      versao: 'v3.6',
      titulo: 'Qualidade de vida e atalhos na mesa',
      novo: [
        'Edição inline de sessões já salvas no Diário de Campanha (título e notas com Desfazer).',
        'Botões Editar (renomear e trocar cor com Desfazer) e Duplicar em cada Personagem, além de Renomear nas Mesas locais.',
        'Novos atalhos rápidos na paleta Ctrl+K: Estatísticas, Mesas locais, Adicionar prato ao Cardápio, Copiar prato e Limpar prato atual.'
      ],
      alterado: [
        'Roadmap atualizado para seguir a mesma regra oficial de numeração (.1 a .9 → X+1.0) da Calculadora do Forjador.'
      ]
    },
    {
      versao: 'v3.5',
      titulo: 'Pacote Completo de Campanha, Estatísticas e Macros VTT',
      novo: [
        'Pacote Completo de Campanha (.json) na janela Personagens & Mesas para exportar e importar todos os Personagens e todas as Mesas de uma vez, com validação por checksum, Ponto de Recuperação e Desfazer.',
        'Bloco Estatísticas do Cozinheiro dentro da Ficha resumindo sessões jogadas, ganhos/gastos na Carteira, estoques, criatura mais usada e mutação favorita.',
        'Botões Macro Roll20 e Macro Foundry dentro do Cartão do Prato para copiar comandos prontos de Degustação direto pro VTT.'
      ],
      alterado: []
    },
    {
      versao: 'v3.4',
      titulo: 'Modo Combate — Turno do Cozinheiro (Alt+B)',
      novo: [
        'Janela Modo Combate no topo (atalho Alt+B e paleta Ctrl+K) reunindo o que muda rodada a rodada: PV atual/máximo do Mini Chef (com −1, −5, +5 e Curar total), Petiscos e Frascos Prontos com −1 rápido e Efeitos Ativos no Grupo com limpeza em 1 clique, tudo com Desfazer.'
      ],
      alterado: []
    },
    {
      versao: 'v3.3',
      titulo: 'Painéis vivos dos 4 Arquétipos',
      novo: [
        'Exótico: botão "Sugerir combinação da Despensa" cruzando as carnes estocadas por tipo distinto (com aplicação direta na Cozinha) e histórico dos últimos resultados do Menu do Caos (1d12).',
        'Mixologista: alertas automáticos no Barril Arcano quando algum compartimento já atingiu 5 L ou vai encher no próximo dia de downtime.',
        'Açougueiro e Hell\'s Kitchen: cartões táticos vivos já preenchidos com seu nível, BP e CD de Degustação atuais.'
      ],
      alterado: []
    },
    {
      versao: 'v3.2',
      titulo: 'Impressão de mesa, Planejador de Banquete e Comparador A vs B',
      novo: [
        'Botão Imprimir / PDF na Ficha (e na paleta Ctrl+K) gerando uma folha limpa de mesa (@media print) com Perfil, Cardápio, Efeitos no Grupo, Estoque de Ramos, Frascos Prontos e Caderno.',
        'Planejador de Banquete no painel de resultado para calcular lotes, porções da Despensa, ramos faltantes e custo para alimentar N aliados de uma vez, já enviando pro Cardápio com Desfazer.',
        'Comparador A vs B para fixar um prato de referência e comparar CD, custo em ramos, mutações, temperos e duração lado a lado com o prato atual.'
      ],
      alterado: []
    },
    {
      versao: 'v3.1',
      titulo: 'Cartão em 1 clique, Frascos do Mixologista, Forrageamento e Validade 24h',
      novo: [
        'Botão Cartão direto em cada item do Cardápio e do Livro de Receitas para gerar PNG 2× HD ou JSON (VTT) sem recarregar o prato no formulário.',
        'Inventário de Frascos Prontos no Mixologista (ligado ao Retirar do Barril Arcano e ao Condensado pronto), com contador −1 usado, peso em kg, Backup v2 e menção automática no Resumo p/ Mestre.',
        'Botão +1 forrageado em cada linha da tabela dos 8 Ramos (p. 148) somando direto no estoque com Desfazer.'
      ],
      alterado: [
        'Petiscos não consumidos no Cardápio agora exibem selo de Validade 24h e botão para limpar petiscos vencidos em 1 clique (com Desfazer).'
      ]
    },
    {
      versao: 'v3.0',
      titulo: 'Personagens, Mesas locais, Modo Sessão e Diário de Campanha',
      novo: [
        'Múltiplos Personagens com placa de cor (botão no topo ou Alt+P), cada um com sua Carteira, Despensa, Ramos, Cardápio, Receitas, Caderno e Diário independentes, além de trava automática entre abas abertas.',
        'Mesas locais compartilhando Criaturas Homebrew e Regras da Casa entre personagens, com exportação e importação do Pacote da Mesa (.json) e link compartilhável de personagem (?p=).',
        'Modo Sessão (Iniciar/Encerrar sessão no topo ou na Ficha) comparando início e fim automaticamente e salvando o resumo no Diário de Campanha pronto para copiar pro Discord.',
        'Cartão PNG 2× HD do Personagem acessível pelo menu de Personagens ou pela paleta Ctrl+K.'
      ],
      alterado: [
        'Fecha a paridade de arquitetura com a Calculadora do Forjador v9.1, pronta para o futuro Hub Multi-Classes.'
      ]
    },
    {
      versao: 'v2.9',
      titulo: 'Cartão PNG 2× HD, Enciclopédia e Regras da Casa',
      novo: [
        'Cartão PNG 2× HD do Prato (botão no painel de resultado e na paleta Ctrl+K) com 5 temas (Cozinha, Temperos, Especialidades, Pergaminho e Carta Mítica), 6 cores de destaque, Baixar PNG, Copiar imagem pro Discord e exportar JSON (VTT).',
        'Enciclopédia de Criaturas & Mutações no topo: explora todas as 308+ criaturas (SRD e Homebrew) com filtro por tipo, tamanho e "Só na Despensa" (mostrando porções restantes), botões Cozinhar com esta e + Despensa, além da aba das 21 mutações.',
        'Bloco Regras da Casa dentro da Ficha (100% igual ao Guia por padrão, com selo discreto no topo quando alterado): desconto Artesão, economia da campanha, volume padrão do frasco no Barril, limites diários do Barril e limite de refeições ativas.'
      ],
      alterado: [
        'As Regras da Casa entram no Backup v2 e no Diagnóstico para viajar junto com o resto da campanha.'
      ]
    },
    {
      versao: 'v2.8',
      titulo: 'Ficha do Cozinheiro (Alt+F), Paleta Ctrl+K, menus e celular',
      novo: [
        'Janela Ficha do Cozinheiro no topo (atalho Alt+F, ou Alt+C direto na Carteira) com Carteira, Efeitos no Grupo, Caderno, Economia de Ação e Tabela 1–20. A aba Cozinha ficou só para montar pratos.',
        'Paleta de comandos (Ctrl+K) para navegar entre abas, abrir blocos da Ficha, copiar Resumo p/ Mestre ou rodar descansos sem tirar a mão do teclado.',
        'Atalhos de teclado (1, 2, 3, /, Alt+F, Alt+C, Alt+R, Ctrl+K) e janela de consulta no rodapé ou teclando ?.'
      ],
      alterado: [
        'Listas de seleção do dia a dia agora usam o menu customizado no tema do site, e o Barril Arcano troca o seletor de moeda por botões PO / PP / PC.',
        'Ajustes de celular e acessibilidade: abas fixas só acima de 640 px, botões de quantidade maiores no toque, foco visível padronizado, respeito a movimento reduzido e avisos com Desfazer flutuando acima de janelas abertas.'
      ]
    },
    {
      versao: 'v2.7',
      titulo: 'Carteira, Caderno da Cozinha e Mesa rápida',
      novo: [
        'Carteira (PO, PP e PC) ligada às 3 abas: ajuste rápido (+10/+25/+50/além de gastos), dividir saque (÷2 a ÷6), converter troco, histórico filtrável e botões diretos para pagar ramos do prato, comprar faltantes da Lista de Compras, criar Barril Arcano (50 PO) e criar Mini Chef (25 PO).',
        'Caderno da Cozinha e Campanha com anotações livres e checklist rápido, incluído no backup .json e no Diagnóstico.',
        'Botão Resumo p/ Mestre no topo (copia nível, CD, ouro, cardápio pendente, efeitos no grupo, Barril/Condensado e lembretes pro Discord em 1 clique).',
        'Exportação da Ficha completa em Markdown (.md) no rodapé e exportação em CSV no Cardápio e na Despensa.'
      ],
      alterado: [
        'Botão Concluir tudo no Cardápio desconta Carteira/Ramos/Despensa, serve no grupo (se houver 1 aliado) e marca o prato consumido com um único Desfazer.',
        'Filtros no Estoque dos 8 Ramos (Todos, Na mochila e Faltam p/ Cardápio) e botão + Cardápio direto nos itens do Livro de Receitas.'
      ]
    },
    {
      versao: 'v2.6',
      titulo: 'Backup seguro, Diagnóstico e links blindados',
      novo: [
        'Backup .json v2 com validação por checksum, janela de prévia por bloco e opção de Mesclar (soma estoque de ramos e junta listas sem apagar o que você já tem) ou Substituir, sempre com Desfazer.',
        'Ponto de Recuperação automático salvo antes de importar backup, restaurar padrão, reparar dados ou limpar a sessão.',
        'Janela Diagnóstico no rodapé mostrando quanto cada bloco ocupa no navegador, estado do Ponto de Recuperação, contagem de erros na sessão e os botões Verificar e reparar e Limpar só a sessão.'
      ],
      alterado: [
        'Abrir um link ?s= agora guarda sua conta anterior e mostra o botão Voltar à minha conta no aviso; links ?l= somam os pratos ao seu Cardápio com Desfazer em vez de apagar o que já estava lá.',
        'Links quebrados ou cortados mostram aviso claro e limpam o endereço, e copiar um link acima de 4.000 caracteres avisa para preferir o backup .json.'
      ]
    },
    {
      versao: 'v2.5',
      titulo: 'Base atualizada, modo offline melhorado e mais testes',
      novo: [
        'Barra discreta de atualização quando sai versão nova do site (com botão Depois), junto com o arquivo manifest.webmanifest próprio.',
        'Aviso na tela se o navegador bloquear ou lotar o armazenamento local ao salvar.'
      ],
      alterado: [
        'Corrigi um erro na barra rápida de perfil ao calcular o BP nas abas Temperos e Despensa e Especialidades.',
        'Sincronizei o núcleo compartilhado com a Calculadora do Forjador e dividi a interface da Cozinha em módulos menores (homebrew, mesa e backup).',
        'Ampliei a suíte de testes unitários com checagem de integridade entre HTML e JavaScript e adicionei testes ponta a ponta no navegador.'
      ]
    },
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
