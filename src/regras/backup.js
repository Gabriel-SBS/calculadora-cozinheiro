// Regras puras do Backup v2 + contrato cozinheiro-schema-v4: checksum, validação/sanitização, mesclagem e cota.
var BACKUP_V = 2;
var COZINHEIRO_SCHEMA_V = 4;

var BACKUP_BLOCOS = [
  { key: 'state', label: 'Perfil e prato atual', colecao: false },
  { key: 'cardapio', label: 'Cardápio da sessão', colecao: true },
  { key: 'despensa', label: 'Despensa de criaturas', colecao: true },
  { key: 'estoqueRamos', label: 'Estoque dos 8 Ramos', colecao: true },
  { key: 'receitas', label: 'Livro de Receitas', colecao: true },
  { key: 'grupo', label: 'Efeitos Ativos no Grupo', colecao: true },
  { key: 'homebrewCriaturas', label: 'Criaturas Homebrew', colecao: true },
  { key: 'carteira', label: 'Carteira (PO, PP e PC)', colecao: true },
  { key: 'caderno', label: 'Caderno da Cozinha', colecao: true },
  { key: 'regrasCasa', label: 'Regras da Casa', colecao: true },
  { key: 'editorOverrides', label: 'Modo Editor do Catálogo', colecao: true },
  { key: 'frascos', label: 'Frascos Prontos (Mixologista)', colecao: true }
];

function extrairDadosBackup(obj) {
  var out = {};
  BACKUP_BLOCOS.forEach(function (b) {
    if (obj && obj[b.key] !== undefined) out[b.key] = obj[b.key];
  });
  return out;
}

function calcBackupChecksum(dados) {
  var str = JSON.stringify(extrairDadosBackup(dados || {}));
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ('00000000' + (h >>> 0).toString(16)).slice(-8);
}

function montarPayloadBackup(dados, versaoApp) {
  var corpo = extrairDadosBackup(dados);
  var payload = {
    app: APP_ID,
    v: APP_LINK_V,
    backupV: BACKUP_V,
    schemaV: COZINHEIRO_SCHEMA_V,
    versaoApp: versaoApp || '',
    exportadoEm: new Date().toISOString(),
    checksum: calcBackupChecksum(corpo)
  };
  Object.keys(corpo).forEach(function (k) { payload[k] = corpo[k]; });
  return payload;
}

function contarItensRamos(obj) {
  if (!obj || typeof obj !== 'object') return 0;
  var total = 0;
  Object.keys(obj).forEach(function (k) {
    var v = Number(obj[k]);
    if (isFinite(v) && v > 0) total += Math.floor(v);
  });
  return total;
}

function sanitizarListaObjetos(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter(function (x) { return x && typeof x === 'object'; });
}

function sanitizarRamos(obj) {
  var out = {};
  if (typeof RAMOS_DB !== 'undefined' && Array.isArray(RAMOS_DB)) {
    RAMOS_DB.forEach(function (r) { out[r.id] = 0; });
  }
  if (!obj || typeof obj !== 'object') return out;
  Object.keys(obj).forEach(function (k) {
    var v = Number(obj[k]);
    if (isFinite(v) && v >= 0) out[k] = Math.floor(v);
  });
  return out;
}

