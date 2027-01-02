/* ============================================================================
   GamesApp — Core Fireworks & Celebration Particle Engine (#fireworksCanvas)
   Extracted verbatim from public/html_pages/rubik_matrix.html (100% fidelity)
   ============================================================================ */
((App) => {
  'use strict';

  const fwCanvas = document.getElementById('fireworksCanvas');
  let fwParticles = [];
  let fwRafId = null;
  let fwStopTime = 0;

  const CELEB_COLORS = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#c77dff', '#ff9f1c', '#ffffff'];
  const MAX_PARTICLES = 140;

  function spawnCelebrationBurst(cx, cy, isBomb = false) {
    if (fwParticles.length >= MAX_PARTICLES) return;
    const rawCount = isBomb ? 26 : 18;
    const count = Math.min(rawCount, MAX_PARTICLES - fwParticles.length);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const spd = isBomb ? (2.2 + Math.random() * 5.8) : (1.8 + Math.random() * 4.4);
      const color = CELEB_COLORS[Math.floor(Math.random() * CELEB_COLORS.length)];
      const kind = (i % 5 === 0) ? 'diamond' : ((i % 2 === 0) ? 'confetti' : 'spark');
      fwParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (isBomb ? 1.4 : 0.8),
        size: kind === 'diamond' ? (5 + Math.random() * 3.5) : (3 + Math.random() * 4),
        alpha: 1,
        decay: 0.014 + Math.random() * 0.012,
        gravity: kind === 'confetti' ? 0.075 : 0.11,
        color,
        kind,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.18
      });
    }
  }

  function loopFireworks() {
    if (!fwCanvas) return;
    const ctx = fwCanvas.getContext('2d');
    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    if (fwCanvas.width !== w || fwCanvas.height !== h) {
      fwCanvas.width = w;
      fwCanvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    const now = performance.now();
    if (now < fwStopTime && fwParticles.length < MAX_PARTICLES && Math.random() < 0.04) {
      const bx = (0.18 + Math.random() * 0.64) * w;
      const by = (0.18 + Math.random() * 0.48) * h;
      spawnCelebrationBurst(bx, by, Math.random() < 0.35);
    }

    const alive = [];
    for (let i = 0; i < fwParticles.length; i++) {
      const p = fwParticles[i];
      p.x += p.vx * dpr;
      p.y += p.vy * dpr;
      p.vy += p.gravity * dpr;
      p.vx *= 0.988;
      p.alpha -= p.decay;
      p.rot += p.vRot;
      if (p.alpha <= 0.03) continue;
      alive.push(p);

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'confetti') {
        const s = p.size * dpr;
        ctx.fillRect(p.x - s * 0.5, p.y - s * 0.3, s, s * 0.6);
      } else if (p.kind === 'diamond') {
        const s = p.size * dpr;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.75, p.y);
        ctx.lineTo(p.x, p.y + s);
        ctx.lineTo(p.x - s * 0.75, p.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    fwParticles = alive;

    if (fwParticles.length > 0 || now < fwStopTime) {
      fwRafId = requestAnimationFrame(loopFireworks);
    } else {
      fwRafId = null;
      fwCanvas.classList.remove('active');
    }
  }

  function startCelebration(options = {}) {
    const canvas = fwCanvas || document.getElementById('fireworksCanvas');
    if (!canvas) return;
    const isZeroAssist = Boolean(options.isZeroAssist);
    canvas.classList.add('active');
    fwStopTime = performance.now() + (isZeroAssist ? 5000 : 3500);

    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    const cx = window.innerWidth * 0.5 * dpr;
    const cy = window.innerHeight * 0.42 * dpr;
    spawnCelebrationBurst(cx, cy, true);
    spawnCelebrationBurst(cx * 0.6, cy * 0.8, false);
    spawnCelebrationBurst(cx * 1.4, cy * 0.8, false);

    if (!fwRafId) {
      fwRafId = requestAnimationFrame(loopFireworks);
    }
  }

  function stopCelebration() {
    if (fwRafId) {
      cancelAnimationFrame(fwRafId);
      fwRafId = null;
    }
    fwParticles = [];
    fwStopTime = 0;
    const canvas = fwCanvas || document.getElementById('fireworksCanvas');
    if (canvas) {
      canvas.classList.remove('active');
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  App.core.fireworks = {
    CELEB_COLORS,
    spawnCelebrationBurst,
    loopFireworks,
    startCelebration,
    stopCelebration
  };
})(window.GamesApp);
