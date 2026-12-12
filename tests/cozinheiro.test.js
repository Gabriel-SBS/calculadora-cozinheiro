'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = path.join(__dirname, '..', 'src');
const ARQUIVOS = [
  'core/ramos.js',
  'data/classe.js',
  'data/criaturas.js',
  'data/temperos.js',
  'data/mutacoes.js',
  'core/util.js',
  'core/notas-md.js',
  'regras/estado.js',
  'regras/regras-casa.js',
  'regras/editor.js',
  'regras/frascos.js',
  'regras/mesa-ferramentas.js',
  'regras/carteira.js',
  'regras/backup.js',
  'regras/campanha.js',
  'regras/bancada-ponte.js',
  'regras/comum.js',
  'regras/temperos.js',
  'regras/cozinha.js',
  'regras/especialidades.js',
];

const app = { btoa, atob };
vm.createContext(app);
for (const f of ARQUIVOS) {
  vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), app, { filename: f });
}

function approx(actual, expected, eps = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= eps, `Esperado ${expected}, obtido ${actual}`);
}

function estado(mudancas = {}) {
  return Object.assign(app.estadoPadrao(), mudancas);
}

test('Catálogos têm as quantidades exatas do Guia completo (p. 28–42)', () => {
  assert.equal(app.MUTACOES_DB.length, 21);
  assert.equal(app.MUTACOES_DB.filter((m) => m.tipo === 'benefica' && m.grau !== 'incalculavel').length, 13);
  assert.equal(app.MUTACOES_DB.filter((m) => m.tipo === 'malefica').length, 7);
  assert.equal(app.MUTACOES_DB.filter((m) => m.grau === 'incalculavel').length, 1);
  assert.equal(app.TEMPEROS_DB.length, 11);
  assert.equal(app.RAMOS_DB.length, 8);
  assert.equal(app.MENU_CAOS_DB.length, 12);
  assert.equal(app.ARQUETIPOS_DB.length, 4);
  assert.equal(app.TAMANHOS_CRIATURA.length, 6);
  assert.equal(app.CONDENSADO_TABELA.length, 5);
});

test('IDs únicos em todos os catálogos e ramos referenciados existem', () => {
  for (const [nome, lista] of [
    ['MUTACOES_DB', app.MUTACOES_DB],
    ['TEMPEROS_DB', app.TEMPEROS_DB],
    ['RAMOS_DB', app.RAMOS_DB],
    ['ARQUETIPOS_DB', app.ARQUETIPOS_DB],
  ]) {
    const ids = lista.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, `IDs duplicados em ${nome}`);
  }
  const ramosValidos = new Set(app.RAMOS_DB.map((r) => r.id));
  ramosValidos.add('qualquer');
  for (const t of app.TEMPEROS_DB) {
    for (const rm of t.ramos) {
      assert.ok(ramosValidos.has(rm.id), `Ramo inválido ${rm.id} em ${t.id}`);
    }
  }
});

test('Progressão: BP, dado de petiscos e CD em todos os 20 níveis', () => {
  const bpEsperado = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6];
  const petiscosEsperado = [
    '1d4', '1d4', '1d4', '2d4',
    '2d4', '2d4', '2d4', '3d4',
    '3d4', '3d4', '3d4', '4d4',
    '4d4', '4d4', '4d4', '5d4',
    '5d4', '5d4', '5d4', '5d4',
  ];
  for (let nv = 1; nv <= 20; nv++) {
    const p = app.progressoNivel(nv, false);
    assert.equal(p.bp, bpEsperado[nv - 1], `BP nível ${nv}`);
    assert.equal(p.petiscos, petiscosEsperado[nv - 1], `Petiscos nível ${nv}`);
    const cd = app.cdDegustacao(estado({ nivel: nv, modCon: 3 }));
    assert.equal(cd, 8 + bpEsperado[nv - 1] + 3, `CD nível ${nv}`);
  }
  // Néctar do Desejo soma +1 na CD (a partir do nv. 2)
  assert.equal(app.cdDegustacao(estado({ nivel: 5, modCon: 3, temperos: ['nectar_desejo'] })), 15);
  assert.equal(app.cdDegustacao(estado({ nivel: 1, modCon: 3, temperos: ['nectar_desejo'] })), 13);

  // Modo Iniciado em Cozinha Mágica (p. 215): 1d4 fixo, só Fraco, 1 tempero no nv. 2+
  const ini10 = app.progressoNivel(10, true);
  assert.equal(ini10.bp, 4);
  assert.equal(ini10.petiscos, '1d4');
  assert.equal(ini10.grauMax, 'fraco');
  assert.equal(ini10.maxMutacoesBase, 1);
  assert.equal(ini10.maxTemperos, 1);
  assert.equal(ini10.fastFood, false);
});

test('Limites de mutações nos níveis 1, 4, 5, 11, 12, 13, 18 e 20 com Essência Mutagênica e Fermento', () => {
  const casos = [
    { nivel: 1, base: 1, grau: 'fraco', fortes: 0 },
    { nivel: 4, base: 1, grau: 'fraco', fortes: 0 },
    { nivel: 5, base: 1, grau: 'medio', fortes: 0 },
    { nivel: 11, base: 2, grau: 'medio', fortes: 0 },
    { nivel: 12, base: 2, grau: 'medio', fortes: 0 },
    { nivel: 13, base: 2, grau: 'forte', fortes: 1 },
    { nivel: 18, base: 3, grau: 'forte', fortes: 1 },
    { nivel: 20, base: 3, grau: 'forte', fortes: 1 },
  ];
  for (const c of casos) {
    const l = app.limitesMutacoes(estado({ nivel: c.nivel }));
    assert.equal(l.totalMax, c.base, `base nv ${c.nivel}`);
    assert.equal(l.grauMax, c.grau, `grau nv ${c.nivel}`);
    assert.equal(l.maxFortes, c.fortes, `fortes nv ${c.nivel}`);
  }

  // Essência Mutagênica (+1 Fraca ou Média)
  assert.equal(app.limitesMutacoes(estado({ nivel: 11, temperos: ['essencia_mutagenica'] })).totalMax, 3);
  assert.equal(app.limitesMutacoes(estado({ nivel: 18, temperos: ['essencia_mutagenica'] })).totalMax, 4);

  // Fermento Arcanogástrico (nv 1–4 -> Médio; nv 5–12 -> Forte; nv 13+ -> 2 Fortes)
  assert.equal(app.limitesMutacoes(estado({ nivel: 4, temperos: ['fermento_arcanogastrico'] })).grauMax, 'medio');
  assert.equal(app.limitesMutacoes(estado({ nivel: 4, temperos: ['fermento_arcanogastrico'] })).maxMedias, 1, 'só 1 Média (p. 32)');
  assert.equal(app.limitesMutacoes(estado({ nivel: 12, temperos: ['fermento_arcanogastrico'] })).maxMedias, null);
  const duasMedias = app.avaliarMutacoes(estado({ nivel: 4, temperos: ['fermento_arcanogastrico'], mutacoes: [{ id: 'resistencia_dano' }, { id: 'pele_escamosa' }] }));
  assert.ok(duasMedias.erros.some((e) => /só 1 mutação Média/.test(e)));
  const f12 = app.limitesMutacoes(estado({ nivel: 12, temperos: ['fermento_arcanogastrico'] }));
  assert.equal(f12.grauMax, 'forte');
  assert.equal(f12.maxFortes, 1);
  const f13 = app.limitesMutacoes(estado({ nivel: 13, temperos: ['fermento_arcanogastrico'] }));
  assert.equal(f13.maxFortes, 2);

  // Nível 20: Crème de la Crème não conta no limite e pode coexistir com 1 Forte
  const av20 = app.avaliarMutacoes(estado({
    nivel: 20,
    mutacoes: [
      { id: 'imunidade_elemental', grau: 'forte' },
      { id: 'pericia_selvagem', grau: 'fraco' },
      { id: 'pele_escamosa', grau: 'medio' },
      { id: 'creme_de_la_creme', grau: 'incalculavel' },
    ],
  }));
  assert.equal(av20.valido, true);
  assert.equal(av20.usadas, 3);
  assert.equal(av20.creme, 1);

  // Estourar limite de Fortes sem Fermento dá erro
  const avErro = app.avaliarMutacoes(estado({
    nivel: 13,
    mutacoes: [
      { id: 'imunidade_elemental', grau: 'forte' },
      { id: 'sem_polegares', grau: 'forte' },
    ],
  }));
  assert.equal(avErro.valido, false);
});

