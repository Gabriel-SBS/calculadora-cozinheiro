# Cozinha do Cozinheiro

Fiz esta calculadora para mesas de D&D 5e que usam a classe **O Cozinheiro**, do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus (p. 28–42). Na hora de preparar um prato no meio do descanso, conferir limite de mutações por nível, somar ramos dos Temperos Metamágicos, calcular a CD de Degustação e controlar o teto diário do Barril Arcano toma tempo demais. A calculadora resolve essas contas direto no navegador e mostra a página do livro para cada regra.

**Usar online:** https://gabriel-sbs.github.io/calculadora-cozinheiro/

É um único arquivo `index.html`, sem instalação e sem dependências externas. Dá para abrir direto do computador ou hospedar no GitHub Pages; depois da primeira visita, o `sw.js` e o `manifest.webmanifest` guardam a página para abrir mesmo sem internet e avisam quando sair uma atualização nova. Não há rolagem automática de dados na página, porque na mesa presencial ou no Discord fica melhor rolar na vista do Mestre.

## Como usar

No topo da página ficam as três abas e o controle de **Progressão** (ligado por padrão). Com a Progressão ligada, a tela mostra só o que o seu personagem já liberou no nível atual, sem poluir com arquétipos ou graus futuros. Se quiser consultar tudo de uma vez, basta desligar o switch no topo.

