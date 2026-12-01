# Plano: Cozinha do Cozinheiro

Ferramenta web offline para a classe **O Cozinheiro** do *Guia de Xyleff Sualky para Coisas Impensáveis* (Felix Klaus). Assim como a **Calculadora do Forjador**, é um HTML único gerado pelo `build.py`, sem dependências, que funciona no GitHub Pages e no celular. A estrutura já é pensada para juntar as duas calculadoras num projeto só mais adiante.

### Fonte oficial de dados (usar sempre o livro completo)
- **Arquivo de referência:** `..\jordan rpg\Guia de Xyleff Sualky para Coisas Impensáveis.pdf` (edição completa, 239 páginas). Não usar o PDF avulso antigo da classe: ele diverge em vários pontos (seção 6).
- **Capítulo do Cozinheiro:** p. 28–42.
- **Sistema de Herbalismo (8 ramos):** p. 148–150.
- **Talento de Origem *Iniciado em Cozinha Mágica*:** p. 215.

---

## 0. Andamento (atualizado em 01/12/2026)

Todas as etapas do plano foram concluídas e publicadas no GitHub Pages (`index.html` único gerado pelo `build.py`), junto com uma segunda rodada de melhorias de mesa (Cardápio com limite de refeições ativas e fracionamento em petiscos, Buffet/Debuffet no prato, avisos de compatibilidade de temperos, Cozinha do Caos a 0 PO, detalhe por mutação, Iniciado em Magia, estoque dos 8 ramos, downtime no Barril e Condensado Arcano, ficha completa do Mini Chef vinculada ao prato e controle de usos por descanso nos arquétipos — sem rolagens automáticas de dados). O registro abaixo fica mantido como histórico do que foi feito antes do início do código.

### Revisão do plano contra o Guia completo

A primeira versão do plano tinha sido escrita em parte com o PDF avulso da classe, que é mais antigo. Conferindo com o Guia completo (p. 28–42 e 215):

- Corrigi as faixas da Gororoba (2–3 / 4–5 / 6+ tipos), o alcance do *Condimento Aerodinâmico* (só petiscos, com vantagem no ataque), o teste do *Efeito em Área Ofensivo* (o TR do ataque original contra a CD, metade no sucesso) e o limite da *Cozinha de Mefistófeles* (1 vez por descanso curto). As diferenças ficaram registradas na seção 6.
- Entraram regras que faltavam: a conta de quantas mutações cabem no prato (seção 1.3), as durações (Fortes duram só até o fim da próxima rodada), *Especial do Chef*, *Garçom*, *Sommelier*, o crítico no arremesso, o limite de 3 L/dia do barril e o Mini Chef devolvendo um espaço de refeição.
- A paleta mudou para tons que não se confundem com os da Forja.

### Calculadora do Forjador: v6, v6.1 e v6.2

Comparar os dois projetos mostrou que a Forja não tinha um núcleo separado para emprestar. Antes de começar o Cozinheiro, a Forja passou por uma auditoria completa (detector de design e testes no navegador com Playwright) e três versões, todas publicadas no GitHub Pages:

| Versão | PR | O que mudou | Por que importa para o Cozinheiro |
| --- | --- | --- | --- |
| v6 | #6 | Código separado em `data/`, `core/`, `regras/` e `ui/`; uma busca com sugestões única (`createCombo`) que funciona pelo teclado; testes chamando as contas reais (de 11 para 23); correções de acessibilidade, de PDE negativo e do comparador; links com `app` e versão | É o molde de pastas e de testes que o Cozinheiro vai seguir, e os links já não se confundem entre as duas calculadoras |
| v6.1 | #7 | Siglas PO, PP e PC; seletor de moeda nos campos de preço (`campoMoeda`); 1 PC como menor custo | O barril do Mixologista usa o mesmo seletor e a mesma regra de mínimo (seção 1.8) |
| v6.2 | #8 | `APP_ID` foi para `regras/estado.js`, os ícones para `core/icones.js`, o Artesão para `regras/comum.js`, e o tema passou a ler a chave no `<html>`; um teste impede os arquivos compartilhados de voltarem a citar a Forja | Fecha a antiga etapa zero: `core/`, `data/ramos.js`, `regras/comum.js`, `ui/controles.js` e `ui/tema.js` são copiados sem alteração (seção 4.2) |

