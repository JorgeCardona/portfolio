/* ============================================================================
   GamesApp — Sliding Puzzle Module: 52 SVG Figure Themes + Classic Numbers
   Zero external image dependencies — all SVG generated procedurally.
   ============================================================================ */
((App) => {
  'use strict';

  const slidingNS = App.games.sliding = App.games.sliding || {};

  const SLIDING_FIGURE_CATALOG = [
    { key: 'sunset', labelEn: 'Sunset Mountains', labelEs: 'Montañas al Atardecer', icon: '🌄' },
    { key: 'mandala', labelEn: 'Colorful Mandala', labelEs: 'Mandala Colorida', icon: '🎨' },
    { key: 'space', labelEn: 'Space & Rocket', labelEs: 'Espacio y Cohete', icon: '🚀' },
    { key: 'ocean', labelEn: 'Ocean & Fish', labelEs: 'Océano y Peces', icon: '🌊' },
    { key: 'cat', labelEn: 'Cute Cat', labelEs: 'Gato Tierno', icon: '🐱' },
    { key: 'dog', labelEn: 'Happy Dog', labelEs: 'Perro Feliz', icon: '🐶' },
    { key: 'owl', labelEn: 'Forest Owl', labelEs: 'Búho del Bosque', icon: '🦉' },
    { key: 'fox', labelEn: 'Red Fox', labelEs: 'Zorro Rojo', icon: '🦊' },
    { key: 'panda', labelEn: 'Panda Bear', labelEs: 'Oso Panda', icon: '🐼' },
    { key: 'whale', labelEn: 'Blue Whale', labelEs: 'Ballena Azul', icon: '🐋' },
    { key: 'butterfly', labelEn: 'Butterfly', labelEs: 'Mariposa', icon: '🦋' },
    { key: 'turtle', labelEn: 'Sea Turtle', labelEs: 'Tortuga Marina', icon: '🐢' },
    { key: 'lion', labelEn: 'Golden Lion', labelEs: 'León Dorado', icon: '🦁' },
    { key: 'penguin', labelEn: 'Ice Penguin', labelEs: 'Pingüino', icon: '🐧' },
    { key: 'sunflower', labelEn: 'Sunflower', labelEs: 'Girasol', icon: '🌻' },
    { key: 'rose', labelEn: 'Red Rose', labelEs: 'Rosa Roja', icon: '🌹' },
    { key: 'sakura', labelEn: 'Cherry Blossom', labelEs: 'Flor de Cerezo', icon: '🌸' },
    { key: 'cactus', labelEn: 'Desert Cactus', labelEs: 'Cactus', icon: '🌵' },
    { key: 'tree', labelEn: 'Pine Forest', labelEs: 'Bosque de Pinos', icon: '🌲' },
    { key: 'volcano', labelEn: 'Volcano', labelEs: 'Volcán', icon: '🌋' },
    { key: 'aurora', labelEn: 'Aurora Borealis', labelEs: 'Aurora Boreal', icon: '🌌' },
    { key: 'rainbow', labelEn: 'Rainbow Hills', labelEs: 'Colinas Arcoíris', icon: '🌈' },
    { key: 'moon', labelEn: 'Crescent Moon', labelEs: 'Luna Creciente', icon: '🌙' },
    { key: 'saturn', labelEn: 'Saturn Rings', labelEs: 'Saturno', icon: '🪐' },
    { key: 'galaxy', labelEn: 'Spiral Galaxy', labelEs: 'Galaxia Espiral', icon: '🌀' },
    { key: 'comet', labelEn: 'Bright Comet', labelEs: 'Cometa', icon: '☄️' },
    { key: 'castle', labelEn: 'Magic Castle', labelEs: 'Castillo Mágico', icon: '🏰' },
    { key: 'lighthouse', labelEn: 'Lighthouse', labelEs: 'Faro Costero', icon: '🗼' },
    { key: 'windmill', labelEn: 'Windmill', labelEs: 'Molino de Viento', icon: '🌬️' },
    { key: 'bridge', labelEn: 'Arch Bridge', labelEs: 'Puente Arco', icon: '🌉' },
    { key: 'sailboat', labelEn: 'Sailboat', labelEs: 'Velero', icon: '⛵' },
    { key: 'balloon', labelEn: 'Hot Air Balloon', labelEs: 'Globo Aerostático', icon: '🎈' },
    { key: 'crown', labelEn: 'Royal Crown', labelEs: 'Corona Real', icon: '👑' },
    { key: 'diamond', labelEn: 'Crystal Diamond', labelEs: 'Diamante', icon: '💎' },
    { key: 'compass', labelEn: 'Compass Rose', labelEs: 'Brújula', icon: '🧭' },
    { key: 'hourglass', labelEn: 'Hourglass', labelEs: 'Reloj de Arena', icon: '⏳' },
    { key: 'guitar', labelEn: 'Acoustic Guitar', labelEs: 'Guitarra', icon: '🎸' },
    { key: 'piano', labelEn: 'Piano Keys', labelEs: 'Teclas de Piano', icon: '🎹' },
    { key: 'target', labelEn: 'Bullseye Target', labelEs: 'Diana', icon: '🎯' },
    { key: 'puzzle', labelEn: 'Puzzle Heart', labelEs: 'Corazón Puzzle', icon: '🧩' },
    { key: 'prism', labelEn: 'Color Prism', labelEs: 'Prisma', icon: '🔺' },
    { key: 'cube', labelEn: 'Neon Cube', labelEs: 'Cubo Neón', icon: '🧊' },
    { key: 'spiral', labelEn: 'Optical Spiral', labelEs: 'Espiral', icon: '🍥' },
    { key: 'honeycomb', labelEn: 'Honeycomb', labelEs: 'Panal', icon: '🍯' },
    { key: 'snowflake', labelEn: 'Snowflake', labelEs: 'Copo de Nieve', icon: '❄️' },
    { key: 'flame', labelEn: 'Sacred Flame', labelEs: 'Llama', icon: '🔥' },
    { key: 'leaf', labelEn: 'Autumn Leaf', labelEs: 'Hoja de Otoño', icon: '🍁' },
    { key: 'apple', labelEn: 'Red Apple', labelEs: 'Manzana Roja', icon: '🍎' },
    { key: 'strawberry', labelEn: 'Strawberry', labelEs: 'Fresa', icon: '🍓' },
    { key: 'cupcake', labelEn: 'Sweet Cupcake', labelEs: 'Cupcake', icon: '🧁' },
    { key: 'island', labelEn: 'Tropical Island', labelEs: 'Isla Tropical', icon: '🏝️' },
    { key: 'city', labelEn: 'Neon Skyline', labelEs: 'Ciudad Neón', icon: '🏙️' }
  ];

  const SLIDING_THEMES_LIST = ['numbers', ...SLIDING_FIGURE_CATALOG.map(x => x.key)];

  function buildSlidingThemeSvgMarkup(key) {
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 37 + key.charCodeAt(i)) % 360;
    const h1 = hash;
    const h2 = (hash + 48) % 360;
    const h3 = (hash + 132) % 360;
    const h4 = (hash + 225) % 360;

    // Fondo base rico con degradado diagonal + trama geométrica de borde a borde
    let bgLayers = `
      <defs>
        <linearGradient id="gBg_${key}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="hsl(${h1},78%,24%)"/>
          <stop offset="50%" stop-color="hsl(${h2},74%,38%)"/>
          <stop offset="100%" stop-color="hsl(${h3},80%,20%)"/>
        </linearGradient>
        <radialGradient id="gRad_${key}" cx="50%" cy="50%" r="72%">
          <stop offset="0%" stop-color="hsl(${h4},92%,62%)" stop-opacity="0.55"/>
          <stop offset="65%" stop-color="hsl(${h2},80%,40%)" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="hsl(${h1},70%,14%)" stop-opacity="0.72"/>
        </radialGradient>
        <pattern id="pGrid_${key}" width="42" height="42" patternUnits="userSpaceOnUse">
          <path d="M42 0 L0 0 0 42" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.2"/>
          <circle cx="21" cy="21" r="3" fill="rgba(255,255,255,0.14)"/>
        </pattern>
      </defs>
      <rect x="0" y="0" width="420" height="420" fill="url(#gBg_${key})"/>
      <rect x="0" y="0" width="420" height="420" fill="url(#pGrid_${key})"/>
      <rect x="0" y="0" width="420" height="420" fill="url(#gRad_${key})"/>
    `;

    // Rayos completos desde el centro hasta todos los bordes y esquinas
    const rays = Array.from({ length: 24 }, (_, k) => {
      const ang = k * 15;
      const col = (k % 2 === 0) ? 'rgba(254,240,138,0.20)' : 'rgba(255,255,255,0.10)';
      return `<polygon points="210,210 196,0 224,0" fill="${col}" transform="rotate(${ang} 210 210)"/>`;
    }).join('');

    // Decoraciones distintas en las 4 esquinas para evitar casillas idénticas en bordes
    const corners = `
      <circle cx="0" cy="0" r="95" fill="none" stroke="rgba(250,204,21,0.45)" stroke-width="8"/>
      <circle cx="420" cy="0" r="95" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="8"/>
      <circle cx="0" cy="420" r="95" fill="none" stroke="rgba(52,211,153,0.45)" stroke-width="8"/>
      <circle cx="420" cy="420" r="95" fill="none" stroke="rgba(244,114,182,0.45)" stroke-width="8"/>
      <rect x="6" y="6" width="408" height="408" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="4"/>
    `;

    // Anillos concéntricos y pétalos que cubren todo el lienzo
    const petals = Array.from({ length: 16 }, (_, k) => {
      const ang = k * 22.5;
      return `<ellipse cx="210" cy="72" rx="34" ry="76" fill="hsl(${(h1 + k * 18) % 360},88%,56%)" fill-opacity="0.72" stroke="rgba(15,23,42,0.35)" stroke-width="2" transform="rotate(${ang} 210 210)"/>`;
    }).join('');

    const rings = `
      <circle cx="210" cy="210" r="196" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="5" stroke-dasharray="18 10"/>
      <circle cx="210" cy="210" r="152" fill="none" stroke="hsl(${h3},90%,65%)" stroke-width="6" opacity="0.65"/>
      <circle cx="210" cy="210" r="108" fill="hsl(${h2},85%,52%)" opacity="0.78"/>
      <circle cx="210" cy="210" r="68" fill="hsl(${h4},95%,60%)" opacity="0.9"/>
      <circle cx="210" cy="210" r="34" fill="#fef08a"/>
    `;

    // Ondas/franjas cruzadas para garantizar textura única en cada cuadrante
    const waves = `
      <path d="M0 95 Q105 55 210 95 T420 95" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="5"/>
      <path d="M0 325 Q105 365 210 325 T420 325" fill="none" stroke="rgba(254,240,138,0.32)" stroke-width="5"/>
      <path d="M95 0 Q55 105 95 210 T95 420" fill="none" stroke="rgba(56,189,248,0.26)" stroke-width="5"/>
      <path d="M325 0 Q365 105 325 210 T325 420" fill="none" stroke="rgba(244,114,182,0.26)" stroke-width="5"/>
    `;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420">${bgLayers}${rays}${waves}${petals}${rings}${corners}</svg>`;
  }

  function getSlidingSvgDataUri(themeKey) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(buildSlidingThemeSvgMarkup(themeKey));
  }

  function populateSlidingThemeSelects(S) {
    const isEs = (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
    const opts = [
      `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
      `<option value="numbers">${isEs ? '🔢 Números clásicos' : '🔢 Classic Numbers'}</option>`,
      ...SLIDING_FIGURE_CATALOG.map(it => `<option value="${it.key}">${it.icon} ${isEs ? it.labelEs : it.labelEn}</option>`)
    ].join('');

    const themeMode = App.core.themes ? App.core.themes.getThemeMode() : (App.state.themeMode || 'random');
    const mainSel = document.getElementById('themeSelect');
    if (mainSel) {
      if (App.state.activeGame === 'sliding') {
        mainSel.dataset.isSlidingThemes = '1';
        mainSel.innerHTML = opts;
        const desired = (S && S.forceSelectTheme && SLIDING_THEMES_LIST.includes(S.forceSelectTheme))
          ? S.forceSelectTheme
          : (S ? S.themeMode : 'random');
        mainSel.value = desired;
        if (S) S.forceSelectTheme = null;
      } else if (App.core.themes && typeof App.core.themes.restoreStandardThemeSelectOptions === 'function') {
        App.core.themes.restoreStandardThemeSelectOptions(mainSel, themeMode);
      }
    }

    const winSel = document.getElementById('winThemeSelect');
    if (winSel && winSel.dataset.isSlidingThemes && App.core.themes && typeof App.core.themes.restoreStandardThemeSelectOptions === 'function') {
      App.core.themes.restoreStandardThemeSelectOptions(winSel, themeMode);
    }
    if (winSel && (App.state.activeGame === 'sliding' || (document.getElementById('winGameSelect') && document.getElementById('winGameSelect').value === 'sliding'))) {
      winSel.dataset.isSlidingThemes = '1';
      winSel.innerHTML = opts;
      winSel.value = S ? S.themeMode : 'random';
    }
  }

  slidingNS.SLIDING_FIGURE_CATALOG = SLIDING_FIGURE_CATALOG;
  slidingNS.SLIDING_THEMES_LIST = SLIDING_THEMES_LIST;
  slidingNS.buildSlidingThemeSvgMarkup = buildSlidingThemeSvgMarkup;
  slidingNS.getSlidingSvgDataUri = getSlidingSvgDataUri;
  slidingNS.populateSlidingThemeSelects = populateSlidingThemeSelects;
})(window.GamesApp);