- **Cozinha:** montagem de Refeições Mágicas, Petiscos Mágicos, Bebidas Mágicas (Mixologista nv. 10+) e alimentos comuns ou poções temperadas (p. 32), com as 21 mutações da Gastronomia Monstruosa (13 benéficas, 7 maléficas e *Crème de la Crème* no 20º nível), Temperos Metamágicos e escalas por nível.
- **Temperos e Despensa:** calculadora isolada dos 11 Temperos Metamágicos (atalhos de `1`, `3`, `5` e `10` doses, escolha dos 3 ramos do *Néctar do Desejo*, desconto de 20% do talento *Artesão* e desconto direto no estoque), **Estoque dos 8 Ramos** (com botão *Kit nv. 1* e **Lista de compras para o Cardápio** já abatendo o que você tem em estoque), **Despensa de Criaturas** abatidas (com busca das 308+ criaturas no cadastro preenchendo tamanho e tipo sozinha, busca por nome ou característica, filtro por tipo, edição de notas e *Kit nv. 1* de carnes) e a tabela dos 8 Ramos (p. 148).
- **Especialidades:** ferramentas dos quatro arquétipos da classe (Mixologista, Exótico, Açougueiro e Hell's Kitchen). Tanto *Temperos e Despensa* quanto *Especialidades* exibem uma barra rápida no topo com o nível e arquétipo atuais para consulta sem voltar à aba Cozinha.

Na aba **Cozinha**:

1. Informe o **Nível** (1 a 20), o **Mod. de Constituição** e o **Arquétipo** (liberado no 3º nível). Dá para abrir **Iniciado em Magia** (p. 30) para consultar a CD e o ataque mágico (INT ou SAB). Quem usa só o talento **Iniciado em Cozinha Mágica** (p. 215) liga a chave correspondente para travar em `1d4` petiscos e mutações Fracas, mantendo 1 tempero a partir do 2º nível.
2. Escolha o **Formato** (*Refeição*, *Petiscos*, *Bebida* ou *Comum / Poção*). Para pratos mágicos, você pode buscar entre as **308 criaturas do SRD 5.1 em português** (com busca também em inglês, já excluindo Constructos e Mortos-Vivos), que preenchem tamanho, tipo, sugerem mutações clicáveis da ficha e podem ir direto para a Despensa em um clique. Se a mesa usar monstros próprios, o bloco **Criaturas Homebrew** permite cadastrar, editar, usar na mesma busca e exportar ou importar em `.json`. Também há um botão **Limpar prato** para começar outra receita sem mexer no nível, no arquétipo ou no Barril. No 7º nível, *Petiscos* abre o campo de infusão de **Buffet** ou **Debuffet**. No **Exótico**, os tipos de criatura somam *Mestre das Combinações* (nv. 6) ou *Gororoba* (nv. 14) e liberam a **Cozinha do Caos** (nv. 10) a 0 PO escolhendo o número rolado no `1d12`. No **Hell's Kitchen** (nv. 10+), aparece a chave do **Defumador** para refeições de Corruptor.
3. Em **Mutações**, busque pelo nome, grau ou categoria e anote o detalhe de cada efeito (tipo de dano, perícia, sentido ou TR). A calculadora confere os limites do nível, a ampliação da *Essência Mutagênica*, a segunda mutação Forte do *Fermento Arcanogástrico* e a duração.
4. Em **Temperos Metamágicos** (nv. 2+, até 2 com *Spice Bae* no nv. 9), adicione os temperos do prato e escolha se vai comprar os ramos (com ou sem *Artesão*), usar ramos forrageados ou descontar do seu estoque.
5. No painel lateral (ou na barra fixa do rodapé no celular), aparecem a **CD de Degustação**, o custo em PO, PP e PC (com mínimo de 1 PC) e o resumo pronto para copiar pro Discord ou WhatsApp.

Os dados ficam salvos no navegador e dá para exportar ou importar um backup `.json` v2 no rodapé, com prévia por bloco, opção de **Mesclar** (sem apagar o que você já tem) ou **Substituir**, validação por checksum e um **Ponto de Recuperação** salvo antes de ações destrutivas. O rodapé também traz a janela **Diagnóstico** (uso do navegador por bloco, restaurar ponto de recuperação, verificar e reparar dados ou limpar só a sessão) e **O que tem de novo** com o histórico de versões. No topo do perfil ficam os botões de **Descanso curto** e **Descanso longo**, que recuperam usos de arquétipo, avançam 1 dia no Barril e no Condensado, limpam buffs expirados e lembram da validade de 24h dos petiscos.

No topo da página ficam os botões de **Personagens e Mesas** (`Alt+P` — múltiplos perfis independentes com cor, **Mesas locais** compartilhando Criaturas Homebrew e Regras da Casa, **Pacote da Mesa `.json`**, link de personagem `?p=`, **Cartão PNG do Personagem** e trava contra conflito entre abas), **Iniciar/Encerrar Sessão** (gera resumo automático no **Diário de Campanha** pronto pro Discord), **Ficha** (`Alt+F` — reunindo **Carteira PO/PP/PC**, **Efeitos Ativos no Grupo**, **Caderno da Cozinha**, **Diário de Campanha**, **Economia de Ação**, **Regras da Casa** e **Tabela 1–20**), **Enciclopédia** (explorador das 308+ criaturas integrado à Despensa + as 21 mutações), **Resumo p/ Mestre** (`Alt+R`) e **O que tem de novo**. No painel lateral de resultado, o botão **Cartão PNG** gera uma carta visual 2× HD do prato (5 temas e 6 cores) com **Copiar imagem** e exportação **JSON (VTT)** para Foundry/Roll20. Também dá para abrir a paleta de comandos com `Ctrl+K`, trocar de aba com `1`–`3`, focar a busca com `/` ou conferir todos os atalhos teclando `?`. Na aba Cozinha ficam o **Livro de Receitas** (com busca e botão **+ Cardápio**) e o **Cardápio da sessão** (limite de refeições ativas igual ao BP ou ajustado nas Regras da Casa, entrega direta pro grupo, fracionamento em petiscos, conclusão integrada com 1 *Desfazer* e CSV); no rodapé há o download da **Ficha (`.md`)** para Obsidian/Notion. Links da Calculadora do Forjador ou endereços cortados são ignorados com um aviso para não misturar estados.

## Especialidades e talentos de arquétipo

A partir do 4º nível, o bloco **Talentos de Arquétipo** no perfil dá suporte a **Arquétipo Extra** (p. 211, libera só a habilidade de nv. 3 de outro arquétipo), **Arquétipo Versátil** (p. 211, troca uma habilidade de nv. 6, 10 ou 14 por uma de nível inferior de outro arquétipo) e **Dádiva Épica: Arquétipo Duplo** (p. 214, nv. 19+, libera um segundo arquétipo completo).

- **Mixologista (p. 37–38):** **Barril Arcano de Destilação** sob demanda (abre os compartimentos conforme você usa, até 8 de 5 L), predefinições de líquidos do D&D 5e, seletor **PO / PP / PC**, limite compartilhado de **50 PO/dia**, trava de **3 L/dia** para líquidos baratos, peso em kg (`1 kg/L`), controle de **downtime ("Avançar dias")** com **PO acumulado** para venenos caros, suporte a **Bebidas Mágicas** (1 dia por compartimento no nv. 10) e acompanhamento de dias do **Condensado Arcano** (nv. 6).
- **Exótico (p. 35–36):** ficha completa do **Mini Chef** (CA `10 + BP`, PV `5 × nível`, atributos, Mordida, vínculo telepático e vinculação do prato com mutações herdadas, pronta para copiar pro Discord) e tabela clicável do **Menu do Caos** (nv. 10) para consultar o resultado do `1d12` rolado na mesa.
- **Açougueiro (p. 35) e Hell's Kitchen (p. 38–39):** habilidades ativas do nível com marcadores de usos por descanso curto e longo (*Esquentar Metal*, *Demonologia*, *Defumador* e *Cozinha de Mefistófeles*).

## Aparência

No topo da página ficam três controles:

- **Tema (lua / sol):** alterna entre modo diurno e noturno com transição em onda (instantânea se o sistema estiver com "reduzir movimento" ativado).
- **Progressão:** mostra só os recursos liberados para o nível e arquétipo atuais ou abre tudo para consulta.
- **Modo fogão / temperos / barril:** liga a animação ambiente no fundo (azulejos azuis com utensílios na Cozinha, especiarias em Temperos e Despensa, e bolhas com brilhos arcanos em Especialidades). Vem desligado por padrão e não altera nenhuma conta.

## Como montar o arquivo e rodar os testes

O `build.py` junta os módulos de `src/` no `index.html` único, seguindo a separação em quatro camadas da Calculadora do Forjador (`data/`, `core/`, `regras/` e `ui/`). Os arquivos compartilhados (`core/`, `data/ramos.js`, `regras/comum.js`, `ui/controles.js` e `ui/tema.js`) são os mesmos da Forja.

```bash
python build.py
node --test tests/cozinheiro.test.js
node tests/e2e.js
```

## Limites

A calculadora segue as regras do livro completo de 239 páginas (p. 28–42, 148–150, 211, 214 e 215). O que o Guia deixa a critério do Mestre, como efeitos específicos de um monstro fora da lista ou o volume por frasco no Barril Arcano, fica aberto para combinar na mesa.

---

Conteúdo de fã, não oficial. *Dungeons & Dragons* é marca da Wizards of the Coast. A classe O Cozinheiro e as regras de Herbalismo são do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus.
