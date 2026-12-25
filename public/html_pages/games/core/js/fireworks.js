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

  function spawnCelebrationBurst(cx, cy, isBomb = false) {
    const count = isBomb ? 58 : 42;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const spd = isBomb ? (2.2 + Math.random() * 6.5) : (1.8 + Math.random() * 4.8);
      const color = CELEB_COLORS[Math.floor(Math.random() * CELEB_COLORS.length)];
      const kind = (i % 7 === 0) ? 'bomb' : ((i % 3 === 0) ? 'confetti' : 'spark');
      fwParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (isBomb ? 1.5 : 0.8),
        size: kind === 'bomb' ? (8 + Math.random() * 5) : (3 + Math.random() * 4.5),
        alpha: 1,
        decay: 0.011 + Math.random() * 0.01,
        gravity: kind === 'confetti' ? 0.07 : 0.11,
        color,
        kind,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22
      });
    }
  }

  function loopFireworks() {
    if (!fwCanvas) return;
    const ctx = fwCanvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth * dpr;
    const h = window.innerHeight * dpr;
    if (fwCanvas.width !== w || fwCanvas.height !== h) {
      fwCanvas.width = w;
      fwCanvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    const now = performance.now();
    if (now < fwStopTime && Math.random() < 0.09) {
      const bx = (0.15 + Math.random() * 0.7) * w;
      const by = (0.15 + Math.random() * 0.55) * h;
      spawnCelebrationBurst(bx, by, Math.random() < 0.35);
    }

    fwParticles = fwParticles.filter(p => p.alpha > 0.02);
    for (const p of fwParticles) {
      p.x += p.vx * dpr;
      p.y += p.vy * dpr;
      p.vy += p.gravity * dpr;
      p.vx *= 0.988;
      p.alpha -= p.decay;
      p.rot += p.vRot;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.kind === 'bomb') {
        ctx.font = `${Math.round(p.size * dpr)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.random() < 0.5 ? '💣' : '🎉', 0, 0);
      } else if (p.kind === 'confetti') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6 * dpr, -p.size * 0.35 * dpr, p.size * 1.2 * dpr, p.size * 0.7 * dpr);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }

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
    fwStopTime = performance.now() + (isZeroAssist ? 7000 : 4500);

    const dpr = window.devicePixelRatio || 1;
    const cx = window.innerWidth * 0.5 * dpr;
    const cy = window.innerHeight * 0.42 * dpr;
    spawnCelebrationBurst(cx, cy, true);
    spawnCelebrationBurst(cx * 0.6, cy * 0.8, false);
    spawnCelebrationBurst(cx * 1.4, cy * 0.8, true);
    if (isZeroAssist) {
      spawnCelebrationBurst(cx * 0.35, cy * 0.55, true);
      spawnCelebrationBurst(cx * 1.65, cy * 0.55, true);
      spawnCelebrationBurst(cx, cy * 0.35, true);
    }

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
