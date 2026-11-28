(function () {
  'use strict';
  var STORAGE_KEY = 'cozinheiro-modo-ambiente';
  var canvas = document.getElementById('embers');
  var sw = document.getElementById('forja-switch');
  if (!canvas || !canvas.getContext || !sw) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var active = false, running = false, loopId = 0, lastT = 0, t = 0;
  var oficina = document.documentElement.getAttribute('data-oficina') || 'cozinha';

  // Estruturas por aba
  var utensils = [];
  var spices = [];
  var bubbles = [], popRings = [], arcaneMotes = [];

  function isDark() {
    var forced = document.documentElement.getAttribute('data-theme');
    if (forced) return forced === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function rgba(c, a) {
    return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  }

  function makeHalo(rgb) {
    var s = document.createElement('canvas');
    s.width = s.height = 64;
    var g = s.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, rgba(rgb, 0.92));
    grd.addColorStop(0.18, rgba(rgb, 0.52));
    grd.addColorStop(0.45, rgba(rgb, 0.14));
    grd.addColorStop(1, rgba(rgb, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return s;
  }

  var HALO_PLUM = makeHalo([232, 138, 190]);
  var HALO_WINE = makeHalo([168, 72, 122]);

  // --- ABA 1: COZINHA (Azulejo Português limpo + 6 utensílios polidos) ---
  function tileLight(cx, cy) {
    var lx = W * (0.5 + 0.38 * Math.sin(t * 0.26));
    var ly = H * (0.55 + 0.30 * Math.cos(t * 0.21));
    var rad = Math.max(W, H) * 0.55;
    var g = Math.max(0, 1 - Math.hypot(cx - lx, cy - ly) / rad);
    return g * g;
  }

  function tileJitter(a, b) {
    var h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return (h - Math.floor(h)) * 0.022;
  }

  function drawPortugueseTiles(dark) {
    var tile = W < 600 ? 86 : 114;
    var cols = Math.ceil(W / tile) + 1;
    var rows = Math.ceil(H / tile) + 1;
    var col = dark ? [116, 188, 248] : [29, 84, 136];

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = c * tile, y = r * tile;
        var g = tileLight(x + tile * 0.5, y + tile * 0.5);
        var j = tileJitter(c, r);
        ctx.fillStyle = rgba(col, (dark ? 0.012 : 0.018) + g * 0.038 + j * 0.7);
        ctx.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
        ctx.strokeStyle = rgba(col, (dark ? 0.055 : 0.075) + g * 0.035);
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, tile, tile);
      }
    }

    var pr = tile * 0.115;
    for (var r2 = 0; r2 <= rows; r2++) {
      for (var c2 = 0; c2 <= cols; c2++) {
        if ((r2 + c2) % 2 !== 0) continue;
        var cx = c2 * tile, cy = r2 * tile;
        var g2 = tileLight(cx, cy);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = rgba(col, (dark ? 0.048 : 0.062) + g2 * 0.065);
        for (var p = 0; p < 4; p++) {
          ctx.rotate(Math.PI * 0.5);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(pr * 0.42, -pr * 0.42, 0, -pr);
          ctx.quadraticCurveTo(-pr * 0.42, -pr * 0.42, 0, 0);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, pr * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawUtensil(kind, x, y, sz, rot, alpha, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    var stroke = dark ? '#8cc8fa' : '#1b4f82';
    var metalHi = dark ? '#cfe8ff' : '#6aa2d4';
    var metalLo = dark ? '#3b6fa0' : '#1b4a78';
    var handleHi = dark ? '#7ab2e6' : '#356a9c';
    var handleLo = dark ? '#2d5378' : '#123659';
    var sheen = dark ? 'rgba(235,248,255,0.75)' : 'rgba(255,255,255,0.82)';

    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1.1, sz * 0.055);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (kind === 0) {
      // Faca de Chef
      var bladeGr = ctx.createLinearGradient(-sz * 0.1, -sz * 0.24, -sz * 0.1, sz * 0.26);
      bladeGr.addColorStop(0, metalHi);
      bladeGr.addColorStop(0.72, metalLo);
      bladeGr.addColorStop(1, sheen);
      ctx.fillStyle = bladeGr;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.18, -sz * 0.18);
      ctx.lineTo(sz * 0.72, -sz * 0.14);
      ctx.quadraticCurveTo(sz * 0.55, sz * 0.24, -sz * 0.18, sz * 0.22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = sheen; ctx.lineWidth = Math.max(0.8, sz * 0.035);
      ctx.beginPath();
      ctx.moveTo(-sz * 0.14, sz * 0.17);
      ctx.quadraticCurveTo(sz * 0.46, sz * 0.18, sz * 0.66, -sz * 0.10);
      ctx.stroke();

      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.1, sz * 0.055);
      ctx.fillStyle = metalHi;
      ctx.beginPath(); ctx.roundRect(-sz * 0.25, -sz * 0.19, sz * 0.10, sz * 0.40, 2); ctx.fill(); ctx.stroke();

      var hGr = ctx.createLinearGradient(0, -sz * 0.18, 0, sz * 0.10);
      hGr.addColorStop(0, handleHi); hGr.addColorStop(1, handleLo);
      ctx.fillStyle = hGr;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.25, -sz * 0.17);
      ctx.lineTo(-sz * 0.74, -sz * 0.15);
      ctx.quadraticCurveTo(-sz * 0.84, -sz * 0.04, -sz * 0.74, sz * 0.08);
      ctx.lineTo(-sz * 0.25, sz * 0.04);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = sheen;
      [-0.38, -0.52, -0.66].forEach(function (rx) {
        ctx.beginPath(); ctx.arc(sz * rx, -sz * 0.05, sz * 0.038, 0, Math.PI * 2); ctx.fill();
      });
    } else if (kind === 1) {
      // Panela fumegante
      var bodyGr = ctx.createLinearGradient(-sz * 0.52, 0, sz * 0.52, 0);
      bodyGr.addColorStop(0, metalLo); bodyGr.addColorStop(0.32, metalHi);
      bodyGr.addColorStop(0.55, metalLo); bodyGr.addColorStop(1, handleLo);
      ctx.fillStyle = bodyGr;
      ctx.beginPath();
      ctx.roundRect(-sz * 0.50, -sz * 0.04, sz * 1.00, sz * 0.56, [3, 3, sz * 0.18, sz * 0.18]);
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = sheen; ctx.lineWidth = Math.max(0.9, sz * 0.045);
      ctx.beginPath(); ctx.moveTo(-sz * 0.26, sz * 0.06); ctx.lineTo(-sz * 0.26, sz * 0.40); ctx.stroke();

      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.2, sz * 0.06);
      ctx.beginPath(); ctx.arc(-sz * 0.50, sz * 0.14, sz * 0.14, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(sz * 0.50, sz * 0.14, sz * 0.14, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();

      ctx.fillStyle = metalHi;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.54, -sz * 0.06);
      ctx.quadraticCurveTo(0, -sz * 0.32, sz * 0.54, -sz * 0.06);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -sz * 0.23, sz * 0.075, Math.PI, 0); ctx.stroke();

      ctx.strokeStyle = sheen; ctx.lineWidth = Math.max(0.9, sz * 0.04);
      [-0.22, 0, 0.22].forEach(function (vx, idx) {
        var topY = idx === 1 ? -sz * 0.74 : -sz * 0.62;
        ctx.beginPath();
        ctx.moveTo(sz * vx, -sz * 0.34);
        ctx.bezierCurveTo(sz * (vx - 0.09), -sz * 0.46, sz * (vx + 0.09), -sz * 0.54, sz * vx, topY);
        ctx.stroke();
      });
    } else if (kind === 2) {
      // Batedor (Fouet)
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(0.9, sz * 0.042);
      [-0.34, 0.34].forEach(function (w) {
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.16);
        ctx.bezierCurveTo(sz * w, -sz * 0.06, sz * w * 1.1, -sz * 0.64, 0, -sz * 0.70);
        ctx.stroke();
      });
      ctx.strokeStyle = metalHi; ctx.lineWidth = Math.max(1.1, sz * 0.05);
      [-0.20, 0.20].forEach(function (w) {
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.16);
        ctx.bezierCurveTo(sz * w, -sz * 0.10, sz * w * 1.05, -sz * 0.62, 0, -sz * 0.70);
        ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(0, sz * 0.16); ctx.lineTo(0, -sz * 0.70); ctx.stroke();

      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.1, sz * 0.055);
      var hGr2 = ctx.createLinearGradient(-sz * 0.11, 0, sz * 0.11, 0);
      hGr2.addColorStop(0, handleLo); hGr2.addColorStop(0.4, handleHi); hGr2.addColorStop(1, handleLo);
      ctx.fillStyle = hGr2;
      ctx.beginPath(); ctx.roundRect(-sz * 0.10, sz * 0.16, sz * 0.20, sz * 0.50, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = metalHi;
      ctx.beginPath(); ctx.roundRect(-sz * 0.11, sz * 0.14, sz * 0.22, sz * 0.09, 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, sz * 0.72, sz * 0.07, 0, Math.PI * 2); ctx.stroke();
    } else if (kind === 3) {
      // Colher de pau
      var spGr = ctx.createLinearGradient(-sz * 0.26, -sz * 0.4, sz * 0.26, -sz * 0.2);
      spGr.addColorStop(0, handleHi); spGr.addColorStop(1, handleLo);
      ctx.fillStyle = spGr;
      ctx.beginPath(); ctx.ellipse(0, -sz * 0.36, sz * 0.26, sz * 0.36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      var cavGr = ctx.createRadialGradient(sz * 0.05, -sz * 0.32, sz * 0.02, 0, -sz * 0.36, sz * 0.24);
      cavGr.addColorStop(0, handleLo); cavGr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cavGr;
      ctx.beginPath(); ctx.ellipse(0, -sz * 0.36, sz * 0.17, sz * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sheen; ctx.lineWidth = Math.max(0.8, sz * 0.035);
      ctx.beginPath(); ctx.arc(0, -sz * 0.36, sz * 0.20, Math.PI * 0.78, Math.PI * 1.28); ctx.stroke();

      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.1, sz * 0.055);
      ctx.fillStyle = spGr;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.065, -sz * 0.02); ctx.lineTo(-sz * 0.09, sz * 0.66);
      ctx.quadraticCurveTo(0, sz * 0.76, sz * 0.09, sz * 0.66);
      ctx.lineTo(sz * 0.065, -sz * 0.02); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark ? '#12171e' : '#e7eef4';
      ctx.beginPath(); ctx.arc(0, sz * 0.60, sz * 0.038, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 4) {
      // Frigideira
      var panGr = ctx.createRadialGradient(-sz * 0.24, -sz * 0.14, sz * 0.06, -sz * 0.12, 0, sz * 0.48);
      panGr.addColorStop(0, metalHi); panGr.addColorStop(0.68, metalLo); panGr.addColorStop(1, handleLo);
      ctx.fillStyle = panGr;
      ctx.beginPath(); ctx.arc(-sz * 0.12, 0, sz * 0.46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, sz * 0.045);
      ctx.beginPath(); ctx.arc(-sz * 0.12, 0, sz * 0.34, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = sheen; ctx.lineWidth = Math.max(0.9, sz * 0.04);
      ctx.beginPath(); ctx.arc(-sz * 0.12, 0, sz * 0.39, Math.PI * 1.08, Math.PI * 1.52); ctx.stroke();

      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.1, sz * 0.055);
      ctx.fillStyle = handleLo;
      ctx.beginPath();
      ctx.moveTo(sz * 0.32, -sz * 0.085); ctx.lineTo(sz * 0.82, -sz * 0.065);
      ctx.quadraticCurveTo(sz * 0.90, 0, sz * 0.82, sz * 0.065);
      ctx.lineTo(sz * 0.32, sz * 0.085); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark ? '#12171e' : '#e7eef4';
      ctx.beginPath(); ctx.ellipse(sz * 0.74, 0, sz * 0.055, sz * 0.028, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // Chapéu de Chef
      var hatGr = ctx.createLinearGradient(-sz * 0.5, -sz * 0.6, sz * 0.5, sz * 0.5);
      hatGr.addColorStop(0, metalHi); hatGr.addColorStop(1, metalLo);
      ctx.fillStyle = hatGr;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.40, sz * 0.50); ctx.lineTo(-sz * 0.40, sz * 0.10);
      ctx.bezierCurveTo(-sz * 0.72, sz * 0.02, -sz * 0.66, -sz * 0.44, -sz * 0.28, -sz * 0.38);
      ctx.bezierCurveTo(-sz * 0.24, -sz * 0.72, sz * 0.24, -sz * 0.72, sz * 0.28, -sz * 0.38);
      ctx.bezierCurveTo(sz * 0.66, -sz * 0.44, sz * 0.72, sz * 0.02, sz * 0.40, sz * 0.10);
      ctx.lineTo(sz * 0.40, sz * 0.50); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = sheen; ctx.lineWidth = Math.max(0.8, sz * 0.035);
      [-0.18, 0, 0.18].forEach(function (px) {
        ctx.beginPath(); ctx.moveTo(sz * px, sz * 0.10); ctx.lineTo(sz * px * 1.15, -sz * 0.24); ctx.stroke();
      });
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.1, sz * 0.05);
      ctx.beginPath();
      ctx.moveTo(-sz * 0.40, sz * 0.16); ctx.lineTo(sz * 0.40, sz * 0.16);
      ctx.moveTo(-sz * 0.40, sz * 0.38); ctx.lineTo(sz * 0.40, sz * 0.38);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- ABA 2: TEMPEROS E DESPENSA (Especiarias reais polidas — B1) ---
  function drawStarAnise(x, y, r, rot, alpha, dark) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
    var outer = dark ? '#b87c46' : '#5e3512', inner = dark ? '#e2ae74' : '#8a5422', seedC = dark ? '#f5d28e' : '#3a1d06';
    for (var i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate((i / 8) * Math.PI * 2);
      var gr = ctx.createLinearGradient(0, 0, 0, -r); gr.addColorStop(0, outer); gr.addColorStop(1, inner);
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(r * 0.34, -r * 0.32, r * 0.24, -r * 0.82, 0, -r);
      ctx.bezierCurveTo(-r * 0.24, -r * 0.82, -r * 0.34, -r * 0.32, 0, 0); ctx.fill();
      ctx.fillStyle = seedC; ctx.beginPath(); ctx.ellipse(0, -r * 0.52, r * 0.09, r * 0.19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,248,225,0.55)'; ctx.beginPath(); ctx.arc(-r * 0.025, -r * 0.57, r * 0.035, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = dark ? '#8c5a2c' : '#422208';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBayLeaf(x, y, sz, rot, flip, alpha, dark) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.scale(1, 0.36 + 0.64 * Math.abs(Math.cos(flip))); ctx.globalAlpha = alpha;
    ctx.fillStyle = dark ? '#afc86c' : '#5e7328';
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.bezierCurveTo(-sz * 0.58, -sz * 0.38, -sz * 0.48, sz * 0.48, 0, sz * 0.92); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark ? '#8aa44e' : '#46581c';
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.bezierCurveTo(sz * 0.58, -sz * 0.38, sz * 0.48, sz * 0.48, 0, sz * 0.92); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(232,244,196,0.72)' : 'rgba(244,248,228,0.72)';
    ctx.lineWidth = Math.max(0.7, sz * 0.065); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -sz * 0.78); ctx.lineTo(0, sz * 1.22); ctx.stroke();
    ctx.lineWidth = Math.max(0.5, sz * 0.04);
    for (var v = -2; v <= 2; v++) {
      var vy = v * sz * 0.26;
      ctx.beginPath();
      ctx.moveTo(0, vy); ctx.lineTo(-sz * 0.28, vy - sz * 0.14);
      ctx.moveTo(0, vy); ctx.lineTo(sz * 0.28, vy - sz * 0.14);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPepper(x, y, r, alpha, pink, dark) {
    ctx.save(); ctx.globalAlpha = alpha;
    var gr = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
    if (pink) {
      gr.addColorStop(0, dark ? '#f2a498' : '#c85a4e');
      gr.addColorStop(0.55, dark ? '#c25e56' : '#8c2d28');
      gr.addColorStop(1, dark ? '#6e2e2c' : '#4a1412');
    } else {
      gr.addColorStop(0, dark ? '#aba292' : '#585248');
      gr.addColorStop(0.55, dark ? '#665f54' : '#302c26');
      gr.addColorStop(1, dark ? '#36322c' : '#181612');
    }
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,240,0.55)';
    ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawSalt(x, y, sz, rot, alpha, dark) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
    ctx.fillStyle = dark ? 'rgba(232,240,218,0.42)' : 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.moveTo(-sz * 0.58, -sz * 0.28); ctx.lineTo(sz * 0.12, -sz * 0.62);
    ctx.lineTo(sz * 0.62, -sz * 0.10); ctx.lineTo(sz * 0.38, sz * 0.56);
    ctx.lineTo(-sz * 0.42, sz * 0.48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark ? 'rgba(255,255,250,0.55)' : 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.moveTo(-sz * 0.58, -sz * 0.28); ctx.lineTo(sz * 0.12, -sz * 0.62);
    ctx.lineTo(sz * 0.62, -sz * 0.10); ctx.lineTo(0, sz * 0.05); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(246,252,238,0.78)' : 'rgba(138,150,118,0.72)';
    ctx.lineWidth = 0.85; ctx.stroke();
    ctx.restore();
  }

  function drawSaffron(x, y, len, rot, alpha, dark) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
    var gr = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
    gr.addColorStop(0, dark ? '#f2a24c' : '#c86416');
    gr.addColorStop(0.5, dark ? '#e25832' : '#9c240c');
    gr.addColorStop(1, dark ? '#f4c05c' : '#b84214');
    ctx.strokeStyle = gr; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, len * 0.1);
    ctx.bezierCurveTo(-len * 0.15, -len * 0.36, len * 0.2, len * 0.34, len * 0.5, -len * 0.14);
    ctx.stroke();
    ctx.restore();
  }

  // --- ABA 3: ESPECIALIDADES (Efervescência do Barril — C1) ---
  function drawBubble(x, y, r, alpha, col, dark) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.30; ctx.fillStyle = rgba(col, 1);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = alpha; ctx.strokeStyle = rgba(col, 1); ctx.lineWidth = Math.max(0.8, r * 0.12);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = alpha * (dark ? 0.92 : 0.88);
    ctx.strokeStyle = dark ? 'rgba(255,248,252,0.92)' : 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(0.8, r * 0.14); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, r * 0.63, Math.PI * 1.12, Math.PI * 1.48); ctx.stroke();
    ctx.restore();
  }

  // Distribuição com viés para as margens em telas largas (melhor enquadramento ao redor dos cartões)
  function spawnX(marginBias) {
    if (!marginBias || W < 1020) return Math.random() * W;
    if (Math.random() < 0.68) {
      var gutter = Math.max(80, (W - 960) * 0.52);
      return Math.random() < 0.5 ? Math.random() * gutter : W - Math.random() * gutter;
    }
    return Math.random() * W;
  }

  // Suaviza elementos que passam atrás do cabeçalho para manter leitura nítida
  function headerFade(y) {
    return y < 145 ? 0.52 + 0.48 * Math.max(0, y / 145) : 1;
  }

  function spawnUtensil(idx, anywhere) {
    var z = 0.45 + Math.random() * 0.6;
    return {
      x: spawnX(true),
      y: anywhere ? Math.random() * H : H + 40 + Math.random() * 40,
      vx: (Math.random() - 0.5) * 10,
      vy: -(10 + Math.random() * 14) * z,
      z: z, kind: idx % 6, sz: (16 + Math.random() * 14) * z,
      rot: (Math.random() - 0.5) * 0.9, spin: (Math.random() - 0.5) * 0.35,
      seed: Math.random() * 1000, life: anywhere ? Math.random() * 5 : 0
    };
  }

  function spawnSpice(idx, anywhere) {
    var z = 0.45 + Math.random() * 0.6;
    var k = idx % 5;
    return {
      x: spawnX(true),
      y: anywhere ? Math.random() * H : -24 - Math.random() * 40,
      vx: 4 + Math.random() * 10,
      vy: (12 + Math.random() * 19) * z * (k === 2 ? 1.25 : 1),
      z: z, kind: k, pink: Math.random() < 0.32,
      sz: (8 + Math.random() * 9) * z,
      rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 1.15,
      flip: Math.random() * 6.28, fs: 0.9 + Math.random() * 1.2,
      seed: Math.random() * 1000, life: anywhere ? Math.random() * 5 : 0
    };
  }

  function spawnBubble(anywhere) {
    var z = 0.4 + Math.random() * 0.65;
    return {
      x: spawnX(true),
      y: anywhere ? Math.random() * H : H + 18 + Math.random() * 50,
      vy: -(24 + Math.random() * 42) * z,
      r: (3.4 + Math.random() * 9.8) * z,
      z: z, amp: 6 + Math.random() * 14, freq: 1.2 + Math.random() * 1.8,
      seed: Math.random() * 1000, life: anywhere ? Math.random() * 4 : 0,
      popY: H * (0.04 + Math.random() * 0.24), warm: Math.random() < 0.35
    };
  }

  function spawnArcaneMote(anywhere) {
    var z = 0.4 + Math.random() * 0.6;
    return {
      x: spawnX(true),
      y: anywhere ? Math.random() * H : H + 12 + Math.random() * 40,
      vy: -(12 + Math.random() * 20) * z,
      r: (1.4 + Math.random() * 2.2) * z,
      z: z, seed: Math.random() * 1000, pulse: 2.2 + Math.random() * 3.2,
      life: anywhere ? Math.random() * 4 : 0
    };
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var ut = W < 600 ? 12 : 22;
    while (utensils.length < ut) utensils.push(spawnUtensil(utensils.length, true));
    if (utensils.length > ut) utensils.length = ut;

    var sp = Math.round(Math.min(58, Math.max(26, W * H / 22000)));
    while (spices.length < sp) spices.push(spawnSpice(spices.length, true));
    if (spices.length > sp) spices.length = sp;

    var bb = Math.round(Math.min(56, Math.max(24, W * H / 22000)));
    while (bubbles.length < bb) bubbles.push(spawnBubble(true));
    if (bubbles.length > bb) bubbles.length = bb;

    var am = Math.round(Math.min(30, Math.max(14, W * H / 44000)));
    while (arcaneMotes.length < am) arcaneMotes.push(spawnArcaneMote(true));
    if (arcaneMotes.length > am) arcaneMotes.length = am;
  }

  function step(dt) {
    t += dt;
    var gust = Math.sin(t * 0.25) * 0.6 + Math.sin(t * 0.09 + 1.4) * 0.4;

    if (oficina === 'despensa') {
      var wind = 6 + gust * 14;
      for (var i = 0; i < spices.length; i++) {
        var it = spices[i];
        it.life += dt;
        it.x += (it.vx + wind * it.z + Math.sin(t * 0.9 + it.seed) * 9) * dt;
        it.y += it.vy * dt;
        it.rot += it.spin * dt;
        it.flip += it.fs * dt;
        if (it.y > H + 28 || it.x > W + 38) spices[i] = spawnSpice(i, false);
      }
      return;
    }

    if (oficina === 'especialidades') {
      for (var b = 0; b < bubbles.length; b++) {
        var bb = bubbles[b];
        bb.life += dt;
        bb.y += bb.vy * dt;
        bb.x += Math.sin(bb.life * bb.freq + bb.seed) * bb.amp * dt;
        if (bb.y < bb.popY || bb.y < -20) {
          if (bb.y > 0 && popRings.length < 18) {
            popRings.push({ x: bb.x, y: bb.y, r: bb.r, life: 0, warm: bb.warm });
          }
          bubbles[b] = spawnBubble(false);
        }
      }
      for (var pr = popRings.length - 1; pr >= 0; pr--) {
        popRings[pr].life += dt * 2.8;
        if (popRings[pr].life >= 1) popRings.splice(pr, 1);
      }
      for (var a = 0; a < arcaneMotes.length; a++) {
        var am = arcaneMotes[a];
        am.life += dt;
        am.y += am.vy * dt;
        am.x += Math.sin(t * 0.9 + am.seed) * 12 * dt;
        if (am.y < -16) arcaneMotes[a] = spawnArcaneMote(false);
      }
      return;
    }

    // Cozinha: utensílios subindo devagar sobre o azulejo português
    for (var u = 0; u < utensils.length; u++) {
      var ut = utensils[u];
      ut.life += dt;
      ut.x += (ut.vx + Math.sin(t * 0.6 + ut.seed) * 8) * dt;
      ut.y += ut.vy * dt;
      ut.rot += ut.spin * dt;
      if (ut.y < -45) utensils[u] = spawnUtensil(u, false);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var dark = isDark();

    if (oficina === 'despensa') {
      ctx.globalCompositeOperation = 'source-over';
      for (var i = 0; i < spices.length; i++) {
        var it = spices[i];
        var fIn = Math.min(1, it.life * 1.4);
        var fOut = it.y > H - 90 ? Math.max(0, (H + 24 - it.y) / 114) : 1;
        var a = fIn * fOut * headerFade(it.y) * (dark ? 0.56 : 0.58) * (0.55 + it.z * 0.45);
        if (a <= 0.01) continue;
        if (it.kind === 0) drawStarAnise(it.x, it.y, it.sz * 1.05, it.rot, a, dark);
        else if (it.kind === 1) drawBayLeaf(it.x, it.y, it.sz * 1.15, it.rot, it.flip, a, dark);
        else if (it.kind === 2) drawPepper(it.x, it.y, it.sz * 0.36, a * 1.15, it.pink, dark);
        else if (it.kind === 3) drawSalt(it.x, it.y, it.sz * 0.58, it.rot, a, dark);
        else drawSaffron(it.x, it.y, it.sz * 1.5, it.rot, a, dark);
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (oficina === 'especialidades') {
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      for (var a2 = 0; a2 < arcaneMotes.length; a2++) {
        var am = arcaneMotes[a2];
        var pulse = 0.55 + 0.45 * Math.sin(t * am.pulse + am.seed);
        var aa = pulse * headerFade(am.y) * (dark ? 0.48 : 0.34) * am.z;
        var hr = am.r * 5.5;
        ctx.globalAlpha = aa;
        ctx.drawImage(dark ? HALO_PLUM : HALO_WINE, am.x - hr, am.y - hr, hr * 2, hr * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      for (var b = 0; b < bubbles.length; b++) {
        var bb = bubbles[b];
        var bfIn = Math.min(1, bb.life * 2);
        var ba = bfIn * headerFade(bb.y) * (dark ? 0.42 : 0.38) * (0.55 + bb.z * 0.45);
        if (ba <= 0.01) continue;
        var col = bb.warm ? (dark ? [234, 194, 108] : [146, 98, 22]) : (dark ? [216, 128, 174] : [126, 44, 88]);
        drawBubble(bb.x, bb.y, bb.r, ba, col, dark);
      }
      for (var pr = 0; pr < popRings.length; pr++) {
        var ring = popRings[pr];
        var pa = (1 - ring.life) * (dark ? 0.48 : 0.40);
        ctx.globalAlpha = pa;
        ctx.strokeStyle = ring.warm ? (dark ? '#e8c268' : '#926216') : (dark ? '#d47aa8' : '#7e2c58');
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r * (1 + ring.life * 1.35), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    // Aba 1: Cozinha — Azulejo Português limpo + utensílios polidos
    ctx.globalCompositeOperation = 'source-over';
    drawPortugueseTiles(dark);
    for (var u = 0; u < utensils.length; u++) {
      var ut = utensils[u];
      var uIn = Math.min(1, ut.life * 1.4);
      var uOut = ut.y < 100 ? Math.max(0, (ut.y + 40) / 140) : 1;
      drawUtensil(ut.kind, ut.x, ut.y, ut.sz, ut.rot, uIn * uOut * headerFade(ut.y) * (dark ? 0.40 : 0.42) * (0.55 + ut.z * 0.45), dark);
    }
    ctx.globalAlpha = 1;
  }

  function start() {
    if (!active) return;
    if (reduce) { draw(); return; }
    if (running) return;
    running = true;
    lastT = 0;
    var id = ++loopId;
    requestAnimationFrame(function frame(now) {
      if (!running || id !== loopId) return;
      var dt = Math.min(0.05, (now - (lastT || now)) / 1000);
      lastT = now;
      step(dt);
      draw();
      requestAnimationFrame(frame);
    });
  }

  function stop() {
    running = false;
    loopId++;
    ctx.clearRect(0, 0, W, H);
  }

  function setOn(on) {
    active = !!on;
    document.documentElement.classList.toggle('forja-on', active);
    sw.setAttribute('aria-checked', active ? 'true' : 'false');
    try { localStorage.setItem(STORAGE_KEY, active ? '1' : '0'); } catch (e) {}
    if (active) {
      resize();
      if (!reduce) for (var w = 0; w < 30; w++) step(1 / 30);
      start();
    } else {
      stop();
    }
  }

  window.addEventListener('oficina-change', function (ev) {
    var next = (ev && ev.detail && ev.detail.oficina) || 'cozinha';
    if (next === oficina) return;
    oficina = next;
    popRings.length = 0;
    if (active) {
      resize();
      draw();
    }
  });

  sw.addEventListener('click', function () {
    setOn(sw.getAttribute('aria-checked') !== 'true');
  });
  window.addEventListener('resize', function () { if (active) resize(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (active) start();
  });

  try {
    if (localStorage.getItem(STORAGE_KEY) === '1') setOn(true);
  } catch (e) {}
})();