test('Exótico: faixas de Mestre das Combinações e Gororoba para 1, 2, 3, 4, 5, 6 e 8 tipos', () => {
  const tipos = ['Besta', 'Dragão', 'Elemental', 'Fada', 'Gigante', 'Limo', 'Planta', 'Aberração'];
  // Nível 6: 1 -> 0, 2+ -> 1 (ainda sem Gororoba)
  assert.equal(app.bonusExoticoTipos(estado({ arquetipo: 'exotico', nivel: 6, criaturaTipos: tipos.slice(0, 1) })), 0);
  assert.equal(app.bonusExoticoTipos(estado({ arquetipo: 'exotico', nivel: 6, criaturaTipos: tipos.slice(0, 2) })), 1);
  assert.equal(app.bonusExoticoTipos(estado({ arquetipo: 'exotico', nivel: 6, criaturaTipos: tipos.slice(0, 6) })), 1);

  // Nível 14 (Gororoba): 1 -> 0, 2–3 -> +1, 4–5 -> +2, 6+ -> +3 (não soma com Mestre das Combinações)
  const esperado14 = [[1, 0], [2, 1], [3, 1], [4, 2], [5, 2], [6, 3], [8, 3]];
  for (const [n, exp] of esperado14) {
    assert.equal(
      app.bonusExoticoTipos(estado({ arquetipo: 'exotico', nivel: 14, criaturaTipos: tipos.slice(0, n) })),
      exp,
      `Gororoba com ${n} tipos`
    );
  }
});

test('Custo dos 11 Temperos Metamágicos com e sem Artesão, e Néctar do Desejo', () => {
  const cheios = {
    essencia_mutagenica: 20,
    fermento_arcanogastrico: 400,
    condimento_persistente: 15,
    tempero_fartura: 60,
    condimento_aerodinamico: 60,
    essencia_curativa: 100,
    essencia_protetora: 10,
    pimenta_ardida: 55,
    menta_fria: 55,
    aroma_toxico: 10,
  };
  for (const [id, preco] of Object.entries(cheios)) {
    const sem = app.calcTempero(id, { origem: 'comprar-ramos', artesao: false });
    const com = app.calcTempero(id, { origem: 'comprar-ramos', artesao: true });
    const forr = app.calcTempero(id, { origem: 'forragear', artesao: true });
    approx(sem.final, preco);
    approx(com.final, preco * 0.8);
    assert.equal(forr.final, 0);
  }

  // Néctar do Desejo: 3 ramos de 5 PO = 15 PO; vermelho + branco + preto = 350 PO
  const necMin = app.calcTempero('nectar_desejo', {
    origem: 'comprar-ramos', artesao: false, nectarRamos: ['amarelo', 'verde', 'laranja'],
  });
  const necMax = app.calcTempero('nectar_desejo', {
    origem: 'comprar-ramos', artesao: false, nectarRamos: ['vermelho', 'branco', 'preto'],
  });
  const necDup = app.calcTempero('nectar_desejo', {
    origem: 'comprar-ramos', artesao: false, nectarRamos: ['amarelo', 'amarelo', 'verde'],
  });
  assert.equal(necMin.nectarValido, true);
  approx(necMin.final, 15);
  approx(necMax.final, 350);
  assert.equal(necDup.nectarValido, false);
});

test('Barril Arcano: teto 50 PO em PO/PP/PC, 3 L/dia, dias até completar e peso', () => {
  const s = estado();
  // Compartimento 0: Veneno de verme-púrpura (2000 PO, 50 PO/dia -> 40 dias)
  s.barril[0] = { nome: 'Veneno de Verme-Púrpura', preco: 2000, precoMoeda: 'po', litros: 2, volumeUnidade: '', poDia: 50, poDiaMoeda: 'po', barato: false };
  const r1 = app.calcBarril(s.barril);
  approx(r1.totalPoDia, 50);
  assert.equal(r1.excedeuLimite, false);
  assert.equal(r1.compartimentos[0].diasUnidade, 40);
  approx(r1.pesoKg, 2);

  // Adicionar 4 PC/dia de cerveja ultrapassa 50 PO (estado guarda sempre PO, como campoMoeda)
  s.barril[1] = { nome: 'Cerveja', preco: app.paraPo(4, 'pc'), precoMoeda: 'pc', litros: 1, volumeUnidade: 1, poDia: app.paraPo(4, 'pc'), poDiaMoeda: 'pc', barato: true };
  const r2 = app.calcBarril(s.barril);
  assert.equal(r2.excedeuLimite, true);
  approx(r2.totalPoDia, 50.04);
  approx(r2.pesoKg, 3);

  // Reduzir veneno para 499 PP (49,9 PO) + 10 PC (0,1 PO) = 50 PO (dentro do limite)
  s.barril[0].poDia = app.paraPo(499, 'pp');
  s.barril[0].poDiaMoeda = 'pp';
  s.barril[1].poDia = app.paraPo(10, 'pc');
  s.barril[1].poDiaMoeda = 'pc'; // 0,1 PO = 2,5 L/dia (abaixo de 3 L/dia)
  const r3 = app.calcBarril(s.barril);
  assert.equal(r3.excedeuLimite, false);
  approx(r3.totalPoDia, 50);

  // Testar teto de 3 L/dia quando barato
  s.barril[0].poDia = 0;
  s.barril[1].poDia = 1;
  s.barril[1].poDiaMoeda = 'po'; // 1 PO / 0,04 PO = 25 L/dia, travado em 3 L/dia
  const r4 = app.calcBarril(s.barril);
  assert.equal(r4.compartimentos[1].litrosPorDia, 3);
  assert.equal(r4.compartimentos[1].diasParaEncher, 2); // faltam 4 L / 3 L/dia = ceil 2
});

test('Mini Chef, escalas, formatos, mínimo de 1 PC e recusa de link de outro app', () => {
  const mc = app.calcMiniChef(9);
  assert.equal(mc.ca, 14); // 10 + BP(4)
  assert.equal(mc.pv, 45); // 5 * 9
  assert.equal(mc.custoPo, 25);
  assert.equal(mc.horas, 4);

  assert.equal(app.escalasNivel(1, false).armasNaturais, '1d8');
  assert.equal(app.escalasNivel(5, false).armasNaturais, '1d10');
  assert.equal(app.escalasNivel(11, false).armasNaturais, '2d6');
  assert.equal(app.escalasNivel(17, false).armasNaturais, '2d8');
  assert.equal(app.escalasNivel(17, false).areaOfensivo, '5d6');

  // Formatos: Fast Food e Aerodinâmico
  assert.equal(app.infoFormato(estado({ nivel: 17, formato: 'refeicao' })).consumo, '1 ação (Fast Food)');
  assert.equal(app.infoFormato(estado({ nivel: 5, formato: 'petisco', temperos: ['condimento_aerodinamico'] })).alcance, '18 m (vantagem vs hostil)');

  // Mínimo de 1 PC e recusa de link da Forja
  approx(app.minimoPc(0.003), 0.01);
  assert.equal(app.minimoPc(0), 0);
  assert.equal(app.linkDesteApp({ app: 'forjador', v: 1 }), false);
  assert.equal(app.linkDesteApp({ app: 'cozinheiro', v: 1 }), true);
});

test('Núcleo compartilhado não cita nada específico de Cozinheiro nem de Forjador', () => {
  const compartilhados = [
    'src/core/util.js',
    'src/core/icones.js',
    'src/core/combo.js',
    'src/core/campo-moeda.js',
    'src/core/menu-sel.js',
    'src/core/ramos.js',
    'src/regras/comum.js',
    'src/core/controles.js',
    'src/core/tema.js',
  ];
  for (const rel of compartilhados) {
    const raw = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
    const code = raw.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    assert.equal(/cozinheiro|forjador/i.test(code), false, `${rel} não deve citar nome de app específico no código`);
  }
});

test('Links compartilhados (?s= / ?l=) fazem round-trip de encode/decode com APP_ID', () => {
  const payload = { app: app.APP_ID, v: app.APP_LINK_V, nivel: 11, arquetipo: 'exotico' };
  const b64 = app.encodeJsonB64(payload);
  const back = app.decodeJsonB64(b64);
  assert.deepEqual({ ...back }, payload);
  assert.equal(app.linkDesteApp(back), true);
});

