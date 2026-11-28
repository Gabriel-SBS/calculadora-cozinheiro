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
  var steams = [], stoveSparks = [];
  var spiceMotes = [], herbFlakes = [];
  var bubbles = [], popRings = [], arcaneMotes = [];

  function isDark() {
    var forced = document.documentElement.getAttribute('data-theme');
    if (forced) return forced === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function rgba(c, a) {
    return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a.toFixed(3) + ')';
  }

  // Sprites pré-renderizados (mais leves que shadowBlur)
  function makePuff(rgb) {
    var s = document.createElement('canvas');
    s.width = s.height = 128;
    var g = s.getContext('2d');
    var lobes = [
      [64, 64, 42, 0.50],
      [44, 58, 32, 0.38],
      [84, 60, 32, 0.38],
      [58, 42, 28, 0.34],
      [70, 82, 30, 0.32]
    ];
    for (var i = 0; i < lobes.length; i++) {
      var lb = lobes[i];
      var grd = g.createRadialGradient(lb[0], lb[1], 0, lb[0], lb[1], lb[2]);
      grd.addColorStop(0, rgba(rgb, lb[3]));
      grd.addColorStop(0.55, rgba(rgb, lb[3] * 0.4));
      grd.addColorStop(1, rgba(rgb, 0));
      g.fillStyle = grd;
      g.beginPath();
      g.arc(lb[0], lb[1], lb[2], 0, Math.PI * 2);
      g.fill();
    }
    return s;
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

  var STEAM_LIGHT = makePuff([148, 122, 86]);
  var STEAM_DARK = makePuff([242, 224, 192]);
  var HALO_GOLD = makeHalo([255, 206, 98]);
  var HALO_AMBER = makeHalo([232, 134, 34]);
  var HALO_PLUM = makeHalo([232, 138, 190]);
  var HALO_WINE = makeHalo([168, 72, 122]);

  // Paleta de especiarias e ervas (Aba 2: Temperos e Despensa)
  var SPICE_LIGHT = [
    [156, 108, 14], // açafrão
    [90, 108, 28],  // erva-oliva
    [164, 64, 34],  // páprica
    [118, 92, 54],  // cominho
    [122, 62, 114]  // ramo roxo
  ];
  var SPICE_DARK = [
    [232, 186, 74],
    [176, 198, 86],
    [228, 118, 76],
    [194, 168, 116],
    [206, 136, 194]
  ];

  // --- ABA 1: COZINHA (Vapor aromático + faíscas douradas de fogão) ---
  function spawnSteam(anywhere) {
    var z = 0.45 + Math.random() * 0.65;
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 60 + Math.random() * 90,
      vx: (Math.random() - 0.5) * 10,
      vy: -(20 + Math.random() * 24) * z,
      r: (46 + Math.random() * 64) * z,
      grow: 7 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.28,
      a: 0.055 + Math.random() * 0.055,
      seed: Math.random() * 1000,
      life: anywhere ? Math.random() * 5 : 0,
      maxLife: 7.5 + Math.random() * 5.5
    };
  }

  function spawnStoveSpark(anywhere) {
    var z = 0.4 + Math.random() * 0.6;
    return {
      x: Math.random() * W,
      y: anywhere ? H * (0.25 + Math.random() * 0.75) : H + 10 + Math.random() * 40,
      vx: (Math.random() - 0.5) * 18,
      vy: -(36 + Math.random() * 56) * z,
      r: (1.0 + Math.random() * 1.8) * z,
      z: z,
      hot: Math.random() < 0.55,
      seed: Math.random() * 1000,
      flick: 5 + Math.random() * 10,
      life: anywhere ? Math.random() * 3 : 0,
      maxLife: 4.5 + Math.random() * 4.5
    };
  }

  // --- ABA 2: TEMPEROS E DESPENSA (Poeira de especiarias + folhinhas de ervas) ---
  function spawnSpiceMote(anywhere) {
    var z = 0.4 + Math.random() * 0.6;
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -12 - Math.random() * 40,
      vx: 8 + Math.random() * 16,
      vy: (12 + Math.random() * 22) * z,
      r: (1.2 + Math.random() * 2.1) * z,
      z: z,
      colorIdx: Math.floor(Math.random() * SPICE_LIGHT.length),
      seed: Math.random() * 1000,
      life: anywhere ? Math.random() * 4 : 0
    };
  }

  function spawnHerbFlake(anywhere) {
    var z = 0.5 + Math.random() * 0.6;
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -20 - Math.random() * 50,
      z: z,
      size: (5.5 + Math.random() * 7) * z,
      vy: (18 + Math.random() * 28) * z,
      swayAmp: (16 + Math.random() * 28) * z,
      swayFreq: 0.9 + Math.random() * 1.1,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.6,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 1.4 + Math.random() * 2.0,
      colorIdx: Math.floor(Math.random() * SPICE_LIGHT.length),
      seed: Math.random() * 1000,
      life: anywhere ? Math.random() * 5 : 0
    };
  }

  // --- ABA 3: ESPECIALIDADES (Bolhas de fermentação do Barril + brilhos arcanos) ---
  function spawnBubble(anywhere) {
    var z = 0.4 + Math.random() * 0.65;
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 18 + Math.random() * 50,
      vy: -(24 + Math.random() * 42) * z,
      r: (3.2 + Math.random() * 9.5) * z,
      z: z,
      wobbleAmp: 6 + Math.random() * 14,
      wobbleFreq: 1.2 + Math.random() * 1.8,
      seed: Math.random() * 1000,
      life: anywhere ? Math.random() * 4 : 0,
      popY: H * (0.04 + Math.random() * 0.24),
      warm: Math.random() < 0.35
    };
  }

  function spawnArcaneMote(anywhere) {
    var z = 0.4 + Math.random() * 0.6;
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 12 + Math.random() * 40,
      vy: -(12 + Math.random() * 20) * z,
      r: (1.4 + Math.random() * 2.2) * z,
      z: z,
      seed: Math.random() * 1000,
      pulse: 2.2 + Math.random() * 3.2,
      life: anywhere ? Math.random() * 4 : 0
    };
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var st = W < 600 ? 11 : 20;
    while (steams.length < st) steams.push(spawnSteam(true));
    if (steams.length > st) steams.length = st;

    var sp = Math.round(Math.min(44, Math.max(18, W * H / 32000)));
    while (stoveSparks.length < sp) stoveSparks.push(spawnStoveSpark(true));
    if (stoveSparks.length > sp) stoveSparks.length = sp;

    var sm = Math.round(Math.min(54, Math.max(22, W * H / 26000)));
    while (spiceMotes.length < sm) spiceMotes.push(spawnSpiceMote(true));
    if (spiceMotes.length > sm) spiceMotes.length = sm;

    var hf = Math.round(Math.min(34, Math.max(14, W * H / 40000)));
    while (herbFlakes.length < hf) herbFlakes.push(spawnHerbFlake(true));
    if (herbFlakes.length > hf) herbFlakes.length = hf;

    var bb = Math.round(Math.min(48, Math.max(20, W * H / 28000)));
    while (bubbles.length < bb) bubbles.push(spawnBubble(true));
    if (bubbles.length > bb) bubbles.length = bb;

    var am = Math.round(Math.min(28, Math.max(12, W * H / 52000)));
    while (arcaneMotes.length < am) arcaneMotes.push(spawnArcaneMote(true));
    if (arcaneMotes.length > am) arcaneMotes.length = am;
  }

  function step(dt) {
    t += dt;
    var gust = Math.sin(t * 0.25) * 0.6 + Math.sin(t * 0.09 + 1.4) * 0.4;

    if (oficina === 'despensa') {
      var wind = 8 + gust * 16;
      for (var i = 0; i < spiceMotes.length; i++) {
        var m = spiceMotes[i];
        m.life += dt;
        m.x += (m.vx + wind * 0.4 + Math.sin(t * 1.1 + m.seed) * 10) * dt;
        m.y += (m.vy + Math.cos(t * 0.8 + m.seed) * 4) * dt;
        if (m.y > H + 16 || m.x > W + 24) spiceMotes[i] = spawnSpiceMote(false);
      }
      for (var j = 0; j < herbFlakes.length; j++) {
        var f = herbFlakes[j];
        f.life += dt;
        var sway = Math.cos(f.life * f.swayFreq + f.seed) * f.swayAmp;
        f.x += (sway + wind * f.z) * dt;
        f.y += (f.vy + Math.sin(f.life * f.swayFreq * 2 + f.seed) * 5) * dt;
        f.rot += (f.spin + sway * 0.014) * dt;
        f.flip += f.flipSpeed * dt;
        if (f.y > H + 28 || f.x > W + 50 || f.x < -50) herbFlakes[j] = spawnHerbFlake(false);
      }
      return;
    }

    if (oficina === 'especialidades') {
      for (var b = 0; b < bubbles.length; b++) {
        var bb = bubbles[b];
        bb.life += dt;
        bb.y += bb.vy * dt;
        bb.x += Math.sin(bb.life * bb.wobbleFreq + bb.seed) * bb.wobbleAmp * dt;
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

    // Cozinha: vapor subindo + faíscas douradas
    for (var s = 0; s < steams.length; s++) {
      var sm2 = steams[s];
      sm2.life += dt;
      sm2.x += (sm2.vx + gust * 9 + Math.sin(t * 0.45 + sm2.seed) * 11) * dt;
      sm2.y += sm2.vy * dt;
      sm2.r += sm2.grow * dt;
      sm2.rot += sm2.spin * dt;
      if (sm2.life > sm2.maxLife || sm2.y < -sm2.r * 2) steams[s] = spawnSteam(false);
    }
    for (var k = 0; k < stoveSparks.length; k++) {
      var sp2 = stoveSparks[k];
      sp2.life += dt;
      sp2.x += (sp2.vx + gust * 14 + Math.sin(t * 1.4 + sp2.seed) * 16) * dt;
      sp2.y += sp2.vy * dt;
      if (sp2.life > sp2.maxLife || sp2.y < -20 || sp2.x < -30 || sp2.x > W + 30) {
        stoveSparks[k] = spawnStoveSpark(false);
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var dark = isDark();

    if (oficina === 'despensa') {
      var pal = dark ? SPICE_DARK : SPICE_LIGHT;
      ctx.globalCompositeOperation = 'source-over';

      // Poeira de especiarias
      for (var i = 0; i < spiceMotes.length; i++) {
        var m = spiceMotes[i];
        var fIn = Math.min(1, m.life * 1.5);
        var fOut = m.y > H - 80 ? Math.max(0, (H + 16 - m.y) / 96) : 1;
        var alpha = fIn * fOut * (dark ? 0.42 : 0.48) * (0.55 + m.z * 0.45);
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = rgba(pal[m.colorIdx], 1);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Folhinhas e flocos de ervas secas
      for (var j = 0; j < herbFlakes.length; j++) {
        var f = herbFlakes[j];
        var fi = Math.min(1, f.life * 1.4);
        var fo = f.y > H - 90 ? Math.max(0, (H + 20 - f.y) / 110) : 1;
        var a = fi * fo * (dark ? 0.36 : 0.42) * (0.55 + f.z * 0.45);
        if (a <= 0.01) continue;
        var sz = f.size;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.scale(1, 0.34 + 0.66 * Math.abs(Math.cos(f.flip)));
        ctx.globalAlpha = a;
        ctx.fillStyle = rgba(pal[f.colorIdx], 1);
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(sz * 0.68, -sz * 0.12, 0, sz);
        ctx.quadraticCurveTo(-sz * 0.68, -sz * 0.12, 0, -sz);
        ctx.fill();
        ctx.globalAlpha = a * 0.5;
        ctx.strokeStyle = dark ? 'rgba(240,248,218,0.7)' : 'rgba(255,252,240,0.65)';
        ctx.lineWidth = Math.max(0.6, sz * 0.07);
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.7);
        ctx.lineTo(0, sz * 1.05);
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (oficina === 'especialidades') {
      // Brilhos arcanos suaves ao fundo
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      for (var a2 = 0; a2 < arcaneMotes.length; a2++) {
        var am = arcaneMotes[a2];
        var pulse = 0.55 + 0.45 * Math.sin(t * am.pulse + am.seed);
        var aa = pulse * (dark ? 0.45 : 0.32) * am.z;
        var hr = am.r * 5.5;
        ctx.globalAlpha = aa;
        ctx.drawImage(dark ? HALO_PLUM : HALO_WINE, am.x - hr, am.y - hr, hr * 2, hr * 2);
      }

      // Bolhas efervescentes de fermentação
      ctx.globalCompositeOperation = 'source-over';
      for (var b = 0; b < bubbles.length; b++) {
        var bb = bubbles[b];
        var bfIn = Math.min(1, bb.life * 2);
        var ba = bfIn * (dark ? 0.36 : 0.34) * (0.55 + bb.z * 0.45);
        if (ba <= 0.01) continue;

        var strokeCol = bb.warm
          ? (dark ? [234, 194, 108] : [146, 98, 22])
          : (dark ? [216, 128, 174] : [126, 44, 88]);
        var fillCol = bb.warm
          ? (dark ? [234, 194, 108] : [168, 118, 34])
          : (dark ? [216, 128, 174] : [144, 58, 104]);

        ctx.save();
        ctx.globalAlpha = ba * 0.32;
        ctx.fillStyle = rgba(fillCol, 1);
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = ba;
        ctx.strokeStyle = rgba(strokeCol, 1);
        ctx.lineWidth = Math.max(0.8, bb.r * 0.12);
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
        ctx.stroke();

        // Reflexo especular da bolha
        ctx.globalAlpha = ba * (dark ? 0.9 : 0.85);
        ctx.strokeStyle = dark ? 'rgba(255,244,252,0.9)' : 'rgba(255,255,255,0.92)';
        ctx.lineWidth = Math.max(0.8, bb.r * 0.14);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r * 0.64, Math.PI * 1.12, Math.PI * 1.48);
        ctx.stroke();
        ctx.restore();
      }

      // Anéis de bolhas estourando no topo
      for (var pr = 0; pr < popRings.length; pr++) {
        var ring = popRings[pr];
        var pa = (1 - ring.life) * (dark ? 0.45 : 0.38);
        var rr = ring.r * (1 + ring.life * 1.35);
        ctx.globalAlpha = pa;
        ctx.strokeStyle = ring.warm
          ? (dark ? 'rgba(240,204,120,1)' : 'rgba(146,98,22,1)')
          : (dark ? 'rgba(224,142,188,1)' : 'rgba(126,44,88,1)');
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    // Aba 1: Cozinha — vapor aromático + faíscas douradas do fogão
    ctx.globalCompositeOperation = dark ? 'source-over' : 'multiply';
    var puffImg = dark ? STEAM_DARK : STEAM_LIGHT;
    for (var s = 0; s < steams.length; s++) {
      var sm2 = steams[s];
      var sIn = Math.min(1, sm2.life / 1.5);
      var sOut = Math.max(0, 1 - sm2.life / sm2.maxLife);
      ctx.save();
      ctx.translate(sm2.x, sm2.y);
      ctx.rotate(sm2.rot);
      ctx.globalAlpha = sm2.a * sIn * sOut * (dark ? 1.15 : 1.55);
      ctx.drawImage(puffImg, -sm2.r * 1.2, -sm2.r * 1.2, sm2.r * 2.4, sm2.r * 2.4);
      ctx.restore();
    }

    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    for (var k = 0; k < stoveSparks.length; k++) {
      var sp2 = stoveSparks[k];
      var kIn = Math.min(1, sp2.life * 2);
      var kOut = Math.max(0, 1 - sp2.life / sp2.maxLife);
      var fl = 0.72 + 0.28 * Math.sin(t * sp2.flick + sp2.seed);
      var sa = kIn * kOut * fl * (dark ? 0.82 : 0.64);
      if (sa <= 0.01) continue;
      var sh = sp2.r * 6.5;
      ctx.globalAlpha = sa * 0.55;
      ctx.drawImage(sp2.hot ? HALO_GOLD : HALO_AMBER, sp2.x - sh, sp2.y - sh, sh * 2, sh * 2);
      ctx.globalAlpha = sa;
      ctx.fillStyle = sp2.hot
        ? (dark ? 'rgba(255,232,154,1)' : 'rgba(182,118,12,1)')
        : (dark ? 'rgba(242,164,58,1)' : 'rgba(148,78,10,1)');
      ctx.beginPath();
      ctx.arc(sp2.x, sp2.y, sp2.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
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
      if (reduce) draw();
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
