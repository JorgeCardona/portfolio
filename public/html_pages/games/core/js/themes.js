/* ============================================================================
   GamesApp — Core Themes & Procedural Canvas 2D Sprites
   Extracted verbatim from public/html_pages/rubik_matrix.html (100% fidelity)
   ============================================================================ */
((App) => {
  'use strict';

  const { refillBag, nextFromBag } = App.utils;

  // TEMÁTICAS DE 16 ELEMENTOS PARA RUBIK SUDOKU 4x4 (POR DEFECTO: FRUTAS)
  const THEMES = {
    frutas: {
      label: 'Frutas',
      badgeIcon: '🍓',
      type: 'emoji',
      items: [
        '🍎','🍌','🍇','🍓',
        '🍊','🍉','🍍','🥝',
        '🍒','🍐','🥭','🥥',
        '🍋','🫐','🍑','🍈'
      ]
    },
    tecnologia: {
      label: 'Tecnología',
      badgeIcon: '🎮',
      type: 'emoji',
      items: [
        '📺','☎️','📱','📡',
        '📻','🎙️','🎮','💡',
        '💾','💻','📷','🎧',
        '🔋','⏱️','🖨️','💿'
      ]
    },
    animales: {
      label: 'Animales',
      badgeIcon: '🐶',
      type: 'emoji',
      items: [
        '🐶','🐱','🐰','🦊',
        '🐻','🐼','🐨','🐯',
        '🦁','🐮','🐷','🐸',
        '🐵','🦄','🐧','🐥'
      ]
    },
    personajes: {
      label: 'Personajes',
      badgeIcon: '🦸‍♂️',
      type: 'emoji',
      items: [
        '🦸‍♂️','🦹‍♂️','🧙‍♂️','🥷',
        '🤖','👽','🧟','🧛',
        '🧝','🧚','🧜','🧞',
        '👑','👸','🐉','👻'
      ]
    },
    navidad: {
      label: 'Navidad',
      badgeIcon: '🎄',
      type: 'emoji',
      items: [
        '🎄','🎅','🤶','🦌',
        '⛄','❄️','🎁','🔔',
        '🕯️','⭐','🧦','🍪',
        '🥛','🍬','🎶','🌟'
      ]
    },
    halloween: {
      label: 'Halloween',
      badgeIcon: '🎃',
      type: 'emoji',
      items: [
        '🎃','👻','🦇','🕷️',
        '🕸️','🧙‍♀️','🧛‍♀️','🧟‍♀️',
        '🐈‍⬛','🕯️','💀','🦴',
        '🌕','🍬','🍭','🪄'
      ]
    },
    numeros: {
      label: 'Números (1 a 16)',
      badgeIcon: '🔢',
      type: 'number',
      items: [
        '1','2','3','4',
        '5','6','7','8',
        '9','10','11','12',
        '13','14','15','16'
      ]
    },
    romanos: {
      label: 'Romanos (I a XVI)',
      badgeIcon: '🏛️',
      type: 'roman',
      items: [
        'I','II','III','IV',
        'V','VI','VII','VIII',
        'IX','X','XI','XII',
        'XIII','XIV','XV','XVI'
      ]
    },
    matematicos: {
      label: 'Símbolos Matemáticos',
      badgeIcon: '∑',
      type: 'symbol',
      items: [
        '∑','π','∞','√',
        '∫','Δ','≈','≠',
        '≤','≥','∀','∃',
        '∈','∅','∂','∇'
      ]
    },
    griego: {
      label: 'Alfabeto Griego',
      badgeIcon: 'Ω',
      type: 'symbol',
      items: [
        'α','β','γ','δ',
        'ε','ζ','θ','λ',
        'μ','ξ','π','σ',
        'τ','φ','ψ','Ω'
      ]
    }
  };

  const THEME_KEYS = Object.keys(THEMES);
  let themeMode = 'random';
  let themeBag = [];

  const themeBagState = { bag: refillBag(THEME_KEYS.filter(k => k !== 'frutas'), 'frutas') };
  let currentTheme = 'frutas';

  function pickRandomTheme(avoidSame = true) {
    if (THEME_KEYS.length <= 1) return THEME_KEYS[0];
    currentTheme = nextFromBag(themeBagState, THEME_KEYS, avoidSame ? currentTheme : null);
    return currentTheme;
  }

  function restoreStandardThemeSelectOptions(targetSel, preferredValue = null) {
    if (!targetSel) return;
    const tr = t();
    const isEs = (App.core.i18n ? App.core.i18n.getLang() === 'es' : App.state.currentLang === 'es');
    const stdKeys = ['frutas', 'tecnologia', 'animales', 'personajes', 'navidad', 'halloween', 'numeros', 'romanos', 'matematicos', 'griego'];
    const opts = [
      `<option value="random">${tr.randomOption || (isEs ? '❓ Al azar' : '❓ Random')}</option>`,
      ...stdKeys.map(k => {
        const th = THEMES[k];
        if (!th) return '';
        const lbl = (tr.themes && tr.themes[k]) || th.label;
        return `<option value="${k}">${th.badgeIcon} ${lbl}</option>`;
      })
    ].join('');
    delete targetSel.dataset.isSlidingThemes;
    targetSel.innerHTML = opts;
    const candidate = preferredValue || themeMode || 'random';
    if (candidate === 'random' || THEMES[candidate]) {
      targetSel.value = candidate;
    } else {
      targetSel.value = 'random';
    }
  }

  function getActiveItems() {
    return THEMES[currentTheme].items;
  }

  // 6 COLORES PASTEL POR CARA PARA MATRIX 4x4 (0:U, 1:D, 2:L, 3:R, 4:F, 5:B)
  const MATRIX_FACE_INFO = [
    { id: 0, name: '1 · Superior',  bg: '#ffc2d4', border: '#db2777' }, // Rosa pastel suave
    { id: 1, name: '2 · Inferior',  bg: '#dcd0ff', border: '#7c3aed' }, // Lila lavanda pastel
    { id: 2, name: '3 · Izquierda', bg: '#bcefd0', border: '#059669' }, // Verde menta pastel
    { id: 3, name: '4 · Derecha',   bg: '#7cc4fa', border: '#0369a1' }, // Azul pastel
    { id: 4, name: '5 · Frontal',   bg: '#fff0a8', border: '#ca8a04' }, // Amarillo mantequilla pastel
    { id: 5, name: '6 · Trasera',   bg: '#ffc999', border: '#ea580c' }  // Naranja pastel
  ];

  // 6 COLORES SÓLIDOS CLÁSICOS DE RUBIK (Blanco, Amarillo, Naranja, Rojo, Verde, Azul)
  const CLASSIC_FACE_INFO = [
    { id: 0, name: '1 · Superior',  bg: '#ffffff', border: '#64748b' }, // Blanco
    { id: 1, name: '2 · Inferior',  bg: '#ffd500', border: '#b45309' }, // Amarillo
    { id: 2, name: '3 · Izquierda', bg: '#ff5800', border: '#9a3412' }, // Naranja
    { id: 3, name: '4 · Derecha',   bg: '#b71234', border: '#7f1d1d' }, // Rojo
    { id: 4, name: '5 · Frontal',   bg: '#009b48', border: '#065f46' }, // Verde
    { id: 5, name: '6 · Trasera',   bg: '#0046ad', border: '#1e3a8a' }  // Azul
  ];

  let FACE_INFO = MATRIX_FACE_INFO;


  // Sprites pre-renderizados: fondo pastel por cara (bgSprites) e iconos/símbolos derechos (iconSprites)
  const stickerSprites = {};
  const bgSprites = {};
  const iconSprites = {};

  function drawGrapeIcon(ctx, cx, cy) {
    // Racimo de uvas verdes limón-esmeralda bien diferenciado de arándanos morados/azules
    ctx.save();
    ctx.strokeStyle = '#65a30d';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 58);
    ctx.lineTo(cx, cy - 36);
    ctx.stroke();

    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy - 48, 16, 8, 0.35, 0, Math.PI * 2);
    ctx.fill();

    const cluster = [
      [-28, -22], [-9, -22], [9, -22], [28, -22],
      [-18, -3],  [0, -3],   [18, -3],
      [-9, 16],   [9, 16],
      [0, 35]
    ];
    for (const [dx, dy] of cluster) {
      const gx = cx + dx, gy = cy + dy;
      const grad = ctx.createRadialGradient(gx - 3.5, gy - 3.5, 1.5, gx, gy, 13);
      grad.addColorStop(0, '#ecfccb');
      grad.addColorStop(0.5, '#84cc16');
      grad.addColorStop(1, '#4d7c0f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, 12.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a2e05';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBananaIcon(ctx, cx, cy) {
    // Banano entero sin pelar, amarillo brillante y curvo
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);

    // Sombra suave
    ctx.beginPath();
    ctx.moveTo(-44, -22);
    ctx.quadraticCurveTo(-18, 46, 48, 22);
    ctx.quadraticCurveTo(14, 18, -32, -28);
    ctx.closePath();
    ctx.fillStyle = 'rgba(120, 53, 15, 0.16)';
    ctx.fill();

    // Cuerpo del banano entero
    const grad = ctx.createLinearGradient(-40, -30, 45, 30);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#facc15');
    grad.addColorStop(0.85, '#eab308');
    grad.addColorStop(1, '#ca8a04');

    ctx.beginPath();
    ctx.moveTo(-42, -26);
    ctx.bezierCurveTo(-30, 34, 14, 46, 50, 18);
    ctx.bezierCurveTo(22, 16, -12, -2, -32, -32);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Línea longitudinal sutil de la cáscara
    ctx.beginPath();
    ctx.bezierCurveTo(-34, -22, -16, 16, 42, 18);
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Tallo superior marrón-verdoso
    ctx.beginPath();
    ctx.moveTo(-42, -26);
    ctx.lineTo(-49, -37);
    ctx.lineTo(-39, -41);
    ctx.lineTo(-32, -32);
    ctx.closePath();
    ctx.fillStyle = '#65a30d';
    ctx.fill();
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Punta inferior oscura del banano
    ctx.beginPath();
    ctx.arc(50, 18, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#451a03';
    ctx.fill();

    ctx.restore();
  }

  function drawBlueberryClusterIcon(ctx, cx, cy) {
    // Arándanos azules profundos con corona estrellada azul-claro (muy distintos a uvas verdes)
    ctx.save();
    const drawBerry = (bx, by, r, withCrown) => {
      const grad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.12, bx, by, r);
      grad.addColorStop(0, '#93c5fd');
      grad.addColorStop(0.55, '#2563eb');
      grad.addColorStop(1, '#1e3a8a');
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#172554';
      ctx.stroke();

      if (withCrown) {
        ctx.beginPath();
        const spikes = 5;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (i * Math.PI) / spikes - Math.PI / 2;
          const rad = (i % 2 === 0) ? r * 0.46 : r * 0.24;
          const px = bx + Math.cos(ang) * rad;
          const py = by + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = '#dbeafe';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx, by, r * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = '#1e3a8a';
        ctx.fill();
      }
    };

    drawBerry(cx + 20, cy - 16, 23, false);
    drawBerry(cx - 20, cy - 4, 25, true);
    drawBerry(cx + 6, cy + 20, 28, true);
    ctx.restore();
  }

  function drawBrightYellowOrangeIcon(ctx, cx, cy) {
    // Naranja/cítrico amarillo brillante (bien diferenciado del mango con rojo y verde)
    ctx.save();
    const r = 42;
    const grad = ctx.createRadialGradient(cx - 12, cy - 14, 6, cx, cy, r);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.45, '#fde047');
    grad.addColorStop(0.88, '#facc15');
    grad.addColorStop(1, '#eab308');
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#a16207';
    ctx.stroke();

    // Pequeño tallo y hoja
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 4);
    ctx.lineTo(cx + 2, cy - r - 8);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#713f12';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx + 15, cy - r - 2, 13, 6.5, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#14532d';
    ctx.stroke();
    ctx.restore();
  }

  function drawBlushedGreenMangoIcon(ctx, cx, cy) {
    // Mango con rubor rojizo-coral, amarillo dorado y base verde (basado en la segunda foto)
    ctx.save();
    ctx.translate(cx, cy + 3);
    ctx.rotate(-0.14);

    // Tallo superior
    ctx.beginPath();
    ctx.moveTo(-2, -44);
    ctx.quadraticCurveTo(4, -56, 11, -54);
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#78350f';
    ctx.stroke();

    // Silueta ovalada de mango
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.bezierCurveTo(36, -42, 46, -4, 34, 28);
    ctx.bezierCurveTo(22, 48, -22, 48, -34, 28);
    ctx.bezierCurveTo(-46, -4, -36, -42, 0, -44);
    ctx.closePath();

    // Base amarilla/dorada
    const baseGrad = ctx.createLinearGradient(-35, -40, 35, 42);
    baseGrad.addColorStop(0, '#f43f5e');
    baseGrad.addColorStop(0.45, '#fb923c');
    baseGrad.addColorStop(0.82, '#facc15');
    baseGrad.addColorStop(1, '#4ade80');
    ctx.fillStyle = baseGrad;
    ctx.fill();

    // Manchas de color rojizo y verde características del mango de la foto
    ctx.save();
    ctx.clip();

    const redBlush = ctx.createRadialGradient(-14, -14, 4, -14, -10, 44);
    redBlush.addColorStop(0, 'rgba(225, 29, 72, 0.78)');
    redBlush.addColorStop(0.65, 'rgba(244, 63, 94, 0.35)');
    redBlush.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = redBlush;
    ctx.fillRect(-50, -50, 100, 100);

    const greenPatch = ctx.createRadialGradient(-6, 34, 3, -4, 34, 34);
    greenPatch.addColorStop(0, 'rgba(34, 197, 94, 0.85)');
    greenPatch.addColorStop(0.7, 'rgba(74, 222, 128, 0.35)');
    greenPatch.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = greenPatch;
    ctx.fillRect(-50, -50, 100, 100);

    ctx.restore();

    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#9f1239';
    ctx.stroke();
    ctx.restore();
  }

  function renderIconOnly(ctx, size, idx, theme, items) {
    if (currentTheme === 'frutas' && idx === 1) {
      drawBananaIcon(ctx, size / 2, size / 2 + 4);
    } else if (currentTheme === 'frutas' && idx === 4) {
      drawBrightYellowOrangeIcon(ctx, size / 2, size / 2);
    } else if (currentTheme === 'frutas' && idx === 10) {
      drawBlushedGreenMangoIcon(ctx, size / 2, size / 2);
    } else if (currentTheme === 'frutas' && idx === 12) {
      drawBlueberryClusterIcon(ctx, size / 2, size / 2);
    } else if (currentTheme === 'frutas' && idx === 13) {
      drawGrapeIcon(ctx, size / 2, size / 2 + 4);
    } else if (theme.type === 'emoji') {
      ctx.font = '106px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(items[idx], size / 2, size / 2 + 6);
    } else {
      const text = items[idx];
      let fontSize = 94;
      if (theme.type === 'roman') {
        fontSize = text.length >= 4 ? 54 : (text.length === 3 ? 64 : (text.length === 2 ? 78 : 88));
      } else if (theme.type === 'number') {
        fontSize = text.length >= 2 ? 82 : 94;
      } else {
        fontSize = 96;
      }
      const fontFamily = (theme.type === 'roman' || theme.type === 'symbol')
        ? 'Georgia, "Times New Roman", "Cambria Math", serif'
        : 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

      ctx.save();
      ctx.font = `800 ${fontSize}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(text, size / 2, size / 2 + 3);
      ctx.restore();
    }
  }

  
  const FRUIT_ITEM_NAMES = {
    0:  { es: 'manzana roja', en: 'red apple' },
    1:  { es: 'banano', en: 'banana' },
    2:  { es: 'uvas moradas', en: 'purple grapes' },
    3:  { es: 'fresa', en: 'strawberry' },
    4:  { es: 'naranja amarilla', en: 'yellow orange' },
    5:  { es: 'sandía', en: 'watermelon' },
    6:  { es: 'piña', en: 'pineapple' },
    7:  { es: 'kiwi', en: 'kiwi' },
    8:  { es: 'cereza', en: 'cherry' },
    9:  { es: 'pera', en: 'pear' },
    10: { es: 'mango', en: 'mango' },
    11: { es: 'coco', en: 'coconut' },
    12: { es: 'arándanos', en: 'blueberries' },
    13: { es: 'uvas verdes', en: 'green grapes' },
    14: { es: 'durazno', en: 'peach' },
    15: { es: 'melón', en: 'melon' }
  };

  function getItemDisplayName(themeKey, idx, isEs = true) {
    const items = (THEMES[themeKey] && THEMES[themeKey].items) || THEMES.frutas.items;
    const sym = items[idx] || '';
    if (themeKey === 'frutas' && FRUIT_ITEM_NAMES[idx]) {
      return isEs ? FRUIT_ITEM_NAMES[idx].es : FRUIT_ITEM_NAMES[idx].en;
    }
    return sym;
  }

  function getCroppedSpriteDataUrl(sp) {
    if (!sp || typeof sp.getContext !== 'function') return null;
    if (sp.__croppedDataUrl) return sp.__croppedDataUrl;
    const w = sp.width || 160;
    const h = sp.height || 160;
    const ctx = sp.getContext('2d');
    if (!ctx) return sp.toDataURL();
    const imgData = ctx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x++) {
        const a = imgData[rowOff + x * 4 + 3];
        if (a > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      sp.__croppedDataUrl = sp.toDataURL();
      return sp.__croppedDataUrl;
    }
    const pad = 2;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);
    const cw = Math.max(1, maxX - minX + 1);
    const ch = Math.max(1, maxY - minY + 1);
    const cropC = document.createElement('canvas');
    cropC.width = cw;
    cropC.height = ch;
    const cropCtx = cropC.getContext('2d');
    cropCtx.drawImage(sp, minX, minY, cw, ch, 0, 0, cw, ch);
    sp.__croppedDataUrl = cropC.toDataURL();
    return sp.__croppedDataUrl;
  }

  function getSpriteImgHtml(idx, pxSize = 20) {
    const sp = iconSprites && iconSprites[idx];
    if (sp && typeof sp.toDataURL === 'function') {
      const url = getCroppedSpriteDataUrl(sp);
      return `<img src="${url}" alt="" style="width:auto;height:${pxSize}px;max-width:${Math.round(pxSize * 1.25)}px;object-fit:contain;vertical-align:middle;display:inline-block;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));">`;
    }
    const items = getActiveItems();
    const sym = items[idx] || '';
    return `<span style="font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;font-size:${Math.round(pxSize * 0.9)}px;line-height:1;">${sym}</span>`;
  }

  function buildSprites() {
    const size = 160;
    const theme = THEMES[currentTheme];
    const items = theme.items;

    // 1. Fondos pastel limpios por cara (giran en 3D con el cubo/capa)
    for (let f = 0; f < 6; f++) {
      const bgC = document.createElement('canvas');
      bgC.width = size;
      bgC.height = size;
      const bgCtx = bgC.getContext('2d');
      bgCtx.fillStyle = FACE_INFO[f].bg;
      bgCtx.fillRect(0, 0, size, size);
      bgCtx.strokeStyle = 'rgba(20, 22, 30, 0.45)';
      bgCtx.lineWidth = 6;
      bgCtx.strokeRect(3, 3, size - 6, size - 6);
      bgSprites[f] = bgC;
    }

    // 2. Iconos/símbolos sin rotación para mantenerlos siempre derechos en pantalla
    for (let idx = 0; idx < 16; idx++) {
      const icC = document.createElement('canvas');
      icC.width = size;
      icC.height = size;
      const icCtx = icC.getContext('2d');
      renderIconOnly(icCtx, size, idx, theme, items);
      iconSprites[idx] = icC;
    }

    // 3. Sprites combinados bajo demanda (evita crear 96 canvases pesados al inicio)
  }

  // Helper de traducción seguro (core/js/i18n.js cargado previamente)
  function t() {
    return App.core.i18n ? App.core.i18n.t() : {};
  }

  function getCurrentTheme() {
    return currentTheme;
  }

  function setCurrentTheme(next) {
    currentTheme = next;
    App.state.currentTheme = next;
    return currentTheme;
  }

  function getThemeMode() {
    return themeMode;
  }

  function setThemeMode(mode) {
    themeMode = mode;
    App.state.themeMode = mode;
    return themeMode;
  }

  function getFaceInfo() {
    return FACE_INFO;
  }

  function setFaceInfo(next) {
    FACE_INFO = next;
    return FACE_INFO;
  }

  // Nota: currentLang se lee desde App.core.i18n al llamar restoreStandardThemeSelectOptions
  Object.defineProperty(App.state, '_themesRef', {
    configurable: true,
    enumerable: false,
    value: THEMES
  });

  App.core.themes = {
    THEMES,
    THEME_KEYS,
    MATRIX_FACE_INFO,
    CLASSIC_FACE_INFO,
    FRUIT_ITEM_NAMES,
    stickerSprites,
    bgSprites,
    iconSprites,
    pickRandomTheme,
    restoreStandardThemeSelectOptions,
    getActiveItems,
    getItemDisplayName,
    getCroppedSpriteDataUrl,
    getSpriteImgHtml,
    renderIconOnly,
    buildSprites,
    getCurrentTheme,
    setCurrentTheme,
    getThemeMode,
    setThemeMode,
    getFaceInfo,
    setFaceInfo
  };
})(window.GamesApp);
