# Cozinha do Cozinheiro

Fiz esta calculadora para mesas de D&D 5e que usam a classe **O Cozinheiro**, do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus (p. 28–42). Na hora de preparar um prato no meio do descanso, conferir limite de mutações por nível, somar ramos dos Temperos Metamágicos, calcular a CD de Degustação e controlar o teto diário do Barril Arcano toma tempo demais. A calculadora resolve essas contas direto no navegador e mostra a página do livro para cada regra.

**Usar online:** https://gabriel-sbs.github.io/calculadora-cozinheiro/

É um único arquivo `index.html`, sem instalação e sem dependências externas. Dá para abrir direto do computador ou hospedar no GitHub Pages; depois da primeira visita, o `sw.js` guarda a página para abrir mesmo sem internet.

## Como usar

No topo da página ficam as três abas:

- **Cozinha:** montagem de Refeições Mágicas, Petiscos Mágicos e Bebidas Mágicas (Mixologista nv. 10+), com as 21 mutações da Gastronomia Monstruosa (13 benéficas, 7 maléficas e *Crème de la Crème* no 20º nível), Temperos Metamágicos aplicados ao prato e escala automática por nível.
- **Temperos e Despensa:** calculadora isolada dos 11 Temperos Metamágicos (com atalhos de `1`, `3`, `5` e `10` doses, escolha dos 3 ramos do *Néctar do Desejo* e desconto de 20% do talento *Artesão*), estoque da **Despensa de Criaturas** abatidas com contagem de porções e a tabela dos 8 Ramos (p. 148).
- **Especialidades:** ferramentas dos quatro arquétipos da classe (Mixologista, Exótico, Açougueiro e Hell's Kitchen).

Na aba **Cozinha**:

1. Informe o **Nível** (1 a 20), o **Mod. de Constituição** e o **Arquétipo** (liberado no 3º nível). Quem usa só o talento **Iniciado em Cozinha Mágica** (p. 215) pode ligar a chave correspondente para travar a progressão no nível 1, sem arquétipo nem temperos.
2. Escolha o **Formato** do prato (*Refeição Mágica*, *Petiscos Mágicos* ou *Bebida Mágica*) e, se quiser, o nome e o tamanho da criatura abatida para ver quantas porções ela rende (de 1 em Miúda até 100 em Enorme ou incontável em Imensa, p. 31). Para o **Exótico**, os tipos de criatura usados no prato somam automaticamente o bônus de *Mestre das Combinações* (nv. 6) ou *Gororoba* (nv. 14).
3. Em **Mutações**, busque pelo nome, grau (*Fraca*, *Média*, *Forte* ou *Incalculável*) ou categoria (*Benéfica* ou *Maléfica*). A calculadora verifica os limites do seu nível, a ampliação da *Essência Mutagênica*, a segunda mutação Forte do *Fermento Arcanogástrico* e a duração de cada efeito.
4. Em **Temperos Metamágicos** (nv. 2+, até 2 com *Spice Bae* no nv. 9), adicione os temperos do prato e escolha se vai comprar os ramos (com ou sem o desconto de 20% do talento *Artesão*), usar ramos forrageados ou retirar do estoque.
5. No painel lateral (ou na barra fixa no rodapé do celular), aparecem a **CD de Degustação**, o custo em moedas de D&D (PO, PP e PC, com mínimo de 1 PC), as escalas ativas do seu nível (dado de petiscos, armas naturais, área de sopro) e o resumo do prato.

Os dados ficam salvos no seu navegador. Dá para copiar o prato pronto para o Discord ou WhatsApp, gerar um link compartilhável (`?s=...`) ou salvar vários pratos no **Cardápio da sessão** (com marcação de consumidos e link `?l=...`). Links vindos da Calculadora do Forjador são ignorados com um aviso para não misturar estados.

## Especialidades dos arquétipos

- **Mixologista (p. 37–38):** **Barril Arcano de Destilação** com 8 compartimentos de 5 L (40 L no total), campos de preço e cota diária com seletor **PO / PP / PC**, barra de acompanhamento do limite compartilhado de **50 PO/dia**, trava de **3 L/dia** para líquidos baratos, cálculo de peso em kg (`1 kg/L`) e tabela do **Condensado Arcano** (nv. 6) por raridade da poção.
- **Exótico (p. 35–36):** ficha dinâmica do **Mini Chef** (CA `10 + BP`, PV `5 × nível`, custo de 25 PO e 4h) e tabela com rolador `1d12` do **Menu do Caos** (nv. 10).
- **Açougueiro (p. 35) e Hell's Kitchen (p. 38–39):** cartões de consulta rápida mostrando quais habilidades já estão ativas no nível atual (crítico ampliado, *Esquentar Metal*, *Demonologia*, *Churrasco*, *Defumador* e *Cozinha de Mefistófeles*).

## Aparência

No topo da página há dois controles:

- **Tema (lua / sol):** alterna entre o modo diurno e noturno com transição em onda (instantânea se o sistema estiver com "reduzir movimento" ativado).
- **Modo fogão / temperos / barril:** liga a animação ambiente no fundo da página, mudando conforme a aba aberta (**azulejos portugueses azuis com utensílios de cozinha flutuando** na Cozinha, **especiarias reais** como anis-estrelado, folha de louro, pimentas, sal grosso e fios de açafrão em Temperos e Despensa, e **bolhas de fermentação com brilhos arcanos** em Especialidades). Vem desligado por padrão e não altera nenhuma conta.

## Como montar o arquivo e rodar os testes

O `build.py` junta os módulos de `src/` no `index.html` único, seguindo a mesma separação em quatro camadas da Calculadora do Forjador (`data/`, `core/`, `regras/` e `ui/`). Os arquivos compartilhados (`core/`, `data/ramos.js`, `regras/comum.js`, `ui/controles.js` e `ui/tema.js`) são os mesmos da Forja.

```bash
python build.py
node --test tests/cozinheiro.test.js
```

## Limites

A calculadora segue as regras do livro completo de 239 páginas (p. 28–42, 148–150 e 215). O que o Guia deixa a critério do Mestre, como efeitos específicos retirados da ficha de um monstro ou o volume por unidade de um líquido no Barril Arcano, fica aberto para combinar na mesa.

---

Conteúdo de fã, não oficial. *Dungeons & Dragons* é marca da Wizards of the Coast. A classe O Cozinheiro e as regras de Herbalismo são do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus.
