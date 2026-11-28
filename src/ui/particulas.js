(function () {
  'use strict';
  var STORAGE_KEY = 'cozinheiro-modo-ambiente';
  var canvas = document.getElementById('embers');
  var sw = document.getElementById('forja-switch');
  if (!canvas || !canvas.getContext || !sw) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var active = false, raf = 0, lastT = 0;
  var particles = [];

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function spawn(randomY) {
    return {
      x: Math.random() * W,
      y: randomY ? Math.random() * H : H + 12,
      r: 1.5 + Math.random() * 3.5,
      vy: 14 + Math.random() * 26,
      vx: (Math.random() - 0.5) * 14,
      a: 0.18 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2
    };
  }

  function tick(ts) {
    if (!active) return;
    var dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;
    ctx.clearRect(0, 0, W, H);
    var color = getComputedStyle(document.documentElement).getPropertyValue('--ember').trim() || '#c98a18';
    ctx.fillStyle = color;
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.y -= p.vy * dt;
      p.x += (p.vx + Math.sin(ts * 0.001 + p.phase) * 8) * dt;
      if (p.y < -15) particles[i] = spawn(false);
      ctx.globalAlpha = p.a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  }

  function setOn(on) {
    active = !!on && !reduce;
    document.documentElement.classList.toggle('forja-on', !!on);
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    try { localStorage.setItem(STORAGE_KEY, on ? '1' : '0'); } catch (e) {}
    if (active) {
      resize();
      if (!particles.length) for (var i = 0; i < 36; i++) particles.push(spawn(true));
      lastT = 0;
      raf = requestAnimationFrame(tick);
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, W, H);
    }
  }

  sw.addEventListener('click', function () {
    setOn(sw.getAttribute('aria-checked') !== 'true');
  });
  window.addEventListener('resize', resize);
  try {
    if (localStorage.getItem(STORAGE_KEY) === '1') setOn(true);
  } catch (e) {}
})();