test('Compatibilidade de tempero com formato, Cozinha do Caos (0 PO) e Iniciado em Magia', () => {
  // Aerodinâmico em Refeição gera aviso; em Petisco não
  const av1 = app.avaliarTemperosFormato(estado({ nivel: 5, formato: 'refeicao', temperos: ['condimento_aerodinamico'] }));
  assert.equal(av1.length, 1);
  const av2 = app.avaliarTemperosFormato(estado({ nivel: 5, formato: 'petisco', temperos: ['condimento_aerodinamico'] }));
  assert.equal(av2.length, 0);
  // Fartura vale em Refeição e Petisco (p. 33); em Bebida gera aviso
  const av3 = app.avaliarTemperosFormato(estado({ nivel: 5, formato: 'petisco', temperos: ['tempero_fartura'] }));
  assert.equal(av3.length, 0);
  const av3b = app.avaliarTemperosFormato(estado({ nivel: 10, arquetipo: 'mixologista', formato: 'bebida', temperos: ['tempero_fartura'] }));
  assert.equal(av3b.length, 1);
  // Néctar do Desejo não soma +1 CD no formato comum (p. 32)
  assert.equal(app.cdDegustacao(estado({ nivel: 5, modCon: 3, formato: 'comum', temperos: ['nectar_desejo'] })), 14);

  // Cozinha do Caos (Exótico nv. 10, 2 tipos, Refeição): Néctar grátis dá +1 CD sem custo
  const sCaos = estado({
    nivel: 10,
    modCon: 3,
    arquetipo: 'exotico',
    formato: 'refeicao',
    criaturaTipos: ['Dragão', 'Besta'],
    caosAtivo: true,
    caosTemperoId: 'nectar_desejo'
  });
  const cCaos = app.calcCozinha(sCaos);
  assert.equal(cCaos.caosElegivel, true);
  assert.equal(cCaos.cd, 8 + 4 + 3 + 1);
  assert.equal(cCaos.custoTemperos.final, 0);

  // Iniciado em Magia (nv. 5, BP +3, SAB +2 -> CD 13, ataque +5)
  const mag = app.calcIniciadoMagia(estado({ nivel: 5, magiaAtrib: 'sab', magiaMod: 2 }));
  assert.equal(mag.atributo, 'SAB');
  assert.equal(mag.cd, 13);
  assert.equal(mag.ataque, 5);
  assert.equal(app.calcIniciadoMagia(estado({ nivel: 5, iniciado: true })), null);
});

test('Downtime no Barril Arcano, Condensado Arcano e Estoque de Ramos', () => {
  const s = estado();
  s.barril[0] = { nome: 'Cerveja', preco: app.paraPo(4, 'pc'), precoMoeda: 'pc', litros: 1, volumeUnidade: 1, poDia: 1, poDiaMoeda: 'po', barato: true };
  // 1 dia produz 3 L (teto barato) -> vai de 1 L para 4 L
  const d1 = app.avancarDiasBarril(s.barril, 1);
  approx(d1.compartimentos[0].litros, 4);
  approx(d1.litrosProduzidos, 3);
  assert.equal(d1.cheiosNovos.length, 0);
  // Mais 1 dia trava em 5 L e marca como cheio
  const d2 = app.avancarDiasBarril(d1.compartimentos, 1);
  approx(d2.compartimentos[0].litros, 5);
  approx(d2.litrosProduzidos, 1);
  assert.equal(d2.cheiosNovos.length, 1);

  // Condensado Arcano Incomum (7 dias)
  const c1 = app.avancarDiasCondensado('incomum', 2, 3);
  assert.equal(c1.diasDepois, 5);
  assert.equal(c1.restante, 2);
  assert.equal(c1.pronto, false);
  const c2 = app.avancarDiasCondensado('incomum', 5, 4);
  assert.equal(c2.diasDepois, 7);
  assert.equal(c2.pronto, true);

  // Estoque de ramos com Kit inicial (2 amarelo, 2 verde, 2 laranja, 2 roxo)
  const est = Object.assign(app.estoqueRamosVazio(), app.RAMOS_KIT_INICIAL);
  const rOk = app.descontarRamosEstoque(est, { amarelo: 1, verde: 1, laranja: 1, roxo: 1 });
  assert.equal(rOk.ok, true);
  assert.equal(rOk.novoEstoque.amarelo, 1);
  const rFail = app.descontarRamosEstoque(rOk.novoEstoque, { vermelho: 1 });
  assert.equal(rFail.ok, false);
  assert.equal(rFail.faltando[0].id, 'vermelho');
});

test('Barril: PO acumulado para líquidos caros, Bebida Mágica (1d/comp.) e Economia de Ação', () => {
  const s = estado();
  // Veneno de Verme-Púrpura (2000 PO, sem volume definido, 50 PO/dia)
  s.barril[0] = { nome: 'Veneno de Verme-Púrpura', preco: 2000, precoMoeda: 'po', litros: 0, poAcumulado: 0, volumeUnidade: '', poDia: 50, poDiaMoeda: 'po', barato: false, bebidaMagica: false, diasBebida: 0 };
  // Bebida Mágica no comp. 1 (não consome 50 PO/dia, pronta em 1 dia)
  s.barril[1] = { nome: 'Suco de Dragão', preco: 0, precoMoeda: 'po', litros: 0, poAcumulado: 0, volumeUnidade: '', poDia: 20, poDiaMoeda: 'po', barato: false, bebidaMagica: true, diasBebida: 0 };

  const b0 = app.calcBarril(s.barril);
  approx(b0.totalPoDia, 50); // comp. 1 é bebida mágica -> não soma no teto de 50 PO/dia
  assert.equal(b0.excedeuLimite, false);

  const av = app.avancarDiasBarril(s.barril, 10);
  approx(av.compartimentos[0].poAcumulado, 500);
  assert.equal(av.compartimentos[1].diasBebida, 1);

  const b1 = app.calcBarril(av.compartimentos);
  approx(b1.compartimentos[0].poFaltamUnidade, 1500);
  assert.equal(b1.compartimentos[0].diasFaltamUnidade, 30);
  assert.equal(b1.compartimentos[1].bebidaPronta, true);

  // Economia de Ação: Açougueiro nv. 14 + Buffet
  const eco = app.calcEconomiaAcao(estado({ nivel: 14, arquetipo: 'acougueiro', caminho7: 'buffet' }));
  assert.ok(eco.acao.some(t => /Ataque Extra/.test(t)));
  assert.ok(eco.bonus.some(t => /Especial do Chef/.test(t)));
  assert.ok(eco.livre.some(t => /Buffet/.test(t)));
  assert.ok(eco.passivo.some(t => /18–20/.test(t)));
  assert.ok(app.LIQUIDOS_PRESETS.length >= 8);
});

test('Talentos de Arquétipo: Extra (p. 211), Versátil (p. 211) e Duplo (p. 214)', () => {
  // Nível 2 não tem nenhum arquétipo ativo
  const h2 = app.habilidadesArquetipoAtivas(estado({ nivel: 2, arquetipo: 'mixologista' }));
  assert.deepEqual([...h2.arquetipos], []);

  // Arquétipo Extra: Açougueiro nv. 6 pega Mixologista e Exótico como extras -> só nv. 3 de cada
  const sExtra = estado({ nivel: 6, arquetipo: 'acougueiro', arquetiposExtras: ['mixologista', 'exotico'] });
  const hExtra = app.habilidadesArquetipoAtivas(sExtra);
  assert.equal(hExtra.tem('acougueiro', 3), true);
  assert.equal(hExtra.tem('acougueiro', 6), true);
  assert.equal(hExtra.tem('mixologista', 3), true);
  assert.equal(hExtra.tem('mixologista', 6), false); // Extra só dá nv. 3
  assert.equal(hExtra.tem('exotico', 3), true);
  assert.equal(hExtra.tem('exotico', 6), false);
  // Pré-requisito é nível 4 de personagem (multiclasse): Cozinheiro nv. 3 já pode; nv. 2 não tem arquétipo
  assert.equal(app.habilidadesArquetipoAtivas(estado({ nivel: 3, arquetipo: 'acougueiro', arquetiposExtras: ['mixologista'] })).tem('mixologista', 3), true);
  assert.equal(app.habilidadesArquetipoAtivas(estado({ nivel: 2, arquetipo: 'acougueiro', arquetiposExtras: ['mixologista'] })).tem('mixologista', 3), false);
  assert.deepEqual([...hExtra.arquetipos], ['acougueiro', 'exotico', 'mixologista']);

  // Arquétipo Versátil (nv. 6+): Exótico nv. 14 troca Gororoba (nv. 14) por Mixologia/Bebidas Mágicas (nv. 10)
  const sVers = estado({
    nivel: 14,
    arquetipo: 'exotico',
    formato: 'bebida',
    criaturaTipos: ['Dragão', 'Besta', 'Fada', 'Planta', 'Elemental', 'Gigante'],
    arquetipoVersatil: { '6': '', '10': '', '14': 'mixologista:10' }
  });
  const hVers = app.habilidadesArquetipoAtivas(sVers);
  assert.equal(hVers.tem('exotico', 14), false); // perdeu Gororoba
  assert.equal(hVers.tem('exotico', 6), true);   // manteve Mestre das Combinações (+1)
  assert.equal(hVers.tem('mixologista', 10), true); // ganhou Bebidas Mágicas
  assert.equal(app.bonusExoticoTipos(sVers), 1); // só Mestre das Combinações (+1), não +3 de Gororoba
  assert.equal(app.infoFormato(sVers).formato, 'bebida'); // Bebida Mágica liberada!

  // Dádiva Épica: Arquétipo Duplo (nv. 19+): Mixologista pega Exótico completo
  const sDuplo = estado({
    nivel: 19,
    arquetipo: 'mixologista',
    arquetipoDuplo: 'exotico',
    formato: 'refeicao',
    criaturaTipos: ['Dragão', 'Besta', 'Fada', 'Planta', 'Elemental', 'Gigante'],
    caosAtivo: true,
    caosTemperoId: 'nectar_desejo'
  });
  const hDuplo = app.habilidadesArquetipoAtivas(sDuplo);
  assert.equal(hDuplo.tem('mixologista', 14), true);
  assert.equal(hDuplo.tem('exotico', 14), true);
  assert.equal(app.bonusExoticoTipos(sDuplo), 3);
  assert.equal(app.caosElegivel(sDuplo), true);
  const ecoDuplo = app.calcEconomiaAcao(sDuplo);
  assert.ok(ecoDuplo.passivo.some(t => /Sommelier/.test(t)));
  assert.ok(ecoDuplo.passivo.some(t => /Mini Chef/.test(t)));
});