Hoje a Forja tem 26 testes passando e roda sem erro nas três abas, nos temas claro e escuro e em telas de 320 px a 1280 px.

### O que vem agora

1. **Etapa 1 (seção 5):** criar a pasta com `build.py`, copiar o núcleo compartilhado, montar `data/mutacoes.js`, `data/temperos.js` e `data/classe.js` conferidos no Guia e escrever as `regras/` com os testes listados.
2. Pendência anotada: ao copiar o `ui/particulas.js`, transformar a chave `forjador-modo-forja` em configuração, como foi feito com o tema.
3. Pendência a combinar com o Mestre: quantos litros cabem num frasco no barril (o Guia não diz; seção 2, Mixologista).

---

## 1. Regras que a calculadora precisa aplicar

Esta seção junta as contas e os limites de que a interface depende. Tudo aqui vira função pura em `src/regras/` (recebe o estado e devolve números, sem tocar na tela), no mesmo padrão da Forja desde a v6, e os testes chamam essas mesmas funções.

### 1.1 Progressão (p. 29)

| Nível | BP | Dado de Petiscos | O que muda na calculadora |
| --- | --- | --- | --- |
| 1 | +2 | 1d4 | Mutações Fracas, Petiscos, refeições ativas = BP |
| 2 | +2 | 1d4 | *Especial do Chef* (comer ou arremessar petisco com ação bônus), libera 1 Tempero |
| 3 | +2 | 1d4 | Arquétipo |
| 4 | +2 | 2d4 | |
| 5 | +3 | 2d4 | Mutações Médias |
| 7 | +3 | 2d4 | *Buffet* ou *Debuffet* |
| 8 | +3 | 3d4 | |
| 9 | +4 | 3d4 | *Spice Bae*: 2 Temperos por prato |
| 11 | +4 | 3d4 | *Master Chef*: 2 mutações por prato |
| 12 | +4 | 4d4 | |
| 13 | +5 | 4d4 | Mutações Fortes |
| 15 | +5 | 4d4 | *Garçom*: 2 petiscos por arremesso |
| 16 | +5 | 5d4 | |
| 17 | +6 | 5d4 | *Fast Food*: refeição consumida com 1 ação |
| 18 | +6 | 5d4 | *Iron Chef*: 3 mutações por prato |
| 20 | +6 | 5d4 | *Adamantine Chef*: libera *Crème de la Crème* |

Arquétipo nos níveis 3, 6, 10 e 14. Teste de resistência da classe: Constituição e Inteligência.

### 1.2 CD de Degustação (p. 30)

`8 + BP + mod. de Constituição`, com `+1` quando o prato leva *Néctar do Desejo*.

### 1.3 Quantas mutações cabem no prato (p. 30, 34 e 36)

1. **Base:** 1 mutação. *Master Chef* (nv. 11) aumenta para 2 e *Iron Chef* (nv. 18) para 3.
2. **Essência Mutagênica:** +1 mutação Fraca ou Média. Com Master Chef fica 3; com Iron Chef, 4.
3. **Grau liberado pelo nível:** Fraca no 1, Média no 5, Forte no 13.
4. **Limite de Fortes:** no máximo 1 por prato.
5. **Fermento Arcanogástrico** muda o teto conforme o nível:
   - Nv. 1–4: libera uma mutação Média.
   - Nv. 5–12: libera uma mutação Forte.
   - Nv. 13+: permite 2 mutações Fortes no mesmo prato.
6. **Exótico, prato com criaturas de tipos diferentes:**
   - *Mestre das Combinações* (nv. 6), 2–3 tipos: +1 Fraca ou Média.
   - *Gororoba* (nv. 14), 4–5 tipos: +2; 6 ou mais tipos: +3 (máximo). As faixas **não somam** com a de Mestre das Combinações; vale a maior.
7. ***Crème de la Crème*** (nv. 20) não conta no total e pode ficar junto de uma Forte. Exige que a criatura tenha ação lendária ou resistência lendária.

