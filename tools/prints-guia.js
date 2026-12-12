// Refaz os prints do Guia (assets/tutorial/) com as marcações numeradas.
// Uso: node tools/prints-guia.js   (precisa do index.html montado: python build.py)
// Por enquanto só o print 01 tem roteiro aqui; os outros foram feitos antes e seguem o mesmo padrão.
const path = require('path');
const marcar = require('./marcas.js');
const abrirNavegador = require('./navegador.js');
const raiz = path.join(__dirname, '..'), destino = path.join(raiz, 'assets', 'tutorial');
const url = 'file:///' + path.join(raiz, 'index.html').replace(/\\/g, '/');
const COR = '#1d5fd6';
(async () => {
  const b = await abrirNavegador();
  const page = await (await b.newContext({ viewport: { width: 1180, height: 740 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })).newPage();
  page.setDefaultTimeout(15000);
  await page.goto(url, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
  const versao = (await page.textContent('#novidades-ver')).trim();
  await page.evaluate((v) => { localStorage.clear(); localStorage.setItem('cozinheiro-novidades-visto', v); }, versao);
  await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1800);
  await page.addStyleTag({ content: 'canvas{display:none!important}' });
  await marcar(page, COR, [
    { sel: '#oficina-segmented', txt: '1 · Troque entre as 3 abas (teclas 1 a 3)' },
    { sel: 'button:has(#pers-btn-nome)', txt: '2 · Personagens e Mesas (Alt+P)' },
    { sel: '#ficha-btn', txt: '3 · Ficha, Carteira e Caderno (Alt+F)', lado: 'baixo' },
    { sel: '#result-card', txt: '4 · Resultado e o botão Mais' }]);
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(destino, '01-cozinha.jpg'), type: 'jpeg', quality: 80 });
  console.log('ok'); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