test('Catálogo de criaturas, Kit nv. 1 da Despensa, Defumador e Alimento Comum/Poção', () => {
  // Todas as 308 criaturas (SRD 5.1 em PT-BR + Kit nv. 1) têm tamanho, tipo comestível e mutações válidas
  assert.ok(app.CRIATURAS_SUGESTOES.length >= 300);
  for (const cr of app.CRIATURAS_SUGESTOES) {
    assert.ok(app.tamanhoById(cr.tamanho), `tamanho inválido em ${cr.id}`);
    assert.ok(app.TIPOS_CRIATURA.includes(cr.tipo), `tipo não comestível ou inválido em ${cr.id}: ${cr.tipo}`);
    for (const s of cr.mutacoes) {
      assert.ok(app.mutacaoById(s.id), `mutação sugerida inexistente: ${s.id}`);
    }
  }
  assert.equal(app.DESPENSA_KIT_INICIAL.length, 3);

  // Defumador (Hell's Kitchen nv. 10+ em Refeição Mágica de carne de Corruptor, p. 38)
  assert.equal(app.defumadorElegivel(estado({ nivel: 9, arquetipo: 'hells_kitchen', formato: 'refeicao', criaturaTipos: ['Corruptor'] })), false);
  assert.equal(app.defumadorElegivel(estado({ nivel: 10, arquetipo: 'hells_kitchen', formato: 'refeicao', criaturaTipos: ['Corruptor'] })), true);
  assert.equal(app.defumadorElegivel(estado({ nivel: 10, arquetipo: 'hells_kitchen', formato: 'refeicao', criaturaTipos: ['Besta'] })), false);
  assert.equal(app.defumadorElegivel(estado({ nivel: 10, arquetipo: 'hells_kitchen', formato: 'petisco', criaturaTipos: ['Corruptor'] })), false);

  // Alimento Comum / Poção (p. 32): aceita os 5 temperos gerais, avisa nos de prato mágico
  const fComum = app.infoFormato(estado({ nivel: 5, formato: 'comum' }));
  assert.equal(fComum.formato, 'comum');
  assert.equal(fComum.semMutacoes, true);
  assert.equal(fComum.contaLimiteAtivas, false);
  assert.equal(app.avaliarTemperosFormato(estado({ nivel: 5, formato: 'comum', temperos: ['pimenta_ardida'] })).length, 0);
  assert.equal(app.avaliarTemperosFormato(estado({ nivel: 5, formato: 'comum', temperos: ['essencia_mutagenica'] })).length, 1);
});

test('Lista de compras de ramos para o Cardápio e Descanso Curto/Longo', () => {
  // 2 pratos pendentes com Essência Curativa (vermelho 50 + azul 50 = 100 PO) e 1 já consumido
  const card = [
    { feito: false, qtd: 2, snapshot: estado({ temperos: ['essencia_curativa'] }) },
    { feito: true, qtd: 1, snapshot: estado({ temperos: ['fermento_arcanogastrico'] }) }
  ];
  const est = Object.assign(app.estoqueRamosVazio(), { vermelho: 1, azul: 0 });
  // Precisa 2 vermelhos e 2 azuis; tem 1 vermelho -> falta 1 vermelho (50) + 2 azuis (100) = 150 PO cheio, 120 PO com Artesão
  const compras = app.calcListaComprasRamos(card, est, true);
  assert.equal(compras.pratosContados, 1);
  approx(compras.cheioTotal, 150);
  approx(compras.final, 120);

  // Descanso Curto: zera Cozinha de Mefistófeles
  const sRest = estado({
    nivel: 14,
    arquetipo: 'hells_kitchen',
    arquetiposExtras: ['mixologista'],
    usosArquetipo: { esquentarMetal: 2, demonologia: true, defumador: true, mefistofeles: true }
  });
  sRest.barril[0] = { nome: 'Cerveja', preco: app.paraPo(4, 'pc'), precoMoeda: 'pc', litros: 0, poAcumulado: 0, volumeUnidade: 1, poDia: 1, poDiaMoeda: 'po', barato: true, bebidaMagica: false, diasBebida: 0 };
  const dCurto = app.aplicarDescanso(sRest, 'curto');
  assert.equal(dCurto.estado.usosArquetipo.mefistofeles, false);
  assert.equal(dCurto.estado.usosArquetipo.defumador, true);

  // Descanso Longo: reseta usos diários e avança +1 dia no Barril (via Arquétipo Extra Mixologista)
  const dLongo = app.aplicarDescanso(sRest, 'longo');
  assert.equal(dLongo.estado.usosArquetipo.defumador, false);
  assert.equal(dLongo.estado.usosArquetipo.demonologia, false);
  assert.equal(dLongo.estado.usosArquetipo.mefistofeles, false);
  approx(dLongo.estado.barril[0].litros, 3);
});

test('safeStorageSet respeita trava _storageFrozen e aciona _onStorageError quando a cota falha', () => {
  const saved = new Map();
  let erros = 0;
  const ctx = {
    localStorage: {
      setItem(k, v) {
        if (k === '__fail__') throw new Error('QuotaExceededError');
        saved.set(k, v);
      }
    },
    window: {
      _storageFrozen: false,
      _onStorageError() { erros++; }
    },
    Date,
    Math,
    isFinite,
    parseFloat,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src/core/util.js'), 'utf8'), ctx);

  assert.equal(ctx.safeStorageSet('k1', 'v1'), true);
  assert.equal(saved.get('k1'), 'v1');

  ctx.window._storageFrozen = true;
  assert.equal(ctx.safeStorageSet('k2', 'v2'), false);
  assert.equal(saved.has('k2'), false);

  ctx.window._storageFrozen = false;
  assert.equal(ctx.safeStorageSet('__fail__', 'x'), false);
  assert.equal(erros, 1);
});

test('build.py, manifest.webmanifest, sw.js e NOVIDADES estão consistentes', () => {
  const root = path.join(__dirname, '..');
  const buildPy = fs.readFileSync(path.join(root, 'build.py'), 'utf8');
  const parts = [...buildPy.matchAll(/SRC\s*\/\s*"([^"]+)"\s*\/\s*"([^"]+)"/g)].map(m => path.join('src', m[1], m[2]));
  assert.ok(parts.length >= 15, 'build.py deve listar todos os módulos de APP_PARTS');
  for (const rel of parts) {
    assert.ok(fs.existsSync(path.join(root, rel)), `Módulo faltando em build.py: ${rel}`);
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.short_name, 'Cozinheiro');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.start_url);

  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /manifest\.webmanifest/);
  assert.match(sw, /SKIP_WAITING/);
  assert.match(sw, /!url\.search/);

  const novCtx = {};
  vm.createContext(novCtx);
  vm.runInContext(fs.readFileSync(path.join(root, 'src/data/novidades.js'), 'utf8'), novCtx);
  assert.equal(novCtx.NOVIDADES[0].versao, novCtx.NOVIDADES_VERSAO);

  const tpl = fs.readFileSync(path.join(root, 'src/template.html'), 'utf8');
  const mVer = tpl.match(/id="novidades-ver"[^>]*>([^<]+)</);
  assert.ok(mVer, 'template.html deve ter #novidades-ver');
  assert.equal(mVer[1].trim(), novCtx.NOVIDADES_VERSAO);
});