A interface mostra um contador `usadas / disponíveis` e trava a seleção quando estoura, explicando o motivo em uma linha.

### 1.4 Formatos de prato

| | Refeição Mágica | Petiscos Mágicos | Bebida Mágica |
| --- | --- | --- | --- |
| Quem pode | todos | todos | só Mixologista nv. 10+ |
| Consumo | 1 minuto (1 ação com *Fast Food*) | ação bônus | ação bônus |
| Quantidade | 1 | dado de petiscos (+1 dado com *Tempero da Fartura*) | 1 |
| Conta no limite de ativas (= BP) | sim | não | sim |
| Vira petisco | sim | | não |
| Pode ser arremessado | não | sim, 9 m (18 m com *Aerodinâmico*) | não |
| Validade | enquanto mágica | 24 h | enquanto mágica |

Observações para mostrar como chips:
- Petiscos podem sair de uma refeição já pronta ou ser feitos direto com uma ação (p. 31).
- Arremesso em aliado: usa a ação de Ataque (ou ação bônus a partir do nv. 2). Em inimigo: ataque à distância com Destreza e proficiência; se acertar, o alvo faz TR de Constituição contra a CD. **Num crítico, o alvo falha no TR automaticamente.**
- *Garçom* (nv. 15): 2 petiscos por ataque ou por ação bônus.
- Uma criatura só fica sob uma refeição por vez. Com *Sommelier* (Mixologista nv. 14), pode ter uma refeição ou petisco **e** uma bebida ao mesmo tempo.
- Criaturas sem boca não comem. Constructos e Mortos-Vivos não servem de ingrediente.

### 1.5 Duração das mutações (p. 30, 39–42)

- Benéficas: 1 hora.
- Maléficas: até 10 minutos, com TR de Constituição contra a CD no fim de cada turno do alvo para encerrar.
- **Fortes:** até o fim da próxima rodada, mesmo numa refeição.
- Em petiscos: 2 rodadas (até o fim da próxima rodada), ou 3 com *Condimento Persistente*.
- *Condimento Persistente* em refeição: dobra a duração e dá +1 uso a efeitos com usos.

### 1.6 Escalas por nível

- **Armas Naturais:** `1d8` (1–4), `1d10` (5–10), `2d6` (11–16), `2d8` (17–20).
- **Efeito em Área Ofensivo:** `2d6`, `3d6` no 5, `4d6` no 11, `5d6` no 17. O TR é **o mesmo do ataque original da criatura**, contra a CD de Degustação, com metade do dano no sucesso.
- **Temperos de dano:** em refeição, `1d12` por turno durante BP rodadas; em petisco, `1d8 + BP` na hora.
- **Essência Curativa / Protetora:** BP pontos de vida / BP de PV temporários.

### 1.7 Temperos Metamágicos (p. 32–33)

- Só a partir do nível 2. Limite de 1 por prato, ou 2 com *Spice Bae*; nenhum se repete.
- Preparar leva 1 ação e pede Kit de Herbalismo. Aplicar leva ação bônus, ou entra junto na criação do prato.
- Temperar um petisco avulso gasta um tempero inteiro.
- Onde cada um vale: *Aerodinâmico* é **só para petiscos**; *Persistente* e *Fartura* têm efeito em refeição (Persistente também em petisco); os de dano e de cura valem em qualquer comida ou bebida.
- *Néctar do Desejo* leva "3 ramos diferentes à escolha": a interface pede os três ramos, porque o custo vai de 15 PO (três ramos de 5 PO) a 350 PO (vermelho ou azul + branco + preto).

| Tempero | Ramos | Custo cheio |
| --- | --- | --- |
| Essência Mutagênica | Amarelo + Verde + Roxo + Laranja | 20 PO |
| Fermento Arcanogástrico | Vermelho + Azul + Branco + Preto | 400 PO |
| Néctar do Desejo | 3 diferentes à escolha | 15 a 350 PO |
| Condimento Persistente | Roxo + Laranja + Verde | 15 PO |
| Tempero da Fartura | Vermelho + Amarelo + Verde | 60 PO |
| Condimento Aerodinâmico | Azul + Roxo + Verde | 60 PO |
| Essência Curativa | Vermelho + Azul | 100 PO |
| Essência Protetora | Amarelo + Laranja | 10 PO |
| Pimenta Ardida | Vermelho + Laranja | 55 PO |
| Menta Fria | Azul + Roxo | 55 PO |
| Aroma Tóxico | Amarelo + Verde | 10 PO |

