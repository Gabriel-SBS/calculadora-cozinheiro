'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = path.join(__dirname, '..', 'src');
const ARQUIVOS = [
  'data/ramos.js',
  'data/classe.js',
  'data/temperos.js',
  'data/mutacoes.js',
  'core/util.js',
  'regras/estado.js',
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
    'src/data/ramos.js',
    'src/regras/comum.js',
    'src/ui/controles.js',
    'src/ui/tema.js',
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