test('Integridade HTML/JS: todo getElementById de src/ui existe no template.html', () => {
  const root = path.join(__dirname, '..');
  const tpl = fs.readFileSync(path.join(root, 'src/template.html'), 'utf8');
  const htmlIds = new Set([...tpl.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const uiDir = path.join(root, 'src', 'ui');
  const faltando = [];
  for (const fname of fs.readdirSync(uiDir)) {
    if (!fname.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(uiDir, fname), 'utf8');
    for (const m of src.matchAll(/document\.getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const id = m[1];
      if (!htmlIds.has(id)) faltando.push(`${fname}: #${id}`);
    }
  }
  assert.deepEqual(faltando, [], `IDs referenciados em src/ui sem elemento no template.html: ${faltando.join(', ')}`);
});

test('Backup v2: checksum, validação (v1, v2, adulterado, outro app) e mesclagem de coleções', () => {
  const dadosOrig = {
    state: estado({ nivel: 7, arquetipo: 'exotico' }),
    cardapio: [{ id: 'c1', nome: 'Sopa de Urso', cd: 14, valor: 10 }],
    despensa: [{ id: 'd1', nome: 'Urso-Coruja', tamanho: 'grande', tipo: 'Monstruosidade' }],
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 2, vermelho: 1 }),
    receitas: [{ id: 'r1', nome: 'Assado Real' }],
    grupo: [{ id: 'g1', nome: 'Jordan', efeito: 'Refeição' }],
    homebrewCriaturas: [{ id: 'hb1', nome: 'Dragão de Pimenta', tamanho: 'grande', tipo: 'Dragão' }]
  };

  // Payload v2 com checksum válido
  const payload = app.montarPayloadBackup(dadosOrig, 'v2.6');
  assert.equal(payload.app, app.APP_ID);
  assert.equal(payload.backupV, app.BACKUP_V);
  assert.equal(typeof payload.checksum, 'string');
  assert.equal(payload.checksum.length, 8);

  const valOk = app.validarBackupPayload(payload);
  assert.equal(valOk.ok, true);
  assert.equal(valOk.checksumOk, true);
  assert.equal(valOk.avisos.length, 0);
  assert.equal(valOk.resumo.length, 7);
  assert.equal(app.contarItensRamos(valOk.dados.estoqueRamos), 3);

  // Checksum adulterado gera aviso sem bloquear
  const adulterado = JSON.parse(JSON.stringify(payload));
  adulterado.receitas.push({ id: 'r2', nome: 'Outro Prato' });
  const valAd = app.validarBackupPayload(adulterado);
  assert.equal(valAd.ok, true);
  assert.equal(valAd.checksumOk, false);
  assert.ok(valAd.avisos.length >= 1);

  // Compatibilidade com backup v1 (chaves na raiz, sem checksum)
  const v1 = {
    app: app.APP_ID,
    v: 1,
    state: estado({ nivel: 4 }),
    receitas: [{ id: 'r1', nome: 'Prato v1' }]
  };
  const valV1 = app.validarBackupPayload(v1);
  assert.equal(valV1.ok, true);
  assert.equal(valV1.backupV, 1);
  assert.equal(valV1.resumo.some((r) => r.key === 'receitas'), true);

  // Rejeita backup de outra calculadora
  const outroApp = { app: 'forjador', backupV: 2, state: {} };
  assert.equal(app.validarBackupPayload(outroApp).ok, false);

  // Mesclar soma estoqueRamos e une listas sem duplicar IDs iguais
  const atual = {
    state: estado({ nivel: 3 }),
    cardapio: [{ id: 'c0', nome: 'Caldo', cd: 12 }],
    despensa: [{ id: 'd1', nome: 'Urso-Coruja', tamanho: 'grande', tipo: 'Monstruosidade' }],
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 3, verde: 2 }),
    receitas: [{ id: 'r1', nome: 'Assado Real' }, { id: 'r9', nome: 'Sopa Antiga' }],
    grupo: [{ id: 'g1', nome: 'Jordan' }],
    homebrewCriaturas: []
  };
  const todosBlocos = ['cardapio', 'despensa', 'estoqueRamos', 'receitas', 'grupo', 'homebrewCriaturas'];
  const mesclado = app.mesclarColecoesBackup(atual, valOk.dados, todosBlocos, 'merge');
  assert.equal(mesclado.estoqueRamos.amarelo, 5);
  assert.equal(mesclado.estoqueRamos.vermelho, 1);
  assert.equal(mesclado.estoqueRamos.verde, 2);
  assert.equal(mesclado.receitas.length, 2); // r1 não duplica
  assert.equal(mesclado.despensa.length, 1); // d1 não duplica
  assert.equal(mesclado.cardapio.length, 2);
  assert.equal(mesclado.grupo.length, 1); // g1 não duplica
  assert.equal(mesclado.homebrewCriaturas.length, 1);

  // Substituir troca os blocos selecionados sem somar
  const subst = app.mesclarColecoesBackup(atual, valOk.dados, ['estoqueRamos', 'receitas'], 'replace');
  assert.equal(subst.estoqueRamos.amarelo, 2);
  assert.equal(subst.estoqueRamos.verde, 0);
  assert.equal(subst.receitas.length, 1);
  assert.equal(subst.cardapio.length, 1); // não selecionado, mantém atual
});

test('Carteira (PO/PP/PC), dividir saque, converter troco, Caderno, Resumo pro Mestre, Ficha .md e CSV', () => {
  // Carteira: soma, gasto, bloqueio de saldo negativo e conversão de troco
  let c = app.carteiraPadrao();
  let r1 = app.ajustarCarteira(c, 50.25, 'Saque inicial', 'ganho');
  assert.equal(r1.ok, true);
  assert.equal(r1.carteira.po, 50);
  assert.equal(r1.carteira.pp, 2);
  assert.equal(r1.carteira.pc, 5);
  assert.equal(r1.carteira.historico.length, 1);

  let rSemSaldo = app.ajustarCarteira(r1.carteira, -60, 'Caro demais', 'gasto');
  assert.equal(rSemSaldo.ok, false);
  approx(rSemSaldo.faltaPo, 9.75);

  let rGasto = app.ajustarCarteira(r1.carteira, -25, 'Mini Chef', 'gasto');
  assert.equal(rGasto.ok, true);
  approx(app.carteiraTotalPo(rGasto.carteira), 25.25);

  // Converter troco (135 PC + 12 PP + 1 PO = 355 PC = 3 PO, 5 PP, 5 PC)
  const conv = app.converterTrocoCarteira({ po: 1, pp: 12, pc: 135, historico: [] });
  assert.equal(conv.po, 3);
  assert.equal(conv.pp, 5);
  assert.equal(conv.pc, 5);

  // Dividir saque: 100 PO ÷ 3 = 33.33 PO + resto 1 PC
  const div = app.dividirSaqueCarteira(100, 3);
  assert.equal(div.pessoas, 3);
  approx(div.partePo, 33.33);
  assert.equal(div.restoPc, 1);

  // Resumo p/ Mestre e Ficha .md
  const ctx = {
    state: estado({ nivel: 6, arquetipo: 'mixologista' }),
    carteira: rGasto.carteira,
    caderno: { notas: 'Caçar basilisco', checklist: [{ id: '1', texto: 'Comprar ramo azul', feito: false }] },
    cardapio: [{ nome: 'Refeição de Urso', formato: 'refeicao', cd: 13, valor: 40, qtd: 1, rende: '1 refeição', feito: false, detalhes: 'Pele Dura' }],
    despensa: [{ nome: 'Urso-Coruja', tamanho: 'grande', tipo: 'Monstruosidade', porcoes: 20, notas: 'Forte' }],
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 2 }),
    receitas: [{ nome: 'Caldo Rápido', resumo: 'Refeição' }],
    grupo: [{ nome: 'Jordan', prato: 'Refeição de Urso', bebida: '' }]
  };
  const resumo = app.gerarResumoMestre(ctx);
  assert.match(resumo, /Nv\. 6 · Mixologista/);
  assert.match(resumo, /25 PO, 2 PP, 5 PC/);
  assert.match(resumo, /Comprar ramo azul/);

  const md = app.gerarFichaMarkdown(ctx);
  assert.match(md, /^# Ficha do Cozinheiro/);
  assert.match(md, /## Estoque dos 8 Ramos/);
  assert.match(md, /Caçar basilisco/);

  const csvCard = app.gerarCsvCardapio(ctx.cardapio);
  assert.ok(csvCard.startsWith('\uFEFFNome;Formato;CD;'));
  assert.match(csvCard, /Refeição de Urso/);

  const csvDesp = app.gerarCsvDespensa(ctx.despensa);
  assert.ok(csvDesp.startsWith('\uFEFFCriatura;Tamanho;Tipo;'));
  assert.match(csvDesp, /Urso-Coruja;grande;Monstruosidade;20;Forte/);
});

