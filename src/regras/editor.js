  // Modo Editor do Catálogo por mesa (camada de sobreposição não-destrutiva).
  // Permite ajustar tamanho/tipo/grau/duração/preço ou acrescentar vantagens, desvantagens
  // e efeitos extras em qualquer item oficial do livro, mantendo o nome travado.
  // Excluir a edição devolve o item exatamente ao padrão do livro.

  var EDITOR_OVERRIDES_KEY = 'cozinheiro-editor-v1';

  function editorOverridesVazio() {
    return { criaturas: {}, mutacoes: {}, temperos: {} };
  }

  var EDITOR_OVERRIDES = editorOverridesVazio();

  function _editorTxt(v, max) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    return s.length > (max || 300) ? s.slice(0, max || 300) : s;
  }

  function _editorNum(v, min, max) {
    if (v === '' || v === null || v === undefined) return undefined;
    var n = Number(String(v).replace(',', '.'));
    if (!isFinite(n)) return undefined;
    if (typeof min === 'number' && n < min) n = min;
    if (typeof max === 'number' && n > max) n = max;
    return n;
  }

  var _EDITOR_TAMANHOS = ['miudo', 'pequeno', 'medio', 'grande', 'enorme', 'imenso'];
  var _EDITOR_GRAUS = ['fraco', 'medio', 'forte'];

  function _sanitizarUmOverride(cat, raw) {
    if (!raw || typeof raw !== 'object') return null;
    var out = {};
    if (cat === 'criaturas') {
      var tam = _editorTxt(raw.tamanho, 20).toLowerCase();
      if (_EDITOR_TAMANHOS.indexOf(tam) !== -1) out.tamanho = tam;
      var tipo = _editorTxt(raw.tipo, 40);
      if (tipo) out.tipo = tipo;
      var vC = _editorTxt(raw.vantagemExtra, 300);
      if (vC) out.vantagemExtra = vC;
      var dC = _editorTxt(raw.desvantagemExtra, 300);
      if (dC) out.desvantagemExtra = dC;
    } else if (cat === 'mutacoes') {
      var grau = _editorTxt(raw.grau, 20).toLowerCase();
      if (_EDITOR_GRAUS.indexOf(grau) !== -1) out.grau = grau;
      var dur = _editorTxt(raw.duracao, 60);
      if (dur) out.duracao = dur;
      var vM = _editorTxt(raw.vantagemExtra, 300);
      if (vM) out.vantagemExtra = vM;
      var dM = _editorTxt(raw.desvantagemExtra, 300);
      if (dM) out.desvantagemExtra = dM;
      var eM = _editorTxt(raw.efeitoExtra, 300);
      if (eM) out.efeitoExtra = eM;
    } else if (cat === 'temperos') {
      var pr = _editorNum(raw.preco, 0, 100000);
      if (pr !== undefined) out.preco = pr;
      var vT = _editorTxt(raw.vantagemExtra, 300);
      if (vT) out.vantagemExtra = vT;
      var dT = _editorTxt(raw.desvantagemExtra, 300);
      if (dT) out.desvantagemExtra = dT;
      var eT = _editorTxt(raw.efeitoExtra, 300);
      if (eT) out.efeitoExtra = eT;
    }
    return Object.keys(out).length ? out : null;
  }

  function sanitizarEditorOverrides(raw) {
    var base = editorOverridesVazio();
    if (!raw || typeof raw !== 'object') return base;
    ['criaturas', 'mutacoes', 'temperos'].forEach(function (cat) {
      var mapa = raw[cat];
      if (!mapa || typeof mapa !== 'object' || Array.isArray(mapa)) return;
      Object.keys(mapa).forEach(function (chave) {
        if (!chave || chave.length > 120) return;
        var limpo = _sanitizarUmOverride(cat, mapa[chave]);
        if (limpo) base[cat][chave] = limpo;
      });
    });
    return base;
  }

  function contarEdicoesEditor(ov) {
    var o = ov || EDITOR_OVERRIDES;
    if (!o || typeof o !== 'object') return 0;
    return Object.keys(o.criaturas || {}).length
      + Object.keys(o.mutacoes || {}).length
      + Object.keys(o.temperos || {}).length;
  }

  function _anexarExtrasTexto(base, ov) {
    var partes = base ? [String(base)] : [];
    if (ov.vantagemExtra) partes.push('[Vantagem] ' + ov.vantagemExtra);
    if (ov.desvantagemExtra) partes.push('[Desvantagem] ' + ov.desvantagemExtra);
    if (ov.efeitoExtra) partes.push('[Mesa] ' + ov.efeitoExtra);
    return partes.join(' · ');
  }

  function aplicarOverrideCriatura(cr, overrides) {
    if (!cr || cr.homebrew) return cr;
    var map = (overrides || EDITOR_OVERRIDES).criaturas;
    var ov = map && map[cr.id];
    if (!ov) return cr;
    var clone = Object.assign({}, cr, { editado: true });
    // Nome é sempre preservado do livro
    if (ov.tamanho) clone.tamanho = ov.tamanho;
    if (ov.tipo) clone.tipo = ov.tipo;
    if (ov.vantagemExtra) clone.vantagemExtra = ov.vantagemExtra;
    if (ov.desvantagemExtra) clone.desvantagemExtra = ov.desvantagemExtra;
    var nota = _anexarExtrasTexto('', ov);
    if (nota) clone.notaMesa = nota;
    return clone;
  }

  function aplicarOverrideMutacao(m, overrides) {
    if (!m) return m;
    var map = (overrides || EDITOR_OVERRIDES).mutacoes;
    var ov = map && map[m.id];
    if (!ov) return m;
    var clone = Object.assign({}, m, { editado: true });
    // Nome é sempre preservado do livro
    if (ov.grau) {
      clone.grau = ov.grau;
      delete clone.grausDisponiveis;
    }
    if (ov.duracao) clone.duracao = ov.duracao;
    if (ov.vantagemExtra || ov.desvantagemExtra || ov.efeitoExtra) {
      clone.efeito = _anexarExtrasTexto(m.efeito, ov);
    }
    return clone;
  }

  function aplicarOverrideTempero(t, overrides) {
    if (!t) return t;
    var map = (overrides || EDITOR_OVERRIDES).temperos;
    var ov = map && map[t.id];
    if (!ov) return t;
    var clone = Object.assign({}, t, { editado: true });
    // Nome é sempre preservado do livro
    if (typeof ov.preco === 'number') clone.precoOverride = ov.preco;
    if (ov.vantagemExtra || ov.desvantagemExtra || ov.efeitoExtra) {
      clone.efeitoRefeicao = _anexarExtrasTexto(t.efeitoRefeicao, ov);
      clone.efeitoPetisco = _anexarExtrasTexto(t.efeitoPetisco, ov);
    }
    return clone;
  }

  function todasMutacoes() {
    if (typeof MUTACOES_DB === 'undefined') return [];
    return MUTACOES_DB.map(function (m) { return aplicarOverrideMutacao(m); });
  }

  function todosTemperos() {
    if (typeof TEMPEROS_DB === 'undefined') return [];
    return TEMPEROS_DB.map(function (t) { return aplicarOverrideTempero(t); });
  }

  function loadEditorOverrides() {
    try {
      var raw = localStorage.getItem(EDITOR_OVERRIDES_KEY);
      EDITOR_OVERRIDES = raw ? sanitizarEditorOverrides(JSON.parse(raw)) : editorOverridesVazio();
    } catch (e) {
      EDITOR_OVERRIDES = editorOverridesVazio();
    }
    return EDITOR_OVERRIDES;
  }

  function saveEditorOverrides() {
    if (typeof safeStorageSet === 'function') {
      safeStorageSet(EDITOR_OVERRIDES_KEY, JSON.stringify(EDITOR_OVERRIDES));
    }
  }