Preços dos ramos vindos do `RAMOS_DB` da Forja (`data/ramos.js`, p. 148). Três origens, iguais às da aba Herbalismo da Forja: comprar ramos (com Talento Artesão, `−20%`), forragear (grátis, 1 h e teste CD 14) ou já ter em estoque.

### 1.8 Moedas (igual à Forja v6.1)

- Siglas sempre em maiúsculas: PO, PP e PC, com 1 PO = 10 PP = 100 PC. Electro e platina ficam de fora, como na Forja.
- O estado guarda tudo em PO. Campos de preço digitados pelo jogador (preço do líquido no barril, quanto do limite diário vai para cada compartimento) ganham o seletor PO / PP / PC do `core/campo-moeda.js`.
- **1 PC é o menor custo** (`minimoPc`): um custo acima de zero e abaixo de 1 PC sai a 1 PC, com a linha "Menor valor possível" na conta. Linhas intermediárias mostram a fração (0,32 PC) em vez de zero.
- No barril, o limite diário de 50 PO também vale em PP e PC: 1 L de cerveja a 4 PC por litro gasta 4 PC do limite.

### 1.9 Efeitos Proibidos (p. 30)

Aviso fixo ao criar mutação personalizada: nada de ações extras, ação ou resistência lendária (fora o Crème), ressurreição, invisibilidade, teleporte, forma etérea, conjuração, aumento de tamanho ou de atributo.

---

## 2. Como a ferramenta se organiza (3 abas)

### Aba 1: Cozinha

- **Perfil:** nível (1–20), mod. de Constituição, arquétipo, caminho do 7º nível (*Buffet* ou *Debuffet*) e o modo **Iniciado em Cozinha Mágica** (p. 215). Esse modo é para personagem sem nível de Cozinheiro: dá Gastronomia Monstruosa e Petiscos com `1d4` fixo, e Temperos a partir do 2º nível do personagem. Os recursos de nível da classe ficam desligados.
  - Calcula BP, CD, dado de petiscos, limite de refeições ativas e o contador de mutações e temperos da seção 1.3.
- **Formato:** Refeição, Petiscos ou Bebida (esta só aparece para Mixologista nv. 10+).
- **Criatura:** nome, tamanho (porções: Miúdo 1, Pequeno 3, Médio 8, Grande 20, Enorme 100, Imenso incontável, p. 31) e tipo. Para o Exótico, uma lista de tipos que alimenta Mestre das Combinações, Gororoba e *Cozinha do Caos* (nv. 10, rola 1d12 no Menu do Caos com 2 criaturas).
- **Mutações:** catálogo das 21 (13 benéficas, 7 maléficas e Crème), com busca, filtro por tipo e grau, pré-requisito e duração visíveis. Mutações com variante, como *Sentidos Selvagens* (Fraco ou Médio), aparecem com o grau de cada opção. Opção de mutação personalizada com grau escolhido à mão.
- **Temperos:** seleção conforme a seção 1.7, com custo somado no painel.
- **Painel lateral** (mesmo layout do Forjador):
  - Destaques: CD de Degustação e custo dos ramos em PO/PP/PC.
  - Chips: formato, ação de consumo, duração, validade, alcance de arremesso, `mutações x/y`, `refeições ativas`, dano e cura dos temperos, lembrete do crítico no arremesso.
  - Ações: **Adicionar ao Cardápio da sessão** (equivalente à Lista da sessão: quantidade, consumido, *Abrir*, link `?l=`), **Copiar para o Discord** e **Copiar link** (`?s=`).

### Aba 2: Temperos e Despensa

- **Calculadora de temperos:** qualquer um dos 11, quantidade de doses (atalhos `1 / 3 / 5 / 10`), origem dos ramos, ramos multiplicados e efeito em refeição e em petisco lado a lado.
- **Despensa de criaturas:** lista salva no navegador (ex.: *Dragão Vermelho Jovem · Grande · Dragão · 20 porções*), com `−` / `+` para gastar porções e um campo de notas para as características aproveitáveis.
- **Tabela dos 8 ramos** (p. 148), a mesma do Forjador.

