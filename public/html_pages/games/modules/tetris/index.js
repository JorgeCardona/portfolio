/* ============================================================================
   GamesApp — Tetris Module (Verbatim engine + unified left panel + 6 themes)
   Modes: supertetris (7 classic + 24 crazy pieces) | tetris (7 classic pieces)
   Board sizes: 50x40..15x10 (default 30x20) · Difficulties: 1..7
   ============================================================================ */
((App) => {
  'use strict';

  const ttNS = App.games.tetris = App.games.tetris || {};
  const qs = (id) => document.getElementById(id);

  const MAX_LEVEL = 731;
  const RAYAS_OR_TETRIS_LABELS = { tetris: 'Tetris Clásico', supertetris: 'Ultra Tetris' };

  // 6 visual themes with board/piece palettes
  const TETRIS_THEMES = {
    neon: {
      label: '🌌 Cyber Neon',
      canvasBg: '#080c16',
      gridLine: 'rgba(255,255,255,0.055)',
      ghost: 'rgba(255,255,255,0.12)',
      hintStroke: '#22c55e',
      hintFill: 'rgba(34, 197, 94, 0.24)',
      classicColors: ['#38bdf8','#facc15','#a855f7','#f97316','#3b82f6','#22c55e','#ef4444'],
      prefillPalette: ['#475569', '#64748b', '#334155', '#3b82f6', '#a855f7', '#0ea5e9', '#f59e0b']
    },
    emerald: {
      label: '🌲 Emerald Forest',
      canvasBg: '#041712',
      gridLine: 'rgba(52,211,153,0.08)',
      ghost: 'rgba(110,231,183,0.14)',
      hintStroke: '#bef264',
      hintFill: 'rgba(190, 242, 100, 0.22)',
      classicColors: ['#34d399','#a3e635','#2dd4bf','#facc15','#10b981','#84cc16','#fbbf24'],
      prefillPalette: ['#065f46', '#047857', '#115e59', '#15803d', '#0f766e', '#166534', '#3f6212']
    },
    sunset: {
      label: '🌅 Retro Sunset',
      canvasBg: '#17081a',
      gridLine: 'rgba(251,146,60,0.08)',
      ghost: 'rgba(253,186,116,0.14)',
      hintStroke: '#fde047',
      hintFill: 'rgba(253, 224, 71, 0.22)',
      classicColors: ['#fb923c','#facc15','#f43f5e','#e879f9','#f97316','#ec4899','#fbbf24'],
      prefillPalette: ['#7c2d12', '#9a3412', '#831843', '#701a75', '#881337', '#581c87', '#9f1239']
    },
    ocean: {
      label: '🌊 Abyss Ocean',
      canvasBg: '#041522',
      gridLine: 'rgba(34,211,238,0.08)',
      ghost: 'rgba(103,232,249,0.14)',
      hintStroke: '#4ade80',
      hintFill: 'rgba(74, 222, 128, 0.22)',
      classicColors: ['#22d3ee','#38bdf8','#60a5fa','#2dd4bf','#0ea5e9','#818cf8','#67e8f9'],
      prefillPalette: ['#0c4a6e', '#155e75', '#1e3a8a', '#0f766e', '#1d4ed8', '#0369a1', '#164e63']
    },
    sakura: {
      label: '🌸 Sakura Night',
      canvasBg: '#1c0b1c',
      gridLine: 'rgba(244,114,182,0.085)',
      ghost: 'rgba(249,168,212,0.14)',
      hintStroke: '#fde68a',
      hintFill: 'rgba(253, 230, 138, 0.22)',
      classicColors: ['#f472b6','#f9a8d4','#c084fc','#fb7185','#e879f9','#fda4af','#a78bfa'],
      prefillPalette: ['#831843', '#9d174d', '#6b21a8', '#86198f', '#701a75', '#581c87', '#9f1239']
    },
    arctic: {
      label: '❄️ Arctic Ice',
      canvasBg: '#0b1626',
      gridLine: 'rgba(186,230,253,0.09)',
      ghost: 'rgba(224,242,254,0.15)',
      hintStroke: '#6ee7b7',
      hintFill: 'rgba(110, 231, 183, 0.22)',
      classicColors: ['#7dd3fc','#bae6fd','#e2e8f0','#38bdf8','#93c5fd','#67e8f9','#a5b4fc'],
      prefillPalette: ['#1e3a5f', '#2c4c75', '#334155', '#475569', '#0c4a6e', '#374151', '#1e40af']
    }
  };

  // 7 fichas originales del Tetris Clásico
  const CLASSIC_SHAPES = [
    [[1,1,1,1]],
    [[1,1],[1,1]],
    [[0,1,0],[1,1,1]],
    [[1,0,0],[1,1,1]],
    [[0,0,1],[1,1,1]],
    [[0,1,1],[1,1,0]],
    [[1,1,0],[0,1,1]]
  ];
  const CLASSIC_COLORS = ['#38bdf8','#facc15','#a855f7','#f97316','#3b82f6','#22c55e','#ef4444'];

  // Las 24 Piezas Locas del HTML original
  const CRAZY_PIECES = [
    { name: 'El Anillo', color: '#22d3ee', shape: [[1,1,1],[1,0,1],[1,1,1]] },
    { name: 'Escalera de 3 Puntos', color: '#e879f9', shape: [[0,0,1],[0,1,0],[1,0,0]] },
    { name: 'Escalera Normal', color: '#d946ef', shape: [[0,0,1],[0,1,1],[1,1,0]] },
    { name: 'Escalera Anterior', color: '#c026d3', shape: [[0,0,1,1],[0,1,1,0],[1,1,0,0]] },
    { name: 'La Cruz', color: '#facc15', shape: [[0,1,0],[1,1,1],[0,1,0]] },
    { name: 'Fantasma Pequeño', color: '#c084fc', shape: [[1,0,1]] },
    { name: 'Fantasma Mediano', color: '#a855f7', shape: [[1,0,1,0,1]] },
    { name: 'Fantasma Grande', color: '#9333ea', shape: [[1,0,1,0,1,0,1]] },
    { name: 'La U Completa', color: '#fb923c', shape: [[1,0,1],[1,0,1],[1,1,1]] },
    { name: 'La U Gigante', color: '#f97316', shape: [[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,1,1,1,1]] },
    { name: 'La U Pequeña', color: '#e2e8f0', shape: [[1,0,1],[1,1,1]] },
    { name: 'La Cruz Hueca', color: '#2dd4bf', shape: [[0,1,0],[1,0,1],[0,1,0]] },
    { name: 'El Punto', color: '#22c55e', shape: [[1]] },
    { name: 'El Tridente', color: '#a3e635', shape: [[1,0,1,0,1],[1,1,1,1,1],[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0]] },
    { name: 'La Vara Suprema', color: '#f43f5e', shape: [[1,1,1,1,1,1,1]] },
    { name: 'La Vara Ultra', color: '#fde047', shape: [[1,1,1,1,1,1,1,1,1]] },
    { name: 'Fantasma Supremo', color: '#8b5cf6', shape: [[1,0,1,0,1,0,1,0,1]] },
    { name: 'Los Lados', color: '#60a5fa', shape: [[1,0,1],[1,0,1],[1,0,1]] },
    { name: 'Las 4 Esquinas', color: '#fb7185', shape: [[1,0,1],[0,0,0],[1,0,1]] },
    { name: 'La Cruz Grande', color: '#eab308', shape: [[0,0,1,0,0],[0,0,1,0,0],[1,1,1,1,1],[0,0,1,0,0],[0,0,1,0,0]] },
    { name: 'La X de 5 Puntos', color: '#fb7185', shape: [[1,0,1],[0,1,0],[1,0,1]] },
    { name: 'La X de 9 Puntos', color: '#06b6d4', shape: [[1,0,0,0,1],[0,1,0,1,0],[0,0,1,0,0],[0,1,0,1,0],[1,0,0,0,1]] },
    { name: 'Escalera de 5 Puntos', color: '#d946ef', shape: [[0,0,0,0,1],[0,0,0,1,0],[0,0,1,0,0],[0,1,0,0,0],[1,0,0,0,0]] },
    { name: 'Escalera Completa', color: '#f43f5e', shape: [[0,0,0,1],[0,0,1,1],[0,1,1,1],[1,1,1,1]] },
    { name: 'Escalera Corta', color: '#fb7185', shape: [[0,0,1],[0,1,1],[1,1,1]] },
    { name: 'Diamante Sólido', color: '#a855f7', shape: [[0,0,1,0,0],[0,1,1,1,0],[1,1,1,1,1],[0,1,1,1,0],[0,0,1,0,0]] },
    { name: 'Diamante con Núcleo', color: '#c084fc', shape: [[0,0,1,0,0],[0,1,1,1,0],[1,1,0,1,1],[0,1,1,1,0],[0,0,1,0,0]] },
    { name: 'Diamante Perforado / Cruz', color: '#e879f9', shape: [[0,0,1,0,0],[0,1,0,1,0],[1,0,1,0,1],[0,1,0,1,0],[0,0,1,0,0]] },
    { name: 'El Anillo con Rombo', color: '#2dd4bf', shape: [[1,1,1,1,1],[1,0,1,0,1],[1,1,0,1,1],[1,0,1,0,1],[1,1,1,1,1]] },
    { name: 'El Tridente Doble', color: '#84cc16', shape: [[1,0,1,0,1],[1,1,1,1,1],[0,0,1,0,0],[1,1,1,1,1],[1,0,1,0,1]] },
    { name: 'La Esquina', color: '#fb923c', shape: [[1,1],[1,0]] }
  ];

  const SUPER_SHAPES = [...CLASSIC_SHAPES, ...CRAZY_PIECES.map(p => p.shape)];

  const RARE_INTERVAL_BY_DIFF = { 1: 120, 2: 100, 3: 80, 4: 60, 5: 45, 6: 35, 7: 25 };
  const BASIC_CRAZY_INTERVAL_BY_DIFF = { 1: 60, 2: 50, 3: 40, 4: 30, 5: 20, 6: 15, 7: 10 };
  const VARA_INTERVAL_BY_DIFF = { 1: 24, 2: 30, 3: 36, 4: 42, 5: 48, 6: 54, 7: 60 };
  const VARA_ULTRA_INTERVAL_BY_DIFF = { 1: 38, 2: 46, 3: 54, 4: 62, 5: 70, 6: 78, 7: 88 };
  const GHOST_BAR_INTERVAL_BY_DIFF = { 1: 110, 2: 95, 3: 80, 4: 68, 5: 56, 6: 46, 7: 38 };
  const PUNTO_INTERVAL_BY_DIFF = { 1: 48, 2: 54, 3: 60, 4: 66, 5: 72, 6: 78, 7: 84 };
  const SPECIAL_BAR_MIN_GAP = 5;
  const NEXT_COUNT_BY_DIFF = { 1: 5, 2: 4, 3: 3, 4: 0, 5: 0, 6: 0, 7: 0 };
  const NEXT_HINT_COUNT_BY_DIFF = { 4: 4, 5: 3, 6: 2, 7: 1 };
  const PREFILL_RATIO_BY_DIFF = { 1: 0, 2: 0.05, 3: 0.10, 4: 0.20, 5: 0.30, 6: 0.37, 7: 0.45 };
  const BASE_SPEED_BY_DIFF = { 1: 1400, 2: 1200, 3: 1050, 4: 900, 5: 780, 6: 660, 7: 560 };
  const SPEED_STEP_PER_TIER = { 1: 45, 2: 38, 3: 33, 4: 28, 5: 24, 6: 20, 7: 17 };
  const BOARD_SIZE_MULT = {
    '50x40': 1, '45x35': 2, '40x30': 3, '35x25': 4,
    '30x20': 5, '25x15': 6, '20x10': 7, '15x10': 8
  };
  const TETRIS_SIZES = Object.keys(BOARD_SIZE_MULT);
  ttNS.TETRIS_THEMES = TETRIS_THEMES;
  ttNS.TETRIS_SIZES = TETRIS_SIZES;

  const RARE_PIECE_ORDER = [
    'Diamante Sólido',           // 1º
    'La Cruz Grande',            // 2º
    'La X de 9 Puntos',          // 3º
    'El Tridente',               // 4º
    'Diamante con Núcleo',       // 5º
    'Escalera de 5 Puntos',      // 6º
    'El Anillo',                 // 7º
    'La U Gigante',              // 8º
    'Diamante Perforado / Cruz', // 9º
    'Escalera Completa',         // 10º
    'El Anillo con Rombo',       // 11º
    'El Tridente Doble'          // 12º
  ];
  const BASIC_CRAZY_ORDER = [
    'Escalera de 3 Puntos',      // 1º
    'Escalera Normal',           // 2º
    'La Cruz',                   // 3º
    'La U Pequeña',              // 4º
    'La Cruz Hueca',             // 5º
    'La U Completa',             // 6º
    'Los Lados',                 // 7º
    'Las 4 Esquinas',            // 8º
    'Escalera Anterior',         // 9º
    'La X de 5 Puntos',          // 10º
    'Escalera Corta',            // 11º
    'La Esquina'                 // 12º
  ];
  const GHOST_BAR_ORDER = ['Fantasma Pequeño', 'Fantasma Mediano', 'Fantasma Grande', 'Fantasma Supremo'];
  const RARE_PIECE_NAMES = new Set(RARE_PIECE_ORDER);
  const SPECIAL_BAR_NAMES = new Set(['La Vara Suprema', 'La Vara Ultra', 'El Punto', ...GHOST_BAR_ORDER]);
  const COMPLEX_PIECE_NAMES = new Set([]);
  const CLASSIC_INDICES = CLASSIC_SHAPES.map((_, idx) => idx);
  const VARA_SUPREMA_INDEX = CLASSIC_SHAPES.length + CRAZY_PIECES.findIndex(p => p.name === 'La Vara Suprema');
  const VARA_ULTRA_INDEX = CLASSIC_SHAPES.length + CRAZY_PIECES.findIndex(p => p.name === 'La Vara Ultra');
  const PUNTO_INDEX = CLASSIC_SHAPES.length + CRAZY_PIECES.findIndex(p => p.name === 'El Punto');
  const GHOST_BAR_INDICES = GHOST_BAR_ORDER
    .map((name) => {
      const idx = CRAZY_PIECES.findIndex(p => p.name === name);
      return idx >= 0 ? CLASSIC_SHAPES.length + idx : -1;
    })
    .filter(i => i >= 0);
  const COMPLEX_INDICES = [];
  const BASIC_CRAZY_INDICES = BASIC_CRAZY_ORDER
    .map((name) => {
      const idx = CRAZY_PIECES.findIndex(p => p.name === name);
      return idx >= 0 ? CLASSIC_SHAPES.length + idx : -1;
    })
    .filter(i => i >= 0);
  const RARE_INDICES = RARE_PIECE_ORDER
    .map((name) => {
      const idx = CRAZY_PIECES.findIndex(p => p.name === name);
      return idx >= 0 ? CLASSIC_SHAPES.length + idx : -1;
    })
    .filter(i => i >= 0);

  function shuffleBag(n) {
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function rotateMatrix(mat) {
    return mat[0].map((_, i) => mat.map(row => row[i]).reverse());
  }

  const ICONS = {
    rot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    fastLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/></svg>',
    fastRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 17 11 12 6 7"/><polyline points="13 17 18 12 13 7"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><line x1="5" y1="20" x2="19" y2="20"/></svg>'
  };

  function create() {
    let stageEl = null;
    let abortCtrl = null;
    let tCanvas = null;
    let tCtx = null;
    let comboOverlay = null;
    let tetrisNextTitle = null;
    let tetrisNextList = null;
    let pauseOverlay = null;
    let autoSuperBtn = null;
    let extraCtrlToggleBtn = null;
    let summaryToggleBtn = null;
    let ghostToggleBtn = null;
    let nextHintToggleBtn = null;
    let codesHintToggleBtn = null;
    let showNextHint = false;
    let showCodesHint = false;
    let aidCreditsToggleBtn = null;
    let tetrisDiffSelect = null;
    let tetrisThemeSelect = null;
    let pauseBadgeEl = null;
    let showExtraControls = false;
    let showGameSummary = true;
    let showGhostPiece = false;
    let allowAidCredits = false;
    let tClearFromAid = false;

    let currentGameMode = 'supertetris';
    let currentThemeKey = 'emerald';
    let tRows = 50, tCols = 40, tBlock = 9;
    let tActiveShapes = SUPER_SHAPES;
    let tActiveColors = [...CLASSIC_COLORS, ...CRAZY_PIECES.map(p => p.color)];
    let tDifficulty = 3;
    let tPiecesSinceRare = 0;
    let tPiecesSinceBasicCrazy = 0;
    let tPiecesSinceVara = 0;
    let tPiecesSinceVaraUltra = 0;
    let tPiecesSinceGhostBar = 0;
    let tPiecesSincePunto = 0;
    let tSpecialBarCooldown = 0;
    let tGhostBarBag = [];
    let tForceClassicAfterRare = false;
    let tClassicBag = [], tBasicCrazyBag = [], tRareBag = [];
    let tLastWasComplex = false;

    let tBoard = [], tPiece = null, tTimer = null, tFlashTimer = null;
    let tScore = 0, tLines = 0, tLevel = 0, tOver = false;
    let tPiecesPlayed = 0, tMovesMade = 0;
    let tLineStats = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0, s8: 0, s9: 0 };
    let tLineStatsAssisted = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0, s8: 0, s9: 0 };
    let tPaused = false;
    let tClearing = false, tClearingRows = [], tClearFlash = 0;
    let tHint = null;
    let tAutoSuper = false;
    let tAutoTimer = null;
    let tAutoTargetLevel = null;
    let tNextQueue = [];

    // ---- Grouped Skills Shop & Combo Credits Economy (Super Tetris) ----
    const COIN_TABLE = { 1: 0, 2: 0.5, 3: 2, 4: 10, 5: 25, 6: 100 };
    const SHOP_GROUPS = [
      {
        ico: '➡️', en: 'Drop Rows', es: 'Drop Filas',
        items: [
          { id: 'drow1',  ico: '➡️', label: '1',  cost: 60,   kind: 'pickRows', count: 1,  en: 'Drop 1 Row',   es: 'Borrar 1 Fila' },
          { id: 'drow2',  ico: '➡️', label: '2',  cost: 130,  kind: 'pickRows', count: 2,  en: 'Drop 2 Rows',  es: 'Borrar 2 Filas' },
          { id: 'drow5',  ico: '➡️', label: '5',  cost: 350,  kind: 'pickRows', count: 5,  en: 'Drop 5 Rows',  es: 'Borrar 5 Filas' },
          { id: 'drow10', ico: '➡️', label: '10', cost: 750,  kind: 'pickRows', count: 10, en: 'Drop 10 Rows', es: 'Borrar 10 Filas' }
        ]
      },
      {
        ico: '⬇️', en: 'Drop Cols', es: 'Drop Columnas',
        items: [
          { id: 'dcol1',  ico: '⬇️', label: '1',  cost: 75,   kind: 'pickCols', count: 1,  en: 'Drop 1 Col',   es: 'Borrar 1 Col' },
          { id: 'dcol2',  ico: '⬇️', label: '2',  cost: 160,  kind: 'pickCols', count: 2,  en: 'Drop 2 Cols',  es: 'Borrar 2 Cols' },
          { id: 'dcol5',  ico: '⬇️', label: '5',  cost: 420,  kind: 'pickCols', count: 5,  en: 'Drop 5 Cols',  es: 'Borrar 5 Cols' },
          { id: 'dcol10', ico: '⬇️', label: '10', cost: 900,  kind: 'pickCols', count: 10, en: 'Drop 10 Cols', es: 'Borrar 10 Cols' }
        ]
      },
      {
        ico: '💣', en: 'Bomb', es: 'Bomba',
        items: [
          { id: 'bomb3', ico: '💣', label: '3×3', cost: 80,   kind: 'aim', en: 'Bomb 3×3', es: 'Bomba 3×3' },
          { id: 'bomb5', ico: '💣', label: '5×5', cost: 220,  kind: 'aim', en: 'Bomb 5×5', es: 'Bomba 5×5' },
          { id: 'bomb7', ico: '💣', label: '7×7', cost: 480,  kind: 'aim', en: 'Bomb 7×7', es: 'Bomba 7×7' }
        ]
      },
      {
        ico: '➕', en: 'Cross (R+C)', es: 'Cruz (F+C)',
        items: [
          { id: 'cross1', ico: '➕', label: '1', cost: 120,  kind: 'aim', en: 'Cross 1', es: 'Cruz 1' },
          { id: 'cross3', ico: '➕', label: '3', cost: 380,  kind: 'aim', en: 'Cross 3', es: 'Cruz 3' },
          { id: 'cross5', ico: '➕', label: '5', cost: 780,  kind: 'aim', en: 'Cross 5', es: 'Cruz 5' }
        ]
      },
      {
        ico: '🧱', en: 'Fill Cells', es: 'Llenar Cuadros',
        items: [
          { id: 'fill5',  ico: '🧱', label: '5',  cost: 200,  kind: 'paint', count: 5,  en: 'Fill 5',  es: 'Llenar 5' },
          { id: 'fill10', ico: '🧱', label: '10', cost: 420,  kind: 'paint', count: 10, en: 'Fill 10', es: 'Llenar 10' },
          { id: 'fill15', ico: '🧱', label: '15', cost: 650,  kind: 'paint', count: 15, en: 'Fill 15', es: 'Llenar 15' },
          { id: 'fill20', ico: '🧱', label: '20', cost: 880,  kind: 'paint', count: 20, en: 'Fill 20', es: 'Llenar 20' },
          { id: 'fill30', ico: '🧱', label: '30', cost: 1300, kind: 'paint', count: 30, en: 'Fill 30', es: 'Llenar 30' },
          { id: 'fill40', ico: '🧱', label: '40', cost: 1700, kind: 'paint', count: 40, en: 'Fill 40', es: 'Llenar 40' },
          { id: 'fill50', ico: '🧱', label: '50', cost: 2100, kind: 'paint', count: 50, en: 'Fill 50', es: 'Llenar 50' }
        ]
      },
      {
        ico: '🧽', en: 'Erase Cells', es: 'Eliminar Cuadros',
        items: [
          { id: 'erase5',  ico: '🧽', label: '5',  cost: 200,  kind: 'erase', count: 5,  en: 'Erase 5',  es: 'Eliminar 5' },
          { id: 'erase10', ico: '🧽', label: '10', cost: 420,  kind: 'erase', count: 10, en: 'Erase 10', es: 'Eliminar 10' },
          { id: 'erase15', ico: '🧽', label: '15', cost: 650,  kind: 'erase', count: 15, en: 'Erase 15', es: 'Eliminar 15' },
          { id: 'erase20', ico: '🧽', label: '20', cost: 880,  kind: 'erase', count: 20, en: 'Erase 20', es: 'Eliminar 20' },
          { id: 'erase30', ico: '🧽', label: '30', cost: 1300, kind: 'erase', count: 30, en: 'Erase 30', es: 'Eliminar 30' },
          { id: 'erase40', ico: '🧽', label: '40', cost: 1700, kind: 'erase', count: 40, en: 'Erase 40', es: 'Eliminar 40' },
          { id: 'erase50', ico: '🧽', label: '50', cost: 2100, kind: 'erase', count: 50, en: 'Erase 50', es: 'Eliminar 50' }
        ]
      },
      {
        ico: '📏', en: 'Fill Rows', es: 'Llenar Filas',
        items: [
          { id: 'fillRow1', ico: '📏', label: '1', cost: 180,  kind: 'pickFillRows', count: 1, en: 'Fill 1 Row',  es: 'Llenar 1 Fila' },
          { id: 'fillRow2', ico: '📏', label: '2', cost: 390,  kind: 'pickFillRows', count: 2, en: 'Fill 2 Rows', es: 'Llenar 2 Filas' },
          { id: 'fillRow3', ico: '📏', label: '3', cost: 630,  kind: 'pickFillRows', count: 3, en: 'Fill 3 Rows', es: 'Llenar 3 Filas' },
          { id: 'fillRow5', ico: '📏', label: '5', cost: 1200, kind: 'pickFillRows', count: 5, en: 'Fill 5 Rows', es: 'Llenar 5 Filas' }
        ]
      },
      {
        ico: '📐', en: 'Fill Cols', es: 'Llenar Columnas',
        items: [
          { id: 'fillCol1', ico: '📐', label: '1', cost: 310,  kind: 'pickFillCols', count: 1, en: 'Fill 1 Col',  es: 'Llenar 1 Col' },
          { id: 'fillCol2', ico: '📐', label: '2', cost: 650,  kind: 'pickFillCols', count: 2, en: 'Fill 2 Cols', es: 'Llenar 2 Cols' },
          { id: 'fillCol3', ico: '📐', label: '3', cost: 1020, kind: 'pickFillCols', count: 3, en: 'Fill 3 Cols', es: 'Llenar 3 Cols' },
          { id: 'fillCol5', ico: '📐', label: '5', cost: 1790, kind: 'pickFillCols', count: 5, en: 'Fill 5 Cols', es: 'Llenar 5 Cols' }
        ]
      },
      {
        ico: '🎯', en: 'Same Piece (×N)', es: 'Misma Ficha (×N)',
        items: [
          { id: 'piece5',  ico: '🎯', label: '5×',  cost: 240,  kind: 'picker', count: 5,  en: '5× Same Piece',  es: '5× Misma Ficha' },
          { id: 'piece10', ico: '🎯', label: '10×', cost: 450,  kind: 'picker', count: 10, en: '10× Same Piece', es: '10× Misma Ficha' },
          { id: 'piece15', ico: '🎯', label: '15×', cost: 700,  kind: 'picker', count: 15, en: '15× Same Piece', es: '15× Misma Ficha' },
          { id: 'piece20', ico: '🎯', label: '20×', cost: 950,  kind: 'picker', count: 20, en: '20× Same Piece', es: '20× Misma Ficha' },
          { id: 'piece30', ico: '🎯', label: '30×', cost: 1400, kind: 'picker', count: 30, en: '30× Same Piece', es: '30× Misma Ficha' }
        ]
      },
      {
        ico: '💰', en: 'Credits Boost', es: 'Multiplicar Créditos',
        items: [
          { id: 'cboost2',  ico: '💰', label: '×2',  cost: 240,  kind: 'creditBoost', mult: 2,  en: 'Credits ×2',  es: 'Créditos ×2' },
          { id: 'cboost3',  ico: '💰', label: '×3',  cost: 480,  kind: 'creditBoost', mult: 3,  en: 'Credits ×3',  es: 'Créditos ×3' },
          { id: 'cboost5',  ico: '💰', label: '×5',  cost: 720,  kind: 'creditBoost', mult: 5,  en: 'Credits ×5',  es: 'Créditos ×5' },
          { id: 'cboost10', ico: '💰', label: '×10', cost: 1200, kind: 'creditBoost', mult: 10, en: 'Credits ×10', es: 'Créditos ×10' },
          { id: 'cboost20', ico: '💰', label: '×20', cost: 2400, kind: 'creditBoost', mult: 20, en: 'Credits ×20', es: 'Créditos ×20' }
        ]
      },
      {
        ico: '⏳', en: 'Time & Calm', es: 'Tiempo y Calma',
        items: [
          { id: 'slow',      ico: '❄️', label: 'Slow 15s',   labelEs: 'Lento 15s',   cost: 60,   kind: 'instant', en: 'Slow-Mo 15s', es: 'Lento 15s' },
          { id: 'rewind',    ico: '⏪', label: 'Rewind 5',   labelEs: 'Rebobinar 5', cost: 180,  kind: 'instant', en: 'Rewind 5',    es: 'Rebobinar 5' },
          { id: 'classic30', ico: '🧘', label: 'Classic 30', labelEs: 'Clásicas 30', cost: 250,  kind: 'instant', en: 'Classic ×30', es: 'Clásicas ×30' }
        ]
      },
      {
        ico: '🧲', en: 'Board Magic', es: 'Magia Tablero',
        items: [
          { id: 'mirror',  ico: '🪞', label: 'Mirror',  labelEs: 'Espejo',    cost: 90,   kind: 'instant', en: 'Mirror Flip',   es: 'Espejo' },
          { id: 'compact', ico: '🌪️', label: 'Compact', labelEs: 'Compactar', cost: 320,  kind: 'instant', en: 'Compact 5',     es: 'Compactar 5' },
          { id: 'gravity', ico: '🧲', label: 'Gravity', labelEs: 'Gravedad',  cost: 1200, kind: 'instant', en: 'Gravity Crush', es: 'Gravedad Total' },
          { id: 'shiftL1', ico: '⬅️', label: '← 1R',    labelEs: '← 1F',      cost: 240,  kind: 'pickShiftRows', dir: 'left',  count: 1, en: 'Pull Left 1 Row',   es: 'Imán Izq. 1 Fila' },
          { id: 'shiftL2', ico: '⬅️', label: '← 2R',    labelEs: '← 2F',      cost: 450,  kind: 'pickShiftRows', dir: 'left',  count: 2, en: 'Pull Left 2 Rows',  es: 'Imán Izq. 2 Filas' },
          { id: 'shiftL3', ico: '⬅️', label: '← 3R',    labelEs: '← 3F',      cost: 660,  kind: 'pickShiftRows', dir: 'left',  count: 3, en: 'Pull Left 3 Rows',  es: 'Imán Izq. 3 Filas' },
          { id: 'shiftL5', ico: '⬅️', label: '← 5R',    labelEs: '← 5F',      cost: 1080, kind: 'pickShiftRows', dir: 'left',  count: 5, en: 'Pull Left 5 Rows',  es: 'Imán Izq. 5 Filas' },
          { id: 'shiftR1', ico: '➡️', label: '→ 1R',    labelEs: '→ 1F',      cost: 240,  kind: 'pickShiftRows', dir: 'right', count: 1, en: 'Pull Right 1 Row',  es: 'Imán Der. 1 Fila' },
          { id: 'shiftR2', ico: '➡️', label: '→ 2R',    labelEs: '→ 2F',      cost: 450,  kind: 'pickShiftRows', dir: 'right', count: 2, en: 'Pull Right 2 Rows', es: 'Imán Der. 2 Filas' },
          { id: 'shiftR3', ico: '➡️', label: '→ 3R',    labelEs: '→ 3F',      cost: 660,  kind: 'pickShiftRows', dir: 'right', count: 3, en: 'Pull Right 3 Rows', es: 'Imán Der. 3 Filas' },
          { id: 'shiftR5', ico: '➡️', label: '→ 5R',    labelEs: '→ 5F',      cost: 1080, kind: 'pickShiftRows', dir: 'right', count: 5, en: 'Pull Right 5 Rows', es: 'Imán Der. 5 Filas' }
        ]
      },
      {
        ico: '🌈', en: 'Specials', es: 'Especiales',
        items: [
          { id: 'color', ico: '🌈', label: 'Color',   labelEs: 'Color',  cost: 350,  kind: 'aim',     en: 'Color Wipe',  es: 'Borrar Color' },
          { id: 'gold',  ico: '⭐', label: 'Gold ×2', labelEs: 'Oro ×2', cost: 400,  kind: 'instant', en: 'Gold ×2 (5)', es: 'Oro ×2 (5)' }
        ]
      },
      {
        id: 'grpClean', ico: '💥', en: 'Total Clean', es: 'Total Clean',
        items: [
          { id: 'clean20',  ico: '💥', label: '20%',  cost: 500,  kind: 'cleanPct', pct: 20,  en: 'Clean Top 20%', es: 'Limpiar 20% Arriba' },
          { id: 'clean40',  ico: '💥', label: '40%',  cost: 1000, kind: 'cleanPct', pct: 40,  en: 'Clean Top 40%', es: 'Limpiar 40% Arriba' },
          { id: 'clean60',  ico: '💥', label: '60%',  cost: 1500, kind: 'cleanPct', pct: 60,  en: 'Clean Top 60%', es: 'Limpiar 60% Arriba' },
          { id: 'clean80',  ico: '💥', label: '80%',  cost: 2000, kind: 'cleanPct', pct: 80,  en: 'Clean Top 80%', es: 'Limpiar 80% Arriba' },
          { id: 'clean100', ico: '💥', label: '100%', cost: 2500, kind: 'cleanPct', pct: 100, en: 'Clean 100%',    es: 'Limpiar 100%' }
        ]
      }
    ];
    const SKILLS_CATALOG = SHOP_GROUPS.flatMap(g => g.items);

    let tCoins = 0;
    let tLastClearBucket = 0;
    let tStreakCount = 0;
    let tMaxZoneReached = 1;
    let tMilestonesClaimed = new Set();
    let tBonusQueue = [];

    function flushNextBonusPopup() {
      if (tPickerOpen || tOver || tBonusQueue.length === 0) return false;
      const job = tBonusQueue.shift();
      job();
      return true;
    }
    const KONAMI_SEQ = ['U', 'U', 'D', 'D', 'L', 'R', 'L', 'R', 'FL', 'FR', 'FL', 'FR', 'DROP'];
    const ROULETTE_CODE_SEQ = ['U', 'D', 'R', 'L', 'FL', 'FR', 'DROP'];
    const FAST_MEGA_SEQ = ['FL', 'FL', 'FL', 'FR', 'FR', 'FR', 'DROP', 'DROP', 'DROP'];
    const PIECES_ROULETTE_SEQ = ['FR', 'FR', 'FR', 'FL', 'FL', 'FL', 'DROP', 'DROP', 'DROP'];
    let tKonamiBuf = [];
    let tKonamiUsed = false;
    let tRouletteBuf = [];
    let tRouletteCodeUsed = false;
    let tNextRouletteEvery50 = 0;
    let tFastMegaBuf = [];
    let tFastMegaCodeUsed = false;
    let tFastMegaNext = { s9: 1, s8: 2, s7: 3, s6: 5, s5: 8, s4: 10 };
    let tPiecesRouletteBuf = [];
    let tPiecesRouletteCodeUsed = false;
    let tNextPiecesRoulette = 1000;
    let tNext5kPiecesBonus = 5000;
    const SPECIAL_MILESTONE_OFFSETS = [213, 402, 407, 508, 516, 731, 830, 923];
    let tLastMilestoneVal = { score: 0, pieces: 0, lines: 0, level: 0 };

    function checkSpecialNumberMilestones() {
      if (currentGameMode !== 'supertetris' || tOver) return;
      const es = isEs();
      const diffMult = Math.max(1, Math.min(7, tDifficulty || 1));
      const metrics = [
        { key: 'score',  cur: tScore,        base: 200,  b1227: 500,  esLbl: 'Puntaje',     enLbl: 'Score',  ico: '💎', usePopup: false },
        { key: 'pieces', cur: tPiecesPlayed, base: 200,  b1227: 500,  esLbl: 'Fichas',      enLbl: 'Pieces', ico: '🧩', usePopup: false },
        { key: 'lines',  cur: tLines,        base: 1000, b1227: 1000, esLbl: 'Líneas',      enLbl: 'Lines',  ico: '📏', usePopup: true },
        { key: 'level',  cur: tLevel,        base: 1000, b1227: 1000, esLbl: 'Nivel',       enLbl: 'Level',  ico: '🏆', usePopup: true }
      ];

      let instantBannerTotal = 0;
      let instantBannerLabel = '';

      for (const m of metrics) {
        const prev = tLastMilestoneVal[m.key] || 0;
        const cur = m.cur || 0;
        if (cur <= prev) continue;
        tLastMilestoneVal[m.key] = cur;

        const baseTh = Math.floor(prev / 1000) * 1000;
        const maxTh = Math.floor(cur / 1000) * 1000;

        for (let th = baseTh; th <= maxTh; th += 1000) {
          for (const off of SPECIAL_MILESTONE_OFFSETS) {
            const target = th + off;
            if (target > prev && target <= cur) {
              const claimKey = `sp_${m.key}_${target}`;
              if (!tMilestonesClaimed.has(claimKey)) {
                tMilestonesClaimed.add(claimKey);
                const reward = m.base * diffMult;
                const lbl = es ? m.esLbl : m.enLbl;
                if (m.usePopup) {
                  tBonusQueue.push(() => openFixedMilestonePopup(
                    `${m.ico} ${es ? '¡HITO' : 'MILESTONE'} ${target.toLocaleString()} ${lbl.toUpperCase()}!`,
                    es
                      ? `+${reward.toLocaleString()} 🪙 Bonus (${m.base} × Nv.${diffMult})`
                      : `+${reward.toLocaleString()} 🪙 Bonus (${m.base} × Diff.${diffMult})`,
                    reward
                  ));
                } else {
                  tCoins = Math.round((tCoins + reward) * 100) / 100;
                  instantBannerTotal += reward;
                  instantBannerLabel = `${m.ico} ${target.toLocaleString()} ${lbl}`;
                }
              }
            }
          }
          // Special number 1227 (+1000 repeats: 1227, 2227, 3227...)
          const t1227 = th + 227;
          if (t1227 >= 1227 && t1227 > prev && t1227 <= cur) {
            const claimKey = `sp_${m.key}_${t1227}`;
            if (!tMilestonesClaimed.has(claimKey)) {
              tMilestonesClaimed.add(claimKey);
              const reward = m.b1227 * diffMult;
              const lbl = es ? m.esLbl : m.enLbl;
              if (m.usePopup) {
                tBonusQueue.push(() => openFixedMilestonePopup(
                  `🏆 ${es ? '¡SÚPER HITO' : 'SUPER MILESTONE'} ${t1227.toLocaleString()} ${lbl.toUpperCase()}!`,
                  es
                    ? `+${reward.toLocaleString()} 🪙 Bonus (${m.b1227} × Nv.${diffMult})`
                    : `+${reward.toLocaleString()} 🪙 Bonus (${m.b1227} × Diff.${diffMult})`,
                  reward
                ));
              } else {
                tCoins = Math.round((tCoins + reward) * 100) / 100;
                instantBannerTotal += reward;
                instantBannerLabel = `🏆 ${t1227.toLocaleString()} ${lbl}`;
              }
            }
          }
        }
      }

      // Non-blocking toast + flying coin animation for Score / Pieces bonuses
      if (instantBannerTotal > 0) {
        updateShopUI();
        animateCreditsAdded(instantBannerTotal);
        showBannerText(
          `+${instantBannerTotal.toLocaleString()} 🪙`,
          `${instantBannerLabel} (×${diffMult})`,
          '#4ade80',
          '1.1rem'
        );
      }
    }

    function getNextPiecesRouletteThreshold(curPieces) {
      const base = Math.floor(curPieces / 1000) * 1000;
      for (const offset of [350, 700, 1000]) {
        if (base + offset > curPieces) return base + offset;
      }
      return base + 1350;
    }

    function activateSecretCode(codeId) {
      if (currentGameMode !== 'supertetris' || tOver) return;
      const es = isEs();
      if (codeId === 'konami') {
        if (tKonamiUsed) {
          showBannerText(es ? '🔒 YA USADO' : '🔒 ALREADY USED', es ? 'El código secreto es 1 vez por partida' : 'Secret code is once per game', '#94a3b8', '1rem');
          return;
        }
        tKonamiUsed = true;
        tKonamiBuf = [];
        const bonus = Math.max(1000, 10000 - (Math.min(7, Math.max(1, tDifficulty)) - 1) * 1500);
        tCoins = Math.round((tCoins + bonus) * 100) / 100;
        if (App.core.audio && typeof App.core.audio.playVictorySound === 'function') App.core.audio.playVictorySound();
        showBannerText(
          es ? '🎮 ¡CÓDIGO SECRETO!' : '🎮 SECRET CODE!',
          bonus > 0 ? `+${bonus.toLocaleString()} 🪙 ${es ? 'Créditos desbloqueados' : 'Bonus credits unlocked'}` : (es ? 'Dificultad máxima (0 🪙 bonus)' : 'Max difficulty (0 🪙 bonus)'),
          '#fbbf24', '1.35rem'
        );
        updateCodesCardUI();
        updateShopUI();
        if (bonus > 0) animateCreditsAdded(bonus);
      } else if (codeId === 'roulette50') {
        if (tRouletteCodeUsed) {
          showBannerText(es ? '🔒 YA ACTIVO' : '🔒 ALREADY ACTIVE', es ? 'La ruleta cada 50 líneas ya está habilitada' : 'Roulette every 50 lines is already enabled', '#94a3b8', '1rem');
          return;
        }
        tRouletteCodeUsed = true;
        tRouletteBuf = [];
        tNextRouletteEvery50 = (Math.floor(tLines / 50) + 1) * 50;
        if (App.core.audio && typeof App.core.audio.playVictorySound === 'function') App.core.audio.playVictorySound();
        showBannerText(
          es ? '🎰 ¡CÓDIGO RULETA ACTIVO!' : '🎰 ROULETTE CODE UNLOCKED!',
          es ? `Bonus aleatorio cada 50 líneas (próximo: ${tNextRouletteEvery50})` : `Random coin popup every 50 lines (next: ${tNextRouletteEvery50})`,
          '#fde047', '1.3rem'
        );
        updateCodesCardUI();
        updateShopUI();
      } else if (codeId === 'fastMega') {
        if (tFastMegaCodeUsed) {
          showBannerText(es ? '🔒 YA ACTIVO' : '🔒 ALREADY ACTIVE', es ? 'El código Mega Ruleta rápida ya está activo' : 'Fast Mega Roulette code is already active', '#94a3b8', '1rem');
          return;
        }
        tFastMegaCodeUsed = true;
        tFastMegaBuf = [];
        tFastMegaNext = {
          s9: tLineStats.s9 + 1, s8: tLineStats.s8 + 2, s7: tLineStats.s7 + 3,
          s6: tLineStats.s6 + 5, s5: tLineStats.s5 + 8, s4: tLineStats.s4 + 10
        };
        if (App.core.audio && typeof App.core.audio.playVictorySound === 'function') App.core.audio.playVictorySound();
        showBannerText(
          es ? '👑 ¡MEGA RULETA RÁPIDA!' : '👑 FAST MEGA ROULETTE!',
          '1 UT · 2 MT · 3 ST · 5 HX · 8 PT · 10 T',
          '#c084fc', '1.25rem'
        );
        updateCodesCardUI();
        updateShopUI();
      } else if (codeId === 'pieces100') {
        if (tPiecesRouletteCodeUsed) {
          showBannerText(es ? '🔒 YA ACTIVO' : '🔒 ALREADY ACTIVE', es ? 'La ruleta cada 100 fichas ya está activa' : 'Roulette every 100 pieces is already active', '#94a3b8', '1rem');
          return;
        }
        tPiecesRouletteCodeUsed = true;
        tPiecesRouletteBuf = [];
        tNextPiecesRoulette = getNextPiecesRouletteThreshold(tPiecesPlayed);
        if (App.core.audio && typeof App.core.audio.playVictorySound === 'function') App.core.audio.playVictorySound();
        showBannerText(
          es ? '🧩 ¡RULETA 350/700/1000!' : '🧩 WHEEL 350/700/1000!',
          es ? `Premios 50–1,000 🪙 (próxima: ${tNextPiecesRoulette})` : `50–1,000 🪙 wheel (next: ${tNextPiecesRoulette})`,
          '#38bdf8', '1.2rem'
        );
        updateCodesCardUI();
        updateShopUI();
      }
    }

    function trackKonami(token) {
      if (currentGameMode !== 'supertetris' || tOver) return;
      tKonamiBuf.push(token);
      if (tKonamiBuf.length > KONAMI_SEQ.length) tKonamiBuf = tKonamiBuf.slice(-KONAMI_SEQ.length);
      if (tKonamiBuf.length === KONAMI_SEQ.length && KONAMI_SEQ.every((k, i) => tKonamiBuf[i] === k)) {
        activateSecretCode('konami'); return;
      }
      tRouletteBuf.push(token);
      if (tRouletteBuf.length > ROULETTE_CODE_SEQ.length) tRouletteBuf = tRouletteBuf.slice(-ROULETTE_CODE_SEQ.length);
      if (tRouletteBuf.length === ROULETTE_CODE_SEQ.length && ROULETTE_CODE_SEQ.every((k, i) => tRouletteBuf[i] === k)) {
        activateSecretCode('roulette50'); return;
      }
      tFastMegaBuf.push(token);
      if (tFastMegaBuf.length > FAST_MEGA_SEQ.length) tFastMegaBuf = tFastMegaBuf.slice(-FAST_MEGA_SEQ.length);
      if (tFastMegaBuf.length === FAST_MEGA_SEQ.length && FAST_MEGA_SEQ.every((k, i) => tFastMegaBuf[i] === k)) {
        activateSecretCode('fastMega'); return;
      }
      tPiecesRouletteBuf.push(token);
      if (tPiecesRouletteBuf.length > PIECES_ROULETTE_SEQ.length) tPiecesRouletteBuf = tPiecesRouletteBuf.slice(-PIECES_ROULETTE_SEQ.length);
      if (tPiecesRouletteBuf.length === PIECES_ROULETTE_SEQ.length && PIECES_ROULETTE_SEQ.every((k, i) => tPiecesRouletteBuf[i] === k)) {
        activateSecretCode('pieces100');
      }
    }
    let tSlowUntil = 0;
    let tSlowTimer = null;
    let tGoldClearsLeft = 0;
    let tGoldMult = 1;
    let tCreditBoostLeft = 0;
    let tCreditBoostMult = 1;
    let tClassicCalmLeft = 0;
    let tForcedPieceIdx = null;
    let tForcedPieceLeft = 0;
    let tBoardHistory = [];
    let tActiveSkill = null; // { id, cost, kind, prevPiece, hoverR, hoverC, selected: [] }
    let tPickerOpen = false;
    let tPendingPickerCost = 0;
    let tShopPanelEl = null;
    let tCoinsValEl = null;
    let tStreakPillEl = null;
    let tBuffsRowEl = null;
    let tShopListEl = null;
    let tAimBannerEl = null;
    let tPickerOverlayEl = null;

    function formatCoins(n) {
      const rounded = Math.round(n * 100) / 100;
      return Number.isInteger(rounded) ? String(rounded) : String(rounded);
    }

    function getStreakMultiplier() {
      return Math.max(1, tStreakCount);
    }

    function getCoinReward(count) {
      const bucket = count >= 9 ? 9 : (count === 8 ? 8 : (count === 7 ? 7 : count));
      if (bucket <= 1) return 0;
      const base = bucket >= 9 ? 2000 : (bucket === 8 ? 1000 : (bucket === 7 ? 500 : (COIN_TABLE[bucket] || 0)));
      return Math.round(base * getStreakMultiplier() * 100) / 100;
    }

    function getZoneForLevel(lvl) {
      return 1 + Math.floor(Math.max(0, lvl) / 10);
    }

    function getZoneBonusCoins(zone) {
      return zone <= 1 ? 0 : 50 + (zone - 2) * 50;
    }

    function pushBoardSnapshot() {
      if (!tBoard.length) return;
      tBoardHistory.push({
        board: tBoard.map(r => r.slice()),
        score: tScore,
        lines: tLines,
        level: tLevel
      });
      if (tBoardHistory.length > 8) tBoardHistory.shift();
    }

    function updateShopUI() {
      const isSuper = currentGameMode === 'supertetris';
      if (tShopPanelEl) tShopPanelEl.style.display = isSuper ? 'flex' : 'none';
      if (!isSuper) return;
      const es = isEs();
      if (tCoinsValEl) tCoinsValEl.textContent = `${formatCoins(tCoins)} 🪙`;
      if (tStreakPillEl) {
        const mult = getStreakMultiplier();
        tStreakPillEl.classList.toggle('show', tStreakCount >= 2);
        tStreakPillEl.textContent = `🔥 ×${mult}`;
      }
      if (tBuffsRowEl) {
        const pills = [];
        const slowLeft = Math.max(0, Math.ceil((tSlowUntil - Date.now()) / 1000));
        if (slowLeft > 0) pills.push(`❄️ ${slowLeft}s`);
        if (tGoldClearsLeft > 0) pills.push(`⭐ ×${tGoldMult} (${tGoldClearsLeft})`);
        if (tCreditBoostLeft > 0) pills.push(`💰 ×${tCreditBoostMult} (${tCreditBoostLeft})`);
        if (tClassicCalmLeft > 0) pills.push(`🧘 ×${tClassicCalmLeft}`);
        if (tForcedPieceLeft > 0) pills.push(`🎯 ×${tForcedPieceLeft}`);
        tBuffsRowEl.innerHTML = pills.map(p => `<span class="tetris-buff-badge">${p}</span>`).join('');
      }
      if (tShopListEl) {
        tShopListEl.querySelectorAll('.tetris-group-tile').forEach((tile, gi) => {
          const grp = SHOP_GROUPS[gi];
          if (!grp) return;
          const minCost = Math.min(...grp.items.map(it => it.cost));
          const canAfford = tCoins >= minCost && !tOver && !tActiveSkill && !tPickerOpen;
          tile.disabled = !canAfford;
          tile.classList.toggle('affordable', canAfford);
          tile.title = `${es ? grp.es : grp.en} (${minCost}+ 🪙)`;
        });
      }
      const shopTitle = qs('ttShopTitle');
      if (shopTitle) shopTitle.textContent = es ? '🛒 Tienda de Poderes' : '🛒 Skills Shop';
      const coinsLbl = qs('ttCoinsLabel');
      if (coinsLbl) coinsLbl.textContent = es ? 'Créditos' : 'Credits';
    }

    function isShopBlocking() {
      return Boolean(tPickerOpen || (tActiveSkill && tActiveSkill.kind !== 'aim'));
    }

    function cancelActiveSkill(refund = true) {
      if (tPickerOpen) {
        tPickerOpen = false;
        if (refund && tPendingPickerCost > 0) tCoins += tPendingPickerCost;
        tPendingPickerCost = 0;
        if (tPickerOverlayEl) tPickerOverlayEl.style.display = 'none';
      }
      if (tActiveSkill) {
        if (tActiveSkill.kind === 'aim' && tActiveSkill.prevPiece) {
          tPiece = tActiveSkill.prevPiece;
        }
        if (refund) tCoins += tActiveSkill.cost;
        tActiveSkill = null;
      }
      if (tAimBannerEl) tAimBannerEl.style.display = 'none';
      if (!tPaused && !tOver) startTetrisLoop();
      updateShopUI();
      tDraw();
    }

    function updateAimBanner() {
      if (!tAimBannerEl || !tActiveSkill) {
        if (tAimBannerEl) tAimBannerEl.style.display = 'none';
        return;
      }
      const es = isEs();
      const sk = SKILLS_CATALOG.find(s => s.id === tActiveSkill.id);
      const name = sk ? (es ? sk.es : sk.en) : tActiveSkill.id;
      let extra = es ? 'Clic en el tablero' : 'Click on board';
      if (tActiveSkill.kind === 'aim') {
        extra = es ? 'En pausa · Muévela y pulsa Espacio' : 'Paused · Move & press Space';
      } else if (tActiveSkill.kind === 'paint' || tActiveSkill.kind === 'erase') {
        extra = `${tActiveSkill.selected.length} / ${tActiveSkill.targetCount || 10}`;
      } else if (tActiveSkill.kind === 'pickRows' || tActiveSkill.kind === 'pickCols' || tActiveSkill.kind === 'pickFillRows' || tActiveSkill.kind === 'pickFillCols' || tActiveSkill.kind === 'pickShiftRows') {
        extra = `${tActiveSkill.selected.length} / ${tActiveSkill.targetCount}`;
      }
      tAimBannerEl.style.display = 'flex';
      tAimBannerEl.innerHTML = `<span>${sk ? sk.ico : '✨'} ${name} · ${extra}</span><button type="button" id="ttCancelAimBtn">${es ? 'Cancelar' : 'Cancel'}</button>`;
      qs('ttCancelAimBtn')?.addEventListener('click', () => cancelActiveSkill(true), abortCtrl ? { signal: abortCtrl.signal } : undefined);
    }

    function clearRowsAndCompact(rowSet) {
      const sorted = Array.from(rowSet).sort((a, b) => a - b);
      for (const r of sorted) {
        if (r >= 0 && r < tRows) {
          tBoard.splice(r, 1);
          tBoard.unshift(Array(tCols).fill(null));
        }
      }
      return sorted.length;
    }

    function clearCols(colSet) {
      let removed = 0;
      for (let r = 0; r < tRows; r++) {
        for (const c of colSet) {
          if (c >= 0 && c < tCols && tBoard[r][c]) {
            tBoard[r][c] = null;
            removed++;
          }
        }
      }
      return removed;
    }

    function fillRowsAndClear(rowSet) {
      for (const r of rowSet) {
        if (r >= 0 && r < tRows) {
          for (let c = 0; c < tCols; c++) {
            if (!tBoard[r][c]) tBoard[r][c] = '#2dd4bf';
          }
        }
      }
      tClearFromAid = true;
      return checkAndClearFullRows();
    }

    function fillColsSolid(colSet) {
      for (let r = 0; r < tRows; r++) {
        for (const c of colSet) {
          if (c >= 0 && c < tCols && !tBoard[r][c]) {
            tBoard[r][c] = '#38bdf8';
          }
        }
      }
      tClearFromAid = true;
      return checkAndClearFullRows();
    }

    function shiftRowsToSide(rowSet, dir) {
      for (const r of rowSet) {
        if (r >= 0 && r < tRows) {
          const blocks = tBoard[r].filter(Boolean);
          const empties = Array(tCols - blocks.length).fill(null);
          tBoard[r] = dir === 'right' ? [...empties, ...blocks] : [...blocks, ...empties];
        }
      }
    }

    function applyGravityCrush() {
      for (let c = 0; c < tCols; c++) {
        const blocks = [];
        for (let r = tRows - 1; r >= 0; r--) {
          if (tBoard[r][c]) blocks.push(tBoard[r][c]);
        }
        for (let r = tRows - 1, i = 0; r >= 0; r--, i++) {
          tBoard[r][c] = i < blocks.length ? blocks[i] : null;
        }
      }
      checkAndClearFullRows();
    }

    function checkAndClearFullRows() {
      const fullRows = [];
      for (let r = tRows - 1; r >= 0; r--) {
        if (tBoard[r] && tBoard[r].every(cell => cell !== null)) fullRows.push(r);
      }
      if (fullRows.length > 0) {
        tClearing = true;
        tClearingRows = fullRows;
        tClearFlash = 0;
        tPiece = null;
        showComboBanner(fullRows.length);
        tDraw();
        if (tFlashTimer) clearInterval(tFlashTimer);
        tFlashTimer = setInterval(() => {
          tClearFlash++;
          tDraw();
          if (tClearFlash >= 6) {
            clearInterval(tFlashTimer);
            tFlashTimer = null;
            finishLineClear();
          }
        }, 65);
        return true;
      }
      return false;
    }

    function openPiecePicker(cost, count = 20) {
      if (!tPickerOverlayEl) return;
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      tPickerOpen = true;
      tPendingPickerCost = cost;
      const es = isEs();
      tPickerOverlayEl.style.display = 'flex';
      tPickerOverlayEl.innerHTML = `
        <h4>${es ? `🎯 Elige la figura (próximas ${count} fichas)` : `🎯 Pick your piece (next ${count} pieces)`}</h4>
        <div class="tetris-picker-grid" id="ttPickerGrid"></div>
        <button type="button" class="tetris-picker-cancel" id="ttPickerCancelBtn">${es ? 'Cancelar (reembolso)' : 'Cancel (refund)'}</button>
      `;
      const grid = qs('ttPickerGrid');
      tActiveShapes.forEach((shape, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tetris-picker-item';
        const cv = document.createElement('canvas');
        const rows = shape.length, cols = shape[0].length;
        const maxDim = Math.max(rows, cols);
        const cell = maxDim >= 9 ? 4 : (maxDim >= 7 ? 5 : (maxDim >= 5 ? 6 : 9));
        cv.width = cols * cell;
        cv.height = rows * cell;
        const cx = cv.getContext('2d');
        if (cx) {
          cx.fillStyle = tActiveColors[idx] || '#38bdf8';
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            if (shape[r][c]) cx.fillRect(c * cell + 0.5, r * cell + 0.5, cell - 1, cell - 1);
          }
        }
        btn.appendChild(cv);
        btn.addEventListener('click', () => {
          tForcedPieceIdx = idx;
          tForcedPieceLeft = count;
          tNextQueue = Array.from({ length: Math.max(1, NEXT_COUNT_BY_DIFF[tDifficulty] ?? 3) }, () => idx);
          tForcedPieceLeft = Math.max(0, tForcedPieceLeft - tNextQueue.length);
          renderNextQueue();
          tPickerOpen = false;
          tPendingPickerCost = 0;
          tPickerOverlayEl.style.display = 'none';
          showBannerText(`🎯 ×${count}`, es ? `¡${count} fichas iguales activadas!` : `Next ${count} pieces locked!`, '#fde047', '1.05rem');
          updateShopUI();
          if (!tPaused && !tOver) startTetrisLoop();
        });
        grid?.appendChild(btn);
      });
      qs('ttPickerCancelBtn')?.addEventListener('click', () => cancelActiveSkill(true));
      updateShopUI();
    }

    function openLineCountPicker(skill) {
      if (!tPickerOverlayEl) return;
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      tPickerOpen = true;
      tPendingPickerCost = 0;
      const es = isEs();
      const isRow = skill.axis === 'row';
      const maxAllow = isRow ? Math.min(10, tRows) : Math.min(10, tCols);
      tPickerOverlayEl.style.display = 'flex';
      tPickerOverlayEl.innerHTML = `
        <h4>${isRow ? (es ? '📐 ¿Cuántas filas quieres eliminar?' : '📐 How many rows to remove?') : (es ? '📏 ¿Cuántas columnas quieres eliminar?' : '📏 How many columns to remove?')}</h4>
        <div class="tetris-picker-grid" id="ttPickerGrid" style="grid-template-columns:repeat(2,1fr);"></div>
        <button type="button" class="tetris-picker-cancel" id="ttPickerCancelBtn">${es ? 'Cancelar' : 'Cancel'}</button>
      `;
      const grid = qs('ttPickerGrid');
      for (const n of [1, 2, 5, 10].filter(v => v <= maxAllow)) {
        const price = n * 30;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tetris-picker-item';
        btn.style.flexDirection = 'column';
        btn.style.gap = '2px';
        btn.style.color = tCoins >= price ? '#fde68a' : '#64748b';
        btn.style.fontWeight = '900';
        btn.disabled = tCoins < price;
        btn.innerHTML = `<span style="font-size:1.05rem;">${n}</span><span style="font-size:0.7rem;">${price} 🪙</span>`;
        btn.addEventListener('click', () => {
          if (tCoins < price) return;
          tCoins = Math.round((tCoins - price) * 100) / 100;
          tPickerOpen = false;
          tPickerOverlayEl.style.display = 'none';
          tActiveSkill = {
            id: skill.id,
            cost: price,
            kind: isRow ? 'pickRows' : 'pickCols',
            targetCount: n,
            hoverR: Math.floor(tRows / 2),
            hoverC: Math.floor(tCols / 2),
            selected: []
          };
          updateAimBanner();
          updateShopUI();
          tDraw();
        });
        grid?.appendChild(btn);
      }
      qs('ttPickerCancelBtn')?.addEventListener('click', () => cancelActiveSkill(false));
      updateShopUI();
    }

    function openGroupOptionsModal(grp) {
      if (!tPickerOverlayEl || !grp) return;
      if (tActiveSkill || tPickerOpen || tOver) return;
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      tPickerOpen = true;
      tPendingPickerCost = 0;
      const es = isEs();
      tPickerOverlayEl.style.display = 'flex';
      tPickerOverlayEl.innerHTML = `
        <h4>${grp.ico} ${es ? grp.es : grp.en}</h4>
        <div class="tetris-picker-grid" id="ttPickerGrid" style="grid-template-columns:repeat(auto-fill,minmax(78px,1fr));width:94%;"></div>
        <button type="button" class="tetris-picker-cancel" id="ttPickerCancelBtn">${es ? 'Cancelar' : 'Cancel'}</button>
      `;
      const grid = qs('ttPickerGrid');
      grp.items.forEach(sk => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tetris-picker-item';
        btn.style.flexDirection = 'column';
        btn.style.gap = '3px';
        btn.style.color = tCoins >= sk.cost ? '#fde68a' : '#64748b';
        btn.style.fontWeight = '900';
        btn.disabled = tCoins < sk.cost;
        const lbl = (es && sk.labelEs) ? sk.labelEs : sk.label;
        btn.innerHTML = `<span style="font-size:0.95rem;">${lbl}</span><span style="font-size:0.72rem;color:${tCoins >= sk.cost ? '#fbbf24' : '#64748b'};">${sk.cost} 🪙</span>`;
        btn.addEventListener('click', () => {
          tPickerOpen = false;
          tPickerOverlayEl.style.display = 'none';
          executeSkillPurchase(sk.id);
        });
        grid?.appendChild(btn);
      });
      qs('ttPickerCancelBtn')?.addEventListener('click', () => cancelActiveSkill(false));
      updateShopUI();
    }

    const CREDIT_BOOST_TIERS = {
      2:  [{ m: 25, c: 240 },  { m: 50, c: 340 },  { m: 100, c: 490 },  { m: 200, c: 700 },  { m: 300, c: 1000 }],
      3:  [{ m: 25, c: 480 },  { m: 50, c: 690 },  { m: 100, c: 980 },  { m: 200, c: 1400 }, { m: 300, c: 2000 }],
      5:  [{ m: 25, c: 720 },  { m: 50, c: 1030 }, { m: 100, c: 1470 }, { m: 200, c: 2100 }, { m: 300, c: 3000 }],
      10: [{ m: 25, c: 1200 }, { m: 50, c: 1720 }, { m: 100, c: 2450 }, { m: 200, c: 3500 }, { m: 300, c: 5000 }],
      20: [{ m: 25, c: 2400 }, { m: 50, c: 3430 }, { m: 100, c: 4900 }, { m: 200, c: 7000 }, { m: 300, c: 10000 }]
    };

    let tCoinsAnimRaf = null;

    function animateCreditsAdded(amount) {
      const addVal = Math.round((Number(amount) || 0) * 100) / 100;
      if (addVal <= 0) return;
      const cardEl = qs('tetrisCoinsCard');
      const valEl = tCoinsValEl || qs('ttCoinsVal');
      const endCoins = tCoins;
      const startCoins = Math.max(0, endCoins - addVal);

      // 1) Pulse glow on Credits card
      if (cardEl) {
        cardEl.classList.remove('coins-pop');
        void cardEl.offsetWidth;
        cardEl.classList.add('coins-pop');
        setTimeout(() => cardEl.classList.remove('coins-pop'), 720);

        const rect = cardEl.getBoundingClientRect();
        // 2) Floating "+X 🪙" badge right above the Credits card
        const floatBadge = document.createElement('div');
        floatBadge.className = 'tt-coin-float';
        floatBadge.textContent = `+${formatCoins(addVal)} 🪙`;
        floatBadge.style.left = `${rect.left + rect.width / 2}px`;
        floatBadge.style.top = `${Math.max(18, rect.top - 4)}px`;
        document.body.appendChild(floatBadge);
        setTimeout(() => floatBadge.remove(), 1200);

        // 3) Flying coin particles arcing from board center to Credits card
        const originRect = tCanvas ? tCanvas.getBoundingClientRect() : null;
        if (originRect) {
          const sx = originRect.left + originRect.width / 2;
          const sy = originRect.top + originRect.height / 2;
          const tx = rect.left + rect.width / 2;
          const ty = rect.top + rect.height / 2;
          const count = addVal >= 1000 ? 8 : (addVal >= 200 ? 5 : 3);
          for (let i = 0; i < count; i++) {
            const coin = document.createElement('div');
            coin.className = 'tt-coin-fly';
            coin.textContent = '🪙';
            const jx = (Math.random() - 0.5) * 60;
            const jy = (Math.random() - 0.5) * 60;
            coin.style.left = `${sx + jx}px`;
            coin.style.top = `${sy + jy}px`;
            coin.style.opacity = '1';
            document.body.appendChild(coin);
            setTimeout(() => {
              coin.style.transform = `translate(${tx - (sx + jx)}px, ${ty - (sy + jy)}px) scale(0.55)`;
              coin.style.opacity = '0.1';
            }, 30 + i * 55);
            setTimeout(() => coin.remove(), 800 + i * 55);
          }
        }
      }

      // 4) Smooth rolling counter on Credits readout
      if (valEl) {
        if (tCoinsAnimRaf) { cancelAnimationFrame(tCoinsAnimRaf); tCoinsAnimRaf = null; }
        const t0 = performance.now();
        const dur = addVal >= 500 ? 680 : 380;
        const step = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const cur = Math.round((startCoins + (endCoins - startCoins) * eased) * 100) / 100;
          valEl.textContent = `${formatCoins(cur)} 🪙`;
          if (p < 1) {
            tCoinsAnimRaf = requestAnimationFrame(step);
          } else {
            valEl.textContent = `${formatCoins(endCoins)} 🪙`;
            tCoinsAnimRaf = null;
          }
        };
        tCoinsAnimRaf = requestAnimationFrame(step);
      }
    }

    function openFixedMilestonePopup(title, subtitle, bonus) {
      if (!tPickerOverlayEl) return;
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      tPickerOpen = true;
      tPendingPickerCost = 0;
      const es = isEs();
      if (App.core.audio && typeof App.core.audio.playVictorySound === 'function') {
        App.core.audio.playVictorySound();
      }
      tPickerOverlayEl.style.display = 'flex';
      tPickerOverlayEl.innerHTML = `
        <h4 style="color:#fde047;margin:0 0 8px;font-size:1.05rem;">${title}</h4>
        <div style="font-size:2.1rem;font-weight:900;color:#4ade80;text-shadow:0 0 18px rgba(74,222,128,0.8);background:rgba(15,23,42,0.92);border:2px solid #4ade80;border-radius:14px;padding:12px 24px;min-width:170px;text-align:center;font-variant-numeric:tabular-nums;">+${bonus.toLocaleString()} 🪙</div>
        <div style="font-size:0.82rem;color:#e2e8f0;margin:8px 0 12px;text-align:center;">${subtitle}</div>
        <button type="button" id="ttMilestoneClaimBtn" style="padding:8px 22px;border-radius:10px;border:2px solid #86efac;background:linear-gradient(135deg,#16a34a,#4ade80);color:#052e16;font-weight:900;font-size:0.9rem;cursor:pointer;">${es ? '✅ Reclamar y seguir' : '✅ Claim & Continue'}</button>
      `;
      let autoClaimTimer = null;
      const claimFixed = () => {
        if (autoClaimTimer) { clearTimeout(autoClaimTimer); autoClaimTimer = null; }
        tCoins = Math.round((tCoins + bonus) * 100) / 100;
        tPickerOpen = false;
        tPickerOverlayEl.style.display = 'none';
        updateShopUI();
        animateCreditsAdded(bonus);
        if (!flushNextBonusPopup()) {
          if (!tPaused && !tOver) startTetrisLoop();
          tDraw();
        }
      };
      qs('ttMilestoneClaimBtn')?.addEventListener('click', claimFixed);
      if (tAutoSuper) {
        autoClaimTimer = setTimeout(() => {
          if (tAutoSuper && tPickerOpen && !tOver) claimFixed();
        }, 1000);
      }
    }

    // Fixed dartboard-style orders (doubled slices): highest value sits directly between the two lowest values
    // 16 slices (200–1,000, step 50, excluding 500)
    const COIN_ROULETTE_VALUES = [1000, 200, 900, 300, 800, 400, 700, 550, 650, 600, 750, 450, 850, 350, 950, 250];
    // 20 slices (250–5,000, step 250)
    const MEGA_ROULETTE_VALUES = [5000, 250, 4500, 750, 4000, 1250, 3500, 1750, 3000, 2250, 2750, 2500, 3250, 2000, 3750, 1500, 4250, 1000, 4750, 500];
    // 20 slices (1/5th of Mega Roulette: 50–1,000, step 50)
    const PIECES_ROULETTE_VALUES = [1000, 50, 900, 150, 800, 250, 700, 350, 600, 450, 550, 500, 650, 400, 750, 300, 850, 200, 950, 100];

    function openWheelRouletteModal({ title, values, colors, accent, autoStopOnClick, subIdleEs, subIdleEn, btnEs, btnEn, onDoneBanner }) {
      if (!tPickerOverlayEl) return;
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      tPickerOpen = true;
      tPendingPickerCost = 0;
      const es = isEs();

      tPickerOverlayEl.style.display = 'flex';
      tPickerOverlayEl.innerHTML = `
        <h4 style="color:${accent};margin:0 0 6px;font-size:0.98rem;text-align:center;">${title}</h4>
        <div style="position:relative;width:274px;height:274px;display:flex;align-items:center;justify-content:center;margin:2px 0;">
          <div style="position:absolute;top:-8px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:12px solid transparent;border-right:12px solid transparent;border-top:22px solid #fde047;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.7));z-index:5;pointer-events:none;"></div>
          <canvas id="ttWheelCanvas" width="268" height="268" style="border-radius:50%;cursor:pointer;filter:drop-shadow(0 0 16px rgba(250,204,21,0.32));"></canvas>
        </div>
        <div id="ttWheelSub" style="font-size:0.78rem;color:#cbd5e1;margin:6px 0 8px;text-align:center;font-weight:700;">${es ? subIdleEs : subIdleEn}</div>
        <button type="button" id="ttWheelBtn" style="padding:8px 22px;border-radius:10px;border:2px solid ${accent};background:linear-gradient(135deg,#7e22ce,${accent});color:#0f172a;font-weight:900;font-size:0.9rem;cursor:pointer;">${es ? btnEs : btnEn}</button>
      `;

      const canvas = qs('ttWheelCanvas');
      const ctx = canvas ? canvas.getContext('2d') : null;
      const subEl = qs('ttWheelSub');
      const btnEl = qs('ttWheelBtn');
      const cx = 134, cy = 134, r = 126;
      const arc = (Math.PI * 2) / values.length;

      let angle = Math.random() * Math.PI * 2;
      let speed = 0.34;
      let state = 'spinning'; // spinning | slowing | stopped
      let wonVal = values[0];
      let rafId = null;
      let autoStopTimer = null;
      let autoCloseTimer = null;

      const getWinningIndex = () => {
        const pointerAngle = (-Math.PI / 2 - angle) % (Math.PI * 2);
        const norm = (pointerAngle + Math.PI * 2) % (Math.PI * 2);
        return Math.floor(norm / arc) % values.length;
      };

      const getWinningValue = () => values[getWinningIndex()];

      const drawWheel = () => {
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const winIdx = state === 'stopped' ? getWinningIndex() : -1;
        const innerR = r - 6;

        // 1) Outer dark metallic bezel ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
        const bezelGrad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, r + 5);
        bezelGrad.addColorStop(0, '#78350f');
        bezelGrad.addColorStop(0.5, '#fde047');
        bezelGrad.addColorStop(1, '#451a03');
        ctx.fillStyle = bezelGrad;
        ctx.fill();
        ctx.restore();

        // Helper to draw one flush slice with 3D radial sheen
        const drawSlice = (i, isWin) => {
          const val = values[i];
          const start = angle + i * arc;
          const end = start + arc;
          const mid = start + arc / 2;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, innerR, start, end);
          ctx.closePath();

          // 3D radial gradient fill
          const baseColor = colors[i % colors.length];
          ctx.fillStyle = baseColor;
          ctx.fill();
          const sheen = ctx.createRadialGradient(cx, cy, 20, cx, cy, innerR);
          sheen.addColorStop(0, 'rgba(0,0,0,0.28)');
          sheen.addColorStop(0.55, isWin ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)');
          sheen.addColorStop(1, isWin ? 'rgba(254,240,138,0.28)' : 'rgba(0,0,0,0.18)');
          ctx.fillStyle = sheen;
          ctx.fill();

          if (state === 'stopped' && !isWin) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
            ctx.fill();
          }

          if (isWin) {
            ctx.shadowColor = '#fde047';
            ctx.shadowBlur = 12;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3;
          } else {
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.48)';
            ctx.lineWidth = 1.25;
          }
          ctx.stroke();
          ctx.restore();

          // Crisp value label
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(mid);
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isWin ? '#fef9c3' : (state === 'stopped' ? 'rgba(255,255,255,0.42)' : '#ffffff');
          ctx.font = `900 ${isWin ? (values.length >= 16 ? 11.5 : 14) : (values.length >= 16 ? 9.5 : (values.length >= 10 ? 11.5 : 13.5))}px system-ui, sans-serif`;
          ctx.shadowColor = isWin ? 'rgba(245,158,11,0.95)' : 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = isWin ? 7 : 3;
          ctx.fillText(val.toLocaleString(), innerR - 10, 0.5);
          ctx.restore();
        };

        // Draw all non-winning slices first
        for (let i = 0; i < values.length; i++) {
          if (i !== winIdx) drawSlice(i, false);
        }
        // Draw winning slice LAST so its golden spotlight border sits cleanly on top (still perfectly inside the rim!)
        if (winIdx >= 0) drawSlice(winIdx, true);

        // 2) Crisp inner rim ring separating slices from bezel
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // 3) Glowing marquee bulbs around the bezel (one at each slice divider)
        for (let i = 0; i < values.length; i++) {
          const a = angle + i * arc;
          const bx = cx + Math.cos(a) * (innerR + 5.5);
          const by = cy + Math.sin(a) * (innerR + 5.5);
          const lit = (i % 2 === 0) !== (Math.floor(angle * 4) % 2 === 0);
          ctx.save();
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fillStyle = lit ? '#fef9c3' : '#ca8a04';
          if (lit) {
            ctx.shadowColor = '#fde047';
            ctx.shadowBlur = 6;
          }
          ctx.fill();
          ctx.restore();
        }

        // 4) Polished center hub with gold ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        const hubGrad = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 22);
        hubGrad.addColorStop(0, '#334155');
        hubGrad.addColorStop(1, '#090d16');
        ctx.fillStyle = hubGrad;
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fde047';
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🪙', cx, cy + 1);
        ctx.restore();
      };

      const finishWheel = () => {
        if (state === 'stopped') return;
        state = 'stopped';
        speed = 0;
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        wonVal = getWinningValue();
        drawWheel();
        if (App.core.audio && typeof App.core.audio.playVictorySound === 'function') {
          App.core.audio.playVictorySound();
        }
        if (subEl) {
          subEl.style.color = '#4ade80';
          subEl.style.fontSize = '0.96rem';
          subEl.textContent = es ? `🎉 ¡Ganaste +${wonVal.toLocaleString()} créditos!` : `🎉 You won +${wonVal.toLocaleString()} credits!`;
        }
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.textContent = es ? '✅ Reclamar y seguir' : '✅ Claim & Continue';
          btnEl.style.background = 'linear-gradient(135deg,#16a34a,#4ade80)';
          btnEl.style.borderColor = '#86efac';
          btnEl.style.color = '#052e16';
        }
        if (tAutoSuper) {
          if (autoCloseTimer) clearTimeout(autoCloseTimer);
          autoCloseTimer = setTimeout(() => {
            if (tAutoSuper && tPickerOpen && state === 'stopped' && !tOver) closeWheel();
          }, 950);
        }
      };

      const closeWheel = () => {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        if (autoStopTimer) { clearTimeout(autoStopTimer); autoStopTimer = null; }
        if (autoCloseTimer) { clearTimeout(autoCloseTimer); autoCloseTimer = null; }
        tCoins = Math.round((tCoins + wonVal) * 100) / 100;
        tPickerOpen = false;
        tPickerOverlayEl.style.display = 'none';
        onDoneBanner(wonVal);
        updateShopUI();
        animateCreditsAdded(wonVal);
        if (!flushNextBonusPopup()) {
          if (!tPaused && !tOver) startTetrisLoop();
          tDraw();
        }
      };

      const loop = () => {
        if (!tPickerOpen || state === 'stopped') return;
        if (state === 'spinning') {
          angle += speed;
        } else if (state === 'slowing') {
          angle += speed;
          speed *= 0.968;
          if (speed < 0.004) {
            finishWheel();
            return;
          }
        }
        drawWheel();
        rafId = requestAnimationFrame(loop);
      };

      const handleAction = () => {
        if (autoStopTimer) { clearTimeout(autoStopTimer); autoStopTimer = null; }
        if (state === 'stopped') {
          closeWheel();
        } else if (state === 'spinning') {
          if (autoStopOnClick) {
            state = 'slowing';
            speed = 0.28 + Math.random() * 0.14;
            if (btnEl) {
              btnEl.disabled = true;
              btnEl.textContent = es ? '⏳ Deteniendo...' : '⏳ Stopping...';
            }
            if (subEl) subEl.textContent = es ? '¡Frenando al azar!' : 'Slowing down randomly!';
          } else {
            finishWheel();
          }
        }
      };

      btnEl?.addEventListener('click', handleAction);
      canvas?.addEventListener('click', () => { if (state === 'spinning') handleAction(); });

      drawWheel();
      rafId = requestAnimationFrame(loop);

      // In Show Solution (auto-play) mode, automatically spin & stop the wheel
      if (tAutoSuper) {
        autoStopTimer = setTimeout(() => {
          if (tAutoSuper && tPickerOpen && state === 'spinning' && !tOver) handleAction();
        }, 700 + Math.floor(Math.random() * 450));
      }
    }

    function openMegaCoinRoulettePopup(reasonEs, reasonEn) {
      const es = isEs();
      openWheelRouletteModal({
        title: es ? `👑 ¡MEGA RULETA! · ${reasonEs}` : `👑 MEGA ROULETTE! · ${reasonEn}`,
        values: MEGA_ROULETTE_VALUES,
        colors: ['#b91c1c', '#0f766e', '#7e22ce', '#1d4ed8', '#047857', '#334155', '#0e7490', '#4338ca', '#b45309', '#15803d'],
        accent: '#c084fc',
        autoStopOnClick: true,
        subIdleEs: 'Toca la ruleta para frenar (250 a 5,000 🪙)',
        subIdleEn: 'Tap the wheel to slow & stop (250 to 5,000 🪙)',
        btnEs: '🎰 ¡TOCA PARA FRENAR!',
        btnEn: '🎰 TAP TO STOP!',
        onDoneBanner: (won) => showBannerText(
          `👑 +${won.toLocaleString()} 🪙`,
          es ? `Mega Ruleta (${reasonEs})` : `Mega Roulette (${reasonEn})`,
          '#fde047',
          '1.25rem'
        )
      });
    }

    function openPiecesRoulettePopup(piecesMilestone) {
      const es = isEs();
      openWheelRouletteModal({
        title: es ? `🧩 ¡RULETA ${piecesMilestone} FICHAS!` : `🧩 ${piecesMilestone} PIECES ROULETTE!`,
        values: PIECES_ROULETTE_VALUES,
        colors: ['#b91c1c', '#0f766e', '#7e22ce', '#1d4ed8', '#047857', '#334155', '#0e7490', '#4338ca', '#b45309', '#15803d'],
        accent: '#38bdf8',
        autoStopOnClick: true,
        subIdleEs: 'Toca la ruleta para frenar (50 a 1,000 🪙)',
        subIdleEn: 'Tap the wheel to slow & stop (50 to 1,000 🪙)',
        btnEs: '🎰 ¡TOCA PARA FRENAR!',
        btnEn: '🎰 TAP TO STOP!',
        onDoneBanner: (won) => showBannerText(
          `🧩 +${won.toLocaleString()} 🪙`,
          es ? `Bonus ${piecesMilestone} fichas` : `${piecesMilestone} pieces bonus`,
          '#38bdf8',
          '1.2rem'
        )
      });
    }

    function openCoinRoulettePopup(lineTarget) {
      const es = isEs();
      openWheelRouletteModal({
        title: es ? `🎰 ¡BONUS ${lineTarget} LÍNEAS!` : `🎰 ${lineTarget} LINES BONUS!`,
        values: COIN_ROULETTE_VALUES,
        colors: ['#b91c1c', '#0f766e', '#1d4ed8', '#047857', '#7e22ce', '#334155', '#b45309', '#0e7490'],
        accent: '#fde047',
        autoStopOnClick: false,
        subIdleEs: '¡Toca la ruleta o el botón para detener!',
        subIdleEn: 'Tap the wheel or button to stop!',
        btnEs: '⏹ ¡DETENER!',
        btnEn: '⏹ STOP!',
        onDoneBanner: (won) => showBannerText(
          `🎰 +${won.toLocaleString()} 🪙`,
          es ? `Bonus ${lineTarget} líneas reclamado` : `${lineTarget} lines bonus claimed`,
          '#4ade80',
          '1.2rem'
        )
      });
    }

    function openCreditBoostDurationPicker(skill) {
      if (!tPickerOverlayEl) return;
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      tPickerOpen = true;
      tPendingPickerCost = 0;
      const es = isEs();
      const mult = skill.mult || 2;
      const tiers = CREDIT_BOOST_TIERS[mult] || CREDIT_BOOST_TIERS[2];
      tPickerOverlayEl.style.display = 'flex';
      tPickerOverlayEl.innerHTML = `
        <h4>${es ? `💰 Créditos ×${mult} · ¿Por cuántas fichas?` : `💰 Credits ×${mult} · How many pieces?`}</h4>
        <div class="tetris-picker-grid" id="ttPickerGrid" style="grid-template-columns:repeat(2,1fr);width:90%;"></div>
        <button type="button" class="tetris-picker-cancel" id="ttPickerCancelBtn">${es ? 'Cancelar' : 'Cancel'}</button>
      `;
      const grid = qs('ttPickerGrid');
      tiers.forEach(tier => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tetris-picker-item';
        btn.style.flexDirection = 'column';
        btn.style.gap = '3px';
        btn.style.fontWeight = '900';
        const ok = tCoins >= tier.c;
        btn.style.color = ok ? '#fde68a' : '#64748b';
        btn.disabled = !ok;
        btn.innerHTML = `<span style="font-size:0.95rem;">${tier.m} ${es ? 'fichas' : 'pieces'}</span><span style="font-size:0.74rem;color:${ok ? '#fbbf24' : '#64748b'};">${tier.c} 🪙</span>`;
        btn.addEventListener('click', () => {
          if (tCoins < tier.c) return;
          tCoins = Math.round((tCoins - tier.c) * 100) / 100;
          tCreditBoostMult = Math.max(tCreditBoostMult, mult);
          tCreditBoostLeft += tier.m;
          tPickerOpen = false;
          tPickerOverlayEl.style.display = 'none';
          showBannerText(
            `💰 ×${tCreditBoostMult}`,
            es ? `Créditos multiplicados (${tCreditBoostLeft} fichas)` : `Credits boosted (${tCreditBoostLeft} pieces)`,
            '#fde047',
            '1.2rem'
          );
          updateShopUI();
          if (!tPaused && !tOver) startTetrisLoop();
          tDraw();
        });
        grid?.appendChild(btn);
      });
      qs('ttPickerCancelBtn')?.addEventListener('click', () => cancelActiveSkill(false));
      updateShopUI();
    }

    function executeSkillPurchase(skillId) {
      if (currentGameMode !== 'supertetris' || tOver) return;
      if (qs('tetrisShopPanel')?.classList.contains('panel-hidden')) return;
      if (tActiveSkill && tActiveSkill.id === skillId) { cancelActiveSkill(true); return; }
      if (tActiveSkill || tPickerOpen) return;
      const sk = SKILLS_CATALOG.find(s => s.id === skillId);
      if (!sk || tCoins < sk.cost) return;

      // Always pause game timer while picking/buying/aiming a skill!
      if (tTimer) { clearInterval(tTimer); tTimer = null; }

      if (sk.kind === 'creditBoost') {
        openCreditBoostDurationPicker(sk);
        return;
      }

      if (sk.kind === 'pickCount') {
        openLineCountPicker(sk);
        return;
      }

      tCoins = Math.round((tCoins - sk.cost) * 100) / 100;
      const es = isEs();

      if (sk.kind === 'cleanPct') {
        pushBoardSnapshot();
        const pct = sk.pct || 100;
        if (pct >= 100) {
          tBoard = Array.from({ length: tRows }, () => Array(tCols).fill(null));
        } else {
          let topRow = -1;
          for (let r = 0; r < tRows; r++) {
            if (tBoard[r].some(cell => cell !== null)) { topRow = r; break; }
          }
          if (topRow >= 0) {
            const usedRows = tRows - topRow;
            const rowsToClear = Math.max(1, Math.ceil((usedRows * pct) / 100));
            for (let r = topRow; r < Math.min(tRows, topRow + rowsToClear); r++) {
              tBoard[r] = Array(tCols).fill(null);
            }
          }
        }
        tHint = null;
        showBannerText(`💥 ${pct}%`, es ? `Limpieza superior (${pct}%)` : `Top ${pct}% cleaned!`, '#fb7185', '1.25rem');
        if (tCanvas) { tCanvas.classList.remove('shake'); void tCanvas.offsetWidth; tCanvas.classList.add('shake'); }
        updateTetrisHud();
        updateShopUI();
        if (!tPaused && !tOver) startTetrisLoop();
        tDraw();
        return;
      }

      if (sk.kind === 'picker') {
        openPiecePicker(sk.cost, sk.count || 20);
        return;
      }

      if (sk.kind === 'pickRows' || sk.kind === 'pickCols' || sk.kind === 'pickFillRows' || sk.kind === 'pickFillCols' || sk.kind === 'pickShiftRows') {
        tActiveSkill = {
          id: sk.id,
          cost: sk.cost,
          kind: sk.kind,
          dir: sk.dir || 'left',
          targetCount: sk.count || 1,
          hoverR: Math.floor(tRows / 2),
          hoverC: Math.floor(tCols / 2),
          selected: []
        };
        updateAimBanner();
        updateShopUI();
        tDraw();
        return;
      }

      if (sk.kind === 'aim') {
        // Spawn a falling 1×1 icon piece, paused while you choose where to drop it!
        const prevPiece = tPiece;
        tActiveSkill = {
          id: sk.id,
          cost: sk.cost,
          kind: 'aim',
          ico: sk.ico,
          prevPiece
        };
        tPiece = {
          shape: [[1]],
          color: '#fbbf24',
          x: Math.floor(tCols / 2),
          y: 0,
          specialSkill: sk.id,
          specialIcon: sk.ico
        };
        updateAimBanner();
        updateShopUI();
        tDraw();
        return;
      }

      if (sk.kind === 'paint' || sk.kind === 'erase') {
        tActiveSkill = {
          id: sk.id,
          cost: sk.cost,
          kind: sk.kind,
          targetCount: sk.count || 10,
          hoverR: Math.floor(tRows / 2),
          hoverC: Math.floor(tCols / 2),
          selected: []
        };
        updateAimBanner();
        updateShopUI();
        tDraw();
        return;
      }

      // Instant skills
      if (sk.id === 'slow') {
        tSlowUntil = Math.max(Date.now(), tSlowUntil) + 15000;
        startTetrisLoop();
        if (tSlowTimer) clearInterval(tSlowTimer);
        tSlowTimer = setInterval(() => {
          if (Date.now() >= tSlowUntil) {
            clearInterval(tSlowTimer);
            tSlowTimer = null;
            startTetrisLoop();
          }
          updateShopUI();
        }, 500);
        showBannerText('❄️ SLOW-MO', es ? '50% más lento por 15s' : '50% slower for 15s', '#7dd3fc', '1.1rem');
      } else if (sk.id === 'mirror') {
        pushBoardSnapshot();
        tBoard = tBoard.map(row => row.slice().reverse());
        showBannerText('🪞 MIRROR', es ? 'Tablero invertido' : 'Board flipped', '#c084fc', '1.05rem');
      } else if (sk.id === 'rewind') {
        const steps = Math.min(5, tBoardHistory.length);
        if (steps === 0) {
          tCoins += sk.cost;
          showBannerText('⏪', es ? 'Sin historial aún' : 'No history yet', '#fb7185', '0.95rem');
        } else {
          let snap = null;
          for (let i = 0; i < steps; i++) snap = tBoardHistory.pop();
          if (snap) {
            tBoard = snap.board;
            tScore = snap.score;
            tLines = snap.lines;
            tLevel = snap.level;
            showBannerText('⏪ REWIND', es ? `-${steps} jugadas` : `Rewound ${steps} moves`, '#38bdf8', '1.05rem');
          }
        }
      } else if (sk.id === 'classic30') {
        tClassicCalmLeft += 30;
        showBannerText('🧘 CLASSIC', es ? 'Próximas 30 fichas clásicas' : 'Next 30 pieces classic', '#4ade80', '1.05rem');
      } else if (sk.id === 'compact') {
        pushBoardSnapshot();
        for (let r = Math.max(0, tRows - 5); r < tRows; r++) {
          const blocks = tBoard[r].filter(Boolean);
          tBoard[r] = [...blocks, ...Array(tCols - blocks.length).fill(null)];
        }
        showBannerText('🌪️ COMPACT', es ? 'Fondo compactado' : 'Bottom compacted', '#22d3ee', '1.05rem');
      } else if (sk.id === 'gold') {
        tGoldMult = Math.min(4, tGoldMult * 2);
        tGoldClearsLeft += 5;
        showBannerText(`⭐ ×${tGoldMult}`, es ? 'Bonus oro activo (5 limpiezas)' : 'Gold bonus active (5 clears)', '#fde047', '1.1rem');
      } else if (sk.id === 'gravity') {
        pushBoardSnapshot();
        tClearFromAid = true;
        applyGravityCrush();
        showBannerText('🧲 GRAVITY', es ? 'Huecos eliminados' : 'Holes crushed!', '#fb923c', '1.1rem');
      } else if (sk.id === 'reset') {
        pushBoardSnapshot();
        tBoard = Array.from({ length: tRows }, () => Array(tCols).fill(null));
        tHint = null;
        showBannerText('💥 TOTAL CLEAN', es ? '¡Tablero limpio!' : 'Board cleaned!', '#fb7185', '1.3rem');
      }

      updateTetrisHud();
      updateShopUI();
      if (!tPaused && !tOver) startTetrisLoop();
      tDraw();
    }

    function getSkillTargetCells(skill, tr, tc) {
      const cells = [];
      if (!skill) return cells;
      if (skill.id === 'cross1' || skill.id === 'cross3' || skill.id === 'cross5') {
        const half = skill.id === 'cross5' ? 2 : (skill.id === 'cross3' ? 1 : 0);
        for (let r = tr - half; r <= tr + half; r++) if (r >= 0 && r < tRows) for (let c = 0; c < tCols; c++) cells.push([r, c]);
        for (let c = tc - half; c <= tc + half; c++) if (c >= 0 && c < tCols) for (let r = 0; r < tRows; r++) {
          if (Math.abs(r - tr) > half) cells.push([r, c]);
        }
      } else if (skill.id === 'bomb3' || skill.id === 'bomb5' || skill.id === 'bomb7') {
        const rad = skill.id === 'bomb7' ? 3 : (skill.id === 'bomb5' ? 2 : 1);
        for (let r = tr - rad; r <= tr + rad; r++) for (let c = tc - rad; c <= tc + rad; c++) {
          if (r >= 0 && r < tRows && c >= 0 && c < tCols) cells.push([r, c]);
        }
      } else if (skill.id === 'color') {
        const colVal = tBoard[tr] && tBoard[tr][tc];
        if (colVal) {
          for (let r = 0; r < tRows; r++) for (let c = 0; c < tCols; c++) {
            if (tBoard[r][c] === colVal) cells.push([r, c]);
          }
        }
      }
      return cells;
    }

    function handleBoardClickForSkill(r, c) {
      if (!tActiveSkill || r < 0 || r >= tRows || c < 0 || c >= tCols) return;
      const sk = tActiveSkill;
      if (sk.kind === 'paint') {
        if (tBoard[r][c]) return;
        const idx = sk.selected.findIndex(([sr, sc]) => sr === r && sc === c);
        if (idx >= 0) sk.selected.splice(idx, 1);
        else sk.selected.push([r, c]);
        updateAimBanner();
        if (sk.selected.length >= (sk.targetCount || 10)) {
          pushBoardSnapshot();
          for (const [sr, sc] of sk.selected) tBoard[sr][sc] = '#facc15';
          tActiveSkill = null;
          if (tAimBannerEl) tAimBannerEl.style.display = 'none';
          tClearFromAid = true;
          const cleared = checkAndClearFullRows();
          if (!cleared && !tPaused && !tOver) startTetrisLoop();
          updateShopUI();
        }
        tDraw();
        return;
      }
      if (sk.kind === 'erase') {
        if (!tBoard[r][c]) return;
        const idx = sk.selected.findIndex(([sr, sc]) => sr === r && sc === c);
        if (idx >= 0) sk.selected.splice(idx, 1);
        else sk.selected.push([r, c]);
        updateAimBanner();
        if (sk.selected.length >= (sk.targetCount || 10)) {
          pushBoardSnapshot();
          for (const [sr, sc] of sk.selected) tBoard[sr][sc] = null;
          tActiveSkill = null;
          if (tAimBannerEl) tAimBannerEl.style.display = 'none';
          if (!tPaused && !tOver) startTetrisLoop();
          updateShopUI();
        }
        tDraw();
        return;
      }
      if (sk.kind === 'pickRows') {
        const idx = sk.selected.indexOf(r);
        if (idx >= 0) sk.selected.splice(idx, 1);
        else sk.selected.push(r);
        updateAimBanner();
        if (sk.selected.length >= sk.targetCount) {
          pushBoardSnapshot();
          clearRowsAndCompact(sk.selected);
          tActiveSkill = null;
          if (tAimBannerEl) tAimBannerEl.style.display = 'none';
          if (tCanvas) { tCanvas.classList.remove('shake'); void tCanvas.offsetWidth; tCanvas.classList.add('shake'); }
          if (!tPaused && !tOver) startTetrisLoop();
          updateTetrisHud();
          updateShopUI();
        }
        tDraw();
        return;
      }
      if (sk.kind === 'pickCols') {
        const idx = sk.selected.indexOf(c);
        if (idx >= 0) sk.selected.splice(idx, 1);
        else sk.selected.push(c);
        updateAimBanner();
        if (sk.selected.length >= sk.targetCount) {
          pushBoardSnapshot();
          clearCols(sk.selected);
          tActiveSkill = null;
          if (tAimBannerEl) tAimBannerEl.style.display = 'none';
          if (tCanvas) { tCanvas.classList.remove('shake'); void tCanvas.offsetWidth; tCanvas.classList.add('shake'); }
          if (!tPaused && !tOver) startTetrisLoop();
          updateTetrisHud();
          updateShopUI();
        }
        tDraw();
        return;
      }
      if (sk.kind === 'pickFillRows') {
        const idx = sk.selected.indexOf(r);
        if (idx >= 0) sk.selected.splice(idx, 1);
        else sk.selected.push(r);
        updateAimBanner();
        if (sk.selected.length >= sk.targetCount) {
          pushBoardSnapshot();
          const chosenCount = sk.selected.length;
          fillRowsAndClear(sk.selected);
          tActiveSkill = null;
          if (tAimBannerEl) tAimBannerEl.style.display = 'none';
          showBannerText('📏 FILL', isEs() ? `${chosenCount} fila(s) llenada(s) y borrada(s)` : `${chosenCount} row(s) filled & cleared`, '#2dd4bf', '1.05rem');
          if (tCanvas) { tCanvas.classList.remove('shake'); void tCanvas.offsetWidth; tCanvas.classList.add('shake'); }
          if (!tPaused && !tOver) startTetrisLoop();
          updateTetrisHud();
          updateShopUI();
        }
        tDraw();
        return;
      }
      if (sk.kind === 'pickFillCols') {
        const idx = sk.selected.indexOf(c);
        if (idx >= 0) sk.selected.splice(idx, 1);
        else sk.selected.push(c);
        updateAimBanner();
        if (sk.selected.length >= sk.targetCount) {
          pushBoardSnapshot();
          const chosenCount = sk.selected.length;
          fillColsSolid(sk.selected);
          tActiveSkill = null;
          if (tAimBannerEl) tAimBannerEl.style.display = 'none';
          showBannerText('📐 FILL', isEs() ? `${chosenCount} columna(s) llenada(s)` : `${chosenCount} column(s) filled`, '#38bdf8', '1.05rem');
          if (tCanvas) { tCanvas.classList.remove('shake'); void tCanvas.offsetWidth; tCanvas.classList.add('shake'); }
          if (!tPaused && !tOver) startTetrisLoop();
          updateTetrisHud();
          updateShopUI();
        }
        tDraw();
        return;
      }
      if (sk.kind === 'pickShiftRows') {
        const idx = sk.selected.indexOf(r);
        if (idx >= 0) sk.selected.splice(idx, 1);
        else sk.selected.push(r);
        updateAimBanner();
        if (sk.selected.length >= sk.targetCount) {
          pushBoardSnapshot();
          const chosenCount = sk.selected.length;
          const dir = sk.dir || 'left';
          shiftRowsToSide(sk.selected, dir);
          tActiveSkill = null;
          if (tAimBannerEl) tAimBannerEl.style.display = 'none';
          showBannerText(
            dir === 'right' ? '➡️ MAGNET' : '⬅️ MAGNET',
            isEs()
              ? `${chosenCount} fila(s) alineadas a la ${dir === 'right' ? 'derecha' : 'izquierda'}`
              : `${chosenCount} row(s) pulled ${dir}`,
            '#fb923c',
            '1.05rem'
          );
          if (!tPaused && !tOver) startTetrisLoop();
          updateTetrisHud();
          updateShopUI();
        }
        tDraw();
        return;
      }

      // Aim skills
      pushBoardSnapshot();
      const cells = getSkillTargetCells(sk, r, c);
      if (sk.id === 'color' && cells.length === 0) {
        showBannerText('🌈', isEs() ? 'Toca un bloque con color' : 'Click a colored block', '#e879f9', '0.95rem');
        return;
      }
      if (sk.id === 'row1' || sk.id === 'row3' || sk.id === 'row5') {
        const half = sk.id === 'row5' ? 2 : (sk.id === 'row3' ? 1 : 0);
        const rowsToDrop = [];
        for (let rr = r - half; rr <= r + half; rr++) if (rr >= 0 && rr < tRows) rowsToDrop.push(rr);
        clearRowsAndCompact(rowsToDrop);
      } else {
        for (const [rr, cc] of cells) tBoard[rr][cc] = null;
      }
      tActiveSkill = null;
      if (tAimBannerEl) tAimBannerEl.style.display = 'none';
      if (tCanvas) { tCanvas.classList.remove('shake'); void tCanvas.offsetWidth; tCanvas.classList.add('shake'); }
      if (!tPaused && !tOver) startTetrisLoop();
      updateTetrisHud();
      updateShopUI();
      if (!tPaused && !tOver) startTetrisLoop();
      tDraw();
    }

    const getTheme = () => TETRIS_THEMES[currentThemeKey] || TETRIS_THEMES.neon;
    const isTetrisMode = (mode) => mode === 'tetris' || mode === 'supertetris';
    const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const normalizeMode = (raw) => {
      if (raw === 'random') return pickRandom(['supertetris', 'tetris']);
      if (raw === 'classic' || raw === 'tetris') return 'tetris';
      return 'supertetris';
    };
    const normalizeDifficulty = (raw) => {
      if (raw === 'random') return pickRandom([1, 2, 3, 4, 5, 6, 7]);
      const n = parseInt(raw, 10);
      return (n >= 1 && n <= 7) ? n : 1;
    };
    const normalizeTheme = (raw) => {
      const keys = Object.keys(TETRIS_THEMES);
      if (raw === 'random') return pickRandom(keys);
      return TETRIS_THEMES[raw] ? raw : currentThemeKey;
    };
    const normalizeSize = (raw) => {
      if (raw === 'random') return pickRandom(TETRIS_SIZES);
      return BOARD_SIZE_MULT[raw] ? raw : (tetrisDiffSelect ? tetrisDiffSelect.value : '30x20');
    };

    function syncActiveColors() {
      const theme = getTheme();
      const classic = theme.classicColors || CLASSIC_COLORS;
      tActiveColors = currentGameMode === 'supertetris'
        ? [...classic, ...CRAZY_PIECES.map(p => p.color)]
        : [...classic];
    }

    function applyTheme(themeKey) {
      currentThemeKey = TETRIS_THEMES[themeKey] ? themeKey : 'neon';
      if (stageEl) stageEl.dataset.theme = currentThemeKey;
      if (tetrisThemeSelect) tetrisThemeSelect.value = currentThemeKey;
      syncActiveColors();
      renderNextQueue();
      tDraw();
    }

    const isEs = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
    const getTexts = () => isEs() ? {
      nextSingle: 'Siguiente (1)',
      nextMulti: (n) => `Siguientes (${n})`,
      hidden: 'Ocultas',
      secLevel: '🏆 Nivel y Puntaje',
      level: '🏆 Nivel',
      score: '💎 Puntaje',
      lines: '📏 Líneas',
      pausedBadge: '⏸ En pausa',
      secSummary: '📊 Resumen',
      s1: 'Sencillas', s2: 'Dobles', s3: 'Triples', s4: 'Tetris',
      s5: 'Quíntuples', s6: 'Hexaplex', s7: 'Súper Tetris', s8: 'Mega Tetris', s9: 'Ultra Tetris',
      secControls: '🎮 Controles',
      secExtra: '⚡ Controles Extras',
      rotTitle: 'Rotar (↑)',
      leftTitle: 'Izquierda (←)',
      downTitle: 'Bajar (↓)',
      rightTitle: 'Derecha (→)',
      fastLeftTitle: 'Todo a la izquierda',
      fastRightTitle: 'Todo a la derecha',
      dropTitle: 'Caer instantáneo (Espacio)',
      pause: '⏸ Pausa',
      resume: '▶ Reanudar',
      continueBtn: '▶ Continuar',
      pausedOverlay: '⏸ En pausa',
      hint: '💡 Hint',
      autoBtn: '💡 Mostrar Solución',
      autoActive: (t) => `⏹ Resolviendo → Nv.${t}`,
      titleSuper: '✨ Ultra Tetris',
      titleClassic: '🧱 Tetris Clásico',
      sizeTitle: 'Tamaño de Tablero (Alto × Ancho)',
      themeTitle: 'Tema visual',
      sizeLabel: 'Tamaño:',
      themeLabel: 'Tema:',
      extraToggleOff: '⚡ Controles Extras: OFF',
      extraToggleOn: '⚡ Controles Extras: ON',
      summaryToggleOff: '📊 Resumen: OFF',
      summaryToggleOn: '📊 Resumen: ON',
      ghostToggleOff: '👻 Sombra Guía: OFF',
      ghostToggleOn: '👻 Sombra Guía: ON',
      nextHintToggleOff: '🔮 Próximas: OFF',
      nextHintToggleOn: '🔮 Próximas: ON',
      codesToggleOff: '🔑 Claves: OFF',
      codesToggleOn: '🔑 Claves: ON',
      summaryManual: 'Manual',
      summaryAssisted: 'Asist.',
      aidCreditsOff: '🪙 Créditos Auto: OFF',
      aidCreditsOn: '🪙 Créditos Auto: ON'
    } : {
      nextSingle: 'Next (1)',
      nextMulti: (n) => `Next (${n})`,
      hidden: 'Hidden',
      secLevel: '🏆 Level & Score',
      level: '🏆 Level',
      score: '💎 Score',
      lines: '📏 Lines',
      pausedBadge: '⏸ Paused',
      secSummary: '📊 Game Summary',
      s1: 'Singles', s2: 'Doubles', s3: 'Triples', s4: 'Tetris',
      s5: 'Quintuples', s6: 'Hexaplex', s7: 'Super Tetris', s8: 'Mega Tetris', s9: 'Ultra Tetris',
      secControls: '🎮 Controls',
      secExtra: '⚡ Extra Controls',
      rotTitle: 'Rotate (↑)',
      leftTitle: 'Left (←)',
      downTitle: 'Down (↓)',
      rightTitle: 'Right (→)',
      fastLeftTitle: 'Move all left',
      fastRightTitle: 'Move all right',
      dropTitle: 'Hard drop (Space)',
      pause: '⏸ Pause',
      resume: '▶ Resume',
      continueBtn: '▶ Continue',
      pausedOverlay: '⏸ Paused',
      hint: '💡 Hint',
      autoBtn: '💡 Show Solution',
      autoActive: (t) => `⏹ Solving → Lv.${t}`,
      titleSuper: '✨ Ultra Tetris',
      titleClassic: '🧱 Classic Tetris',
      sizeTitle: 'Board Size (Height × Width)',
      themeTitle: 'Visual Theme',
      sizeLabel: 'Size:',
      themeLabel: 'Theme:',
      extraToggleOff: '⚡ Extra Controls: OFF',
      extraToggleOn: '⚡ Extra Controls: ON',
      summaryToggleOff: '📊 Game Summary: OFF',
      summaryToggleOn: '📊 Game Summary: ON',
      ghostToggleOff: '👻 Ghost Piece: OFF',
      ghostToggleOn: '👻 Ghost Piece: ON',
      nextHintToggleOff: '🔮 Next Pieces: OFF',
      nextHintToggleOn: '🔮 Next Pieces: ON',
      codesToggleOff: '🔑 Codes: OFF',
      codesToggleOn: '🔑 Codes: ON',
      summaryManual: 'Manual',
      summaryAssisted: 'Assisted',
      aidCreditsOff: '🪙 Auto Credits: OFF',
      aidCreditsOn: '🪙 Auto Credits: ON'
    };

    function getEffectiveNextCount() {
      if (tDifficulty >= 4) {
        return showNextHint ? (NEXT_HINT_COUNT_BY_DIFF[tDifficulty] || 0) : 0;
      }
      return NEXT_COUNT_BY_DIFF[tDifficulty] ?? 3;
    }

    function updateCodesCardUI() {
      const card = qs('tetrisCodesCard');
      if (!card) return;
      const isSuper = currentGameMode === 'supertetris';
      card.style.display = (isSuper && showCodesHint) ? 'flex' : 'none';
      if (!isSuper || !showCodesHint) return;
      const es = isEs();
      card.innerHTML = `
        <h4 class="tetris-section-title">${es ? '🔑 Claves Secretas' : '🔑 Secret Codes'}</h4>
        <div class="tetris-code-item${tKonamiUsed ? ' used' : ''}" data-code-id="konami" title="${es ? 'Clic para activar' : 'Click to activate'}">
          <span class="tetris-code-name"><span>💰 ${es ? 'Créditos Bonus' : 'Bonus Credits'}</span><span>${tKonamiUsed ? '✅' : '🔒'}</span></span>
          <span class="tetris-code-seq">↑ ↑ ↓ ↓ ← → ← → ≪ ≫ ≪ ≫ ⤓</span>
        </div>
        <div class="tetris-code-item${tRouletteCodeUsed ? ' used' : ''}" data-code-id="roulette50" title="${es ? 'Clic para activar' : 'Click to activate'}">
          <span class="tetris-code-name"><span>🎰 ${es ? 'Ruleta c/50 lín.' : 'Roulette / 50L'}</span><span>${tRouletteCodeUsed ? '✅' : '🔒'}</span></span>
          <span class="tetris-code-seq">↑ ↓ → ← ≪ ≫ ⤓</span>
        </div>
        <div class="tetris-code-item${tFastMegaCodeUsed ? ' used' : ''}" data-code-id="fastMega" title="${es ? 'Clic para activar' : 'Click to activate'}">
          <span class="tetris-code-name"><span>👑 ${es ? 'Mega Ruleta' : 'Mega Roulette'}</span><span>${tFastMegaCodeUsed ? '✅' : '🔒'}</span></span>
          <span class="tetris-code-seq">≪ ≪ ≪ ≫ ≫ ≫ ⤓ ⤓ ⤓</span>
        </div>
        <div class="tetris-code-item${tPiecesRouletteCodeUsed ? ' used' : ''}" data-code-id="pieces100" title="${es ? 'Clic para activar' : 'Click to activate'}">
          <span class="tetris-code-name"><span>🧩 ${es ? 'Ruleta 350/700/1000' : 'Wheel 350/700/1000'}</span><span>${tPiecesRouletteCodeUsed ? '✅' : '🔒'}</span></span>
          <span class="tetris-code-seq">≫ ≫ ≫ ≪ ≪ ≪ ⤓ ⤓ ⤓</span>
        </div>
      `;
      card.querySelectorAll('[data-code-id]').forEach(el => {
        el.addEventListener('click', () => activateSecretCode(el.dataset.codeId));
      });
    }

    function syncSectionVisibility() {
      const tx = getTexts();
      const nextSec = qs('tetrisSecNext');
      const markersSec = qs('tetrisSecMarkers');
      const extraSec = qs('tetrisSecExtraControls');
      const isHintDiff = tDifficulty >= 4;
      if (nextSec) nextSec.style.display = (!isHintDiff || showNextHint) ? '' : 'none';
      if (markersSec) markersSec.style.display = '';
      if (extraSec) extraSec.style.display = showExtraControls ? '' : 'none';
      if (codesHintToggleBtn) {
        const isSuper = currentGameMode === 'supertetris';
        codesHintToggleBtn.style.display = isSuper ? '' : 'none';
        codesHintToggleBtn.textContent = showCodesHint ? tx.codesToggleOn : tx.codesToggleOff;
        codesHintToggleBtn.classList.toggle('active', showCodesHint);
        codesHintToggleBtn.setAttribute('aria-pressed', showCodesHint ? 'true' : 'false');
      }
      updateCodesCardUI();
      if (nextHintToggleBtn) {
        nextHintToggleBtn.style.display = isHintDiff ? '' : 'none';
        nextHintToggleBtn.textContent = showNextHint ? tx.nextHintToggleOn : tx.nextHintToggleOff;
        nextHintToggleBtn.classList.toggle('active', showNextHint);
        nextHintToggleBtn.setAttribute('aria-pressed', showNextHint ? 'true' : 'false');
      }
      if (extraCtrlToggleBtn) {
        extraCtrlToggleBtn.textContent = showExtraControls ? tx.extraToggleOn : tx.extraToggleOff;
        extraCtrlToggleBtn.classList.toggle('active', showExtraControls);
        extraCtrlToggleBtn.setAttribute('aria-pressed', showExtraControls ? 'true' : 'false');
      }
      if (ghostToggleBtn) {
        ghostToggleBtn.textContent = showGhostPiece ? tx.ghostToggleOn : tx.ghostToggleOff;
        ghostToggleBtn.classList.toggle('active', showGhostPiece);
        ghostToggleBtn.setAttribute('aria-pressed', showGhostPiece ? 'true' : 'false');
      }
      if (aidCreditsToggleBtn) {
        aidCreditsToggleBtn.textContent = allowAidCredits ? tx.aidCreditsOn : tx.aidCreditsOff;
        aidCreditsToggleBtn.classList.toggle('active', allowAidCredits);
        aidCreditsToggleBtn.setAttribute('aria-pressed', allowAidCredits ? 'true' : 'false');
      }
    }

    function applyTranslations() {
      const tx = getTexts();
      const setTxt = (id, val) => { const el = qs(id); if (el) el.textContent = val; };
      const setTitle = (id, val) => { const el = qs(id); if (el) el.title = val; };
      setTxt('ttSecLevelTitle', tx.secLevel);
      setTxt('ttLblLevel', tx.level);
      setTxt('ttLblScore', tx.score);
      setTxt('ttLblLines', tx.lines);
      setTxt('ttLblZone', isEs() ? '🗺 Zona' : '🗺 Zone');
      setTxt('ttLblPieces', isEs() ? '🧩 Fichas' : '🧩 Pieces');
      setTxt('ttLblMoves', isEs() ? '👣 Movs' : '👣 Moves');
      setTxt('ttPauseBadge', tx.pausedBadge);
      setTxt('ttSecSummaryTitle', tx.secSummary);
      setTxt('ttLblManual', tx.summaryManual);
      setTxt('ttLblAssisted', tx.summaryAssisted);
      setTxt('ttLblS1', tx.s1);
      setTxt('ttLblS2', tx.s2);
      setTxt('ttLblS3', tx.s3);
      setTxt('ttLblS4', tx.s4);
      setTxt('ttLblS5', tx.s5);
      setTxt('ttLblS6', tx.s6);
      setTxt('ttLblS7', tx.s7);
      setTxt('ttLblS8', tx.s8);
      setTxt('ttLblS9', tx.s9);
      setTxt('ttSecControlsTitle', tx.secControls);
      setTxt('ttSecExtraTitle', tx.secExtra);
      setTitle('tRotBtn', tx.rotTitle);
      setTitle('tLeftBtn', tx.leftTitle);
      setTitle('tDownBtn', tx.downTitle);
      setTitle('tRightBtn', tx.rightTitle);
      setTitle('tFastLeftBtn', tx.fastLeftTitle);
      setTitle('tFastRightBtn', tx.fastRightTitle);
      setTitle('tDropBtn', tx.dropTitle);
      setTitle('tetrisDiffSelect', tx.sizeTitle);
      setTitle('tetrisThemeSelect', tx.themeTitle);
      setTxt('tetrisSizeLabel', tx.sizeLabel);
      setTxt('tetrisThemeLabel', tx.themeLabel);
      setTxt('ttPausedOverlayTxt', tx.pausedOverlay);
      setTxt('resumeOverlayBtn', tx.continueBtn);
      if (autoSuperBtn) {
        autoSuperBtn.textContent = (tAutoSuper && tAutoTargetLevel)
          ? tx.autoActive(tAutoTargetLevel)
          : tx.autoBtn;
      }
      syncSectionVisibility();
      renderNextQueue();
      updateTitle();
    }

    function updateTitle() {
      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'tetris') {
        const tx = getTexts();
        titleEl.textContent = currentGameMode === 'supertetris' ? tx.titleSuper : tx.titleClassic;
      }
    }

    function getSpeedForLevel(lvl) {
      const base = BASE_SPEED_BY_DIFF[tDifficulty] || 1400;
      const step = SPEED_STEP_PER_TIER[tDifficulty] || 45;
      const tier = Math.floor(Math.max(0, lvl) / 10);
      let ms = Math.max(120, Math.round(base - tier * step));
      if (Date.now() < tSlowUntil) ms = Math.round(ms * 2);
      return ms;
    }

    function applyPrefillForDifficulty() {
      const ratio = PREFILL_RATIO_BY_DIFF[tDifficulty] || 0;
      if (ratio <= 0) return;
      const prefillRows = Math.min(tRows - 4, Math.max(1, Math.round(tRows * ratio)));
      const palette = getTheme().prefillPalette;

      const easeFactor = ratio * 0.5;
      const holeRatio = Math.min(0.65, 0.22 * (1 + easeFactor));
      const alignChance = Math.min(0.75, 0.20 + easeFactor * 0.90);

      let prevHoles = [];
      for (let r = tRows - prefillRows; r < tRows; r++) {
        const holes = new Set();
        const targetHoles = Math.min(tCols - 1, Math.max(2, Math.round(tCols * holeRatio)));
        if (prevHoles.length > 0) {
          for (const hCol of prevHoles) {
            if (holes.size >= targetHoles) break;
            if (Math.random() < alignChance) holes.add(hCol);
          }
        }
        while (holes.size < targetHoles) holes.add(Math.floor(Math.random() * tCols));
        for (let c = 0; c < tCols; c++) {
          if (!holes.has(c)) tBoard[r][c] = palette[Math.floor(Math.random() * palette.length)];
        }
        prevHoles = Array.from(holes);
      }
    }

    function stopTetris() {
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      if (tAutoTimer) { clearInterval(tAutoTimer); tAutoTimer = null; }
      if (tFlashTimer) { clearInterval(tFlashTimer); tFlashTimer = null; }
      if (tSlowTimer) { clearInterval(tSlowTimer); tSlowTimer = null; }
    }

    function startTetrisLoop() {
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      if (tOver || tPaused || !isTetrisMode(currentGameMode) || tPickerOpen || tActiveSkill) return;
      tTimer = setInterval(() => tMove(0, 1), getSpeedForLevel(tLevel));
    }

    function getLineStatsSummary() {
      return `1L:${tLineStats.s1} | 2L:${tLineStats.s2} | 3L:${tLineStats.s3} | T:${tLineStats.s4} | 5L:${tLineStats.s5} | 6L:${tLineStats.s6} | ST:${tLineStats.s7} | MT:${tLineStats.s8} | UT:${tLineStats.s9}`;
    }

    function updateTetrisHud() {
      const setTxt = (id, val) => { const el = qs(id); if (el) el.textContent = String(val); };
      setTxt('ttLvlVal', `${tLevel}/${MAX_LEVEL}`);
      setTxt('ttZoneVal', `${getZoneForLevel(tLevel)}`);
      setTxt('ttScoreVal', tScore.toLocaleString());
      setTxt('ttLinesVal', tLines);
      setTxt('ttPiecesVal', tPiecesPlayed.toLocaleString());
      setTxt('ttMovesVal', tMovesMade.toLocaleString());
      const fmtStat = (k) => `<span class="stat-real">${tLineStats[k]}</span><span class="stat-sep">/</span><span class="stat-assist">${tLineStatsAssisted[k]}</span>`;
      const setStatHtml = (id, k) => { const el = qs(id); if (el) el.innerHTML = fmtStat(k); };
      setStatHtml('ttS1Val', 's1');
      setStatHtml('ttS2Val', 's2');
      setStatHtml('ttS3Val', 's3');
      setStatHtml('ttS4Val', 's4');
      setStatHtml('ttS5Val', 's5');
      setStatHtml('ttS6Val', 's6');
      setStatHtml('ttS7Val', 's7');
      setStatHtml('ttS8Val', 's8');
      setStatHtml('ttS9Val', 's9');
      if (pauseBadgeEl) pauseBadgeEl.classList.toggle('show', Boolean(tPaused));
      updateShopUI();
    }

    function showBannerText(label, sub, color = '#38bdf8', fontSize = '1.25rem') {
      if (!comboOverlay) return;
      const banner = document.createElement('div');
      banner.className = 'combo-banner';
      banner.style.color = color;
      banner.style.fontSize = fontSize;
      banner.innerHTML = `${label}<span class="combo-sub">${sub}</span>`;
      comboOverlay.innerHTML = '';
      comboOverlay.appendChild(banner);
      setTimeout(() => { if (banner.parentNode) banner.remove(); }, 1250);
    }

    function getBoardSizeMultiplier() {
      return BOARD_SIZE_MULT[`${tRows}x${tCols}`] || 1;
    }

    function getTetrisClearPoints(count, diff = tDifficulty) {
      const baseTable = { 1: 1, 2: 2, 3: 5, 4: 10, 5: 15, 6: 20 };
      const base = count >= 9 ? 60 : (count === 8 ? 45 : (count === 7 ? 30 : (baseTable[count] || 0)));
      return base * (diff || 1) * getBoardSizeMultiplier();
    }

    function spawnSuperTetrisStars(starCount = 28) {
      const host = tCanvas ? tCanvas.parentElement : null;
      if (!host) return;
      const layer = document.createElement('div');
      layer.className = 'tt-star-layer';
      const glyphs = starCount > 32
        ? ['💎', '⭐', '✨', '🌟', '💫', '👑', '🌌']
        : ['⭐', '✨', '🌟', '💫', '👑'];
      const colors = ['#fde047', '#f472b6', '#38bdf8', '#e879f9', '#fbbf24', '#ffffff'];
      const count = starCount;
      for (let i = 0; i < count; i++) {
        const el = document.createElement('span');
        el.className = 'tt-star-particle';
        el.textContent = glyphs[i % glyphs.length];
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
        const dist = 90 + Math.random() * 190;
        el.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
        el.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist)}px`);
        el.style.setProperty('--rot', `${Math.round((Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360))}deg`);
        el.style.setProperty('--dur', `${(1.0 + Math.random() * 0.65).toFixed(2)}s`);
        el.style.fontSize = `${(1.0 + Math.random() * 1.1).toFixed(2)}rem`;
        el.style.color = colors[i % colors.length];
        el.style.left = `${45 + (Math.random() - 0.5) * 14}%`;
        el.style.top = `${45 + (Math.random() - 0.5) * 14}%`;
        layer.appendChild(el);
      }
      host.appendChild(layer);
      setTimeout(() => { if (layer.parentNode) layer.remove(); }, 1850);
    }

    function playTetrisTierSound(count) {
      if (App.state && (App.state.soundEnabled === false || App.state.sfxEnabled === false)) return;
      const sfxVol = (App.state && typeof App.state.sfxVolume === 'number') ? App.state.sfxVolume : 0.75;
      if (sfxVol <= 0.001) return;
      const audio = App.core && App.core.audio;
      if (!audio || typeof audio.ensureAudioContext !== 'function') return;
      const ctx = audio.ensureAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (_) {}
      }
      const now = ctx.currentTime;

      const scheduleNote = (freq, start, dur, vol, type, endFreq = null, lpFreq = null) => {
        const scaledVol = Math.max(0.0001, vol * sfxVol);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + start);
        if (endFreq !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + start + dur);
        }
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.linearRampToValueAtTime(scaledVol, now + start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

        if (lpFreq) {
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(lpFreq, now + start);
          osc.connect(filter);
          filter.connect(gain);
        } else {
          osc.connect(gain);
        }
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      };

      if (count >= 9) {
        // Ultra Tetris (9+L): Cosmic Diamond Grand Finale (D major, 2-octave cascade + sub punch)
        scheduleNote(73.42, 0.0, 0.48, 0.22, 'sine', 36.71);
        const cascade = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66, 1479.98];
        cascade.forEach((f, i) => {
          scheduleNote(f, 0.04 + i * 0.055, 0.42, 0.10, 'triangle');
          scheduleNote(f * 2, 0.06 + i * 0.055, 0.26, 0.045, 'sine');
        });
        [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66].forEach((f) => {
          scheduleNote(f, 0.50, 0.95, 0.055, 'sawtooth', null, 2400);
          scheduleNote(f * 1.003, 0.52, 0.90, 0.045, 'triangle');
        });
      } else if (count === 8) {
        // Mega Tetris (8L): Electric Cosmic Pulse (E major — distinct from F/G/A/C/D)
        scheduleNote(82.41, 0.0, 0.36, 0.19, 'triangle', 41.20);
        scheduleNote(164.81, 0.12, 0.22, 0.08, 'sine');
        const notes = [329.63, 415.30, 493.88, 659.25, 830.61, 987.77];
        notes.forEach((f, i) => {
          scheduleNote(f, 0.04 + i * 0.06, 0.36, 0.09, 'triangle');
          scheduleNote(f * 2, 0.06 + i * 0.06, 0.22, 0.038, 'sine');
        });
        [659.25, 987.77, 1318.51].forEach((f) => {
          scheduleNote(f, 0.44, 0.70, 0.048, 'sine');
        });
      } else if (count === 7) {
        // Super Tetris (7-8L): Heroic Brass Fanfare (C major stab + sparkle)
        scheduleNote(130.81, 0.0, 0.30, 0.18, 'triangle', 65.41);
        [261.63, 329.63, 392.0, 523.25].forEach((f) => {
          scheduleNote(f, 0.02, 0.26, 0.06, 'sawtooth', null, 1800);
        });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          scheduleNote(f, 0.22 + i * 0.075, 0.42, 0.10, 'triangle');
          scheduleNote(f * 1.5, 0.24 + i * 0.075, 0.22, 0.035, 'sine');
        });
        [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
          scheduleNote(f, 0.52, 0.55, 0.045, 'sine');
        });
      } else if (count === 6) {
        // Hexaplex (6L): Crystalline Bell Sweep (A major pentatonic chimes)
        const notes = [440.0, 554.37, 659.25, 880.0, 1108.73, 1318.51];
        notes.forEach((f, i) => {
          scheduleNote(f, i * 0.065, 0.42, 0.09, 'sine');
          scheduleNote(f * 2, i * 0.065, 0.20, 0.03, 'triangle');
        });
      } else if (count === 5) {
        // Quintuple (5L): Energetic Rising Synth Triad (G major filtered saw + pop)
        const notes = [392.0, 493.88, 587.33, 783.99];
        notes.forEach((f, i) => {
          scheduleNote(f, i * 0.06, 0.22, 0.075, 'sawtooth', null, 1500);
        });
        scheduleNote(1174.66, 0.25, 0.28, 0.08, 'triangle');
      } else if (count === 4) {
        // Tetris (4L): Crisp Retro Arcade Arpeggio (F major pluck)
        const notes = [349.23, 440.0, 523.25, 698.46];
        notes.forEach((f, i) => {
          scheduleNote(f, i * 0.055, 0.16, 0.065, i === 3 ? 'triangle' : 'square', null, 1400);
        });
      }
    }

    function showComboBanner(count) {
      const es = isEs();
      let label = '', color = '#38bdf8', fontSize = '1.2rem';
      if (count === 1)      { label = es ? '🔹 ¡LÍNEA!' : '🔹 SINGLE!';              color = '#38bdf8'; fontSize = '1.05rem'; }
      else if (count === 2) { label = es ? '💚 ¡DOBLE COMBO!' : '💚 DOUBLE COMBO!';   color = '#22c55e'; fontSize = '1.2rem'; }
      else if (count === 3) { label = es ? '⭐ ¡TRIPLE COMBO!' : '⭐ TRIPLE COMBO!';  color = '#facc15'; fontSize = '1.35rem'; }
      else if (count === 4) { label = es ? '🔥 ¡TETRIS!' : '🔥 TETRIS!';              color = '#fb923c'; fontSize = '1.5rem'; }
      else if (count === 5) { label = es ? '🚀 ¡PENTA COMBO!' : '🚀 QUINTUPLE!';      color = '#f43f5e'; fontSize = '1.6rem'; }
      else if (count === 6) { label = es ? '🌟 ¡HEXA COMBO!' : '🌟 HEXAPLEX!';        color = '#c084fc'; fontSize = '1.65rem'; }
      else if (count >= 9)  { label = es ? '💎 ¡ULTRA TETRIS!' : '💎 ULTRA TETRIS!';  color = '#fde047'; fontSize = '1.95rem'; }
      else if (count === 8) { label = es ? '🪐 ¡MEGA TETRIS!' : '🪐 MEGA TETRIS!';    color = '#38bdf8'; fontSize = '1.85rem'; }
      else                  { label = es ? '👑 ¡SÚPER TETRIS!' : '👑 SUPER TETRIS!';  color = '#e879f9'; fontSize = '1.75rem'; }

      const pts = getTetrisClearPoints(count, tDifficulty);
      showBannerText(
        label,
        es
          ? `${count} ${count === 1 ? 'línea eliminada' : 'líneas al tiempo'} • +${pts} pts (Nv.${tDifficulty} × ${getBoardSizeMultiplier()})`
          : `${count} ${count === 1 ? 'line cleared' : 'lines cleared'} • +${pts} pts (Lv.${tDifficulty} × ${getBoardSizeMultiplier()})`,
        color,
        fontSize
      );
      if (count >= 4) {
        playTetrisTierSound(count);
      }
      if (count >= 7) {
        spawnSuperTetrisStars(count >= 9 ? 48 : (count === 8 ? 38 : 28));
      }
      if (count >= 2 && tCanvas) {
        tCanvas.classList.remove('shake');
        void tCanvas.offsetWidth;
        tCanvas.classList.add('shake');
      }
    }

    function getTargetComboByBoard() {
      if (tRows >= 50) return 7;
      if (tRows >= 45) return 6;
      if (tRows >= 40) return 6;
      if (tRows >= 35) return 5;
      if (tRows >= 30) return 5;
      if (tRows >= 25) return 4;
      return 1;
    }

    function tCollides(px, py, shape) {
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            const nx = px + c, ny = py + r;
            if (nx < 0 || nx >= tCols || ny >= tRows) return true;
            if (ny >= 0 && tBoard[ny] && tBoard[ny][nx]) return true;
          }
        }
      }
      return false;
    }

    function evalBoardHeuristic(board, buildWell, wellCol) {
      let fullRows = 0;
      let readyWellRows = 0;
      let nearWellRows = 0;
      const cleared = [];
      for (let r = 0; r < tRows; r++) {
        let filled = 0;
        let filledOther = 0;
        for (let c = 0; c < tCols; c++) {
          if (board[r][c]) {
            filled++;
            if (c !== wellCol) filledOther++;
          }
        }
        if (filled === tCols) fullRows++;
        else {
          cleared.push(board[r]);
          if (filledOther === tCols - 1 && !board[r][wellCol]) readyWellRows++;
          else if (filledOther === tCols - 2 && !board[r][wellCol]) nearWellRows++;
        }
      }

      const effRows = cleared.length;
      const heights = Array(tCols).fill(0);
      let holes = 0;
      let rowHolesNearBottom = 0;
      for (let c = 0; c < tCols; c++) {
        let seenBlock = false;
        for (let r = 0; r < effRows; r++) {
          if (cleared[r][c]) {
            if (!seenBlock) { heights[c] = effRows - r; seenBlock = true; }
          } else if (seenBlock) {
            holes++;
            if (c !== wellCol && effRows - r <= 12) rowHolesNearBottom++;
          }
        }
      }

      // Count contiguous ready rows starting right from the bottom of the open well.
      // This ensures Vara Suprema (1x7) clears ALL 7 rows at once instead of 5 or 6
      // due to a stray hole breaking the bottom stack!
      let contiguousBottomReady = 0;
      let firstBrokenAboveWell = -1;
      if (buildWell) {
        const wellFloor = effRows - 1 - heights[wellCol];
        for (let r = wellFloor; r >= 0; r--) {
          let fo = 0;
          for (let c = 0; c < tCols; c++) {
            if (c !== wellCol && cleared[r][c]) fo++;
          }
          if (fo === tCols - 1 && !cleared[r][wellCol]) {
            contiguousBottomReady++;
          } else {
            if (firstBrokenAboveWell === -1 && fo > 0) firstBrokenAboveWell = r;
            break;
          }
        }
      }

      const evalCols = buildWell ? tCols - 1 : tCols;
      let aggHeight = 0;
      let bumpiness = 0;
      let maxH = 0;
      for (let c = 0; c < evalCols; c++) {
        aggHeight += heights[c];
        if (heights[c] > maxH) maxH = heights[c];
        if (c < evalCols - 1) bumpiness += Math.abs(heights[c] - heights[c + 1]);
      }

      // Strongly reward contiguous bottom ready rows so 7L Super Tetris actually triggers!
      const wellBonus = buildWell
        ? (contiguousBottomReady * 6000
          + readyWellRows * 1400
          + nearWellRows * 280
          - heights[wellCol] * 700)
        : 0;

      return {
        fullRows,
        readyWellRows,
        contiguousBottomReady,
        wellFilled: heights[wellCol],
        afterBoard: fullRows > 0 ? [...Array.from({ length: fullRows }, () => Array(tCols).fill(null)), ...cleared] : board,
        score: wellBonus
          - aggHeight * (buildWell ? 0.35 : 2.5)
          - holes * (buildWell ? 240 : 60)
          - rowHolesNearBottom * (buildWell ? 180 : 0)
          - bumpiness * 12
      };
    }

    function simCollides(board, px, py, shape) {
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            const nx = px + c, ny = py + r;
            if (nx < 0 || nx >= tCols || ny >= tRows) return true;
            if (ny >= 0 && board[ny] && board[ny][nx]) return true;
          }
        }
      }
      return false;
    }

    function computeBestHint() {
      if (!tPiece || tOver || tClearing || !tBoard.length) return null;
      const isLargeBoard = tRows >= 20;
      const wellCol = tCols - 1;

      let currentMaxH = 0;
      let readyWellRows = 0;
      for (let r = 0; r < tRows; r++) {
        let filledOther = 0;
        for (let c = 0; c < tCols - 1; c++) if (tBoard[r][c] !== null) filledOther++;
        if (filledOther > 0 || tBoard[r][wellCol] !== null) {
          if (currentMaxH === 0) currentMaxH = tRows - r;
        }
        if (filledOther === tCols - 1 && tBoard[r][wellCol] === null) readyWellRows++;
      }

      const dangerRatio = currentMaxH / tRows;
      const pastThreshold = dangerRatio >= 0.60;
      const highDanger = dangerRatio >= 0.70;
      const buildWell = isLargeBoard && !highDanger;

      const pRows = tPiece.shape.length;
      const pCols = tPiece.shape[0].length;
      const isVaraUltra = (pRows === 1 && pCols === 9) || (pRows === 9 && pCols === 1);
      const isVaraSuprema = (pRows === 1 && pCols === 7) || (pRows === 7 && pCols === 1);
      const isAnyLongBar = isVaraUltra || isVaraSuprema;
      const isStickI = (pRows === 1 && pCols === 4) || (pRows === 4 && pCols === 1);

      const nextIdx = tNextQueue.length > 0 ? tNextQueue[0] : -1;

      const candidates = [];
      let shape = tPiece.shape.map(r => [...r]);
      const seenShapes = new Set();

      for (let rot = 0; rot < 4; rot++) {
        const sKey = shape.map(r => r.join('')).join('/');
        if (seenShapes.has(sKey)) { shape = rotateMatrix(shape); continue; }
        seenShapes.add(sKey);

        const width = shape[0].length;
        const height = shape.length;
        const isVerticalBar = (width === 1 && height >= 4);

        for (let x = 0; x <= tCols - width; x++) {
          if (tCollides(x, 0, shape)) continue;
          let y = 0;
          while (!tCollides(x, y + 1, shape)) y++;

          const sim = tBoard.map(row => row.slice());
          let coversWell = false;
          for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
              if (shape[r][c] && y + r >= 0 && y + r < tRows) {
                sim[y + r][x + c] = '#fff';
                if ((x + c) === wellCol) coversWell = true;
              }
            }
          }

          const h = evalBoardHeuristic(sim, buildWell, wellCol);
          const lines = h.fullRows;

          // Monotonic common-sense priority (Ultra 9L -> Mega 8L -> Super 7L -> Hexa 6L -> Quint 5L -> Tetris 4L -> survival 1-3L):
          // 1) ALWAYS take 9+ (Ultra Tetris) immediately at ANY height
          // 2) Take 8L (Mega Tetris) immediately once >=45% height
          // 3) Take 7L (Super Tetris) immediately once >=50% height
          // 4) Take 6L (Hexaplex) immediately once >=55% height
          // 5) Take 5L (Quintuple) immediately once >=58% height
          // 6) Take 4L (Tetris) immediately once >=60% height (or Classic)
          // 7) High danger (>=70%): ALWAYS clear ANY lines (1/2/3/4+) aggressively to survive
          const canFireOctuNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.45;
          const canFireSuperNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.50;
          const canFireHexaNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.55;
          const canFireQuintNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.58;
          const canFireTetrisNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.60 || highDanger;
          let lineScore = 0;
          if (lines >= 9) {
            lineScore = 25000000 + lines * 1000000;
          } else if (lines === 8) {
            lineScore = canFireOctuNow
              ? 15000000
              : -20000;
          } else if (lines === 7) {
            lineScore = canFireSuperNow
              ? 10000000
              : -25000;
          } else if (lines === 6) {
            lineScore = canFireHexaNow
              ? 5000000
              : -15000;
          } else if (lines === 5) {
            lineScore = canFireQuintNow
              ? 2500000
              : -40000;
          } else if (lines === 4) {
            lineScore = canFireTetrisNow
              ? 900000
              : -40000;
          } else if (highDanger && lines > 0) {
            lineScore = 500000 + lines * 250000;
          } else if (pastThreshold && lines >= 3) {
            lineScore = 200000;
          } else if (buildWell && lines > 0) {
            lineScore = lines === 1 ? -160000 : (lines === 2 ? -110000 : -60000);
          } else if (lines > 0) {
            lineScore = lines * lines * 3000;
          }

          let wellRule = 0;
          if (buildWell) {
            if (isVaraUltra && isVerticalBar && x === wellCol && lines >= 9) {
              wellRule = 4000000;
            } else if (isAnyLongBar && isVerticalBar && x === wellCol && lines === 8 && canFireOctuNow) {
              wellRule = 3000000;
            } else if (isAnyLongBar && isVerticalBar && x === wellCol && lines === 7 && canFireSuperNow) {
              wellRule = 2000000;
            } else if (isAnyLongBar && isVerticalBar && x === wellCol && lines >= 6 && canFireHexaNow) {
              wellRule = 1200000;
            } else if (isAnyLongBar && isVerticalBar && x === wellCol && lines >= 5 && canFireQuintNow) {
              wellRule = 900000;
            } else if (isStickI && isVerticalBar && x === wellCol && lines >= 4 && canFireTetrisNow) {
              wellRule = 300000;
            } else if (coversWell && lines < (canFireTetrisNow ? 4 : (canFireQuintNow ? 5 : (canFireHexaNow ? 6 : (canFireSuperNow ? 7 : 9))))) {
              wellRule = -340000;
            }
          }

          const totalScore = lineScore + wellRule + h.score + (y * 0.4);
          candidates.push({ x, y, shape: shape.map(r => [...r]), rot, score: totalScore, afterBoard: h.afterBoard, lines });
        }
        shape = rotateMatrix(shape);
      }

      if (!candidates.length) return null;
      candidates.sort((a, b) => b.score - a.score);

      // Immediate execution: always fire 9+, 8 (>=45%), 7 (>=50%), 6 (>=55%), 5 (>=58%), 4 (>=60%), or ANY clear at >=70%
      const topLines = candidates[0].lines;
      const fireOctuNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.45;
      const fireSuperNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.50;
      const fireHexaNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.55;
      const fireQuintNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.58;
      const fireTetrisNow = currentGameMode !== 'supertetris' || dangerRatio >= 0.60 || highDanger;
      const shouldFireNow = topLines >= 9
        || (topLines === 8 && fireOctuNow)
        || (topLines === 7 && fireSuperNow)
        || (topLines === 6 && fireHexaNow)
        || (topLines === 5 && fireQuintNow)
        || (topLines === 4 && fireTetrisNow)
        || (highDanger && topLines >= 1);
      if (shouldFireNow) {
        return { x: candidates[0].x, y: candidates[0].y, shape: candidates[0].shape, rot: candidates[0].rot };
      }

      // 1-piece lookahead using next known piece to keep the well & stack primed for 7+ clears
      const nextShapeRaw = (nextIdx >= 0 && tActiveShapes[nextIdx]) ? tActiveShapes[nextIdx] : null;
      if (nextShapeRaw && candidates.length > 1) {
        const topK = candidates.slice(0, 6);
        let bestLook = topK[0];
        let bestCombined = -Infinity;

        for (const cand of topK) {
          let nextBest = -Infinity;
          let ns = nextShapeRaw.map(r => [...r]);
          const seenN = new Set();
          for (let nr = 0; nr < 4; nr++) {
            const nk = ns.map(r => r.join('')).join('/');
            if (seenN.has(nk)) { ns = rotateMatrix(ns); continue; }
            seenN.add(nk);
            const nw = ns[0].length, nh = ns.length;
            for (let nx = 0; nx <= tCols - nw; nx++) {
              if (simCollides(cand.afterBoard, nx, 0, ns)) continue;
              let ny = 0;
              while (!simCollides(cand.afterBoard, nx, ny + 1, ns)) ny++;
              const nsim = cand.afterBoard.map(row => row.slice());
              let nCoversWell = false;
              for (let r = 0; r < nh; r++) for (let c = 0; c < nw; c++) {
                if (ns[r][c] && ny + r >= 0 && ny + r < tRows) {
                  nsim[ny + r][nx + c] = '#fff';
                  if ((nx + c) === wellCol) nCoversWell = true;
                }
              }
              const nhEval = evalBoardHeuristic(nsim, buildWell, wellCol);
              const nl = nhEval.fullRows;
              const nlBonus = nl >= 9 ? 5000000
                : (nl === 8 ? (fireOctuNow ? 3500000 : -12000)
                : (nl === 7 ? (fireSuperNow ? 2000000 : -15000)
                : (nl === 6 ? (fireHexaNow ? 1000000 : -10000)
                : (nl === 5 ? (fireQuintNow ? 500000 : -15000)
                : (nl === 4 ? (fireTetrisNow ? 200000 : -20000)
                : (highDanger && nl > 0 ? 200000 + nl * 100000
                : (buildWell && nl > 0 ? -60000 : nl * nl * 500)))))));
              const nWellPen = (buildWell && nCoversWell && nl < (pastThreshold ? 4 : 7)) ? -100000 : 0;
              const val = nlBonus + nWellPen + nhEval.score;
              if (val > nextBest) nextBest = val;
            }
            ns = rotateMatrix(ns);
          }
          const combined = cand.score + (nextBest > -Infinity ? nextBest * 0.35 : 0);
          if (combined > bestCombined) {
            bestCombined = combined;
            bestLook = cand;
          }
        }
        return { x: bestLook.x, y: bestLook.y, shape: bestLook.shape, rot: bestLook.rot };
      }

      return { x: candidates[0].x, y: candidates[0].y, shape: candidates[0].shape, rot: candidates[0].rot };
    }

    function drawNextPieceIndex() {
      if (tForcedPieceLeft > 0 && tForcedPieceIdx !== null && tActiveShapes[tForcedPieceIdx]) {
        tForcedPieceLeft--;
        return tForcedPieceIdx;
      }
      if (tClassicCalmLeft > 0) {
        tClassicCalmLeft--;
        if (tClassicBag.length === 0) tClassicBag = shuffleBag(CLASSIC_INDICES.length);
        return CLASSIC_INDICES[tClassicBag.pop()];
      }
      if (currentGameMode === 'supertetris') {
        const varaInterval = VARA_INTERVAL_BY_DIFF[tDifficulty] || 20;
        const varaUltraInterval = VARA_ULTRA_INTERVAL_BY_DIFF[tDifficulty] || 45;
        const ghostBarInterval = GHOST_BAR_INTERVAL_BY_DIFF[tDifficulty] || 90;
        const puntoInterval = PUNTO_INTERVAL_BY_DIFF[tDifficulty] || 45;
        const rareInterval = RARE_INTERVAL_BY_DIFF[tDifficulty] || 300;
        const basicInterval = BASIC_CRAZY_INTERVAL_BY_DIFF[tDifficulty] || 60;
        tPiecesSinceVara++;
        tPiecesSinceVaraUltra++;
        tPiecesSinceGhostBar++;
        tPiecesSincePunto++;
        tPiecesSinceRare++;
        tPiecesSinceBasicCrazy++;

        if (tLevel >= 5 && !tLastWasComplex && COMPLEX_INDICES.length > 0 && Math.random() < 0.01) {
          tLastWasComplex = true;
          return COMPLEX_INDICES[Math.floor(Math.random() * COMPLEX_INDICES.length)];
        }
        tLastWasComplex = false;

        if (tSpecialBarCooldown > 0) tSpecialBarCooldown--;

        if (tSpecialBarCooldown === 0 && tPiecesSinceVaraUltra >= varaUltraInterval && VARA_ULTRA_INDEX >= 0) {
          tPiecesSinceVaraUltra = 0;
          tSpecialBarCooldown = SPECIAL_BAR_MIN_GAP;
          return VARA_ULTRA_INDEX;
        }
        if (tSpecialBarCooldown === 0 && tPiecesSinceVara >= varaInterval && VARA_SUPREMA_INDEX >= 0) {
          tPiecesSinceVara = 0;
          tSpecialBarCooldown = SPECIAL_BAR_MIN_GAP;
          return VARA_SUPREMA_INDEX;
        }
        if (tSpecialBarCooldown === 0 && tPiecesSincePunto >= puntoInterval && PUNTO_INDEX >= 0) {
          tPiecesSincePunto = 0;
          tSpecialBarCooldown = SPECIAL_BAR_MIN_GAP;
          return PUNTO_INDEX;
        }
        if (tSpecialBarCooldown === 0 && tPiecesSinceGhostBar >= ghostBarInterval && GHOST_BAR_INDICES.length > 0) {
          tPiecesSinceGhostBar = 0;
          tSpecialBarCooldown = SPECIAL_BAR_MIN_GAP;
          if (tGhostBarBag.length === 0) tGhostBarBag = GHOST_BAR_INDICES.map((_, i) => i);
          return GHOST_BAR_INDICES[tGhostBarBag.shift()];
        }
        if (tForceClassicAfterRare) {
          tForceClassicAfterRare = false;
          tLastWasComplex = false;
          if (tClassicBag.length === 0) tClassicBag = shuffleBag(CLASSIC_INDICES.length);
          return CLASSIC_INDICES[tClassicBag.pop()];
        }
        if (tPiecesSinceRare >= rareInterval) {
          tPiecesSinceRare = 0;
          tForceClassicAfterRare = true;
          if (tRareBag.length === 0) tRareBag = RARE_INDICES.map((_, i) => i);
          return RARE_INDICES[tRareBag.shift()];
        }
        if (tPiecesSinceBasicCrazy >= basicInterval) {
          tPiecesSinceBasicCrazy = 0;
          if (tBasicCrazyBag.length === 0) tBasicCrazyBag = shuffleBag(BASIC_CRAZY_INDICES.length);
          return BASIC_CRAZY_INDICES[tBasicCrazyBag.pop()];
        }
        if (tClassicBag.length === 0) tClassicBag = shuffleBag(CLASSIC_INDICES.length);
        return CLASSIC_INDICES[tClassicBag.pop()];
      } else {
        if (tClassicBag.length === 0) tClassicBag = shuffleBag(CLASSIC_SHAPES.length);
        return tClassicBag.pop();
      }
    }

    function fillNextQueue() {
      const target = Math.max(1, getEffectiveNextCount() || (NEXT_HINT_COUNT_BY_DIFF[tDifficulty] || 1));
      while (tNextQueue.length < target) tNextQueue.push(drawNextPieceIndex());
    }

    function renderNextQueue() {
      if (!tetrisNextList || !tetrisNextTitle) return;
      const tx = getTexts();
      const count = getEffectiveNextCount();
      tetrisNextTitle.textContent = count === 1 ? tx.nextSingle : tx.nextMulti(count);
      tetrisNextList.innerHTML = '';
      if (count === 0) {
        tetrisNextList.innerHTML = `<div class="tetris-next-hidden">${tx.hidden}</div>`;
        return;
      }
      const showCount = Math.min(count, tNextQueue.length);
      tetrisNextList.style.gridTemplateColumns = '';
      tetrisNextList.style.display = 'flex';
      tetrisNextList.style.flexDirection = 'column';
      tetrisNextList.style.gap = '4px';

      // Build clean rows so #1 (the immediate next piece) is always on the right, closest to the board:
      // 5 -> [ #5, #4, #3 ] + [ #2, #1 ]
      // 4 -> [ #4, #3 ]     + [ #2, #1 ]
      // 3 -> [ #3, #2, #1 ]
      const rowsOrder = showCount === 5
        ? [[4, 3, 2], [1, 0]]
        : (showCount === 4
          ? [[3, 2], [1, 0]]
          : [Array.from({ length: showCount }, (_, i) => showCount - 1 - i)]);

      rowsOrder.forEach((indices) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'tetris-next-row';
        rowEl.style.gridTemplateColumns = `repeat(${indices.length}, minmax(0, 1fr))`;

        indices.forEach((idx) => {
          const pieceIdx = tNextQueue[idx];
          const shape = tActiveShapes[pieceIdx];
          const color = tActiveColors[pieceIdx];
          if (!shape) return;

          const item = document.createElement('div');
          item.className = idx === 0 ? 'tetris-next-item is-next' : 'tetris-next-item';

          const tag = document.createElement('div');
          tag.className = 'next-idx';
          tag.textContent = `#${idx + 1}`;
          item.appendChild(tag);

          const cv = document.createElement('canvas');
          const rows = shape.length, cols = shape[0].length;
          const maxDim = Math.max(rows, cols);
          const cell = maxDim >= 9 ? 6 : (maxDim >= 7 ? 8 : (maxDim >= 5 ? 10 : 14));
          cv.width = cols * cell;
          cv.height = rows * cell;
          const cx = cv.getContext('2d');
          if (cx) {
            cx.fillStyle = color;
            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                if (shape[r][c]) {
                  cx.fillRect(c * cell + 0.5, r * cell + 0.5, cell - 1, cell - 1);
                  cx.fillStyle = 'rgba(255,255,255,0.28)';
                  cx.fillRect(c * cell + 0.5, r * cell + 0.5, cell - 1, Math.max(1, cell * 0.24));
                  cx.fillStyle = color;
                }
              }
            }
          }
          item.appendChild(cv);
          rowEl.appendChild(item);
        });
        tetrisNextList.appendChild(rowEl);
      });
    }

    function tNewPiece() {
      fillNextQueue();
      const i = tNextQueue.shift();
      fillNextQueue();
      renderNextQueue();
      const shape = tActiveShapes[i].map(r => [...r]);
      tHint = null;
      return { shape, color: tActiveColors[i], x: Math.floor((tCols - shape[0].length) / 2), y: 0 };
    }

    function drawBevelBlock(x, y, size, color) {
      tCtx.fillStyle = color;
      tCtx.fillRect(x + 1, y + 1, size - 2, size - 2);
      tCtx.fillStyle = 'rgba(255,255,255,0.28)';
      tCtx.fillRect(x + 1, y + 1, size - 2, Math.max(2, size * 0.18));
      tCtx.fillRect(x + 1, y + 1, Math.max(2, size * 0.18), size - 2);
      tCtx.fillStyle = 'rgba(0,0,0,0.28)';
      tCtx.fillRect(x + 1, y + size - Math.max(2, size * 0.18) - 1, size - 2, Math.max(2, size * 0.18));
      tCtx.fillRect(x + size - Math.max(2, size * 0.18) - 1, y + 1, Math.max(2, size * 0.18), size - 2);
    }

    function tDraw() {
      if (!tCanvas || !tCtx || !tBoard.length) return;
      const theme = getTheme();
      tCtx.fillStyle = theme.canvasBg;
      tCtx.fillRect(0, 0, tCanvas.width, tCanvas.height);
      tCtx.strokeStyle = theme.gridLine;
      for (let r = 0; r < tRows; r++) {
        const isClearingRow = tClearing && tClearingRows.includes(r);
        for (let c = 0; c < tCols; c++) {
          tCtx.strokeRect(c * tBlock, r * tBlock, tBlock, tBlock);
          if (tBoard[r] && tBoard[r][c]) {
            if (isClearingRow) {
              const flashOn = (tClearFlash % 2 === 0);
              tCtx.fillStyle = flashOn ? '#ffffff' : tBoard[r][c];
              tCtx.globalAlpha = flashOn ? 0.95 : 0.35;
              tCtx.fillRect(c * tBlock + 1, r * tBlock + 1, tBlock - 2, tBlock - 2);
              tCtx.globalAlpha = 1;
            } else {
              drawBevelBlock(c * tBlock, r * tBlock, tBlock, tBoard[r][c]);
            }
          }
        }
      }

      if (tHint && !tClearing) {
        tCtx.save();
        tCtx.strokeStyle = theme.hintStroke;
        tCtx.fillStyle = theme.hintFill;
        tCtx.lineWidth = 2;
        tCtx.setLineDash([4, 3]);
        for (let r = 0; r < tHint.shape.length; r++) {
          for (let c = 0; c < tHint.shape[r].length; c++) {
            if (tHint.shape[r][c]) {
              const hx = (tHint.x + c) * tBlock + 2;
              const hy = (tHint.y + r) * tBlock + 2;
              tCtx.fillRect(hx, hy, tBlock - 4, tBlock - 4);
              tCtx.strokeRect(hx, hy, tBlock - 4, tBlock - 4);
            }
          }
        }
        tCtx.restore();
      }

      if (tPiece && !tClearing) {
        if (tPiece.specialSkill) {
          // Highlight the landing zone where this 1×1 power piece will trigger
          let landY = tPiece.y;
          while (!tCollides(tPiece.x, landY + 1, tPiece.shape)) landY++;
          const cells = getSkillTargetCells({ id: tPiece.specialSkill }, landY, tPiece.x);
          tCtx.save();
          tCtx.fillStyle = 'rgba(251, 191, 36, 0.28)';
          tCtx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
          tCtx.lineWidth = 1;
          for (const [rr, cc] of cells) {
            tCtx.fillRect(cc * tBlock + 1, rr * tBlock + 1, tBlock - 2, tBlock - 2);
          }
          // Glowing 1×1 special icon piece
          const px = tPiece.x * tBlock;
          const py = tPiece.y * tBlock;
          tCtx.fillStyle = '#f59e0b';
          tCtx.fillRect(px + 1, py + 1, tBlock - 2, tBlock - 2);
          tCtx.strokeStyle = '#ffffff';
          tCtx.lineWidth = 2;
          tCtx.strokeRect(px + 1, py + 1, tBlock - 2, tBlock - 2);
          tCtx.fillStyle = '#090d16';
          tCtx.font = `900 ${Math.max(9, Math.round(tBlock * 0.72))}px sans-serif`;
          tCtx.textAlign = 'center';
          tCtx.textBaseline = 'middle';
          tCtx.fillText(tPiece.specialIcon || '✨', px + tBlock / 2, py + tBlock / 2 + 0.5);
          tCtx.restore();
        } else {
          if (showGhostPiece) {
            let ghostY = tPiece.y;
            while (!tCollides(tPiece.x, ghostY + 1, tPiece.shape)) ghostY++;
            tCtx.save();
            tCtx.fillStyle = theme.ghost;
            tCtx.strokeStyle = tPiece.color;
            tCtx.globalAlpha = 0.65;
            tCtx.lineWidth = 1.5;
            tCtx.setLineDash([3, 3]);
            for (let r = 0; r < tPiece.shape.length; r++) {
              for (let c = 0; c < tPiece.shape[r].length; c++) {
                if (tPiece.shape[r][c]) {
                  const gx = (tPiece.x + c) * tBlock + 1;
                  const gy = (ghostY + r) * tBlock + 1;
                  tCtx.fillRect(gx, gy, tBlock - 2, tBlock - 2);
                  tCtx.strokeRect(gx + 0.5, gy + 0.5, tBlock - 3, tBlock - 3);
                }
              }
            }
            tCtx.restore();
          }

          for (let r = 0; r < tPiece.shape.length; r++) {
            for (let c = 0; c < tPiece.shape[r].length; c++) {
              if (tPiece.shape[r][c]) {
                drawBevelBlock((tPiece.x + c) * tBlock, (tPiece.y + r) * tBlock, tBlock, tPiece.color);
              }
            }
          }
        }
      }

      // Preview overlay for active shop skill
      if (tActiveSkill && (tActiveSkill.kind === 'paint' || tActiveSkill.kind === 'erase' || tActiveSkill.kind === 'pickRows' || tActiveSkill.kind === 'pickCols' || tActiveSkill.kind === 'pickFillRows' || tActiveSkill.kind === 'pickFillCols' || tActiveSkill.kind === 'pickShiftRows')) {
        tCtx.save();
        if (tActiveSkill.kind === 'pickRows' || tActiveSkill.kind === 'pickFillRows' || tActiveSkill.kind === 'pickShiftRows') {
          tCtx.fillStyle = tActiveSkill.kind === 'pickFillRows'
            ? 'rgba(45, 212, 191, 0.45)'
            : (tActiveSkill.kind === 'pickShiftRows' ? 'rgba(251, 146, 60, 0.45)' : 'rgba(244, 63, 94, 0.48)');
          for (const sr of tActiveSkill.selected) tCtx.fillRect(0, sr * tBlock, tCols * tBlock, tBlock);
          tCtx.fillStyle = 'rgba(56, 189, 248, 0.30)';
          tCtx.fillRect(0, tActiveSkill.hoverR * tBlock, tCols * tBlock, tBlock);
        } else if (tActiveSkill.kind === 'pickCols' || tActiveSkill.kind === 'pickFillCols') {
          tCtx.fillStyle = tActiveSkill.kind === 'pickFillCols' ? 'rgba(56, 189, 248, 0.48)' : 'rgba(244, 63, 94, 0.48)';
          for (const sc of tActiveSkill.selected) tCtx.fillRect(sc * tBlock, 0, tBlock, tRows * tBlock);
          tCtx.fillStyle = 'rgba(250, 204, 21, 0.28)';
          tCtx.fillRect(tActiveSkill.hoverC * tBlock, 0, tBlock, tRows * tBlock);
        } else {
          tCtx.fillStyle = tActiveSkill.kind === 'paint' ? 'rgba(250, 204, 21, 0.55)' : 'rgba(244, 63, 94, 0.55)';
          tCtx.strokeStyle = tActiveSkill.kind === 'paint' ? '#fde047' : '#fb7185';
          tCtx.lineWidth = 2;
          for (const [sr, sc] of tActiveSkill.selected) {
            tCtx.fillRect(sc * tBlock + 1, sr * tBlock + 1, tBlock - 2, tBlock - 2);
            tCtx.strokeRect(sc * tBlock + 1, sr * tBlock + 1, tBlock - 2, tBlock - 2);
          }
          tCtx.strokeStyle = '#ffffff';
          tCtx.strokeRect(tActiveSkill.hoverC * tBlock + 1, tActiveSkill.hoverR * tBlock + 1, tBlock - 2, tBlock - 2);
        }
        tCtx.restore();
      }
    }

    function getNextAutoMilestone(lvl) {
      if (lvl >= MAX_LEVEL) return null;
      return MAX_LEVEL;
    }

    function stopAutoSuper(msg) {
      if (tAutoTimer) { clearInterval(tAutoTimer); tAutoTimer = null; }
      tAutoSuper = false;
      tAutoTargetLevel = null;
      if (autoSuperBtn) {
        autoSuperBtn.classList.remove('active');
        autoSuperBtn.textContent = getTexts().autoBtn;
      }
      if (msg) showBannerText('⚡ AUTO', msg, '#e879f9', '1.05rem');
    }

    function updateAidButtonsState() {
      const noAids = tLevel >= MAX_LEVEL;
      if (autoSuperBtn) autoSuperBtn.disabled = noAids;
      if (noAids) {
        if (tAutoSuper) stopAutoSuper(isEs() ? `¡Nivel máximo (${MAX_LEVEL}) alcanzado!` : `Max level (${MAX_LEVEL}) reached!`);
        if (autoSuperBtn) autoSuperBtn.title = `Completed level ${MAX_LEVEL}`;
      } else {
        if (autoSuperBtn) autoSuperBtn.title = `Solves all levels up to ${MAX_LEVEL}`;
      }
    }

    function notifyGameOver(isVictory) {
      if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
        App.core.timer.completeTimerIfRunning();
      }
      const es = isEs();
      if (App.core.modals && typeof App.core.modals.openWinCelebration === 'function') {
        App.core.modals.openWinCelebration({
          celebrate: Boolean(isVictory),
          moves: tLines,
          gameBadgeText: `🧱 ${RAYAS_OR_TETRIS_LABELS[currentGameMode]} (${tRows}×${tCols})`,
          subtitle: isVictory
            ? (es
              ? `¡Alcanzaste el nivel máximo (${MAX_LEVEL})! Puntaje final: ${tScore} · Líneas: ${tLines}`
              : `Reached max level (${MAX_LEVEL})! Final score: ${tScore} · Lines: ${tLines}`)
            : (es
              ? `Nivel ${tLevel}/${MAX_LEVEL} · Puntaje: ${tScore} · Líneas: ${tLines} (${getLineStatsSummary()})`
              : `Level ${tLevel}/${MAX_LEVEL} · Score: ${tScore} · Lines: ${tLines} (${getLineStatsSummary()})`)
        });
      }
    }

    function finishLineClear() {
      const clearedCount = tClearingRows.length;
      const sortedRows = [...tClearingRows].sort((a, b) => a - b);
      for (const r of sortedRows) {
        tBoard.splice(r, 1);
        tBoard.unshift(Array(tCols).fill(null));
      }
      const prevLevel = tLevel;
      const bucket = clearedCount >= 9 ? 9 : (clearedCount === 8 ? 8 : (clearedCount === 7 ? 7 : clearedCount));
      if (bucket === tLastClearBucket) tStreakCount++;
      else { tLastClearBucket = bucket; tStreakCount = 1; }
      const streakMult = getStreakMultiplier();
      const goldNow = tGoldClearsLeft > 0 ? tGoldMult : 1;
      if (tGoldClearsLeft > 0) {
        tGoldClearsLeft--;
        if (tGoldClearsLeft === 0) tGoldMult = 1;
      }
      const boostNow = tCreditBoostLeft > 0 ? tCreditBoostMult : 1;
      const wasClearFromAid = tClearFromAid;
      const canEarnCoins = currentGameMode === 'supertetris' && (allowAidCredits || (!tAutoSuper && !wasClearFromAid));
      const gainedCoins = canEarnCoins ? Math.round(getCoinReward(clearedCount) * boostNow * 100) / 100 : 0;
      tClearFromAid = false;
      tCoins = Math.round((tCoins + gainedCoins) * 100) / 100;
      if (gainedCoins > 0) animateCreditsAdded(gainedCoins);
      tLines += clearedCount;
      tScore += Math.round(getTetrisClearPoints(clearedCount, tDifficulty) * streakMult * goldNow);
      if (gainedCoins > 0) {
        const es = isEs();
        showBannerText(
          `+${formatCoins(gainedCoins)} 🪙`,
          tStreakCount >= 2 ? `🔥 ${es ? 'Racha' : 'Streak'} ×${streakMult}` : (es ? 'Créditos ganados' : 'Credits earned'),
          '#fbbf24',
          '1.0rem'
        );
      }
      const isUnrankedPlay = tAutoSuper || wasClearFromAid || tKonamiUsed || tRouletteCodeUsed || tFastMegaCodeUsed || tPiecesRouletteCodeUsed;
      const targetStats = isUnrankedPlay ? tLineStatsAssisted : tLineStats;
      if (clearedCount === 1) targetStats.s1++;
      else if (clearedCount === 2) targetStats.s2++;
      else if (clearedCount === 3) targetStats.s3++;
      else if (clearedCount === 4) targetStats.s4++;
      else if (clearedCount === 5) targetStats.s5++;
      else if (clearedCount === 6) targetStats.s6++;
      else if (clearedCount >= 9) targetStats.s9++;
      else if (clearedCount === 8) targetStats.s8++;
      else if (clearedCount === 7) targetStats.s7++;
      tLevel = Math.min(MAX_LEVEL, Math.floor(tLines / 10));
      tClearingRows = [];
      tClearing = false;

      if (tLevel >= MAX_LEVEL && tLines >= MAX_LEVEL * 10) {
        tOver = true;
        stopTetris();
        updateTetrisHud();
        notifyGameOver(true);
        tDraw();
        return;
      }

      if (tLevel > prevLevel) {
        const es = isEs();
        const newZone = getZoneForLevel(tLevel);
        if (newZone > tMaxZoneReached) {
          let totalZoneBonus = 0;
          for (let z = tMaxZoneReached + 1; z <= newZone; z++) {
            totalZoneBonus += getZoneBonusCoins(z);
          }
          tMaxZoneReached = newZone;
          const canEarnZone = currentGameMode === 'supertetris' && totalZoneBonus > 0 && (allowAidCredits || !tAutoSuper);
          if (canEarnZone) {
            tCoins = Math.round((tCoins + totalZoneBonus) * 100) / 100;
            animateCreditsAdded(totalZoneBonus);
          }
          startTetrisLoop();
          showBannerText(
            es ? `🗺 ¡BONUS ZONA ${newZone}!` : `🗺 ZONE ${newZone} BONUS!`,
            canEarnZone
              ? `+${totalZoneBonus} 🪙 ${es ? 'Créditos por llegar a la Zona' : 'Bonus credits for Zone'} ${newZone}`
              : `${es ? 'Nivel' : 'Level'} ${tLevel}`,
            '#fbbf24',
            '1.35rem'
          );
        } else {
          const prevTier = Math.floor(Math.max(0, prevLevel) / 10);
          const newTier = Math.floor(Math.max(0, tLevel) / 10);
          const leftLines = ((tLevel + 1) * 10) - tLines;
          if (newTier > prevTier) {
            startTetrisLoop();
            const ms = getSpeedForLevel(tLevel);
            showBannerText(
              es ? `¡NIVEL ${tLevel}!` : `LEVEL ${tLevel}!`,
              es ? `¡Velocidad aumentada (${ms}ms)! • Faltan ${leftLines} líneas` : `Speed up (${ms}ms)! • ${leftLines} lines to next level`,
              '#facc15',
              '1.3rem'
            );
          } else {
            showBannerText(
              es ? `¡NIVEL ${tLevel}!` : `LEVEL ${tLevel}!`,
              es ? `Faltan ${leftLines} líneas para nivel ${tLevel + 1}` : `${leftLines} lines to level ${tLevel + 1}`,
              '#38bdf8',
              '1.25rem'
            );
          }
        }
      }

      // Milestone popups: ALWAYS queue ALL triggered bonuses so none are ever skipped when multiple hit at once
      if (currentGameMode === 'supertetris') {
        checkSpecialNumberMilestones();

        // Random Coin Roulette Popup milestones: 402, 508, 516, 830, 923
        const rouletteMilestones = [402, 508, 516, 830, 923];
        for (const lineTarget of rouletteMilestones) {
          const rKey = `roulette_${lineTarget}`;
          if (tLines >= lineTarget && !tMilestonesClaimed.has(rKey)) {
            tMilestonesClaimed.add(rKey);
            tBonusQueue.push(() => openCoinRoulettePopup(lineTarget));
          }
        }

        // Secret Code #2: Random Coin Roulette every 50 lines
        if (tRouletteCodeUsed && tNextRouletteEvery50 > 0 && tLines >= tNextRouletteEvery50) {
          const triggeredAt = tNextRouletteEvery50;
          tNextRouletteEvery50 = (Math.floor(tLines / 50) + 1) * 50;
          tBonusQueue.push(() => openCoinRoulettePopup(triggeredAt));
        }

        // Mega Roulette Bonus (500–5,000 credits, step 500)
        // Normal: 5 UT / 10 MT / 15 ST / 20 HX / 30 PT / 50 T (once each)
        // With Secret Code #3: repeating every 1 UT / 2 MT / 3 ST / 5 HX / 8 PT / 10 T
        if (tFastMegaCodeUsed) {
          const fastDefs = [
            { k: 's9', step: 1,  es: '1 Ultra Tetris',   en: '1 Ultra Tetris' },
            { k: 's8', step: 2,  es: '2 Mega Tetris',    en: '2 Mega Tetris' },
            { k: 's7', step: 3,  es: '3 Super Tetris',   en: '3 Super Tetris' },
            { k: 's6', step: 5,  es: '5 Hexaplex',       en: '5 Hexaplex' },
            { k: 's5', step: 8,  es: '8 Quíntuples',     en: '8 Quintuples' },
            { k: 's4', step: 10, es: '10 Tetris',        en: '10 Tetris' }
          ];
          for (const fd of fastDefs) {
            const totalK = tLineStats[fd.k] + tLineStatsAssisted[fd.k];
            if (totalK >= tFastMegaNext[fd.k]) {
              tFastMegaNext[fd.k] = totalK + fd.step;
              tBonusQueue.push(() => openMegaCoinRoulettePopup(fd.es, fd.en));
            }
          }
        } else {
          const megaMilestones = [
            { key: 'mega_ut5',  hit: (tLineStats.s9 + tLineStatsAssisted.s9) >= 5,  es: '5 Ultra Tetris',   en: '5 Ultra Tetris' },
            { key: 'mega_mt10', hit: (tLineStats.s8 + tLineStatsAssisted.s8) >= 10, es: '10 Mega Tetris',   en: '10 Mega Tetris' },
            { key: 'mega_st15', hit: (tLineStats.s7 + tLineStatsAssisted.s7) >= 15, es: '15 Super Tetris',  en: '15 Super Tetris' },
            { key: 'mega_hx20', hit: (tLineStats.s6 + tLineStatsAssisted.s6) >= 20, es: '20 Hexaplex',      en: '20 Hexaplex' },
            { key: 'mega_pt30', hit: (tLineStats.s5 + tLineStatsAssisted.s5) >= 30, es: '30 Quíntuples',    en: '30 Quintuples' },
            { key: 'mega_t50',  hit: (tLineStats.s4 + tLineStatsAssisted.s4) >= 50, es: '50 Tetris',        en: '50 Tetris' }
          ];
          for (const mm of megaMilestones) {
            if (mm.hit && !tMilestonesClaimed.has(mm.key)) {
              tMilestonesClaimed.add(mm.key);
              tBonusQueue.push(() => openMegaCoinRoulettePopup(mm.es, mm.en));
            }
          }
        }

        flushNextBonusPopup();
      }

      if (tAutoSuper && tAutoTargetLevel && tLevel >= tAutoTargetLevel) {
        const es = isEs();
        const reached = tAutoTargetLevel;
        stopAutoSuper(reached >= MAX_LEVEL
          ? (es ? `¡Nivel ${MAX_LEVEL} alcanzado!` : `Level ${MAX_LEVEL} reached!`)
          : (es ? `¡Hito Nivel ${reached} alcanzado!` : `Milestone Level ${reached} reached!`));
      }
      updateAidButtonsState();
      spawnNextPieceAndCheck();
    }

    function spawnNextPieceAndCheck() {
      tPiece = tNewPiece();
      if (tCollides(tPiece.x, tPiece.y, tPiece.shape)) {
        tOver = true;
        stopTetris();
        updateTetrisHud();
        notifyGameOver(false);
      } else {
        updateTetrisHud();
      }
      tDraw();
    }

    function tMerge() {
      tHint = null;
      if (!tPiece) return;

      // Special falling 1×1 power piece: trigger IMMEDIATELY where it landed!
      if (tPiece.specialSkill) {
        const landR = tPiece.y;
        const landC = tPiece.x;
        const skillId = tPiece.specialSkill;
        const skillIcon = tPiece.specialIcon || '✨';
        pushBoardSnapshot();
        if (skillId === 'color') {
          // Pick color directly beneath or adjacent to the landing cell
          let targetColor = (tBoard[landR + 1] && tBoard[landR + 1][landC]) || null;
          if (!targetColor && tBoard[landR]) {
            targetColor = tBoard[landR][landC - 1] || tBoard[landR][landC + 1] || null;
          }
          if (targetColor) {
            for (let rr = 0; rr < tRows; rr++) for (let cc = 0; cc < tCols; cc++) {
              if (tBoard[rr][cc] === targetColor) tBoard[rr][cc] = null;
            }
          }
        } else if (skillId === 'row1' || skillId === 'row3' || skillId === 'row5') {
          const half = skillId === 'row5' ? 2 : (skillId === 'row3' ? 1 : 0);
          const rowsToDrop = [];
          for (let rr = landR - half; rr <= landR + half; rr++) if (rr >= 0 && rr < tRows) rowsToDrop.push(rr);
          clearRowsAndCompact(rowsToDrop);
        } else {
          const cells = getSkillTargetCells({ id: skillId }, landR, landC);
          for (const [rr, cc] of cells) tBoard[rr][cc] = null;
        }
        tActiveSkill = null;
        if (tAimBannerEl) tAimBannerEl.style.display = 'none';
        showBannerText(`${skillIcon} BOOM!`, isEs() ? '¡Poder activado!' : 'Power triggered!', '#fbbf24', '1.2rem');
        if (tCanvas) { tCanvas.classList.remove('shake'); void tCanvas.offsetWidth; tCanvas.classList.add('shake'); }
        updateTetrisHud();
        updateShopUI();
        spawnNextPieceAndCheck();
        return;
      }

      pushBoardSnapshot();
      tPiecesPlayed++;
      if (currentGameMode === 'supertetris') {
        checkSpecialNumberMilestones();
      }
      if (currentGameMode === 'supertetris' && tNext5kPiecesBonus > 0 && tPiecesPlayed >= tNext5kPiecesBonus) {
        const hitAt5k = tNext5kPiecesBonus;
        const bonus5k = hitAt5k;
        tNext5kPiecesBonus += 5000;
        const es = isEs();
        tBonusQueue.push(() => openFixedMilestonePopup(
          es ? `🏆 ¡HITO ${hitAt5k.toLocaleString()} FICHAS!` : `🏆 ${hitAt5k.toLocaleString()} PIECES MILESTONE!`,
          es ? `+${bonus5k.toLocaleString()} 🪙 Bonus por ${hitAt5k.toLocaleString()} fichas jugadas` : `+${bonus5k.toLocaleString()} 🪙 Bonus for ${hitAt5k.toLocaleString()} pieces played`,
          bonus5k
        ));
      }
      if (currentGameMode === 'supertetris' && tNextPiecesRoulette > 0 && tPiecesPlayed >= tNextPiecesRoulette) {
        const hitAt = tNextPiecesRoulette;
        tNextPiecesRoulette = tPiecesRouletteCodeUsed
          ? getNextPiecesRouletteThreshold(tPiecesPlayed)
          : (Math.floor(tPiecesPlayed / 1000) + 1) * 1000;
        tBonusQueue.push(() => openPiecesRoulettePopup(hitAt));
        if (!tClearing) flushNextBonusPopup();
      } else if (currentGameMode === 'supertetris' && !tClearing && tBonusQueue.length > 0) {
        flushNextBonusPopup();
      }
      for (let r = 0; r < tPiece.shape.length; r++) {
        for (let c = 0; c < tPiece.shape[r].length; c++) {
          if (tPiece.shape[r][c] && tPiece.y + r >= 0 && tBoard[tPiece.y + r]) {
            tBoard[tPiece.y + r][tPiece.x + c] = tPiece.color;
          }
        }
      }

      const fullRows = [];
      for (let r = tRows - 1; r >= 0; r--) {
        if (tBoard[r] && tBoard[r].every(cell => cell !== null)) fullRows.push(r);
      }

      if (fullRows.length > 0) {
        tClearing = true;
        tClearingRows = fullRows;
        tClearFlash = 0;
        tPiece = null;
        showComboBanner(fullRows.length);
        tDraw();

        if (tFlashTimer) clearInterval(tFlashTimer);
        tFlashTimer = setInterval(() => {
          tClearFlash++;
          tDraw();
          if (tClearFlash >= 6) {
            clearInterval(tFlashTimer);
            tFlashTimer = null;
            finishLineClear();
            if (tCreditBoostLeft > 0) {
              tCreditBoostLeft--;
              if (tCreditBoostLeft === 0) tCreditBoostMult = 1;
              updateShopUI();
            }
          }
        }, 65);
      } else {
        if (tCreditBoostLeft > 0) {
          tCreditBoostLeft--;
          if (tCreditBoostLeft === 0) tCreditBoostMult = 1;
        }
        spawnNextPieceAndCheck();
      }
    }

    function tMove(dx, dy) {
      if (!isTetrisMode(currentGameMode) || tOver || tPaused || tClearing || !tPiece || isShopBlocking()) return;
      if (!tCollides(tPiece.x + dx, tPiece.y + dy, tPiece.shape)) {
        tPiece.x += dx;
        tPiece.y += dy;
        tMovesMade++;
      } else if (dy === 1) {
        tMerge();
      }
      tDraw();
    }

    function tMoveFast(dir) {
      if (!isTetrisMode(currentGameMode) || tOver || tPaused || tClearing || !tPiece || isShopBlocking()) return;
      let moved = false;
      while (!tCollides(tPiece.x + dir, tPiece.y, tPiece.shape)) { tPiece.x += dir; moved = true; }
      if (moved) tMovesMade++;
      tDraw();
    }

    function tRotate() {
      if (!isTetrisMode(currentGameMode) || tOver || tPaused || tClearing || !tPiece || isShopBlocking()) return;
      const rot = rotateMatrix(tPiece.shape);
      if (!tCollides(tPiece.x, tPiece.y, rot)) {
        tPiece.shape = rot;
        tMovesMade++;
        tDraw();
      }
    }

    function tDrop() {
      if (!isTetrisMode(currentGameMode) || tOver || tPaused || tClearing || !tPiece || isShopBlocking()) return;
      while (!tCollides(tPiece.x, tPiece.y + 1, tPiece.shape)) tPiece.y++;
      tMovesMade++;
      tMerge();
      tDraw();
    }

    function togglePause() {
      if (!isTetrisMode(currentGameMode) || tOver) return;
      tPaused = !tPaused;
      if (pauseOverlay) pauseOverlay.classList.toggle('hidden', !tPaused);
      if (tPaused) {
        if (tTimer) { clearInterval(tTimer); tTimer = null; }
      } else {
        startTetrisLoop();
      }
      updateTetrisHud();
    }

    function handleHintClick() {
      if (!isTetrisMode(currentGameMode) || tOver || tPaused || tClearing || !tPiece) return;
      if (tLevel >= MAX_LEVEL) {
        updateAidButtonsState();
        return;
      }
      const best = computeBestHint();
      if (best) {
        const moveDelta = (best.rot || 0) + Math.abs(best.x - tPiece.x) + Math.max(1, best.y - tPiece.y);
        tMovesMade += moveDelta;
        tPiece.shape = best.shape.map(r => [...r]);
        tPiece.x = best.x;
        tPiece.y = best.y;
        tHint = best;
        showBannerText('💡 HINT', isEs() ? 'Ficha colocada en la mejor jugada' : 'Piece placed in best move', '#22c55e', '1rem');
        tDraw();
        tMerge();
      }
    }

    let tAutoShopCooldown = 0;

    function flashShopGroupTile(skillId) {
      if (!tShopListEl) return;
      const gi = SHOP_GROUPS.findIndex(g => g.items.some(it => it.id === skillId));
      if (gi < 0) return;
      const btn = tShopListEl.querySelector(`[data-group-idx="${gi}"]`);
      if (!btn) return;
      btn.classList.remove('auto-bought');
      void btn.offsetWidth;
      btn.classList.add('auto-bought');
      setTimeout(() => btn.classList.remove('auto-bought'), 950);
    }

    function getBoardDangerRatio() {
      if (!tBoard.length) return 0;
      for (let r = 0; r < tRows; r++) {
        for (let c = 0; c < tCols; c++) {
          if (tBoard[r][c] !== null) return (tRows - r) / tRows;
        }
      }
      return 0;
    }

    function showAutoShopTutorialPurchase({ cost, reason, skillId, onExecute }) {
      const grp = SHOP_GROUPS.find(g => g.items.some(it => it.id === skillId));
      if (!tPickerOverlayEl || !grp) { onExecute(); return; }
      if (tTimer) { clearInterval(tTimer); tTimer = null; }
      tPickerOpen = true;
      tPendingPickerCost = 0;
      const es = isEs();
      flashShopGroupTile(skillId);

      // Show floating "-X 🪙" cost deduction right above Credits card
      const cardEl = qs('tetrisCoinsCard');
      if (cardEl && cost > 0) {
        const rect = cardEl.getBoundingClientRect();
        const floatBadge = document.createElement('div');
        floatBadge.className = 'tt-coin-float';
        floatBadge.style.color = '#fb7185';
        floatBadge.style.textShadow = '0 0 12px rgba(244,63,94,0.85), 0 2px 6px rgba(0,0,0,0.85)';
        floatBadge.textContent = `-${formatCoins(cost)} 🪙`;
        floatBadge.style.left = `${rect.left + rect.width / 2}px`;
        floatBadge.style.top = `${Math.max(18, rect.top - 4)}px`;
        document.body.appendChild(floatBadge);
        setTimeout(() => floatBadge.remove(), 1400);
      }

      // Open the REAL group submenu, highlight the AI's chosen option, and explain WHY underneath
      tPickerOverlayEl.style.display = 'flex';
      tPickerOverlayEl.innerHTML = `
        <h4 style="color:#fde047;margin:0 0 6px;">${grp.ico} ${es ? grp.es : grp.en}</h4>
        <div class="tetris-picker-grid" id="ttAutoShopGrid" style="grid-template-columns:repeat(auto-fill,minmax(78px,1fr));width:94%;justify-content:center;"></div>
        <div style="margin-top:10px;padding:7px 12px;border-radius:10px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.55);color:#f8fafc;font-size:0.78rem;line-height:1.35;max-width:340px;text-align:center;">
          <strong style="color:#fde047;">✅ ${es ? 'Elegido' : 'Selected'} (-${formatCoins(cost)} 🪙):</strong> ${reason}
        </div>
      `;
      const grid = qs('ttAutoShopGrid');
      grp.items.forEach(sk => {
        const isChosen = sk.id === skillId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tetris-picker-item';
        btn.style.flexDirection = 'column';
        btn.style.gap = '3px';
        btn.style.fontWeight = '900';
        btn.disabled = true;
        if (isChosen) {
          btn.style.border = '2px solid #fde047';
          btn.style.background = 'rgba(250, 204, 21, 0.28)';
          btn.style.boxShadow = '0 0 18px rgba(250, 204, 21, 0.85)';
          btn.style.color = '#fef9c3';
          btn.style.transform = 'scale(1.06)';
          btn.style.opacity = '1';
        } else {
          btn.style.color = '#94a3b8';
          btn.style.opacity = '0.42';
        }
        const lbl = (es && sk.labelEs) ? sk.labelEs : sk.label;
        const dispCost = isChosen ? cost : sk.cost;
        btn.innerHTML = `<span style="font-size:0.92rem;">${isChosen ? '✅ ' : ''}${lbl}</span><span style="font-size:0.72rem;color:${isChosen ? '#fde047' : '#64748b'};">${dispCost} 🪙</span>`;
        grid?.appendChild(btn);
      });

      setTimeout(() => {
        tPickerOpen = false;
        tPickerOverlayEl.style.display = 'none';
        if (!tOver) {
          onExecute();
          updateShopUI();
          if (!tPaused && !tOver && !tClearing) startTetrisLoop();
          tDraw();
        }
      }, 1600);
    }

    function maybeAutoBuySkill() {
      if (!tAutoSuper || currentGameMode !== 'supertetris' || tOver || tPaused || tClearing || tPickerOpen || tActiveSkill) return;
      if (qs('tetrisShopPanel')?.classList.contains('panel-hidden')) return;
      if (tAutoShopCooldown > 0) { tAutoShopCooldown--; return; }
      const es = isEs();
      const danger = getBoardDangerRatio();

      // 1) Critical danger (>= 76%): Clean Top 20% to survive & teach emergency cleanup
      if (danger >= 0.76 && tCoins >= 500) {
        const sk = SKILLS_CATALOG.find(s => s.id === 'clean20');
        if (sk) {
          tAutoShopCooldown = 25;
          showAutoShopTutorialPurchase({
            ico: '💥', name: es ? 'Limpiar 20% Arriba' : 'Clean Top 20%', cost: sk.cost, skillId: sk.id,
            reason: es ? 'Altura crítica (>76%): limpia el 20% superior para evitar perder.' : 'Critical height (>76%): wipes the top 20% to avoid Game Over.',
            onExecute: () => executeSkillPurchase(sk.id)
          });
          return;
        }
      }

      // 2) High danger (>= 62%): Gravity Crush to compact holes, or Classic ×30 to calm down
      if (danger >= 0.62 && tCoins >= 1200) {
        const sk = SKILLS_CATALOG.find(s => s.id === 'gravity');
        if (sk) {
          tAutoShopCooldown = 30;
          showAutoShopTutorialPurchase({
            ico: '🧲', name: es ? 'Gravedad Total' : 'Gravity Crush', cost: sk.cost, skillId: sk.id,
            reason: es ? 'Muchos huecos (>62%): compacta todos los bloques hacia abajo.' : 'Stack high (>62%): compacts all blocks down to remove holes.',
            onExecute: () => executeSkillPurchase(sk.id)
          });
          return;
        }
      }
      if (danger >= 0.58 && tClassicCalmLeft === 0 && tCoins >= 250) {
        const sk = SKILLS_CATALOG.find(s => s.id === 'classic30');
        if (sk) {
          tAutoShopCooldown = 32;
          showAutoShopTutorialPurchase({
            ico: '🧘', name: es ? 'Clásicas ×30' : 'Classic ×30', cost: sk.cost, skillId: sk.id,
            reason: es ? 'Pila elevada (>58%): solo piezas clásicas fáciles durante 30 turnos.' : 'High stack (>58%): spawns only classic pieces for 30 turns.',
            onExecute: () => executeSkillPurchase(sk.id)
          });
          return;
        }
      }

      // 3) Safe stack & good balance: invest in Credits Boost (300 pieces)
      if (danger < 0.50 && tCreditBoostLeft === 0) {
        const boostPick = tCoins >= 3000 ? { mult: 5, cost: 3000 }
          : (tCoins >= 2000 ? { mult: 3, cost: 2000 }
          : (tCoins >= 1000 ? { mult: 2, cost: 1000 } : null));
        if (boostPick) {
          tAutoShopCooldown = 25;
          showAutoShopTutorialPurchase({
            ico: '💰', name: es ? `Créditos ×${boostPick.mult} (300 fichas)` : `Credits ×${boostPick.mult} (300 pieces)`, cost: boostPick.cost, skillId: `cboost${boostPick.mult}`,
            reason: es ? `Tablero seguro (<50%): invierte para multiplicar las ganancias ×${boostPick.mult} en 300 fichas.` : `Safe board (<50%): invests to multiply rewards ×${boostPick.mult} for 300 pieces.`,
            onExecute: () => {
              tCoins = Math.round((tCoins - boostPick.cost) * 100) / 100;
              tCreditBoostMult = Math.max(tCreditBoostMult, boostPick.mult);
              tCreditBoostLeft += 300;
            }
          });
          return;
        }
      }

      // 4) Score multiplier: Gold ×2 (5 clears) when wealthy
      if (tGoldClearsLeft === 0 && tCoins >= 600 && danger < 0.55) {
        const sk = SKILLS_CATALOG.find(s => s.id === 'gold');
        if (sk) {
          tAutoShopCooldown = 28;
          showAutoShopTutorialPurchase({
            ico: '⭐', name: es ? 'Oro ×2 (5 cortes)' : 'Gold ×2 (5 clears)', cost: sk.cost, skillId: sk.id,
            reason: es ? 'Buen saldo: duplica el puntaje obtenido en los próximos 5 cortes.' : 'Good balance: doubles score earned on the next 5 line clears.',
            onExecute: () => executeSkillPurchase(sk.id)
          });
          return;
        }
      }

      // 5) Speed relief at high levels: Slow-Mo 15s
      if (tLevel >= 20 && Date.now() >= tSlowUntil && tCoins >= 180) {
        const sk = SKILLS_CATALOG.find(s => s.id === 'slow');
        if (sk) {
          tAutoShopCooldown = 40;
          showAutoShopTutorialPurchase({
            ico: '❄️', name: es ? 'Lento 15s' : 'Slow-Mo 15s', cost: sk.cost, skillId: sk.id,
            reason: es ? 'Velocidad alta (Nv.20+): ralentiza la caída por 15 segundos.' : 'Fast level (Lv.20+): slows piece falling speed for 15 seconds.',
            onExecute: () => executeSkillPurchase(sk.id)
          });
        }
      }
    }

    function handleAutoSuperClick() {
      if (!isTetrisMode(currentGameMode) || tOver) return;
      const es = isEs();
      if (tAutoSuper) {
        stopAutoSuper(es ? 'Auto-juego detenido' : 'Auto-play stopped');
        return;
      }
      const target = getNextAutoMilestone(tLevel);
      if (!target || tLevel >= MAX_LEVEL) {
        updateAidButtonsState();
        return;
      }
      if (tPaused) togglePause();
      if (tAutoTimer) { clearInterval(tAutoTimer); tAutoTimer = null; }
      tAutoSuper = true;
      tAutoTargetLevel = target;
      if (autoSuperBtn) {
        autoSuperBtn.classList.add('active');
        autoSuperBtn.textContent = getTexts().autoActive(target);
      }
      showBannerText(es ? '⚡ AUTO ULTRA TETRIS' : '⚡ AUTO ULTRA TETRIS', es ? `Resolviendo hasta Nivel ${target}` : `Auto-playing up to Level ${target}`, '#e879f9', '1rem');

      tAutoTimer = setInterval(() => {
        if (!tAutoSuper || tOver || tPaused || !isTetrisMode(currentGameMode)) {
          if (tOver) stopAutoSuper();
          return;
        }
        if (tLevel >= tAutoTargetLevel) {
          stopAutoSuper(tLevel >= MAX_LEVEL
            ? (isEs() ? `¡Nivel ${MAX_LEVEL} alcanzado!` : `Level ${MAX_LEVEL} reached!`)
            : (isEs() ? `¡Hito Nivel ${tAutoTargetLevel} alcanzado!` : `Milestone Level ${tAutoTargetLevel} reached!`));
          updateAidButtonsState();
          return;
        }
        if (tClearing || !tPiece || tPickerOpen || tActiveSkill) return;
        maybeAutoBuySkill();
        if (tClearing || !tPiece || tPickerOpen || tActiveSkill) return;
        const best = computeBestHint();
        if (best) {
          const moveDelta = (best.rot || 0) + Math.abs(best.x - tPiece.x) + Math.max(1, best.y - tPiece.y);
          tMovesMade += moveDelta;
          tPiece.shape = best.shape.map(r => [...r]);
          tPiece.x = best.x;
          tPiece.y = best.y;
          tDraw();
          tMerge();
        }
      }, 90);
    }

    function initTetris(opts = {}) {
      stopTetris();
      if (comboOverlay) comboOverlay.innerHTML = '';
      tPaused = false;
      if (pauseOverlay) pauseOverlay.classList.add('hidden');
      stopAutoSuper();
      tClearing = false;
      tClearingRows = [];
      tHint = null;
      showExtraControls = false;
      showGameSummary = true;
      showGhostPiece = false;
      showNextHint = false;
      showCodesHint = false;
      allowAidCredits = false;
      tClearFromAid = false;

      const modeSel = qs('tetrisModeSelect');
      const raritySel = qs('tetrisRaritySelect');

      if (opts.mode) currentGameMode = normalizeMode(opts.mode);
      else if (modeSel) currentGameMode = normalizeMode(modeSel.value);
      if (modeSel) modeSel.value = currentGameMode;

      const rawDiff = (opts.difficulty !== undefined) ? opts.difficulty : (raritySel ? raritySel.value : tDifficulty);
      tDifficulty = normalizeDifficulty(rawDiff);
      if (raritySel) raritySel.value = String(tDifficulty);

      if (opts.theme) currentThemeKey = normalizeTheme(opts.theme);
      else if (tetrisThemeSelect) currentThemeKey = normalizeTheme(tetrisThemeSelect.value);
      if (stageEl) stageEl.dataset.theme = currentThemeKey;
      if (tetrisThemeSelect) tetrisThemeSelect.value = currentThemeKey;

      const sizeVal = normalizeSize(opts.size !== undefined ? opts.size : (tetrisDiffSelect ? tetrisDiffSelect.value : '30x20'));
      if (tetrisDiffSelect) tetrisDiffSelect.value = sizeVal;
      const [hStr, wStr] = sizeVal.split('x');
      tRows = parseInt(hStr, 10) || 30;
      tCols = parseInt(wStr, 10) || 20;

      tBlock = Math.max(9, Math.floor(480 / tRows));
      if (tCanvas) {
        tCanvas.width = tCols * tBlock;
        tCanvas.height = tRows * tBlock;
        tCanvas.style.aspectRatio = `${tCols} / ${tRows}`;
      }

      const isSuper = currentGameMode === 'supertetris';
      tActiveShapes = isSuper ? SUPER_SHAPES : CLASSIC_SHAPES;
      syncActiveColors();

      tPiecesSinceRare = 0;
      tPiecesSinceBasicCrazy = 0;
      tPiecesSinceVara = 0;
      tPiecesSinceVaraUltra = 0;
      tPiecesSinceGhostBar = 0;
      tPiecesSincePunto = 0;
      tSpecialBarCooldown = 0;
      tGhostBarBag = GHOST_BAR_INDICES.map((_, i) => i);
      tForceClassicAfterRare = false;
      tLastWasComplex = false;
      tClassicBag = shuffleBag(CLASSIC_INDICES.length);
      tBasicCrazyBag = shuffleBag(BASIC_CRAZY_INDICES.length);
      tRareBag = RARE_INDICES.map((_, i) => i);
      tNextQueue = [];
      fillNextQueue();

      tBoard = Array.from({ length: tRows }, () => Array(tCols).fill(null));
      applyPrefillForDifficulty();
      tScore = 0;
      tLines = 0;
      tLevel = 0;
      tPiecesPlayed = 0;
      tMovesMade = 0;
      tOver = false;
      tLineStats = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0, s8: 0, s9: 0 };
      tLineStatsAssisted = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0, s8: 0, s9: 0 };
      tCoins = 0;
      tLastClearBucket = 0;
      tStreakCount = 0;
      tMaxZoneReached = 1;
      tMilestonesClaimed = new Set();
      tBonusQueue = [];
      tKonamiBuf = [];
      tKonamiUsed = false;
      tRouletteBuf = [];
      tRouletteCodeUsed = false;
      tNextRouletteEvery50 = 0;
      tFastMegaBuf = [];
      tFastMegaCodeUsed = false;
      tFastMegaNext = { s9: 1, s8: 2, s7: 3, s6: 5, s5: 8, s4: 10 };
      tPiecesRouletteBuf = [];
      tPiecesRouletteCodeUsed = false;
      tNextPiecesRoulette = 1000;
      tNext5kPiecesBonus = 5000;
      tLastMilestoneVal = { score: 0, pieces: 0, lines: 0, level: 0 };
      tSlowUntil = 0;
      tGoldClearsLeft = 0;
      tGoldMult = 1;
      tCreditBoostLeft = 0;
      tCreditBoostMult = 1;
      tClassicCalmLeft = 0;
      tForcedPieceIdx = null;
      tForcedPieceLeft = 0;
      tBoardHistory = [];
      tActiveSkill = null;
      tPickerOpen = false;
      tPendingPickerCost = 0;
      if (tAimBannerEl) tAimBannerEl.style.display = 'none';
      if (tPickerOverlayEl) tPickerOverlayEl.style.display = 'none';
      tPiece = tNewPiece();

      updateTitle();
      syncSectionVisibility();
      updateTetrisHud();
      updateAidButtonsState();
      tDraw();
      if (App.core.timer) {
        if (typeof App.core.timer.resetTimer === 'function') App.core.timer.resetTimer();
        if (typeof App.core.timer.startTimer === 'function') App.core.timer.startTimer();
      }
      startTetrisLoop();
    }

    function buildMarkup() {
      if (!stageEl) return;
      stageEl.dataset.theme = currentThemeKey;
      const tx = getTexts();

      stageEl.innerHTML = `
        <div class="tetris-wrap" id="tetrisWrap">
          <div class="tetris-canvas-box" id="tetrisTouchArea">
            <div class="tetris-next-panel" id="tetrisNextPanel">
              <!-- Section 1: Next pieces -->
              <section class="tetris-section tetris-section-next" id="tetrisSecNext" data-tetris-section="next">
                <h3 id="tetrisNextTitle">${tx.nextMulti(3)}</h3>
                <div class="tetris-next-list" id="tetrisNextList"></div>
              </section>

              <!-- Section 2: Level & Score -->
              <section class="tetris-section tetris-section-level" id="tetrisSecLevelScore" data-tetris-section="levelScore">
                <h4 class="tetris-section-title" id="ttSecLevelTitle">${tx.secLevel}</h4>
                <div class="tetris-score-card">
                  <div class="tetris-score-hero">
                    <div class="tetris-kpi">
                      <span class="tetris-kpi-label" id="ttLblZone">🗺 ${isEs() ? 'Zona' : 'Zone'}</span>
                      <span class="tetris-kpi-val" style="color:#c084fc;" id="ttZoneVal">1</span>
                    </div>
                    <div class="tetris-kpi right">
                      <span class="tetris-kpi-label" id="ttLblLevel">${tx.level}</span>
                      <span class="tetris-kpi-val lvl" id="ttLvlVal">0/${MAX_LEVEL}</span>
                    </div>
                  </div>
                  <div class="tetris-kpi-divider"></div>
                  <div class="tetris-score-hero">
                    <div class="tetris-kpi">
                      <span class="tetris-kpi-label" id="ttLblLines">${tx.lines}</span>
                      <span class="tetris-kpi-val lns" id="ttLinesVal">0</span>
                    </div>
                    <div class="tetris-kpi right">
                      <span class="tetris-kpi-label" id="ttLblScore">${tx.score}</span>
                      <span class="tetris-kpi-val pts" id="ttScoreVal">0</span>
                    </div>
                  </div>
                  <div class="tetris-kpi-divider"></div>
                  <div class="tetris-score-hero">
                    <div class="tetris-kpi">
                      <span class="tetris-kpi-label" id="ttLblPieces">🧩 ${isEs() ? 'Fichas' : 'Pieces'}</span>
                      <span class="tetris-kpi-val" style="color:#7dd3fc;font-size:0.82rem;" id="ttPiecesVal">0</span>
                    </div>
                    <div class="tetris-kpi right">
                      <span class="tetris-kpi-label" id="ttLblMoves">👣 ${isEs() ? 'Movs' : 'Moves'}</span>
                      <span class="tetris-kpi-val" style="color:#f9a8d4;font-size:0.82rem;" id="ttMovesVal">0</span>
                    </div>
                  </div>
                  <span class="tetris-pause-badge" id="ttPauseBadge">${tx.pausedBadge}</span>
                </div>
              </section>

              <!-- Section 3: Game Summary (always visible) -->
              <section class="tetris-section tetris-section-markers" id="tetrisSecMarkers" data-tetris-section="markers">
                <h4 class="tetris-section-title" id="ttSecSummaryTitle">${tx.secSummary}</h4>
                <div class="tetris-summary-sub" id="ttSummarySub"><span class="tetris-summary-sub-cols"><span class="stat-real" id="ttLblManual">${tx.summaryManual}</span><span class="stat-sep">/</span><span class="stat-assist" id="ttLblAssisted">${tx.summaryAssisted}</span></span></div>
                <div class="tetris-stats-list">
                  <div class="tetris-stat-row s1"><span class="tetris-stat-left"><span class="tetris-stat-ico">🔹</span><span id="ttLblS1">${tx.s1}</span></span><span class="tetris-stat-val" id="ttS1Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s2"><span class="tetris-stat-left"><span class="tetris-stat-ico">💚</span><span id="ttLblS2">${tx.s2}</span></span><span class="tetris-stat-val" id="ttS2Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s3"><span class="tetris-stat-left"><span class="tetris-stat-ico">⭐</span><span id="ttLblS3">${tx.s3}</span></span><span class="tetris-stat-val" id="ttS3Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s4"><span class="tetris-stat-left"><span class="tetris-stat-ico">🔥</span><span id="ttLblS4">${tx.s4}</span></span><span class="tetris-stat-val" id="ttS4Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s5"><span class="tetris-stat-left"><span class="tetris-stat-ico">🚀</span><span id="ttLblS5">${tx.s5}</span></span><span class="tetris-stat-val" id="ttS5Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s6"><span class="tetris-stat-left"><span class="tetris-stat-ico">🌟</span><span id="ttLblS6">${tx.s6}</span></span><span class="tetris-stat-val" id="ttS6Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s7"><span class="tetris-stat-left"><span class="tetris-stat-ico">👑</span><span id="ttLblS7">${tx.s7}</span></span><span class="tetris-stat-val" id="ttS7Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s8"><span class="tetris-stat-left"><span class="tetris-stat-ico">🪐</span><span id="ttLblS8">${tx.s8}</span></span><span class="tetris-stat-val" id="ttS8Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                  <div class="tetris-stat-row s9"><span class="tetris-stat-left"><span class="tetris-stat-ico">💎</span><span id="ttLblS9">${tx.s9}</span></span><span class="tetris-stat-val" id="ttS9Val"><span class="stat-real">0</span><span class="stat-sep">/</span><span class="stat-assist">0</span></span></div>
                </div>
              </section>

              <!-- Section 4: Basic controls -->
              <section class="tetris-section tetris-section-basic" id="tetrisSecBasicControls" data-tetris-section="basicControls">
                <h4 class="tetris-section-title" id="ttSecControlsTitle">${tx.secControls}</h4>
                <div class="tetris-dpad-grid">
                  <button type="button" id="tRotBtn" class="ctrl-btn rot-btn" title="${tx.rotTitle}">${ICONS.rot}</button>
                  <button type="button" id="tLeftBtn" class="ctrl-btn left-btn" title="${tx.leftTitle}">${ICONS.left}</button>
                  <button type="button" id="tDownBtn" class="ctrl-btn down-btn" title="${tx.downTitle}">${ICONS.down}</button>
                  <button type="button" id="tRightBtn" class="ctrl-btn right-btn" title="${tx.rightTitle}">${ICONS.right}</button>
                </div>
              </section>

              <!-- Section 5: Extra controls (toggled via Hints -> Extra Controls, OFF by default) -->
              <section class="tetris-section tetris-section-extra" id="tetrisSecExtraControls" data-tetris-section="extraControls" style="display:none;">
                <h4 class="tetris-section-title" id="ttSecExtraTitle">${tx.secExtra}</h4>
                <div class="tetris-fast-row">
                  <button type="button" id="tFastLeftBtn" class="ctrl-btn fast-xl" title="${tx.fastLeftTitle}">${ICONS.fastLeft}</button>
                  <button type="button" id="tFastRightBtn" class="ctrl-btn fast-xl" title="${tx.fastRightTitle}">${ICONS.fastRight}</button>
                </div>
                <button type="button" id="tDropBtn" class="ctrl-btn drop-xl" title="${tx.dropTitle}">${ICONS.drop}</button>
              </section>
            </div>

            <div class="tetris-stage-wrap">
              <canvas id="tetrisCanvas" width="320" height="480"></canvas>
              <div id="comboOverlay"></div>
              <div class="tetris-aim-banner" id="ttAimBanner" style="display:none;"></div>
              <div class="tetris-picker-overlay" id="ttPickerOverlay" style="display:none;"></div>
              <div class="pause-overlay hidden" id="pauseOverlay">
                <span id="ttPausedOverlayTxt">${tx.pausedOverlay}</span>
                <button type="button" class="primary" id="resumeOverlayBtn" style="font-size:0.9rem;padding:8px 16px;">${tx.continueBtn}</button>
              </div>
            </div>

            <!-- Right Panel: Credits Balance + Purchasable Skills Shop (Super Tetris) -->
            <aside class="tetris-shop-panel" id="tetrisShopPanel" style="display:none;">
              <div class="tetris-coins-card" id="tetrisCoinsCard">
                <div class="tetris-coins-top">
                  <div class="tetris-coins-inline">
                    <span class="tetris-coins-val" id="ttCoinsVal">0 🪙</span>
                    <span class="tetris-coins-label" id="ttCoinsLabel">Credits</span>
                  </div>
                  <span class="tetris-streak-pill" id="ttStreakPill">🔥 ×1</span>
                </div>
                <div class="tetris-buffs-row" id="ttBuffsRow"></div>
              </div>
              <div class="tetris-shop-list-wrap">
                <h4 class="tetris-section-title" id="ttShopTitle">🛒 Skills Shop</h4>
                <div class="tetris-shop-list" id="ttShopList">
                  ${SHOP_GROUPS.map((grp, gi) => {
                    const minCost = Math.min(...grp.items.map(it => it.cost));
                    return `
                      <button type="button" class="tetris-group-tile" data-group-idx="${gi}" disabled title="${isEs() ? grp.es : grp.en} (${minCost}+ 🪙)">
                        <span class="tile-ico">${grp.ico}</span>
                        <span class="tile-cost">${minCost}🪙</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              <div class="tetris-codes-card" id="tetrisCodesCard" style="display:none;"></div>
            </aside>
          </div>
        </div>
      `;

      tCanvas = qs('tetrisCanvas');
      tCtx = tCanvas ? tCanvas.getContext('2d') : null;
      comboOverlay = qs('comboOverlay');
      tetrisNextTitle = qs('tetrisNextTitle');
      tetrisNextList = qs('tetrisNextList');
      pauseOverlay = qs('pauseOverlay');
      autoSuperBtn = qs('btnReset');
      const dupAutoBtn = qs('btnTetrisAutoSuper');
      if (dupAutoBtn) dupAutoBtn.style.display = 'none';
      extraCtrlToggleBtn = qs('btnTetrisExtraControls');
      summaryToggleBtn = null;
      ghostToggleBtn = qs('btnTetrisGhost');
      nextHintToggleBtn = qs('btnTetrisNextHint');
      codesHintToggleBtn = qs('btnTetrisCodesHint');
      aidCreditsToggleBtn = qs('btnTetrisAidCredits');
      tetrisDiffSelect = qs('tetrisDiffSelect');
      tetrisThemeSelect = qs('tetrisThemeSelect');
      pauseBadgeEl = qs('ttPauseBadge');
      tShopPanelEl = qs('tetrisShopPanel');
      tCoinsValEl = qs('ttCoinsVal');
      tStreakPillEl = qs('ttStreakPill');
      tBuffsRowEl = qs('ttBuffsRow');
      tShopListEl = qs('ttShopList');
      tAimBannerEl = qs('ttAimBanner');
      tPickerOverlayEl = qs('ttPickerOverlay');

      const sig = abortCtrl ? { signal: abortCtrl.signal } : undefined;
      tShopListEl?.querySelectorAll('.tetris-group-tile').forEach(tile => {
        tile.addEventListener('click', () => {
          const gi = parseInt(tile.dataset.groupIdx, 10);
          if (SHOP_GROUPS[gi]) openGroupOptionsModal(SHOP_GROUPS[gi]);
        }, sig);
      });
      const getCanvasCell = (e) => {
        if (!tCanvas) return null;
        const rect = tCanvas.getBoundingClientRect();
        const c = Math.floor(((e.clientX - rect.left) / rect.width) * tCols);
        const r = Math.floor(((e.clientY - rect.top) / rect.height) * tRows);
        if (r < 0 || r >= tRows || c < 0 || c >= tCols) return null;
        return { r, c };
      };
      tCanvas?.addEventListener('mousemove', (e) => {
        if (!tActiveSkill) return;
        const pos = getCanvasCell(e);
        if (!pos) return;
        tActiveSkill.hoverR = pos.r;
        tActiveSkill.hoverC = pos.c;
        tDraw();
      }, sig);
      tCanvas?.addEventListener('click', (e) => {
        if (!tActiveSkill) return;
        const pos = getCanvasCell(e);
        if (!pos) return;
        handleBoardClickForSkill(pos.r, pos.c);
      }, sig);
      qs('tFastLeftBtn')?.addEventListener('click', () => { trackKonami('FL'); tMoveFast(-1); }, sig);
      qs('tLeftBtn')?.addEventListener('click', () => { trackKonami('L'); tMove(-1, 0); }, sig);
      qs('tRotBtn')?.addEventListener('click', () => { trackKonami('U'); tRotate(); }, sig);
      qs('tDownBtn')?.addEventListener('click', () => { trackKonami('D'); tMove(0, 1); }, sig);
      qs('tRightBtn')?.addEventListener('click', () => { trackKonami('R'); tMove(1, 0); }, sig);
      qs('tFastRightBtn')?.addEventListener('click', () => { trackKonami('FR'); tMoveFast(1); }, sig);
      qs('tDropBtn')?.addEventListener('click', () => { trackKonami('DROP'); tDrop(); }, sig);
      qs('resumeOverlayBtn')?.addEventListener('click', () => {
        if (App.core.timer && typeof App.core.timer.isPaused === 'function' && App.core.timer.isPaused()) {
          App.core.timer.togglePauseContinueGame();
        }
        if (tPaused) togglePause();
      }, sig);
      // btnReset (Show Solution) calls showSolution() via router.js
      extraCtrlToggleBtn?.addEventListener('click', () => {
        showExtraControls = !showExtraControls;
        syncSectionVisibility();
      }, sig);
      // Game Summary is now permanently visible (no longer a Hint toggle)
      ghostToggleBtn?.addEventListener('click', () => {
        showGhostPiece = !showGhostPiece;
        syncSectionVisibility();
        tDraw();
      }, sig);
      nextHintToggleBtn?.addEventListener('click', () => {
        if (tDifficulty < 4) return;
        showNextHint = !showNextHint;
        fillNextQueue();
        syncSectionVisibility();
        renderNextQueue();
      }, sig);
      codesHintToggleBtn?.addEventListener('click', () => {
        showCodesHint = !showCodesHint;
        syncSectionVisibility();
      }, sig);
      aidCreditsToggleBtn?.addEventListener('click', () => {
        allowAidCredits = !allowAidCredits;
        syncSectionVisibility();
      }, sig);
      tetrisDiffSelect?.addEventListener('change', () => initTetris({ size: tetrisDiffSelect.value }), sig);
      tetrisThemeSelect?.addEventListener('change', (e) => applyTheme(e.target.value), sig);
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="tetrisStageArea"></div>';
      stageEl = qs('tetrisStageArea');
      abortCtrl = new AbortController();
      buildMarkup();

      const sig = { signal: abortCtrl.signal };
      qs('tetrisModeSelect')?.addEventListener('change', (e) => initTetris({ mode: e.target.value }), sig);
      qs('tetrisRaritySelect')?.addEventListener('change', (e) => initTetris({ difficulty: e.target.value }), sig);

      if (typeof App.state.sfxEnabled !== 'boolean') App.state.sfxEnabled = true;
      if (typeof App.state.sfxVolume !== 'number') App.state.sfxVolume = 0.75;
      const syncSfxBtn = () => {
        const btn = qs('btnTetrisSfx');
        if (btn) {
          const on = App.state.sfxEnabled !== false;
          btn.textContent = on ? '🔊 SFX: ON' : '🔇 SFX: OFF';
          btn.classList.toggle('active', on);
          btn.setAttribute('aria-pressed', String(on));
        }
        const grp = qs('sfxVolumeGroup');
        if (grp && App.state.activeGame === 'tetris') grp.style.display = 'flex';
        const slider = qs('sfxVolume');
        if (slider) slider.value = String(Math.round((App.state.sfxVolume ?? 0.75) * 100));
      };
      syncSfxBtn();
      qs('btnTetrisSfx')?.addEventListener('click', () => {
        App.state.sfxEnabled = !(App.state.sfxEnabled !== false);
        syncSfxBtn();
      }, sig);
      qs('sfxVolume')?.addEventListener('input', (e) => {
        App.state.sfxVolume = Math.max(0, Math.min(1, Number(e.target.value) / 100));
        if (App.state.sfxVolume > 0 && App.state.sfxEnabled === false) {
          App.state.sfxEnabled = true;
          syncSfxBtn();
        }
      }, sig);

      document.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'tetris') return;
        if (e.key === 'Escape' && (tActiveSkill || tPickerOpen)) { e.preventDefault(); cancelActiveSkill(true); return; }
        // Allow normal movement when controlling a falling 1×1 special skill piece!
        if (tPickerOpen || (tActiveSkill && tActiveSkill.kind !== 'aim')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); if (!e.repeat) trackKonami('L'); tMove(-1, 0); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) trackKonami('R'); tMove(1, 0); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) trackKonami('U'); tRotate(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat) trackKonami('D'); tMove(0, 1); }
        else if (e.key === ' ') { e.preventDefault(); if (!e.repeat) trackKonami('DROP'); tDrop(); }
        else if (e.key.toLowerCase() === 'p') { togglePause(); }
      }, sig);
    }

    function unmount() {
      stopTetris();
      if (autoSuperBtn) {
        autoSuperBtn.classList.remove('active');
        autoSuperBtn.disabled = false;
      }
      if (abortCtrl) { abortCtrl.abort(); abortCtrl = null; }
      tCanvas = null;
      tCtx = null;
      stageEl = null;
    }

    function serializeState() {
      const slowRem = Math.max(0, tSlowUntil - Date.now());
      return {
        mode: currentGameMode,
        theme: currentThemeKey,
        rows: tRows,
        cols: tCols,
        difficulty: tDifficulty,
        board: tBoard.map(row => row.slice()),
        piece: tPiece ? {
          x: tPiece.x,
          y: tPiece.y,
          color: tPiece.color,
          shape: tPiece.shape.map(r => r.slice()),
          ...(tPiece.specialSkill ? { specialSkill: tPiece.specialSkill, specialIcon: tPiece.specialIcon } : {})
        } : null,
        nextQueue: tNextQueue.slice(),
        bags: {
          classic: tClassicBag.slice(),
          basicCrazy: tBasicCrazyBag.slice(),
          rare: tRareBag.slice(),
          ghostBar: tGhostBarBag.slice()
        },
        counters: {
          sinceRare: tPiecesSinceRare,
          sinceBasicCrazy: tPiecesSinceBasicCrazy,
          sinceVara: tPiecesSinceVara,
          sinceVaraUltra: tPiecesSinceVaraUltra,
          sinceGhostBar: tPiecesSinceGhostBar,
          sincePunto: tPiecesSincePunto,
          specialBarCooldown: tSpecialBarCooldown,
          forceClassicAfterRare: tForceClassicAfterRare,
          lastWasComplex: tLastWasComplex
        },
        stats: {
          score: tScore,
          lines: tLines,
          level: tLevel,
          over: tOver,
          paused: tPaused,
          piecesPlayed: tPiecesPlayed,
          movesMade: tMovesMade,
          lineStats: { ...tLineStats },
          lineStatsAssisted: { ...tLineStatsAssisted }
        },
        economy: {
          coins: tCoins,
          lastClearBucket: tLastClearBucket,
          streakCount: tStreakCount,
          maxZoneReached: tMaxZoneReached,
          milestonesClaimed: Array.from(tMilestonesClaimed),
          lastMilestoneVal: { ...tLastMilestoneVal },
          next5kPiecesBonus: tNext5kPiecesBonus,
          nextPiecesRoulette: tNextPiecesRoulette
        },
        codes: {
          konamiUsed: tKonamiUsed,
          rouletteCodeUsed: tRouletteCodeUsed,
          nextRouletteEvery50: tNextRouletteEvery50,
          fastMegaCodeUsed: tFastMegaCodeUsed,
          fastMegaNext: { ...tFastMegaNext },
          piecesRouletteCodeUsed: tPiecesRouletteCodeUsed
        },
        boosts: {
          slowRemainingMs: slowRem,
          goldClearsLeft: tGoldClearsLeft,
          goldMult: tGoldMult,
          creditBoostLeft: tCreditBoostLeft,
          creditBoostMult: tCreditBoostMult,
          classicCalmLeft: tClassicCalmLeft,
          forcedPieceIdx: tForcedPieceIdx,
          forcedPieceLeft: tForcedPieceLeft
        },
        ui: {
          showExtraControls,
          showGameSummary,
          showGhostPiece,
          showNextHint,
          showCodesHint,
          allowAidCredits
        }
      };
    }

    function deserializeState(data) {
      if (!data || typeof data !== 'object') return;
      stopTetris();
      cancelActiveSkill(false);
      tBonusQueue = [];

      currentGameMode = normalizeMode(data.mode || 'supertetris');
      currentThemeKey = TETRIS_THEMES[data.theme] ? data.theme : 'emerald';
      tRows = Math.max(10, Math.min(80, Number(data.rows) || 50));
      tCols = Math.max(8, Math.min(60, Number(data.cols) || 40));
      tDifficulty = normalizeDifficulty(data.difficulty ?? 3);

      const isSuper = currentGameMode === 'supertetris';
      tActiveShapes = isSuper ? SUPER_SHAPES : CLASSIC_SHAPES;
      syncActiveColors();

      if (Array.isArray(data.board) && data.board.length === tRows && Array.isArray(data.board[0]) && data.board[0].length === tCols) {
        tBoard = data.board.map(row => row.slice());
      } else {
        tBoard = Array.from({ length: tRows }, () => Array(tCols).fill(null));
      }

      if (data.piece && Array.isArray(data.piece.shape) && data.piece.shape.length > 0) {
        tPiece = {
          x: Number(data.piece.x) || 0,
          y: Number(data.piece.y) || 0,
          color: data.piece.color || '#38bdf8',
          shape: data.piece.shape.map(r => r.slice()),
          ...(data.piece.specialSkill ? { specialSkill: data.piece.specialSkill, specialIcon: data.piece.specialIcon } : {})
        };
      } else {
        tPiece = null;
      }

      tNextQueue = Array.isArray(data.nextQueue) ? data.nextQueue.slice() : [];
      const b = data.bags || {};
      tClassicBag = Array.isArray(b.classic) ? b.classic.slice() : [];
      tBasicCrazyBag = Array.isArray(b.basicCrazy) ? b.basicCrazy.slice() : [];
      tRareBag = Array.isArray(b.rare) ? b.rare.slice() : RARE_INDICES.map((_, i) => i);
      tGhostBarBag = Array.isArray(b.ghostBar) ? b.ghostBar.slice() : [];

      const cn = data.counters || {};
      tPiecesSinceRare = Number(cn.sinceRare) || 0;
      tPiecesSinceBasicCrazy = Number(cn.sinceBasicCrazy) || 0;
      tPiecesSinceVara = Number(cn.sinceVara) || 0;
      tPiecesSinceVaraUltra = Number(cn.sinceVaraUltra) || 0;
      tPiecesSinceGhostBar = Number(cn.sinceGhostBar) || 0;
      tPiecesSincePunto = Number(cn.sincePunto) || 0;
      tSpecialBarCooldown = Number(cn.specialBarCooldown) || 0;
      tForceClassicAfterRare = Boolean(cn.forceClassicAfterRare);
      tLastWasComplex = Boolean(cn.lastWasComplex);

      const st = data.stats || {};
      tScore = Number(st.score) || 0;
      tLines = Number(st.lines) || 0;
      tLevel = Number(st.level) || 0;
      tOver = Boolean(st.over);
      tPaused = Boolean(st.paused);
      tPiecesPlayed = Number(st.piecesPlayed) || 0;
      tMovesMade = Number(st.movesMade) || 0;
      const blankStats = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0, s8: 0, s9: 0 };
      tLineStats = Object.assign({}, blankStats, st.lineStats || {});
      tLineStatsAssisted = Object.assign({}, blankStats, st.lineStatsAssisted || {});

      const ec = data.economy || {};
      tCoins = Number(ec.coins) || 0;
      tLastClearBucket = Number(ec.lastClearBucket) || 0;
      tStreakCount = Number(ec.streakCount) || 0;
      tMaxZoneReached = Math.max(1, Number(ec.maxZoneReached) || 1);
      tMilestonesClaimed = new Set(Array.isArray(ec.milestonesClaimed) ? ec.milestonesClaimed : []);
      tLastMilestoneVal = Object.assign({ score: 0, pieces: 0, lines: 0, level: 0 }, ec.lastMilestoneVal || {});
      tNext5kPiecesBonus = Number(ec.next5kPiecesBonus) || 5000;
      tNextPiecesRoulette = Number(ec.nextPiecesRoulette) || 1000;

      const cd = data.codes || {};
      tKonamiUsed = Boolean(cd.konamiUsed);
      tRouletteCodeUsed = Boolean(cd.rouletteCodeUsed);
      tNextRouletteEvery50 = Number(cd.nextRouletteEvery50) || 0;
      tFastMegaCodeUsed = Boolean(cd.fastMegaCodeUsed);
      tFastMegaNext = Object.assign({ s9: 1, s8: 2, s7: 3, s6: 5, s5: 8, s4: 10 }, cd.fastMegaNext || {});
      tPiecesRouletteCodeUsed = Boolean(cd.piecesRouletteCodeUsed);

      const bo = data.boosts || {};
      const slowRem = Number(bo.slowRemainingMs) || 0;
      tSlowUntil = slowRem > 0 ? Date.now() + slowRem : 0;
      tGoldClearsLeft = Number(bo.goldClearsLeft) || 0;
      tGoldMult = Math.max(1, Number(bo.goldMult) || 1);
      tCreditBoostLeft = Number(bo.creditBoostLeft) || 0;
      tCreditBoostMult = Math.max(1, Number(bo.creditBoostMult) || 1);
      tClassicCalmLeft = Number(bo.classicCalmLeft) || 0;
      tForcedPieceIdx = (bo.forcedPieceIdx === null || bo.forcedPieceIdx === undefined) ? null : Number(bo.forcedPieceIdx);
      tForcedPieceLeft = Number(bo.forcedPieceLeft) || 0;

      if (data.ui && typeof data.ui === 'object') {
        if (typeof data.ui.showExtraControls === 'boolean') showExtraControls = data.ui.showExtraControls;
        if (typeof data.ui.showGameSummary === 'boolean') showGameSummary = data.ui.showGameSummary;
        if (typeof data.ui.showGhostPiece === 'boolean') showGhostPiece = data.ui.showGhostPiece;
        if (typeof data.ui.showNextHint === 'boolean') showNextHint = data.ui.showNextHint;
        if (typeof data.ui.showCodesHint === 'boolean') showCodesHint = data.ui.showCodesHint;
        if (typeof data.ui.allowAidCredits === 'boolean') allowAidCredits = data.ui.allowAidCredits;
      }

      tClearing = false;
      tClearingRows = [];
      tClearFlash = 0;
      tHint = null;
      tAutoSuper = false;

      if (tCanvas) {
        tBlock = Math.max(9, Math.floor(480 / tRows));
        tCanvas.width = tCols * tBlock;
        tCanvas.height = tRows * tBlock;
      }
      applyTheme(currentThemeKey);
      const modeSel = qs('tetrisModeSelect');
      if (modeSel) modeSel.value = currentGameMode;
      const diffSel = qs('tetrisRaritySelect');
      if (diffSel) diffSel.value = String(tDifficulty);
      if (tetrisDiffSelect) tetrisDiffSelect.value = `${tRows}x${tCols}`;
      if (tetrisThemeSelect) tetrisThemeSelect.value = currentThemeKey;

      fillNextQueue();
      if (!tPiece && !tOver) tPiece = tNewPiece();

      if (pauseOverlay) pauseOverlay.style.display = tPaused ? 'flex' : 'none';
      if (pauseBadgeEl) pauseBadgeEl.style.display = tPaused ? 'inline-block' : 'none';
      syncSectionVisibility();
      updateTetrisHud();
      renderNextQueue();
      updateShopUI();
      if (typeof renderSecretCodesUI === 'function') renderSecretCodesUI();
      tDraw();

      if (tSlowUntil > Date.now()) {
        if (tSlowTimer) clearInterval(tSlowTimer);
        tSlowTimer = setInterval(() => {
          if (Date.now() >= tSlowUntil) {
            clearInterval(tSlowTimer);
            tSlowTimer = null;
            startTetrisLoop();
          }
          updateShopUI();
        }, 500);
      }

      if (!tPaused && !tOver) {
        startTetrisLoop();
      }
    }

    return {
      id: 'tetris',
      mount,
      unmount,
      startInitial: (o) => initTetris(Object.assign({ mode: 'supertetris', size: '50x40', theme: 'emerald', difficulty: 3 }, o || {})),
      startNew: (o) => initTetris(o || {}),
      reset: () => initTetris({}),
      resetCurrent: () => initTetris({}),
      showSolution: () => handleAutoSuperClick(),
      requestAssist: () => handleHintClick(),
      serializeState,
      deserializeState,
      onPauseToggle: (paused) => {
        if (typeof paused === 'boolean' && paused !== tPaused) togglePause();
      },
      onResize: () => tDraw(),
      onLanguageChange: () => {
        applyTranslations();
        tDraw();
      },
      getTitle: () => {
        const tx = getTexts();
        return currentGameMode === 'supertetris' ? tx.titleSuper : tx.titleClassic;
      }
    };
  }

  ttNS.create = create;
})(window.GamesApp);