test('Regras da Casa (Artesão, economia, Barril) e JSON VTT do Prato', () => {
  // Padrão do Guia não marca nenhuma alteração
  const def = app.regrasCasaPadrao();
  assert.equal(app.regrasCasaAlteradas(def).length, 0);

  // Regras customizadas aplicam em calcTempero e calcBarril sem alterar o padrão global
  const rc = app.sanitizarRegrasCasa({
    artesaoDescPct: 50,
    multEconomia: 2,
    barrilVolumeFrascoL: 0.5,
    barrilLimitePoDia: 100,
    barrilLimiteLitrosBarato: 5,
    limiteAtivasModo: 'custom',
    limiteAtivasCustom: 4
  });
  assert.equal(app.regrasCasaAlteradas(rc).length, 6);

  // Essência Curativa = 100 PO cheio × 2 (economia) = 200 PO × 50% (Artesão 50%) = 100 PO
  const ct = app.calcTempero('essencia_curativa', { origem: 'comprar-ramos', artesao: true, regrasCasa: rc });
  approx(ct.cheioTotal, 200);
  approx(ct.final, 100);

  // Barril com limite 100 PO/dia e frasco padrão 0.5 L
  const comp = app.estadoPadrao().barril;
  comp[0] = Object.assign(app.compartimentoVazio(), { nome: 'Ácido', preco: 25, poDia: 75, volumeUnidade: 0, barato: false });
  const rb = app.calcBarril(comp, rc);
  assert.equal(rb.excedeuLimite, false);
  approx(rb.restantePoDia, 25);
  approx(rb.compartimentos[0].litrosPorDia, 1.5); // (75/25) * 0.5 L

  // JSON VTT (Foundry/Roll20)
  const stVtt = estado({ nivel: 5, criaturaNome: 'Urso-Coruja', mutacoes: [{ id: 'pele_dura', detalhe: '' }], temperos: ['pimenta_ardida'] });
  const vtt = app.gerarJsonVttPrato(stVtt, app.calcCozinha(stVtt));
  assert.equal(vtt.type, 'consumable');
  assert.equal(vtt.system.save.dc, 13);
  assert.match(vtt.name, /Urso-Coruja/);
  assert.equal(vtt.flags['cozinha-do-cozinheiro'].mutacoes.length, 1);
});

test('v3.0: Personagens, Mesas, Pacote da Mesa, link ?p= e resumo automático do Modo Sessão', () => {
  // Pacote da Mesa: monta com checksum e valida, rejeitando outro app
  const mesa = app.criarMesaObj('Campanha do Norte', [{ id: 'hb1', nome: 'Lobo Ártico', tamanho: 'medio', tipo: 'Besta' }], { artesaoDescPct: 30 });
  const pkt = app.montarPacoteMesa(mesa);
  assert.equal(pkt.tipo, 'pacote-mesa');
  assert.equal(pkt.checksum.length, 8);
  const valOk = app.validarPacoteMesa(pkt);
  assert.equal(valOk.ok, true);
  assert.equal(valOk.nome, 'Campanha do Norte');
  assert.equal(valOk.homebrewCriaturas.length, 1);
  assert.equal(valOk.regrasCasa.artesaoDescPct, 30);
  assert.equal(app.validarPacoteMesa({ app: 'forjador', tipo: 'pacote-mesa' }).ok, false);

  // Link de personagem (?p=) faz round-trip completo
  const pers = app.criarPersonagemObj('Chef Torin', '#2f855a', mesa.id, {});
  const b64 = app.codificarLinkPersonagem(pers, {
    state: estado({ nivel: 9, arquetipo: 'exotico' }),
    carteira: { po: 75, pp: 4, pc: 0, historico: [] },
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { azul: 3 }),
    receitas: [{ id: 'r1', nome: 'Guisado de Hidra' }]
  });
  const dec = app.decodificarLinkPersonagem(b64);
  assert.equal(dec.ok, true);
  assert.equal(dec.nome, 'Chef Torin');
  assert.equal(dec.cor, '#2f855a');
  assert.equal(dec.dados.state.nivel, 9);
  assert.equal(dec.dados.carteira.po, 75);
  assert.equal(dec.dados.estoqueRamos.azul, 3);
  assert.equal(dec.dados.receitas.length, 1);
  assert.equal(app.decodificarLinkPersonagem('!!!quebrado!!!').ok, false);

  // Modo Sessão compara início vs fim e monta resumo + Discord
  const fotoIni = app.capturarFotoSessao({
    state: estado({ condensadoDias: 0 }),
    cardapio: [{ feito: false }],
    despensa: [{ porcoes: 20 }],
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 4 }),
    carteira: { po: 100, pp: 0, pc: 0, historico: [] }
  });
  const resSess = app.resumirSessao(fotoIni, {
    state: estado({ condensadoDias: 1 }),
    cardapio: [{ feito: true }, { feito: false }],
    despensa: [{ porcoes: 18 }],
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 2 }),
    carteira: { po: 145, pp: 0, pc: 0, historico: [] }
  }, 'Chef Torin');
  assert.equal(resSess.pratosNovos, 1);
  assert.equal(resSess.pratosConsumidos, 1);
  assert.equal(resSess.deltaPorcoes, -2);
  assert.equal(resSess.deltaRamos, -2);
  approx(resSess.deltaOuroPo, 45);
  assert.equal(resSess.deltaCond, 1);
  assert.match(resSess.discordTexto, /Chef Torin/);
  assert.match(resSess.discordTexto, /\+45 PO/);
});

test('v3.1: Frascos Prontos (adicionar, somar duplicados, usar -1, peso e Resumo pro Mestre)', () => {
  let lista = [];
  lista = app.adicionarFrascoLista(lista, 'Ácido', 2, 'Barril', 0.5);
  lista = app.adicionarFrascoLista(lista, 'ácido', 1, 'Barril', 0.5); // agrupa por nome
  lista = app.adicionarFrascoLista(lista, 'Poção de Cura', 1, 'Condensado', 0.5);
  assert.equal(lista.length, 2);
  assert.equal(lista[0].qtd, 3);
  const res = app.resumoFrascos(lista);
  assert.equal(res.totalUnidades, 4);
  approx(res.totalPesoKg, 2);
  assert.match(res.resumoTexto, /3× Ácido/);

  lista = app.usarFrascoLista(lista, lista[1].id); // remove Poção de Cura (qtd 1 -> 0)
  assert.equal(lista.length, 1);
  lista = app.usarFrascoLista(lista, lista[0].id); // 3 -> 2
  assert.equal(lista[0].qtd, 2);

  const resumo = app.gerarResumoMestre({ state: estado({ nivel: 5, arquetipo: 'mixologista' }), frascos: lista });
  assert.match(resumo, /Frascos Prontos \(2 · 1 kg\):\*\* 2× Ácido/);
});

test('v3.2: Planejador de Banquete e Comparador A vs B', () => {
  // Refeição com Essência Curativa (vermelho 50 + azul 50 = 100 PO cheio, 80 PO com Artesão) para 4 aliados no nv. 5 (BP 3)
  const stRef = estado({ nivel: 5, formato: 'refeicao', criaturaNome: 'Urso', temperos: ['essencia_curativa'], artesao: true });
  const est = Object.assign(app.estoqueRamosVazio(), { vermelho: 1, azul: 0 });
  const b = app.calcBanquete(stRef, 4, est);
  assert.equal(b.lotes, 4);
  assert.equal(b.porcoesCriatura, 4);
  assert.equal(b.excedeLimiteAtivas, true); // 4 > BP 3
  approx(b.custoTotalPo, 320); // 4 * 80
  // Faltam 3 vermelhos (150) + 4 azuis (200) = 350 cheio * 0.8 = 280 PO
  approx(b.custoFaltantesPo, 280);

  // Comparador A vs B
  const stA = estado({ nivel: 5, formato: 'refeicao', temperos: ['pimenta_ardida'] });
  const stB = estado({ nivel: 5, formato: 'refeicao', temperos: ['essencia_curativa'], mutacoes: [{ id: 'pele_dura', detalhe: '' }] });
  const cmp = app.compararPratos(stA, stB);
  assert.equal(cmp.diffCd, 0);
  assert.equal(cmp.diffMutacoes, 1);
  assert.ok(cmp.diffCustoPo > 0);
});