### Aba 3: Especialidades

Mostra o arquétipo escolhido; os outros ficam em modo consulta.

- **Mixologista (p. 37–38):**
  - Barril Arcano: criação por 50 PO e 1 h. **8 compartimentos de 5 L** (40 L), cada um com líquido, preço do líquido (com seletor PO / PP / PC) e quanto do limite diário vai para ele.
  - O Guia dá o preço de alguns líquidos por frasco (veneno de verme-púrpura, 2.000 PO o frasco), mas não diz quantos litros cabem num frasco. O campo de volume da unidade começa vazio, com um aviso para combinar com o Mestre; a calculadora não inventa esse número.
  - Limite diário compartilhado de **50 PO** e limite de **3 L/dia** para líquidos baratos (água, cerveja, hidromel). Calcula os dias até encher ou até completar um líquido caro (ex.: veneno de verme-púrpura, 2.000 PO = 40 dias). Avisa quando um compartimento enche, porque a produção para.
  - Peso do barril: 1 kg por litro, zero vazio.
  - Lembrete de que o barril só replica líquidos não mágicos e não funciona em campo antimagia.
  - **Condensado Arcano** (nv. 6): uma poção por vez; Comum 3 dias, Incomum 1 semana, Rara 2, Muito Rara 3, Lendária 1 mês; depois de retirada, dura 10 minutos.
  - **Mixologia** (nv. 10): bebida no barril rende mais iguais, 1 dia por compartimento.
- **Exótico (p. 35–36):**
  - Ficha do **Mini Chef**: CA `10 + BP`, PV `5 × nível`, BP igual ao seu, custo de 25 PO e 4 h. Criar o Mini Chef **libera um espaço de refeição ativa**, e as mutações da refeição usada vão para a ficha. Avisa que o livro chama o homúnculo de "Pequeno" no texto e de "Miúdo" na ficha.
  - Menu do Caos (1d12) com botão de rolar, e faixas da Gororoba (2–3 / 4–5 / 6+).
- **Açougueiro (p. 35):** faixa de crítico (`19–20` no 3, `18–20` no 10), *Conhecimento da Carne* (nv. 6), *Esquentar Metal* 3 vezes por descanso longo e resistência a fogo (nv. 10), *Arranca Pedaço* (nv. 14) com o resultado por tamanho da criatura.
- **Hell's Kitchen (p. 38–39):** *Demonologia* a cada 7 dias (1/dia a partir do 6), *Churrasco* (resistência a fogo e `+BP` de dano de fogo), *Defumador* (1 vez por descanso longo, 1 h de ritual, raio de 6 m por 8 h, TR no início do turno contra a CD) e *Cozinha de Mefistófeles* (`10d10` psíquico, **1 vez por descanso curto**).

---

## 3. Identidade visual

Mesmo esqueleto do Forjador: tipografia (`Big Shoulders Display`, `Work Sans`, `JetBrains Mono`), tokens CSS (`--bg`, `--surface`, `--accent`, `--accent-ink`, `--r-sm`, `--control-h`), troca de tema em onda (`3000ms`), chips e responsividade.

A paleta precisa ficar bem distante da do Forjador, senão as abas se confundem quando as duas calculadoras forem juntas. Hoje a Forja usa `#b0551f`, Bombas `#a82c2c` e Herbalismo `#2c6b44`. Proposta:

| Aba | Ícone | Claro / escuro | Modo ambiente (opcional) |
| --- | --- | --- | --- |
| **Cozinha** | panela | açafrão-mostarda (`#a8740f` / `#e2b54a`) | vapor e brasas de fogão |
| **Temperos e Despensa** | pilão | oliva (`#5f6b1e` / `#b3c25a`) | grãos de especiaria |
| **Especialidades** | barril | vinho-ameixa (`#7a2a55` / `#d47aa8`) | bolhas de fermentação |

As cores finais passam por teste de contraste (WCAG AA) em claro e escuro antes de fechar.

---

## 4. Arquitetura e preparação para juntar com a Forja

