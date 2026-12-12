'use strict';
// Teste ponta a ponta (Playwright) da Cozinha do Cozinheiro.
// Rode com Playwright instalado: node tests/e2e.js
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
async function runStage(nome, fn) {
  if (ONLY && nome !== ONLY) return;
  await fn();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  // botão guardado no menu "Mais": o clique abre o menu antes, como a pessoa faria
  const clicarOrig = page.click.bind(page);
  const abrirMais = (sel) => page.evaluate((s) => { const d = document.querySelector(s); const m = d && d.closest('details.mais-acoes'); if (m) m.open = true; }, sel).catch(() => {});
  page.click = async (sel, ...r) => { await abrirMais(sel); return clicarOrig(sel, ...r); };
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  const rootDir = path.resolve(__dirname, '..');
  const fileUrl = 'file:///' + path.join(rootDir, 'index.html').replace(/\\/g, '/');
  await page.goto(fileUrl);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // 1) Cozinha: subir nível para 5, escolher arquétipo Mixologista, buscar criatura SRD e adicionar mutação + tempero
  await page.fill('#coz-nivel', '5');
  await page.dispatchEvent('#coz-nivel', 'input');
  await page.selectOption('#coz-arquetipo', 'mixologista', { force: true });
  const cdText = await page.locator('#result').textContent();
  if (!/CD 13/.test(cdText)) throw new Error('CD esperada 13 no nv. 5 (CON +2): ' + cdText);

  await page.locator('#coz-criatura-combo-wrap input').click();
  await page.locator('#coz-criatura-combo-wrap input').fill('Dragão Vermelho');
  await page.locator('#coz-criatura-combo-wrap [role="option"]').first().click();

  await page.locator('#coz-mut-combo-wrap input').click();
  await page.locator('#coz-mut-combo-wrap [role="option"]').first().click();

  await page.locator('#coz-temp-combo-wrap input').click();
  await page.locator('#coz-temp-combo-wrap [role="option"]').first().click();

  // Adicionar ao Cardápio da sessão e conferir que aparece
  await page.click('#add-lista-btn');
  const cardCount = await page.locator('#lista-items li').count();
  if (cardCount !== 1) throw new Error('Prato não entrou no Cardápio: ' + cardCount);

  // 2) Salvar no Livro de Receitas e adicionar membro no Grupo (dentro da Ficha Alt+F)
  await page.locator('#coz-receitas-details > summary').click();
  await page.fill('#coz-receita-nome', 'Assado de Dragão');
  await page.click('#coz-receita-save-btn');
  const recCount = await page.locator('#coz-receitas-count').textContent();
  if (!recCount.startsWith('1 ')) throw new Error('Receita favorita não salvou: ' + recCount);

  await page.click('#ficha-btn');
  await page.waitForFunction(() => document.getElementById('ficha-dialog').open);
  await page.locator('#coz-grupo-details > summary').click();
  await page.fill('#coz-grupo-nome', 'Jordan');
  await page.click('#coz-grupo-add-btn');
  const grpCount = await page.locator('#coz-grupo-count').textContent();
  if (!grpCount.startsWith('1 ')) throw new Error('Membro do grupo não foi adicionado: ' + grpCount);
  await page.click('#ficha-close');
  await page.waitForFunction(() => !document.getElementById('ficha-dialog').open);

  // 3) Aba Temperos e Despensa: Kit nv. 1 de Ramos e Kit nv. 1 de Despensa
  await page.click('#tab-despensa');
  await page.click('#coz-ramos-kit-btn');
  await page.click('#coz-desp-kit-btn');
  const despCards = await page.locator('#coz-desp-list .coz-sel-card').count();
  if (despCards < 3) throw new Error('Kit inicial da Despensa não carregou 3 carnes: ' + despCards);

  // 4) Aba Especialidades: Barril Arcano + Avançar dias
  await page.click('#tab-especialidades');
  await page.locator('#coz-barril-avancar-bar [data-avancar-dias="1"]').click();

  // 5) Voltar para Cozinha, testar Descanso Longo e janela Novidades
  await page.click('#tab-cozinha');
  await page.click('#coz-descanso-longo-btn');
  await page.click('#novidades-btn');
  const novOpen = await page.evaluate(() => document.getElementById('novidades-dialog').open);
  if (!novOpen) throw new Error('Modal de Novidades não abriu');
  await page.click('#novidades-close');

  // 6) Tema escuro + Mobile 390px sem estouro horizontal
  await page.click('#theme-btn');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const overflowInfo = await page.evaluate(() => {
    const ox = document.documentElement.scrollWidth - window.innerWidth;
    if (ox <= 2) return { ox, culprit: '' };
    const offenders = [];
    for (const el of document.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.right > window.innerWidth + 1) offenders.push(`${el.tagName}#${el.id}.${el.className}(right=${Math.round(r.right)})`);
    }
    return { ox, culprit: offenders.slice(0, 5).join(', ') };
  });
  if (overflowInfo.ox > 2) throw new Error('Estouro horizontal em 390px: ' + overflowInfo.ox + 'px -> ' + overflowInfo.culprit);

  // 7) Ficha (Carteira + Caderno), Paleta Ctrl+K, Atalhos ?, + Cardápio em Receitas e Filtros de Ramos (v2.7 + v2.8)
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.click('#ficha-btn');
  await page.waitForFunction(() => document.getElementById('ficha-dialog').open);
  await page.locator('#coz-cart-quick-bar [data-cart-delta="50"]').click();
  await page.locator('#coz-cart-quick-bar [data-cart-delta="50"]').click();
  const saldoTxt = await page.locator('#coz-carteira-saldo').textContent();
  if (!/100 PO/.test(saldoTxt)) throw new Error('Carteira não somou 100 PO: ' + saldoTxt);

  await page.locator('#coz-caderno-details > summary').click();
  await page.fill('#coz-caderno-ck-input', 'Caçar dragão jovem');
  await page.click('#coz-caderno-ck-add');
  const ckCount = await page.locator('#coz-caderno-ck-list .cad-ck-item').count();
  if (ckCount !== 1) throw new Error('Item do Caderno não foi adicionado: ' + ckCount);
  await page.click('#ficha-close');
  await page.waitForFunction(() => !document.getElementById('ficha-dialog').open);

  // Testar Paleta Ctrl+K e Atalhos ?
  await page.keyboard.press('Control+k');
  await page.waitForFunction(() => document.getElementById('paleta-dialog').open);
  await page.fill('#paleta-input', 'atalhos');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('atalhos-dialog').open);
  await page.click('#atalhos-close');
  await page.waitForFunction(() => !document.getElementById('atalhos-dialog').open);

  // Verificar botões PO/PP/PC segmentados no Barril (Especialidades)
  await page.keyboard.press('3');
  const segMoedaCount = await page.locator('#coz-barril-list .msel-seg-btn').count();
  if (segMoedaCount < 3) throw new Error('Botões PO/PP/PC não renderizaram no Barril: ' + segMoedaCount);
  await page.keyboard.press('1');

  // 8) Cartão PNG 2x HD, Enciclopédia (Criaturas + Mutações) e Regras da Casa (v2.9)
  await page.click('#cartao-prato-btn');
  await page.waitForFunction(() => document.getElementById('cartao-dialog').open);
  await page.locator('#cartao-temas [data-cartao-tema="pergaminho"]').click();
  const canvasW = await page.evaluate(() => document.getElementById('cartao-canvas').width);
  if (canvasW !== 1080) throw new Error('Cartão PNG não renderizou em 1080px: ' + canvasW);
  await page.click('#cartao-close');
  await page.waitForFunction(() => !document.getElementById('cartao-dialog').open);

  await page.click('#enciclopedia-btn');
  await page.waitForFunction(() => document.getElementById('enciclopedia-dialog').open);
  await page.fill('#enc-cri-busca', 'Urso');
  const encRes = await page.locator('#enc-cri-list .coz-sel-card').count();
  if (encRes < 1) throw new Error('Enciclopédia não encontrou Urso: ' + encRes);
  await page.locator('#enc-tabs [data-enc-tab="mutacoes"]').click();
  const mutRes = await page.locator('#enc-mut-list .coz-sel-card').count();
  if (mutRes !== 21) throw new Error('Enciclopédia deveria listar 21 mutações: ' + mutRes);
  await page.click('#enciclopedia-close');
  await page.waitForFunction(() => !document.getElementById('enciclopedia-dialog').open);

  // Regras da Casa (na aba Mesas) ativa selo discreto no topo e restaura ao padrão
  await page.click('#pers-btn');
  await page.waitForFunction(() => document.getElementById('personagens-dialog').open);
  await page.locator('#pers-tabs [data-pers-tab="mesas"]').click();
  await page.locator('#coz-regras-casa-details > summary').click();
  await page.fill('#coz-rc-artesao', '30');
  await page.dispatchEvent('#coz-rc-artesao', 'input');
  const badgeHidden = await page.evaluate(() => document.getElementById('regras-casa-badge').hidden);
  if (badgeHidden) throw new Error('Selo Regras da Casa não apareceu ao alterar Artesão');
  await page.click('#coz-rc-reset-btn');
  const badgeRestored = await page.evaluate(() => document.getElementById('regras-casa-badge').hidden);
  if (!badgeRestored) throw new Error('Selo Regras da Casa não sumiu após restaurar padrão');
  await page.click('#personagens-close');
  await page.waitForFunction(() => !document.getElementById('personagens-dialog').open);

  // 9) Personagens & Mesas (Alt+P), Modo Sessão + Diário, Cartão PNG do Personagem e link ?p= (v3.0)
  await page.click('#sessao-btn');
  const sessActive = await page.locator('#sessao-btn').textContent();
  if (!/Sessão ativa/i.test(sessActive)) throw new Error('Modo Sessão não ativou: ' + sessActive);
  await page.click('#sessao-btn');
  await page.click('#ficha-btn');
  await page.waitForFunction(() => document.getElementById('ficha-dialog').open);
  const diarioCnt = await page.locator('#coz-diario-count').textContent();
  if (!diarioCnt.startsWith('1 ')) throw new Error('Encerrar sessão não registrou no Diário: ' + diarioCnt);
  await page.click('#ficha-close');
  await page.waitForFunction(() => !document.getElementById('ficha-dialog').open);

  // Criar 2º personagem e validar isolamento + Cartão PNG do Personagem
  await page.click('#pers-btn');
  await page.waitForFunction(() => document.getElementById('personagens-dialog').open);
  await page.fill('#pers-novo-nome', 'Chef Lyra');
  await page.click('#pers-novo-add-btn');
  const persNomeTop = await page.locator('#pers-btn-nome').textContent();
  if (persNomeTop !== 'Chef Lyra') throw new Error('Novo personagem não ativou: ' + persNomeTop);
  await page.click('#pers-cartao-btn');
  await page.waitForFunction(() => document.getElementById('cartao-dialog').open);
  const persTitle = await page.locator('#cartao-title').textContent();
  if (!/Personagem/i.test(persTitle)) throw new Error('Cartão PNG do Personagem não abriu: ' + persTitle);
  await page.click('#cartao-close');
  await page.waitForFunction(() => !document.getElementById('cartao-dialog').open);
  // Voltar para o 1º personagem (Cozinheiro Principal) para manter os testes seguintes consistentes
  await page.click('#pers-btn');
  await page.waitForFunction(() => document.getElementById('personagens-dialog').open);
  await page.locator('#pers-list button', { hasText: 'Usar' }).first().click();
  await page.waitForFunction(() => !document.getElementById('personagens-dialog').open);

  // 10) v3.1: Cartão direto do Cardápio, Frascos Prontos e +1 forrageado nos 8 Ramos
  await page.locator('#lista-items button', { hasText: 'Cartão' }).first().click();
  await page.waitForFunction(() => document.getElementById('cartao-dialog').open);
  await page.click('#cartao-close');
  await page.waitForFunction(() => !document.getElementById('cartao-dialog').open);

  await page.click('#tab-especialidades');
  await page.fill('#coz-frasco-nome', 'Ácido');
  await page.fill('#coz-frasco-qtd', '2');
  await page.click('#coz-frasco-add-btn');
  const frCnt = await page.locator('#coz-frascos-counter').textContent();
  if (!/2 frascos/.test(frCnt)) throw new Error('Frasco não foi adicionado: ' + frCnt);
  await page.click('#tab-despensa');
  await page.fill('#rm-forr', '1');
  await page.click('#rm-forr-ok');
  await page.click('#tab-cozinha');

  // 11) v3.2: Planejador de Banquete (enviar pro Cardápio + Desfazer) e Comparador A vs B
  await page.click('#banquete-btn');
  await page.waitForFunction(() => document.getElementById('banquete-dialog').open);
  await page.locator('#banquete-dialog [data-banq-n="5"]').click();
  await page.click('#banq-add-btn');
  await page.waitForFunction(() => !document.getElementById('banquete-dialog').open);
  const afterBanq = await page.locator('#lista-items li').count();
  if (afterBanq !== 2) throw new Error('Banquete não adicionou ao Cardápio: ' + afterBanq);
  await page.click('#toast-undo');

  await page.click('#comparar-btn');
  await page.waitForFunction(() => document.getElementById('comparador-dialog').open);
  const compBoxes = await page.locator('#comp-grid .diag-box').count();
  if (compBoxes !== 2) throw new Error('Comparador não renderizou 2 cards A/B: ' + compBoxes);
  await page.click('#comparador-close');
  await page.waitForFunction(() => !document.getElementById('comparador-dialog').open);

  // 12) v3.3: Painéis vivos dos 4 Arquétipos (Exótico sugestor + Açougueiro tático)
  await page.click('#prog-switch'); // desligar Progressão para inspecionar os 4 arquétipos
  await page.click('#tab-especialidades');
  await page.locator('#coz-espec-seg [data-espec="exotico"]').click();
  await page.click('#coz-exotico-sug-btn');
  const sugTxt = await page.locator('#coz-exotico-sug-out').textContent();
  if (!/tipo\(s\) distinto\(s\)/i.test(sugTxt)) throw new Error('Sugestor Exótico não respondeu: ' + sugTxt);
  await page.locator('#coz-espec-seg [data-espec="acougueiro"]').click();
  const tatCount = await page.locator('#coz-acougueiro-tatico .coz-sel-card').count();
  if (tatCount < 1) throw new Error('Painel tático do Açougueiro não renderizou');
  await page.locator('#coz-espec-seg [data-espec="mixologista"]').click();
  await page.click('#prog-switch'); // religar Progressão
  await page.click('#tab-cozinha');

  // 13) v3.4: Modo Combate (Alt+B): usar -1 frasco com Desfazer
  await page.click('#combate-btn');
  await page.waitForFunction(() => document.getElementById('combate-dialog').open);
  await page.locator('#combate-body button', { hasText: '−1 usado' }).first().click();
  await page.click('#toast-undo');
  await page.click('#combate-close');
  await page.waitForFunction(() => !document.getElementById('combate-dialog').open);

  // 14) v3.5: Estatísticas na Ficha e botões Macro Roll20/Foundry no Cartão
  await page.click('#ficha-btn');
  await page.waitForFunction(() => document.getElementById('ficha-dialog').open);
  await page.locator('#coz-stats-details > summary').click();
  const statsRows = await page.locator('#coz-stats-body .diag-row').count();
  if (statsRows < 4) throw new Error('Estatísticas do Cozinheiro não renderizaram: ' + statsRows);
  await page.click('#ficha-close');
  await page.waitForFunction(() => !document.getElementById('ficha-dialog').open);

  await page.click('#cartao-prato-btn');
  await page.waitForFunction(() => document.getElementById('cartao-dialog').open);
  const macroVis = await page.locator('#cartao-macro-roll20-btn').isVisible();
  if (!macroVis) throw new Error('Botão Macro Roll20 não visível no Cartão do Prato');
  await page.click('#cartao-close');
  await page.waitForFunction(() => !document.getElementById('cartao-dialog').open);

  // 15) v3.6: Editar sessão no Diário + Duplicar personagem
  await page.click('#ficha-btn');
  await page.waitForFunction(() => document.getElementById('ficha-dialog').open);
  await page.locator('#coz-diario-details > summary').click();
  await page.locator('#coz-diario-list button', { hasText: 'Editar' }).first().click();
  await page.locator('#coz-diario-list .diario-edit-form input').first().fill('Sessão 1 — Revisada');
  await page.locator('#coz-diario-list .diario-edit-form button', { hasText: 'Salvar' }).click();
  const diarioEditTxt = await page.locator('#coz-diario-list').textContent();
  if (!/Sessão 1 — Revisada/.test(diarioEditTxt)) throw new Error('Edição inline do Diário não salvou: ' + diarioEditTxt);
  await page.click('#ficha-close');
  await page.waitForFunction(() => !document.getElementById('ficha-dialog').open);

  await page.click('#pers-btn');
  await page.waitForFunction(() => document.getElementById('personagens-dialog').open);
  const persAntes = await page.locator('#pers-list .coz-sel-card').count();
  await page.locator('#pers-list button', { hasText: 'Duplicar' }).first().click();
  const persDepois = await page.locator('#pers-list .coz-sel-card').count();
  if (persDepois !== persAntes + 1) throw new Error('Duplicar personagem não criou cópia');

  // 15b) v4.2: Modo Editor do Catálogo (toggle na Mesa -> lápis na Enciclopédia -> modal polido -> restaurar livro)
  await page.locator('#pers-tabs [data-pers-tab="mesas"]').click();
  await page.locator('#editor-catalogo-details > summary').click();
  await page.click('#coz-ed-mode-switch');
  const cozPill = await page.textContent('#coz-ed-mode-pill');
  if (cozPill !== 'Ativo') throw new Error('Toggle do Modo Editor (Cozinheiro) não ativou: ' + cozPill);
  await page.click('#coz-ed-open-enc-btn');
  await page.locator('#enciclopedia-dialog[open]').waitFor();
  await page.locator('#enc-tabs [data-enc-tab="mutacoes"]').click();
  await page.locator('#enc-mut-list .coz-sel-card', { hasText: 'Perícia Selvagem' }).locator('.ed-pencil-btn').click();
  await page.locator('#editor-item-dialog[open]').waitFor();
  await page.selectOption('#coz-ed-f-grau', 'medio');
  await page.fill('#coz-ed-f-vant', 'Bônus de teste da mesa');
  await page.click('#coz-ed-save-btn');
  await page.waitForFunction(() => !document.getElementById('editor-item-dialog').open);
  const mutCardTxt = await page.locator('#enc-mut-list .coz-sel-card', { hasText: 'Perícia Selvagem' }).innerText();
  if (!/editado/i.test(mutCardTxt) || !/Bônus de teste da mesa/.test(mutCardTxt)) throw new Error('Enciclopédia (Cozinheiro) não refletiu edição: ' + mutCardTxt);
  await page.locator('#enc-mut-list .coz-sel-card', { hasText: 'Perícia Selvagem' }).locator('.ed-pencil-btn').click();
  await page.locator('#editor-item-dialog[open]').waitFor();
  await page.click('#coz-ed-restore-btn');
  await page.waitForFunction(() => !document.getElementById('editor-item-dialog').open);
  await page.click('#coz-enc-editor-off-btn');
  await page.click('#enciclopedia-close');
  await page.waitForFunction(() => !document.getElementById('enciclopedia-dialog').open);

  // 15c) v4.2: Caderno formatado (barra B/I/lista, Enter inteligente e Visualizar/Editar)
  await page.click('#ficha-btn');
  await page.waitForFunction(() => document.getElementById('ficha-dialog').open);
  const cadOpen = await page.locator('#coz-caderno-details').evaluate((el) => el.open);
  if (!cadOpen) await page.locator('#coz-caderno-details > summary').click();
  await page.locator('#coz-caderno-notas').fill('Ingrediente 1');
  await page.locator('#coz-caderno-toolbar [data-nota-fmt="ul"]').click();
  await page.locator('#coz-caderno-notas').press('End');
  await page.locator('#coz-caderno-notas').press('Enter');
  await page.locator('#coz-caderno-notas').type('Ingrediente 2 ');
  await page.locator('#coz-caderno-toolbar [data-nota-fmt="bold"]').click();
  await page.locator('#coz-caderno-notas').press('End');
  await page.locator('#coz-caderno-notas').type(' ');
  await page.locator('#coz-caderno-toolbar [data-nota-fmt="italic"]').click();
  await page.click('#coz-caderno-preview-btn');
  const cozPrevHtml = await page.locator('#coz-caderno-preview').innerHTML();
  if (!/<ul>/.test(cozPrevHtml) || !/Ingrediente 1/.test(cozPrevHtml) || !/<strong>negrito<\/strong>/.test(cozPrevHtml) || !/<em>itálico<\/em>/.test(cozPrevHtml)) {
    throw new Error('Pré-visualização formatada do Caderno (Cozinheiro) falhou: ' + cozPrevHtml);
  }
  await page.click('#coz-caderno-preview-btn');
  const cozTaVis = await page.locator('#coz-caderno-notas').isVisible();
  if (!cozTaVis) throw new Error('Voltar para Editar no Caderno (Cozinheiro) não reexibiu o textarea');
  await page.click('#ficha-close');
  await page.waitForFunction(() => !document.getElementById('ficha-dialog').open);

  // 16) v3.7: Ponte Cozinheiro <-> Forjador (importar pacote e mesclar com Desfazer)
  const ponteJson = JSON.stringify({
    tipo: 'bancada-pacote-v1',
    v: 1,
    origem: 'forjador',
    carteira: { po: 25, pp: 0, pc: 0 },
    estoqueRamos: { azul: 3 }
  });
  await page.click('#diag-btn');
  await page.waitForFunction(() => document.getElementById('diag-dialog').open);
  await page.locator('#ponte-import-file').setInputFiles({
    name: 'ponte-forjador.json',
    mimeType: 'application/json',
    buffer: Buffer.from(ponteJson, 'utf8')
  });
  await page.waitForFunction(() => !document.getElementById('diag-dialog').open);
  await page.click('#toast-undo');

  // 17) v4.0: Transferência completa (PO + Prato + Frasco) entre Personagens + Modo Embutido (?embed=1)
  await runStage('v4', async () => {
    await page.click('#pers-btn');
    await page.waitForFunction(() => document.getElementById('personagens-dialog').open);
    await page.fill('#pers-transf-ouro', '15');
    const pratoOptVal = await page.locator('#pers-transf-prato option').nth(1).getAttribute('value');
    if (pratoOptVal != null) await page.selectOption('#pers-transf-prato', pratoOptVal);
    const frascoOptVal = await page.locator('#pers-transf-frasco option').nth(1).getAttribute('value');
    if (frascoOptVal) await page.selectOption('#pers-transf-frasco', frascoOptVal);
    await page.click('#pers-transf-btn');
    await page.click('#toast-undo');
    await page.click('#personagens-close');
    await page.waitForFunction(() => !document.getElementById('personagens-dialog').open);
  });

  // Menu do Caos: o d12 rolado no app marca a linha e copia o tempero para o Discord
  await runStage('dados', async () => {
    await page.evaluate(() => { window._copiado = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window._copiado = t; return Promise.resolve(); } } }); });
    await page.fill('#coz-nivel', '10');
    await page.dispatchEvent('#coz-nivel', 'input');
    await page.selectOption('#coz-arquetipo', 'exotico', { force: true });
    await page.click('#tab-especialidades');
    await page.click('#coz-sec-caos-box [data-rolar="coz-caos-ref-d12"]');
    const d12 = Number(await page.inputValue('#coz-caos-ref-d12'));
    if (!(d12 >= 1 && d12 <= 12)) throw new Error('d12 do Menu do Caos fora da faixa: ' + d12);
    const res = await page.locator('#coz-caos-result').textContent();
    if (!res.includes('d12 = ' + d12)) throw new Error('Rolar não marcou a linha do Caos: ' + res);
    await page.waitForFunction(() => window._copiado);
    const txt = await page.evaluate(() => window._copiado);
    if (!/^🎲 \*\*Menu do Caos\*\*: 1d12 = \*\*\d+\*\* → .+/.test(txt)) throw new Error('Texto copiado do Caos: ' + txt);
    await page.click('#tab-cozinha');
    await page.fill('#coz-nivel', '5');
    await page.dispatchEvent('#coz-nivel', 'input');
    await page.selectOption('#coz-arquetipo', 'mixologista', { force: true });
  });

  const embedPage = await context.newPage();
  embedPage.on('pageerror', (e) => errors.push('EMBED: ' + e.message));
  await embedPage.goto(fileUrl + '?embed=1');
  const isEmbedAttr = await embedPage.evaluate(() => document.documentElement.getAttribute('data-embed'));
  if (isEmbedAttr !== '1') throw new Error('Modo Embutido (?embed=1) não ativou data-embed');
  const titleHidden = await embedPage.evaluate(() => getComputedStyle(document.getElementById('hero-title')).display === 'none');
  if (!titleHidden) throw new Error('Modo Embutido não ocultou #hero-title');
  await embedPage.close();

  // Testar + Cardápio direto no Livro de Receitas
  await page.locator('#coz-receitas-list button', { hasText: '+ Cardápio' }).first().click();
  const cardPlusCount = await page.locator('#lista-items li').count();
  if (cardPlusCount !== 2) throw new Error('+ Cardápio em Receitas não adicionou item (esperado 2): ' + cardPlusCount);
  await page.click('#toast-undo');
  const cardUndoPlus = await page.locator('#lista-items li').count();
  if (cardUndoPlus !== 1) throw new Error('Desfazer + Cardápio não restaurou: ' + cardUndoPlus);

  // Testar filtros nos 8 Ramos (Na mochila)
  await page.click('#tab-despensa');
  await page.locator('#coz-ramos-filtro-bar [data-ramos-filtro="mochila"]').click();
  const ramosMochila = await page.locator('#coz-estoque-ramos-grid .coz-estoque-row').count();
  if (ramosMochila !== 4) throw new Error('Filtro Na mochila após Kit nv. 1 deveria mostrar 4 ramos: ' + ramosMochila);
  await page.locator('#coz-ramos-filtro-bar [data-ramos-filtro="todos"]').click();
  await page.click('#tab-cozinha');

  // 8) Backup v2 (prévia + Mesclar + Desfazer) e Diagnóstico (Limpar só a sessão + Ponto de Recuperação)
  const bkpJson = JSON.stringify({
    app: 'cozinheiro',
    v: 1,
    backupV: 2,
    exportadoEm: new Date().toISOString(),
    receitas: [{ id: 'imp-1', nome: 'Torta de Fênix' }],
    estoqueRamos: { amarelo: 4 }
  });
  await page.locator('#backup-file-input').setInputFiles({
    name: 'backup-teste.json',
    mimeType: 'application/json',
    buffer: Buffer.from(bkpJson, 'utf8')
  });
  await page.waitForFunction(() => document.getElementById('backup-import-dialog').open);
  await page.click('#backup-apply-merge');
  await page.waitForFunction(() => !document.getElementById('backup-import-dialog').open);
  const recAfterMerge = await page.locator('#coz-receitas-count').textContent();
  if (!recAfterMerge.startsWith('2 ')) throw new Error('Mesclar backup não somou receita: ' + recAfterMerge);
  // Testar Desfazer no toast
  await page.click('#toast-undo');
  const recAfterUndo = await page.locator('#coz-receitas-count').textContent();
  if (!recAfterUndo.startsWith('1 ')) throw new Error('Desfazer backup não restaurou receitas: ' + recAfterUndo);

  // Abrir Diagnóstico, limpar só a sessão e restaurar Ponto de Recuperação
  await page.click('#diag-btn');
  await page.waitForFunction(() => document.getElementById('diag-dialog').open);
  await page.click('#diag-clear-sess-btn');
  const cardAfterClear = await page.locator('#lista-items li').count();
  if (cardAfterClear !== 0) throw new Error('Limpar só a sessão não limpou Cardápio: ' + cardAfterClear);
  await page.click('#diag-btn');
  await page.waitForFunction(() => document.getElementById('diag-dialog').open);
  await page.click('#diag-restore-snap-btn');
  const cardAfterSnap = await page.locator('#lista-items li').count();
  if (cardAfterSnap !== 1) throw new Error('Ponto de Recuperação não restaurou Cardápio: ' + cardAfterSnap);

  // 8) Links blindados (?s= com Voltar à minha conta, ?s= quebrado, e ?l= somando ao Cardápio com Desfazer)
  const linkPage = await context.newPage();
  linkPage.on('pageerror', (e) => errors.push('LINK: ' + e.message));
  await linkPage.goto(fileUrl);
  // Link ?s= quebrado limpa a URL e mostra aviso
  await linkPage.goto(fileUrl + '?s=!!!invalido!!!');
  const brokenToast = await linkPage.locator('#toast-msg').textContent();
  if (!/inválido|cortado/i.test(brokenToast)) throw new Error('Aviso de link ?s= quebrado não apareceu: ' + brokenToast);
  // Link ?s= válido oferece "Voltar à minha conta"
  const b64Share = Buffer.from(JSON.stringify({ app: 'cozinheiro', v: 1, nivel: 12 }), 'utf8')
    .toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await linkPage.goto(fileUrl + '?s=' + b64Share);
  const nivShared = await linkPage.locator('#coz-nivel').inputValue();
  if (nivShared !== '12') throw new Error('Link ?s= não carregou nível 12: ' + nivShared);
  const undoBtnTxt = await linkPage.locator('#toast-undo').textContent();
  if (!/Voltar à minha conta/i.test(undoBtnTxt)) throw new Error('Botão Voltar à minha conta não apareceu: ' + undoBtnTxt);
  await linkPage.click('#toast-undo');
  const nivRestored = await linkPage.locator('#coz-nivel').inputValue();
  if (nivRestored !== '5') throw new Error('Voltar à minha conta não restaurou nível 5: ' + nivRestored);
  // Link ?l= soma ao Cardápio em vez de apagar o existente, e Desfazer volta
  const b64List = Buffer.from(JSON.stringify({
    app: 'cozinheiro', v: 1,
    itens: [{ n: 'Caldo Compartilhado', cd: 14, v: 5, r: '1 porção', d: '', q: 1, f: false }]
  }), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await linkPage.goto(fileUrl + '?l=' + b64List);
  const listSumCount = await linkPage.locator('#lista-items li').count();
  if (listSumCount !== 2) throw new Error('Link ?l= não somou ao Cardápio existente (esperado 2): ' + listSumCount);
  await linkPage.click('#toast-undo');
  const listUndoCount = await linkPage.locator('#lista-items li').count();
  if (listUndoCount !== 1) throw new Error('Desfazer em ?l= não restaurou Cardápio anterior: ' + listUndoCount);
  // Link ?p= importa novo personagem e Desfazer volta ao anterior
  const b64Pers = Buffer.from(JSON.stringify({
    app: 'cozinheiro', tipo: 'personagem', v: 1, n: 'Chef Link', c: '#805ad5',
    st: { nivel: 8 }, ca: { po: 42, pp: 0, pc: 0 }
  }), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await linkPage.goto(fileUrl + '?p=' + b64Pers);
  const persLinkNome = await linkPage.locator('#pers-btn-nome').textContent();
  if (persLinkNome !== 'Chef Link') throw new Error('Link ?p= não importou Chef Link: ' + persLinkNome);
  await linkPage.click('#toast-undo');
  const persUndoNome = await linkPage.locator('#pers-btn-nome').textContent();
  if (persUndoNome === 'Chef Link') throw new Error('Desfazer em ?p= não voltou ao personagem anterior');
  await linkPage.close();

  // 9) Teste real de Service Worker + manifest via servidor HTTP local
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8' };
  const server = http.createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0];
    const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
    const full = path.join(rootDir, rel);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    const pwaPage = await context.newPage();
    pwaPage.on('pageerror', (e) => errors.push('PWA: ' + e.message));
    await pwaPage.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
    const swReady = await pwaPage.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return !!reg.active;
    });
    if (!swReady) throw new Error('Service Worker não ficou ativo');
    await pwaPage.close();
  } finally {
    server.close();
  }

  await browser.close();
  if (errors.length) {
    console.error('Erros no console/página:', errors);
    process.exit(1);
  }
  console.log('E2E Cozinheiro OK: 20 fluxos sem erros.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