function validarBackupPayload(data) {
  if (!data || typeof data !== 'object' || data.app !== APP_ID) {
    return { ok: false, erro: 'Arquivo inválido ou não pertence à Cozinha do Cozinheiro.' };
  }
  var avisos = [];
  var backupV = Number(data.backupV) || 1;
  var checksumOk = true;
  if (backupV >= 2 && data.checksum) {
    var esperado = calcBackupChecksum(data);
    if (String(data.checksum) !== esperado) {
      checksumOk = false;
      avisos.push('O checksum não confere: o arquivo foi editado manualmente ou corrompido.');
    }
  } else if (backupV < 2) {
    avisos.push('Backup no formato v1 (sem checksum). Compatível para importação.');
  }

  var dados = {};
  var resumo = [];
  BACKUP_BLOCOS.forEach(function (b) {
    if (b.key === 'state') {
      if (data.state && typeof data.state === 'object') {
        dados.state = data.state;
        resumo.push({
          key: 'state',
          label: b.label,
          detalhe: 'Nv. ' + (data.state.nivel || 1) + (data.state.arquetipo ? ' · ' + data.state.arquetipo : ''),
          disponivel: true,
          colecao: false
        });
      }
      return;
    }
    if (b.key === 'estoqueRamos') {
      if (data.estoqueRamos && typeof data.estoqueRamos === 'object') {
        var limpoR = sanitizarRamos(data.estoqueRamos);
        var totR = contarItensRamos(limpoR);
        dados.estoqueRamos = limpoR;
        resumo.push({
          key: 'estoqueRamos',
          label: b.label,
          detalhe: totR + (totR === 1 ? ' ramo' : ' ramos'),
          disponivel: true,
          colecao: true
        });
      }
      return;
    }
    if (b.key === 'carteira') {
      if (data.carteira && typeof data.carteira === 'object') {
        var limpoC = typeof sanitizarCarteira === 'function' ? sanitizarCarteira(data.carteira) : data.carteira;
        dados.carteira = limpoC;
        resumo.push({
          key: 'carteira',
          label: b.label,
          detalhe: (limpoC.po || 0) + ' PO, ' + (limpoC.pp || 0) + ' PP, ' + (limpoC.pc || 0) + ' PC',
          disponivel: true,
          colecao: true
        });
      }
      return;
    }
    if (b.key === 'caderno') {
      if (data.caderno && typeof data.caderno === 'object') {
        var limpoCad = typeof sanitizarCaderno === 'function' ? sanitizarCaderno(data.caderno) : data.caderno;
        dados.caderno = limpoCad;
        var nCk = Array.isArray(limpoCad.checklist) ? limpoCad.checklist.length : 0;
        resumo.push({
          key: 'caderno',
          label: b.label,
          detalhe: nCk + (nCk === 1 ? ' lembrete' : ' lembretes') + (limpoCad.notas ? ' + notas' : ''),
          disponivel: true,
          colecao: true
        });
      }
      return;
    }
    if (b.key === 'regrasCasa') {
      if (data.regrasCasa && typeof data.regrasCasa === 'object') {
        var limpoRc = typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(data.regrasCasa) : data.regrasCasa;
        dados.regrasCasa = limpoRc;
        var altsRc = typeof regrasCasaAlteradas === 'function' ? regrasCasaAlteradas(limpoRc) : [];
        resumo.push({
          key: 'regrasCasa',
          label: b.label,
          detalhe: altsRc.length ? (altsRc.length + ' alterada(s)') : 'Padrão do Guia',
          disponivel: true,
          colecao: true
        });
      }
      return;
    }
    if (b.key === 'editorOverrides') {
      if (data.editorOverrides && typeof data.editorOverrides === 'object') {
        var limpoEd = typeof sanitizarEditorOverrides === 'function' ? sanitizarEditorOverrides(data.editorOverrides) : data.editorOverrides;
        dados.editorOverrides = limpoEd;
        var nEd = typeof contarEdicoesEditor === 'function' ? contarEdicoesEditor(limpoEd) : 0;
        resumo.push({
          key: 'editorOverrides',
          label: b.label,
          detalhe: nEd ? (nEd + (nEd === 1 ? ' edição' : ' edições')) : 'Padrão do Guia',
          disponivel: true,
          colecao: true
        });
      }
      return;
    }
    if (Array.isArray(data[b.key])) {
      var limpo = sanitizarListaObjetos(data[b.key]);
      dados[b.key] = limpo;
      resumo.push({
        key: b.key,
        label: b.label,
        detalhe: limpo.length + (limpo.length === 1 ? ' item' : ' itens'),
        disponivel: true,
        colecao: true
      });
    }
  });

  if (!resumo.length) {
    return { ok: false, erro: 'O arquivo não contém nenhum bloco reconhecido de dados.' };
  }

  return {
    ok: true,
    backupV: backupV,
    versaoApp: data.versaoApp || '',
    exportadoEm: data.exportadoEm || '',
    checksumOk: checksumOk,
    avisos: avisos,
    resumo: resumo,
    dados: dados
  };
}

function mesclarArrayPorChave(atual, recebido) {
  var res = Array.isArray(atual) ? atual.slice() : [];
  var vistosId = {};
  var vistosNome = {};
  res.forEach(function (it) {
    if (it && it.id) vistosId[String(it.id)] = true;
    if (it && it.nome) vistosNome[normalizeSearch(it.nome)] = true;
  });
  (Array.isArray(recebido) ? recebido : []).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    var temId = it.id && vistosId[String(it.id)];
    var temNome = !it.id && it.nome && vistosNome[normalizeSearch(it.nome)];
    if (temId || temNome) return;
    res.push(JSON.parse(JSON.stringify(it)));
    if (it.id) vistosId[String(it.id)] = true;
    if (it.nome) vistosNome[normalizeSearch(it.nome)] = true;
  });
  return res;
}