### 4.1 O que a Forja tem desde a v6

A extração do núcleo já foi feita na Forja (PRs #6 e #7, mais a v6.2 descrita na seção 4.2). O código da Forja agora fica em quatro camadas, e o `build.py` junta tudo numa função só, na ordem `data → core → regras → ui`:

| Camada | Arquivo | O que o Cozinheiro reaproveita |
| --- | --- | --- |
| `data/` | `ramos.js` | `RAMOS_DB` e `RAMOS_MAP`, cópia idêntica |
| `core/` | `util.js` | busca sem acento (`normalizeSearch`), `num`, `fmt`, moedas (`fmtMoeda`, `htmlMoeda`, `paraPo`, `dePo`, `moedaValida`, `minimoPc`), `fmtKg`, `fmtTempo` e links (`encodeJsonB64`, `decodeJsonB64`, `linkDesteApp`) |
| `core/` | `icones.js` | os ícones da interface (fechar, mais, menos, aviso, confirmado) |
| `core/` | `combo.js` | `createCombo`: a busca com sugestões que funciona pelo teclado e com leitor de tela. Serve para todas as buscas do Cozinheiro |
| `core/` | `campo-moeda.js` | `campoMoeda`: campo de preço com seletor PO / PP / PC |
| `regras/` | `estado.js` | o padrão: um `DEFAULTS` com o estado inteiro e `estadoPadrao()` para os testes |
| `ui/` | `controles.js` | aviso de número inválido, teclado e pílula animada nos botões segmentados, abertura suave dos `<details>` |
| `regras/` | `comum.js` | o desconto do Artesão |
| `ui/` | `tema.js` | troca de tema em onda; a chave vem de `data-tema-key` no `<html>` |
| `ui/` | `particulas.js` | o canvas do modo ambiente (os efeitos novos entram no mesmo loop; a chave `forjador-modo-forja` precisa virar configuração ao copiar) |
| `tests/` | `calc.test.js` | o carregador com `vm` (passando `btoa` e `atob` para o contexto) e o helper `estado({...})` |

Também já vêm resolvidos na Forja e devem ser repetidos no Cozinheiro: abas com `aria-selected` e `aria-controls`, um `<main>` com `display: contents` envolvendo as abas, switches com 44 px de área de toque e contraste da unidade da moeda acima de 4,5:1.

### 4.2 Núcleo da Forja pronto para copiar (v6.2)

Os quatro pontos em que o núcleo dependia da Forja foram resolvidos:

1. `APP_ID` e `APP_LINK_V` saíram de `core/util.js` e foram para `regras/estado.js`. O Cozinheiro declara `APP_ID = 'cozinheiro'` no dele.
2. Os ícones de interface (`ICON_X`, `ICON_PLUS`, `ICON_WARN`, `ICON_MINUS`, `ICON_CHECK`) estão em `core/icones.js`.
3. `ARTESAO_DESCONTO` está em `regras/comum.js`.
4. `ui/tema.js` lê a chave do tema no atributo `data-tema-key` do `<html>` (o Cozinheiro usa `cozinheiro-tema`) e pega a cor da barra do navegador do `--bg` do CSS, em vez de uma tabela de cores por aba.

Um teste da Forja garante que `core/`, `data/ramos.js`, `regras/comum.js`, `ui/controles.js` e `ui/tema.js` não citam nada dela. Esses arquivos são copiados para o Cozinheiro sem alteração.

### 4.3 Estrutura do Cozinheiro

```text
calculadora-cozinheiro/
├── build.py                # mesma ordem de camadas da Forja
├── index.html              # saída para GitHub Pages e uso offline
├── sw.js                   # cache 'cozinheiro-v1'
├── README.md
├── tests/
│   └── cozinheiro.test.js  # mesmo carregador vm da Forja
└── src/
    ├── template.html
    ├── styles.css
    ├── data/
    │   ├── ramos.js        # cópia idêntica da Forja
    │   ├── mutacoes.js     # 21 mutações + tamanhos
    │   ├── temperos.js     # 11 temperos + Menu do Caos
    │   └── classe.js       # progressão, arquétipos, Condensado Arcano
    ├── core/               # cópias idênticas da Forja
    │   ├── util.js
    │   ├── icones.js
    │   ├── combo.js
    │   └── campo-moeda.js
    ├── regras/
    │   ├── estado.js       # DEFAULTS e APP_ID = 'cozinheiro'
    │   ├── comum.js        # cópia idêntica da Forja (Artesão)
    │   ├── cozinha.js      # seções 1.1 a 1.6 e 1.9: BP, CD, mutações, formatos, durações, escalas
    │   ├── temperos.js     # seção 1.7: custo e efeito de cada tempero
    │   └── especialidades.js # barril, Condensado, Mini Chef e números dos arquétipos
    └── ui/
        ├── cozinha.js      # aba 1
        ├── despensa.js     # aba 2
        ├── especialidades.js # aba 3
        ├── cardapio.js     # Cardápio da sessão (mesmo modelo da Lista da Forja)
        ├── oficinas.js     # troca de abas
        ├── controles.js    # cópia idêntica da Forja
        ├── tema.js         # cópia idêntica, com a chave por configuração
        ├── particulas.js
        └── init.js
```

### 4.4 Para não dar conflito na junção

- **Links `?s=` e `?l=`:** a Forja já grava `app` e versão em todo link e recusa link de outro app (`linkDesteApp`). O Cozinheiro só precisa de `APP_ID = 'cozinheiro'`.
- **localStorage:** chaves com prefixo `cozinheiro-` (a Forja usa `forjador-`, como `forjador-calc-v5` e `forjador-lista-v1`).
- **Cache do service worker:** `cozinheiro-v1`, separado de `forjador-v6`.
- **IDs no HTML:** prefixo `coz-` nos elementos próprios. Classes e tokens CSS seguem os nomes da Forja.
- **Moedas:** a chave interna continua minúscula (`data-coin="po"`), porque o CSS das cores de cada moeda depende dela; só a sigla mostrada vai em maiúsculas.

---

## 5. Etapas de construção

1. **Base e dados:** pasta, `build.py`, cópia de `core/`, `data/ramos.js`, `regras/comum.js` e `ui/controles.js`, `src/data/*.js` conferidos página a página no Guia completo e as `regras/`. Testes:
   - contagens (21 mutações, 11 temperos, 8 ramos, 12 linhas do Menu do Caos);
   - BP, dado de petiscos e CD em todos os 20 níveis;
   - limite de mutações nos níveis 1, 4, 5, 11, 12, 13, 18 e 20, com e sem *Essência Mutagênica* e *Fermento*;
   - faixas de Mestre das Combinações e Gororoba (1, 2, 3, 4, 5, 6 e 8 tipos);
   - custo de cada tempero, com e sem Artesão, e o Néctar com três ramos escolhidos;
   - barril (teto de 50 PO digitado em PO, PP e PC, 3 L/dia, dias até completar, peso);
   - mínimo de 1 PC e link de outro app recusado.
2. **Aba Cozinha e Cardápio da sessão:** montador, contador de mutações, temperos, painel, Discord e links.
3. **Abas Temperos/Despensa e Especialidades.**
4. **Acabamento:** paletas, modo ambiente, `sw.js`, README, auditoria de design e testes no navegador (computador e celular, claro e escuro, contraste, teclado, console sem erros).

---

## 6. Onde o PDF avulso difere do Guia completo

Registrado para ninguém usar o PDF antigo como fonte por engano:

| Ponto | PDF avulso | Guia completo (vale este) |
| --- | --- | --- |
| Gororoba | 2 / 4 / 6+ tipos | 2–3 / 4–5 / 6+ tipos |
| Condimento Aerodinâmico | refeições e petiscos | só petiscos |
| Efeito em Área Ofensivo | TR de Con `8 + BP + CON` | TR do ataque original contra a CD, metade no sucesso |
| Crítico ao arremessar petisco | não existe | alvo falha no TR automaticamente |
| Cozinha de Mefistófeles | sem limite de usos | 1 vez por descanso curto |
| Criar petiscos | só a partir de refeição | também direto, com uma ação |
| Resistência Selvagem (já proficiente) | "trata como especialização" | bônus de proficiência dobrado no teste |