test('v3.3: Sugestor de combinação da Despensa (Exótico), alertas do Barril (5 L) e resumos táticos', () => {
  const desp = [
    { nome: 'Urso', tipo: 'Besta', tamanho: 'grande', porcoes: 20 },
    { nome: 'Lobo', tipo: 'Besta', tamanho: 'medio', porcoes: 8 },
    { nome: 'Dragão', tipo: 'Dragão', tamanho: 'grande', porcoes: 20 },
    { nome: 'Cubo', tipo: 'Limo', tamanho: 'grande', porcoes: 0 } // zerado, ignora
  ];
  const sug = app.sugerirCombinacaoDespensa(desp, estado({ nivel: 6, arquetipo: 'exotico' }));
  assert.equal(sug.tipos.length, 2); // Besta + Dragão
  assert.equal(sug.bonusMutacoes, 1);

  const comp = app.estadoPadrao().barril;
  comp[0] = Object.assign(app.compartimentoVazio(), { nome: 'Cerveja', preco: 0.04, poDia: 1, litros: 5, barato: true });
  comp[1] = Object.assign(app.compartimentoVazio(), { nome: 'Vinho', preco: 0.2, poDia: 1, litros: 3, barato: true });
  const al = app.alertasBarrilCheio(app.calcBarril(comp), 1);
  assert.equal(al.length, 2);
  assert.equal(al[0].jaCheio, true);
  assert.equal(al[1].jaCheio, false);
  assert.equal(al[1].diasParaEncher, 1);

  const tatA = app.resumoTaticoArquetipo('acougueiro', estado({ nivel: 10, arquetipo: 'acougueiro' }));
  assert.equal(tatA.length, 3);
  assert.match(tatA[0].titulo, /Afiado/);
  assert.match(tatA[2].titulo, /Chapa Quente/);
  const tatH = app.resumoTaticoArquetipo('hells_kitchen', estado({ nivel: 14, arquetipo: 'hells_kitchen' }));
  assert.equal(tatH.length, 4);
  assert.match(tatH[0].titulo, /Demonologia/);
  assert.match(tatH[1].titulo, /Churrasco/);
  assert.match(tatH[3].texto, /10d10/);
  // Barril Arcano: líquido gratuito (Água pura, 0 pc) produz 3 L/dia mesmo com poDia=0 (p. 37)
  const bAgua = app.calcBarril([{ nome: 'Água pura', preco: 0, moeda: 'pc', volumeUnidade: 1, poDia: 0, poDiaMoeda: 'po', litros: 0, barato: true }]);
  assert.equal(bAgua.compartimentos[0].litrosPorDia, 3);
});

test('v3.5: Pacote Completo de Campanha, Estatísticas do Cozinheiro e Macros VTT', () => {
  const m1 = app.criarMesaObj('Mesa Norte', [], { artesaoDescPct: 25 });
  const p1 = app.criarPersonagemObj('Chef A', '#2b6cb0', m1.id, {});
  const p2 = app.criarPersonagemObj('Chef B', '#2f855a', m1.id, {});
  const pkt = app.montarPacoteCampanha([p1, p2], [m1], p2.id);
  assert.equal(pkt.tipo, 'pacote-campanha');
  assert.equal(pkt.checksum.length, 8);
  const val = app.validarPacoteCampanha(pkt);
  assert.equal(val.ok, true);
  assert.equal(val.checksumOk, true);
  assert.equal(val.personagens.length, 2);
  assert.equal(val.personagemAtivoId, p2.id);

  // Estatísticas
  const m0 = app.MUTACOES_DB[0];
  const stats = app.calcEstatisticasCozinheiro({
    state: estado({ mutacoes: [{ id: m0.id, detalhe: '' }] }),
    carteira: { po: 50, pp: 0, pc: 0, historico: [{ deltaPo: 80, tipo: 'ganho' }, { deltaPo: -30, tipo: 'gasto' }] },
    diario: [{ id: '1', titulo: 'S1' }, { id: '2', titulo: 'S2' }],
    cardapio: [{ nome: 'P1' }],
    receitas: [{ nome: 'R1', snapshot: { criaturaNome: 'Urso', mutacoes: [{ id: m0.id }] } }],
    despensa: [{ nome: 'Urso', porcoes: 20 }],
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 3 }),
    frascos: [{ id: 'f1', nome: 'Ácido', qtd: 2, pesoUnitKg: 0.5 }]
  });
  assert.equal(stats.sessoes, 2);
  approx(stats.totalGanhosPo, 80);
  approx(stats.totalGastosPo, 30);
  assert.equal(stats.topCriatura, 'Urso');
  assert.equal(stats.topMutacao, m0.nome);
  assert.equal(stats.totalFrascos, 2);

  // Macros VTT
  const macros = app.gerarMacrosVtt(estado({ nivel: 5, criaturaNome: 'Hidra', mutacoes: [{ id: m0.id, detalhe: '' }] }));
  assert.match(macros.roll20, /&\{template:default\}/);
  assert.match(macros.roll20, /CD 13/);
  assert.match(macros.foundry, /ChatMessage\.create/);
  assert.match(macros.foundry, /Hidra/);
});

test('v3.7: Ponte Bancada Multiversal (bancada-pacote-v1 + backup do Forjador, mesclar e substituir)', () => {
  const pkt = app.montarPacoteBancada({
    carteira: { po: 30, pp: 5, pc: 2, historico: [] },
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 3, azul: 1 }),
    regrasCasa: { artesaoDescPct: 25, multEconomia: 1.5 }
  });
  assert.equal(pkt.tipo, 'bancada-pacote-v1');
  assert.equal(pkt.checksum.length, 8);
  const val = app.validarPacoteBancada(pkt);
  assert.equal(val.ok, true);
  assert.equal(val.checksumOk, true);

  // Também aceita backup nativo do Forjador
  const valForj = app.validarPacoteBancada({
    app: 'forjador',
    carteira: { po: 100, pp: 0, pc: 0 },
    estoqueRamos: { verde: 4 }
  });
  assert.equal(valForj.ok, true);
  assert.equal(valForj.origem, 'forjador');
  assert.equal(valForj.carteira.po, 100);
  assert.equal(valForj.estoqueRamos.verde, 4);

  // Regras da Casa do backup do Forjador vêm com os nomes de lá (artesaoDesconto/economiaMult)
  const valForjRc = app.validarPacoteBancada({
    app: 'forjador',
    regrasCasa: { artesaoDesconto: 35, economiaMult: 1.5 }
  });
  assert.equal(valForjRc.regrasEconomia.artesaoDescPct, 35);
  assert.equal(valForjRc.regrasEconomia.multEconomia, 1.5);

  // Mesclar soma moedas e ramos; Substituir troca
  const atual = {
    carteira: { po: 20, pp: 0, pc: 0, historico: [] },
    estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 2, verde: 1 }),
    regrasCasa: app.regrasCasaPadrao()
  };
  const merged = app.aplicarPacoteBancada(atual, val, 'merge');
  assert.equal(merged.carteira.po, 50);
  assert.equal(merged.estoqueRamos.amarelo, 5);
  assert.equal(merged.estoqueRamos.verde, 1);
  assert.equal(merged.regrasCasa.artesaoDescPct, 25);

  const repl = app.aplicarPacoteBancada(atual, val, 'replace');
  assert.equal(repl.carteira.po, 30);
  assert.equal(repl.estoqueRamos.verde, 0);
});

