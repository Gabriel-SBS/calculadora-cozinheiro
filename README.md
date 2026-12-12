# Cozinha do Cozinheiro

Fiz esta ferramenta para mesas de D&D 5e que usam a classe O Cozinheiro, do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus (p. 28 a 42). Preparar um prato no meio do descanso, conferir limite de mutações por nível, somar ramos dos Temperos Metamágicos, calcular a CD de Degustação e controlar o teto diário do Barril Arcano toma tempo demais no papel. A página resolve essas contas no navegador e indica a página do livro para cada regra.

Usar online: https://gabriel-sbs.github.io/calculadora-cozinheiro/

É um único arquivo `index.html`, sem instalação nem dependências externas. Dá para abrir direto do computador ou usar no GitHub Pages. Depois da primeira visita, o `sw.js` e o `manifest.webmanifest` guardam a página para abrir sem internet e avisam quando sai versão nova. Cada dado pode ser rolado no app ou digitado com o número da mesa: o Menu do Caos, os petiscos fracionados, o Forragear e o Herbolário do dia. Rolando no app, o resultado já vai copiado com cada dado e o total, pronto para colar no Discord.

## O que tem na página

As três abas ficam no topo (teclas 1 a 3), junto com o controle de Progressão (ligado por padrão para mostrar só o que o seu personagem já liberou no nível atual):

- Cozinha: Refeições Mágicas, Petiscos, Bebidas Mágicas (Mixologista nv. 10+) e alimentos comuns ou poções temperadas, com busca entre mais de 308 criaturas do SRD 5.1 em português, as 21 mutações da Gastronomia Monstruosa e os 11 Temperos Metamágicos.
- Temperos e Despensa: calculadora isolada dos 11 temperos, Estoque dos 8 Ramos com lista de compras automática para o Cardápio e Despensa de Criaturas abatidas.
- Especialidades: ferramentas dos quatro arquétipos (Barril Arcano de Destilação e Condensado do Mixologista, Mini Chef e Menu do Caos do Exótico, e os recursos táticos do Açougueiro e do Hell's Kitchen), além dos Talentos de Arquétipo (Extra, Versátil e Duplo).

Na barra do personagem ficam o seletor de perfis (`Alt+P`), nível, arquétipo, BP, Descanso curto e longo, Ficha (`Alt+F`), Resumo p/ Mestre (`Alt+R`), Modo Sessão, Combate (`Alt+B`) e Enciclopédia.

## Personagens, Mesas, Modo Editor e Ficha

Em Personagens & Mesas (`Alt+P`) você gerencia vários cozinheiros independentes, transfere ouro, pratos ou frascos entre eles e organiza campanhas em mesas separadas. Na aba Mesas locais ficam as Regras da Casa, as Criaturas Homebrew e o Modo Editor do Catálogo. Ligando o Modo Editor, aparece um ícone de lápis em cada criatura e mutação da Enciclopédia para mudar grau, duração, preço de tempero ou acrescentar regras da mesa sem mudar o nome do livro. Se apagar a edição, volta ao padrão do Guia.

Na Ficha (`Alt+F`) ficam a Carteira (PO, PP e PC com histórico e Desfazer), Efeitos Ativos no Grupo, o Caderno formatado (com barra de negrito, itálico, títulos, tópicos, Visualizar e Copiar notas), o Diário de Campanha, as Estatísticas, a Economia de Ação, a tabela dos níveis 1 a 20 e a impressão limpa em PDF. No painel de resultado também dá para gerar Cartão PNG com macros de Roll20 e Foundry, Planejador de Banquete e Comparador A vs B.

O botão Guia no topo abre um tutorial com prints mostrando onde fica cada recurso e um atalho para ir direto até ele. Pelo teclado, `Ctrl+K` (ou a lupa no topo) busca qualquer tela do site, e `?` mostra os atalhos. No rodapé ficam o Backup `.json` v2 e o Diagnóstico, com a Ponte para trocar Carteira, 8 Ramos e Regras de Economia com a Oficina do Forjador.

## Como montar o arquivo e rodar os testes

O `build.py` junta os módulos de `src/` no `index.html` único (`data/`, `core/`, `regras/` e `ui/`).

```bash
python build.py
node --test tests/*.test.js
node tests/e2e.js
```

O que está em `src/core/` é igual nas três calculadoras e no molde. Para mudar algo ali, edite numa delas e rode `python tools/sincronizar.py --aplicar`, que copia para as outras e refaz o `index.html` de cada uma. O teste `nucleo.test.js` falha se alguma cópia ficar diferente. Os prints do Guia saem de `node tools/prints-guia.js`.

---

Conteúdo de fã, não oficial. *Dungeons & Dragons* é marca da Wizards of the Coast. A classe O Cozinheiro e as regras de Herbalismo são do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus.
