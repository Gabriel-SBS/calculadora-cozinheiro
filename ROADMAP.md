# Roadmap e Padrão de Versionamento

Este documento organiza como a **Cozinha do Cozinheiro** evolui daqui para frente, trazendo para a classe as melhorias que amadureceram na Calculadora do Forjador (da v7.5 até a v9.1) e preparando as duas ferramentas para o futuro Hub Multi-Classes do *Guia de Xyleff Sualky*.

---

## Ciclo atual: `v2.5` até `v3.0`

### Bloco 1: Base, estabilidade e testes

- [x] **v2.5 — Base, modularização e testes**
  Sincronizar o núcleo compartilhado com o Forjador (`core/util.js` com `safeStorageSet` e `baixarArquivo`, `core/combo.js`, `core/menu-sel.js`), criar `manifest.webmanifest`, atualizar `sw.js` com barra de atualização discreta, dividir `src/ui/cozinha.js` (extraindo `homebrew.js`, `mesa.js` e `backup.js`), ampliar testes unitários (incluindo integridade HTML/JS e `build.py`) e adicionar suíte E2E no Playwright (`tests/e2e.js`).

- [x] **v2.6 — Backup seguro, Diagnóstico e links blindados**
  Backup `.json` v2 com prévia por bloco, opção de **Mesclar** sem apagar dados existentes, validação/checksum, **Ponto de Recuperação** automático, modal **Diagnóstico** no rodapé e blindagem de links `?s=` e `?l=` (com *Voltar à minha conta* e soma ao Cardápio com *Desfazer*).

### Bloco 2: Mesa rápida, visual e recursos culinários

- [x] **v2.7 — Carteira, Caderno e Mesa rápida**
  Carteira (PO, PP e PC) integrada às 3 abas (compra de ramos, Barril Arcano, Mini Chef, ajuste rápido, dividir saque e converter troco), Caderno da Cozinha/Campanha, botão **Resumo p/ Mestre** (Discord), conclusão integrada no Cardápio, filtros nos 8 Ramos, botão `+ Cardápio` no Livro de Receitas, exportação Ficha `.md` e CSV.

- [x] **v2.8 — Visual, celular e atalhos**
  Menu customizado (`menu-sel.js`) nas listas do dia a dia, moeda em botões `PO / PP / PC` no Barril, abas mais enxutas com janela **Ficha (`Alt+F`)**, paleta `Ctrl+K`, janela de atalhos (`?`) e revisão mobile/acessibilidade.

- [x] **v2.9 — Cartão PNG, Enciclopédia e Regras da Casa**
  Cartão PNG 2× HD do Prato (temas das 3 abas + Pergaminho/Carta Mítica, Copiar imagem e JSON VTT), Enciclopédia de Criaturas & Mutações integrada à Despensa e bloco **Regras da Casa** (Artesão, economia, volume do frasco e limites do Barril).

### Major do ciclo

- [x] **v3.0 — Personagens, Mesas e Campanha**
  Múltiplos Personagens e Mesas locais (com trava entre abas, Pacote da Mesa e link `?p=`), Modo Sessão com resumo automático, Diário de Campanha e Cartão PNG do Personagem — fechando a paridade de arquitetura com o Forjador v9.1.

---

## Ciclo atual: `v3.1` até `v4.0`

### Bloco 1: Mesa rápida e ferramentas de preparo

- [x] **v3.1 — Cartão em 1 clique, Frascos do Mixologista, Forrageamento e Validade 24h**
  Botão `Cartão` direto no Cardápio e no Livro de Receitas, inventário de **Frascos Prontos** do Mixologista (ligado ao Barril Arcano, Condensado e Resumo p/ Mestre), guia rápido de **Forrageamento (p. 148)** com `+1 forrageado` na tabela dos 8 Ramos e selo de validade **24h** nos Petiscos do Cardápio.

- [x] **v3.2 — Impressão de mesa, Planejador de Banquete e Comparador**
  Folha limpa de impressão (`@media print` / PDF), **Planejador de Banquete** para alimentar `N` aliados na sessão e **Comparador A vs B** de dois pratos.

### Bloco 2: Profundidade dos Arquétipos e Combate

- [x] **v3.3 — Painéis vivos dos 4 Arquétipos**
  Sugestor de combinações do **Exótico** usando a Despensa + histórico do Menu do Caos, resumos táticos de **Açougueiro** e **Hell's Kitchen**, e alertas de compartimento prestes a encher (5 L) no **Barril Arcano**.

- [ ] **v3.4 — Modo Combate (Turno do Cozinheiro)**
  Painel enxuto para o turno em luta (`Alt+B`): PV atual/máximo do **Mini Chef**, petiscos e frascos com `−1` rápido, usos de arquétipo e buffs ativos do grupo com remoção rápida.

### Bloco 3: Campanha completa e Bancada Multiversal

- [ ] **v3.5 — Pacote Completo de Campanha, Estatísticas e Macros VTT**
  **Pacote Completo de Campanha** (todos os Personagens + todas as Mesas em 1 `.json` com checksum), **Estatísticas do Cozinheiro** e **Macros VTT** prontos para Roll20 / Foundry.

- [ ] **v4.0 — Motor Portável e Ponte com a Bancada Multiversal**
  Contrato de dados padronizado (`schema v4`), **Modo Embutido (`?embed=1`)** com sincronização via `postMessage` para o site unificado, **Ponte Cozinheiro ↔ Forjador** (Carteira, 8 Ramos e Regras da Casa compartilhadas) e revisão final de acessibilidade e testes.