function mesclarColecoesBackup(atual, recebido, blocosSelecionados, modo) {
  var sel = {};
  (blocosSelecionados || []).forEach(function (k) { sel[k] = true; });
  var isMerge = modo === 'merge';
  var out = {};

  BACKUP_BLOCOS.forEach(function (b) {
    var k = b.key;
    if (!sel[k] || recebido[k] === undefined) {
      out[k] = atual[k];
      return;
    }
    if (k === 'state') {
      out.state = recebido.state;
      return;
    }
    if (k === 'estoqueRamos') {
      var rRec = sanitizarRamos(recebido.estoqueRamos);
      if (!isMerge) {
        out.estoqueRamos = rRec;
      } else {
        var rAt = sanitizarRamos(atual.estoqueRamos);
        Object.keys(rRec).forEach(function (id) {
          rAt[id] = (rAt[id] || 0) + (rRec[id] || 0);
        });
        out.estoqueRamos = rAt;
      }
      return;
    }
    if (k === 'carteira') {
      var cRec = typeof sanitizarCarteira === 'function' ? sanitizarCarteira(recebido.carteira) : recebido.carteira;
      if (!isMerge) {
        out.carteira = cRec;
      } else {
        var cAt = typeof sanitizarCarteira === 'function' ? sanitizarCarteira(atual.carteira) : atual.carteira;
        out.carteira = {
          po: (cAt.po || 0) + (cRec.po || 0),
          pp: (cAt.pp || 0) + (cRec.pp || 0),
          pc: (cAt.pc || 0) + (cRec.pc || 0),
          historico: (cRec.historico || []).concat(cAt.historico || []).slice(0, 40)
        };
      }
      return;
    }
    if (k === 'caderno') {
      var cadRec = typeof sanitizarCaderno === 'function' ? sanitizarCaderno(recebido.caderno) : recebido.caderno;
      if (!isMerge) {
        out.caderno = cadRec;
      } else {
        var cadAt = typeof sanitizarCaderno === 'function' ? sanitizarCaderno(atual.caderno) : atual.caderno;
        var notasUnidas = cadAt.notas && cadRec.notas && cadAt.notas !== cadRec.notas
          ? (cadAt.notas.trim() + '\n\n' + cadRec.notas.trim())
          : (cadAt.notas || cadRec.notas || '');
        out.caderno = {
          notas: notasUnidas,
          checklist: mesclarArrayPorChave(cadAt.checklist, cadRec.checklist)
        };
      }
      return;
    }
    if (k === 'regrasCasa') {
      out.regrasCasa = typeof sanitizarRegrasCasa === 'function' ? sanitizarRegrasCasa(recebido.regrasCasa) : recebido.regrasCasa;
      return;
    }
    if (k === 'editorOverrides') {
      var edRec = typeof sanitizarEditorOverrides === 'function' ? sanitizarEditorOverrides(recebido.editorOverrides) : recebido.editorOverrides;
      if (!isMerge) {
        out.editorOverrides = edRec;
      } else {
        var edAt = typeof sanitizarEditorOverrides === 'function' ? sanitizarEditorOverrides(atual.editorOverrides) : editorOverridesVazio();
        ['criaturas', 'mutacoes', 'temperos'].forEach(function (cat) {
          Object.keys(edRec[cat] || {}).forEach(function (id) {
            edAt[cat][id] = edRec[cat][id];
          });
        });
        out.editorOverrides = edAt;
      }
      return;
    }
    var arrRec = sanitizarListaObjetos(recebido[k]);
    out[k] = isMerge ? mesclarArrayPorChave(atual[k], arrRec) : arrRec;
  });

  return out;
}

function avaliarUsoStorage(mapaBytes, limiteBytes) {
  var lim = Math.max(1024, num(limiteBytes, 5 * 1024 * 1024));
  var total = 0;
  var maiorKey = '';
  var maiorBytes = 0;
  Object.keys(mapaBytes || {}).forEach(function (k) {
    var b = Math.max(0, num(mapaBytes[k], 0));
    total += b;
    if (b > maiorBytes) { maiorBytes = b; maiorKey = k; }
  });
  var pct = Math.round((total / lim) * 1000) / 10;
  var nivel = pct >= 85 ? 'critico' : (pct >= 60 ? 'atencao' : 'ok');
  return {
    totalBytes: total,
    totalKb: Math.round((total / 1024) * 10) / 10,
    limiteMb: Math.round((lim / (1024 * 1024)) * 10) / 10,
    pct: pct,
    nivel: nivel,
    maiorKey: maiorKey,
    maiorKb: Math.round((maiorBytes / 1024) * 10) / 10
  };
}