test('v3.9: Schema v4, avaliação de cota localStorage e stress de 12 personagens + 3 mesas', () => {
  assert.equal(app.COZINHEIRO_SCHEMA_V, 4);
  const bkp = app.montarPayloadBackup({ state: estado({ nivel: 10 }) }, 'v3.9');
  assert.equal(bkp.schemaV, 4);

  // Avaliação de cota
  const uOk = app.avaliarUsoStorage({ a: 1024 * 50 }, 5 * 1024 * 1024);
  assert.equal(uOk.nivel, 'ok');
  const uAt = app.avaliarUsoStorage({ a: 3.5 * 1024 * 1024 }, 5 * 1024 * 1024);
  assert.equal(uAt.nivel, 'atencao');
  const uCr = app.avaliarUsoStorage({ a: 4.5 * 1024 * 1024 }, 5 * 1024 * 1024);
  assert.equal(uCr.nivel, 'critico');

  // Stress de 12 personagens cheios + 3 mesas no Pacote Completo de Campanha
  const mesas12 = [1, 2, 3].map((n) => app.criarMesaObj('Mesa ' + n, [{ id: 'hb' + n, nome: 'Monstro ' + n, tamanho: 'grande', tipo: 'Dragão' }], { artesaoDescPct: 20 }));
  const pers12 = [];
  for (let i = 0; i < 12; i++) {
    pers12.push(app.criarPersonagemObj('Chef ' + (i + 1), app.PERSONAGEM_CORES[i % 6], mesas12[i % 3].id, {
      state: estado({ nivel: (i % 20) + 1, arquetipo: 'mixologista' }),
      cardapio: [{ id: 'c' + i, nome: 'Prato ' + i, cd: 14, valor: 20, qtd: 1, feito: false }],
      receitas: [{ id: 'r' + i, nome: 'Receita ' + i }],
      despensa: [{ id: 'd' + i, nome: 'Dragão ' + i, tamanho: 'grande', tipo: 'Dragão', porcoes: 20 }],
      estoqueRamos: Object.assign(app.estoqueRamosVazio(), { amarelo: 2, azul: 1 }),
      carteira: { po: 100 + i, pp: 5, pc: 0, historico: [] },
      caderno: { notas: 'Notas ' + i, checklist: [{ id: 'k' + i, texto: 'Item ' + i, feito: false }] },
      diario: [{ id: 's' + i, titulo: 'Sessão ' + i, data: '01/01/2026', resumo: '+10 PO', notas: '' }]
    }));
  }
  const pkt12 = app.montarPacoteCampanha(pers12, mesas12, pers12[5].id);
  const jsonBytes = Buffer.byteLength(JSON.stringify(pkt12), 'utf8');
  assert.ok(jsonBytes < 200 * 1024, 'Pacote de 12 personagens deve ficar bem abaixo de 200 KB: ' + jsonBytes);
  const val12 = app.validarPacoteCampanha(pkt12);
  assert.equal(val12.ok, true);
  assert.equal(val12.checksumOk, true);
  assert.equal(val12.personagens.length, 12);
  assert.equal(val12.mesas.length, 3);
});

test('v4.0: Transferência entre personagens (ouro, prato, frasco) e envelope postMessage', () => {
  const m = app.criarMesaObj('Mesa 1', [], {});
  const pA = app.criarPersonagemObj('Torin', '#2b6cb0', m.id, {
    carteira: { po: 80, pp: 0, pc: 0, historico: [] },
    frascos: [{ id: 'f1', nome: 'Ácido', qtd: 2, origem: 'Barril', pesoUnitKg: 0.5 }],
    cardapio: [{ id: 'c1', nome: 'Sopa de Dragão', cd: 15, valor: 10, qtd: 1, feito: false }]
  });
  const pB = app.criarPersonagemObj('Lyra', '#2f855a', m.id, {
    carteira: { po: 10, pp: 0, pc: 0, historico: [] },
    frascos: [],
    cardapio: []
  });

  // Saldo insuficiente falha sem alterar nada
  assert.equal(app.transferirEntrePersonagens(pA, pB, { ouroPo: 500 }).ok, false);

  // Transferência completa: 25 PO + 1 frasco + 1 prato
  const res = app.transferirEntrePersonagens(pA, pB, { ouroPo: 25, frascoId: 'f1', pratoIdx: 0 });
  assert.equal(res.ok, true);
  assert.equal(res.origem.dados.carteira.po, 55);
  assert.equal(res.destino.dados.carteira.po, 35);
  assert.equal(res.origem.dados.frascos[0].qtd, 1);
  assert.equal(res.destino.dados.frascos[0].qtd, 1);
  assert.equal(res.origem.dados.cardapio.length, 0);
  assert.equal(res.destino.dados.cardapio.length, 1);

  // Envelope postMessage
  const ev = app.montarEventoBancada('bancada:pronto', { nivel: 5 });
  assert.equal(ev.fonte, 'bancada-cozinheiro');
  assert.equal(ev.schemaV, 4);
  assert.equal(ev.tipo, 'bancada:pronto');
});

test('Modo Editor v4.2: edita mutação, tempero e criatura sem mudar nome e restaura ao livro', () => {
  const mutOrig = app.mutacaoById('pericia_selvagem');
  const tempOrig = app.temperoById('essencia_mutagenica');
  const custoOrig = app.calcTempero('essencia_mutagenica', { artesao: false }).final;
  assert.equal(mutOrig.grau, 'fraco');

  app.EDITOR_OVERRIDES = app.sanitizarEditorOverrides({
    mutacoes: {
      pericia_selvagem: {
        nome: 'NOME INDEVIDO',
        grau: 'medio',
        vantagemExtra: 'Ganha +1 em testes de Percepção',
        desvantagemExtra: 'Causa sede após 1h'
      }
    },
    temperos: {
      essencia_mutagenica: {
        preco: 50,
        efeitoExtra: 'Dura +10 min na mesa'
      }
    },
    criaturas: {
      kit_salmao: {
        tamanho: 'grande',
        vantagemExtra: 'Peixe abissal raro'
      }
    }
  });

  const mutEd = app.mutacaoById('pericia_selvagem');
  assert.equal(mutEd.nome, mutOrig.nome, 'nome da mutação deve permanecer travado');
  assert.equal(mutEd.grau, 'medio');
  assert.equal(mutEd.editado, true);
  assert.match(mutEd.efeito, /\[Vantagem\] Ganha \+1/);
  assert.match(mutEd.efeito, /\[Desvantagem\] Causa sede/);

  const tempEd = app.temperoById('essencia_mutagenica');
  assert.equal(tempEd.nome, tempOrig.nome, 'nome do tempero deve permanecer travado');
  assert.equal(app.calcTempero('essencia_mutagenica', { artesao: false }).final, 50);
  assert.match(tempEd.efeitoRefeicao, /\[Mesa\] Dura \+10 min/);

  const crEd = app.aplicarOverrideCriatura(app.CRIATURAS_SUGESTOES[0]);
  assert.equal(crEd.nome, app.CRIATURAS_SUGESTOES[0].nome);
  assert.equal(crEd.tamanho, 'grande');
  assert.equal(app.contarEdicoesEditor(app.EDITOR_OVERRIDES), 3);

  // Pacote da Mesa preserva editorOverrides
  const mesa = app.criarMesaObj('Mesa Teste', [], null, app.EDITOR_OVERRIDES);
  const pac = app.montarPacoteMesa(mesa);
  const valPac = app.validarPacoteMesa(pac);
  assert.equal(valPac.ok, true);
  assert.equal(app.contarEdicoesEditor(valPac.editorOverrides), 3);

  // Restaurar ao livro
  app.EDITOR_OVERRIDES = app.editorOverridesVazio();
  const mutRest = app.mutacaoById('pericia_selvagem');
  assert.equal(mutRest.grau, 'fraco');
  assert.equal(mutRest.editado, undefined);
  assert.equal(app.calcTempero('essencia_mutagenica', { artesao: false }).final, custoOrig);
});

test('Anotações formatadas (renderMarkdownNotas): títulos, listas, estilos, quebras e escape XSS', () => {
  const md = [
    '## Caçadas da Mesa',
    'Linha 1',
    'Linha 2 com **negrito**, *itálico*, ~~tachado~~ e `código`',
    '',
    '- Dragão **Vermelho**',
    '- Coletar *Ramos Roxos*',
    '',
    '1. Preparar banquete',
    '2. Servir antes do chefe',
    '',
    '> Lembrar do Defumador',
    '---',
    '<img src=x onerror=alert(1)>'
  ].join('\n');
  const html = app.renderMarkdownNotas(md);
  assert.match(html, /<h4>Caçadas da Mesa<\/h4>/);
  assert.match(html, /Linha 1<br>Linha 2 com <strong>negrito<\/strong>, <em>itálico<\/em>, <del>tachado<\/del> e <code>código<\/code>/);
  assert.match(html, /<ul><li>Dragão <strong>Vermelho<\/strong><\/li><li>Coletar <em>Ramos Roxos<\/em><\/li><\/ul>/);
  assert.match(html, /<ol><li>Preparar banquete<\/li><li>Servir antes do chefe<\/li><\/ol>/);
  assert.match(html, /<blockquote>Lembrar do Defumador<\/blockquote>/);
  assert.match(html, /<hr>/);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('index.html compilado não contém placeholders pendentes', () => {
  const htmlPath = path.join(__dirname, '..', 'index.html');
  assert.ok(fs.existsSync(htmlPath), 'index.html deve existir');
  const html = fs.readFileSync(htmlPath, 'utf8');
  for (const marker of ['{{STYLES}}', '{{APP_JS}}', '{{CONTROLES_JS}}', '{{TEMA_JS}}', '{{PARTICULAS_JS}}']) {
    assert.equal(html.includes(marker), false, `Placeholder não substituído no index.html: ${marker}`);
  }
});
