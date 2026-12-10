# Roadmap e Padrão de Versionamento

Este documento organiza como a **Cozinha do Cozinheiro** evolui, seguindo a mesma regra de versionamento da Calculadora do Forjador. A major (`X.0`) é o lançamento grande, trazendo mudanças de estrutura junto com os recursos novos. Os números menores (`.1` a `.9`) lapidam o ciclo em ordem fixa: primeiro estrutura, design e estabilidade; depois melhorias e integrações; por fim qualidade de vida, conteúdo novo e preparação para a próxima major.

## Regra dos números (`X.1` a `X.9` → `X+1.0`)

- `.1` — Código, organização interna e cobertura de testes
- `.2` — Design, responsividade no celular e acessibilidade
- `.3` — Estabilidade, persistência (`localStorage`, Backup `.json`), links e PWA
- `.4` — Melhorias nas ferramentas que já existem
- `.5` — Integrações entre blocos e entre as abas
- `.6` — Qualidade de vida e atalhos para usar mais rápido na mesa
- `.7` — Recursos menores novos que encaixam no fluxo atual
- `.8` — Conteúdo novo e opções de personalização
- `.9` — Estabilização geral e preparação do formato de dados para a próxima major
- `X+1.0` — Lançamento grande: mudança de estrutura ou forma de uso junto com o pacote de recursos novos da versão

Bugs urgentes que aparecerem no meio do caminho entram como patch (`3.6.1`, `3.7.1`...) sem bagunçar a ordem do ciclo.

---

## Ciclo atual: `v4.1` até `v5.0`

- [x] **v4.1 — Topo e barra do personagem alinhados com o Forjador**
  Lupa (`Ctrl+K`) ao lado do tema, botão Ficha mostrando o saldo da Carteira e barra do personagem sempre visível abaixo das abas, na mesma ordem do Forjador.

- [x] **v4.2 — Modo Editor na Enciclopédia, Caderno formatado e Guia visual**
  Modo Editor do Catálogo por mesa (lápis em cada criatura e mutação da Enciclopédia, sem mudar o nome do livro), Caderno com barra de formatação e Copiar notas, e botão Guia com tutorial em prints.
  - [x] **v4.2.1 (patch)** — Importar backup do Forjador pela ponte passa a trazer o desconto do Artesão e a Economia da campanha (antes voltavam para 20% e 1×). Botão `##` do Caderno igual ao do Forjador. Cache `cozinheiro-v4-2-1`.
  - [x] **v4.2.2 (patch)**: sete botões de baixar arquivo (pacote da Ponte, ficha .md, CSVs do Cardápio e da Despensa, JSON para VTT, pacote da Mesa e da Campanha) davam erro e não baixavam. Agora baixam.

As próximas versões do ciclo (`v4.3` a `v5.0`) ainda estão a definir.

---

## Ciclo anterior: `v3.1` até `v4.0`

### Entregas anteriores do ciclo (`v3.1` a `v3.5`)

- [x] **v3.1 — Cartão em 1 clique, Frascos do Mixologista, Forrageamento e Validade 24h**
  Botão `Cartão` direto no Cardápio e no Livro de Receitas, inventário de **Frascos Prontos** do Mixologista (ligado ao Barril Arcano, Condensado e Resumo p/ Mestre), guia rápido de **Forrageamento (p. 148)** com `+1 forrageado` na tabela dos 8 Ramos e selo de validade **24h** nos Petiscos do Cardápio.

- [x] **v3.2 — Impressão de mesa, Planejador de Banquete e Comparador**
  Folha limpa de impressão (`@media print` / PDF), **Planejador de Banquete** para alimentar `N` aliados na sessão e **Comparador A vs B** de dois pratos.

- [x] **v3.3 — Painéis vivos dos 4 Arquétipos**
  Sugestor de combinações do **Exótico** usando a Despensa + histórico do Menu do Caos, resumos táticos de **Açougueiro** e **Hell's Kitchen**, e alertas de compartimento prestes a encher (5 L) no **Barril Arcano**.

- [x] **v3.4 — Modo Combate (Turno do Cozinheiro)**
  Painel enxuto para o turno em luta (`Alt+B`): PV atual/máximo do **Mini Chef**, petiscos e frascos com `−1` rápido, buffs ativos do grupo com remoção rápida e toast clicável acima de modais abertos.

- [x] **v3.5 — Pacote Completo de Campanha, Estatísticas e Macros VTT**
  **Pacote Completo de Campanha** (todos os Personagens + todas as Mesas em 1 `.json` com checksum), **Estatísticas do Cozinheiro** e **Macros VTT** prontos para Roll20 / Foundry.

### Fechamento do ciclo (`v3.6` até `v4.0`)

- [x] **v3.6 — Qualidade de vida e atalhos na mesa**
  Editar sessões já salvas no Diário de Campanha, renomear/trocar cor e duplicar Personagens e Mesas existentes, mais ações na paleta `Ctrl+K` e menos cliques nos fluxos que mais se repetem na sessão.

- [x] **v3.7 — Recursos menores novos: Ponte Cozinheiro ↔ Forjador**
  Exportar e importar pacote comum (`bancada-pacote-v1`) compartilhando **Carteira (PO/PP/PC)**, **Estoque dos 8 Ramos (Herbalismo)** e **Regras da Casa compartilhadas** (Artesão e multiplicador de economia) entre Cozinheiro e Forjador.

- [x] **v3.8 — Conteúdo novo, personalização e revisão visual**
  Ícones culinários por formato e selo de arquétipo no **Cartão PNG**, revisão da barra do topo no celular (compacta e sem sobrecarga visual), contraste nos temas claro/escuro e navegação por teclado nos modais.

- [x] **v3.9 — Estabilização geral e ponte para a v4.0**
  Auditoria de `localStorage` com múltiplos personagens cheios, validação de Backup v2 / Pacote de Campanha / `?p=` em fichas grandes, organização da suíte de testes e preparação do contrato `cozinheiro-schema-v4` sem quebrar backups antigos.

### Major do ciclo

- [x] **v4.0 — Motor Portável, Bancada Multiversal e Consolidação (`.1` a `.5`)**
  Fecha o ciclo consolidando os cinco pilares da regra oficial (organização interna/testes `.1`, acabamento mobile/acessibilidade `.2`, estabilidade/storage/PWA `.3`, refino das ferramentas `.4` e integrações entre blocos/abas `.5`) junto com o lançamento grande: **Modo Embutido (`?embed=1`)** com protocolo `postMessage` para o site unificado do *Segredos do Multiverso* e **Transferência entre Personagens locais** (ouro, pratos e frascos).

---

## Ciclo anterior: `v2.5` até `v3.0`

- [x] **v2.5 — Base, modularização e testes**
- [x] **v2.6 — Backup seguro, Diagnóstico e links blindados**
- [x] **v2.7 — Carteira, Caderno e Mesa rápida**
- [x] **v2.8 — Visual, celular e atalhos**
- [x] **v2.9 — Cartão PNG, Enciclopédia e Regras da Casa**
- [x] **v3.0 — Personagens, Mesas e Campanha**
