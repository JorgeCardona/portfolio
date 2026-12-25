/* ============================================================================
   GamesApp — Sudoku Module: Generator & Theme Symbols
   Supports 2x2 (4x4), 3x3 (9x9), 4x4 (16x16), and 5x5 (25x25) Sudoku grids.
   ============================================================================ */
((App) => {
  'use strict';

  const sudokuNS = App.games.sudoku = App.games.sudoku || {};

  const SUDOKU_SIZE_LIST = ['2', '3', '4', '5'];

  const SUDOKU_PASTEL_COLORS = [
    { name: 'Rosa',     bg: '#ffc2d4' },
    { name: 'Lila',     bg: '#dcd0ff' },
    { name: 'Menta',    bg: '#bcefd0' },
    { name: 'Celeste',  bg: '#7cc4fa' },
    { name: 'Amarillo', bg: '#fff0a8' },
    { name: 'Durazno',  bg: '#ffc999' }
  ];

  const SUDOKU_EXTENDED_THEMES = {
    numeros:     Array.from({ length: 25 }, (_, i) => String(i + 1)),
    frutas:      ['🍓','🍌','🍉','🍇','🍊','🥝','🍒','🍑','🍍','🥭','🥥','🍈','🍋','🍏','🍐','🫐','🍅','🥑','🌽','🥕','🍆','🥦','🍄','🥜','🌰'],
    animales:    ['🐶','🐱','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦉','🦆','🦅','🐢','🐙','🦋','🐝','🐞','🐬','🐳'],
    tecnologia:  ['💻','📱','⌨️','🖥️','🖱️','🖨️','📷','🎧','🎮','🕹️','📡','🔋','🔌','💡','⚙️','🧲','🛰️','🚀','🤖','⌚','💾','📀','📺','📻','🔬'],
    personajes:  ['🦸‍♂️','🦹‍♂️','🧙‍♂️','🥷','🤖','👽','🧟','🧛','🧝','🧚','🧜','🧞','👑','👸','🐉','👻','🕵️','👩‍🚀','👨‍🚒','🧑‍🎨','👩‍🔬','🧙‍♀️','🧛‍♀️','🧝‍♀️','🧜‍♀️'],
    navidad:     ['🎄','🎅','🤶','🦌','⛄','❄️','🎁','🔔','🕯️','⭐','🧦','🍪','🥛','🍬','🎶','🌟','🛷','🧤','🧣','👼','🕊️','🎀','🥧','☕','✨'],
    halloween:   ['🎃','👻','🦇','🕷️','🕸️','🧙‍♀️','🧛‍♀️','🧟‍♀️','🐈‍⬛','🕯️','💀','🦴','🌕','🍬','🍭','🪄','🧪','🔮','🦉','🪦','⚰️','👹','👺','🥀','⚡'],
    romanos:     ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV','XXV'],
    matematicos: ['∑','π','∞','√','∫','Δ','≈','≠','≤','≥','∀','∃','∈','∅','∂','∇','∏','∪','∩','⊂','⊃','⊥','∠','⊕','⊗'],
    griego:      ['Α','Β','Γ','Δ','Ε','Ζ','Η','Θ','Ι','Κ','Λ','Μ','Ν','Ξ','Ο','Π','Ρ','Σ','Τ','Υ','Φ','Χ','Ψ','Ω','★']
  };

  function createGenerator(getThemeFn) {
    const currentThemeGetter = typeof getThemeFn === 'function'
      ? getThemeFn
      : () => (App.core.themes ? App.core.themes.getCurrentTheme() : App.state.currentTheme || 'numeros');

  function sdkShuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function sdkGenerateSolved(bSize) {
    const n = bSize * bSize;
    const base = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => ((r * bSize + Math.floor(r / bSize) + c) % n) + 1)
    );
    const digits = sdkShuffle(Array.from({ length: n }, (_, i) => i + 1));
    const rowGroups = sdkShuffle(Array.from({ length: bSize }, (_, i) => i));
    const colGroups = sdkShuffle(Array.from({ length: bSize }, (_, i) => i));
    const rowOrder = [];
    rowGroups.forEach(g => {
      sdkShuffle(Array.from({ length: bSize }, (_, i) => g * bSize + i)).forEach(r => rowOrder.push(r));
    });
    const colOrder = [];
    colGroups.forEach(g => {
      sdkShuffle(Array.from({ length: bSize }, (_, i) => g * bSize + i)).forEach(c => colOrder.push(c));
    });
    return rowOrder.map(r => colOrder.map(c => digits[base[r][c] - 1]));
  }

  function sdkGenerateRegionColors(bSize) {
    const grid = Array.from({ length: bSize }, () => Array(bSize).fill(-1));
    const total = bSize * bSize;
    function backtrack(idx) {
      if (idx === total) return true;
      const br = Math.floor(idx / bSize);
      const bc = idx % bSize;
      const paletteIndices = sdkShuffle([0, 1, 2, 3, 4, 5]);
      for (const colorIdx of paletteIndices) {
        if (br > 0 && grid[br - 1][bc] === colorIdx) continue;
        if (bc > 0 && grid[br][bc - 1] === colorIdx) continue;
        grid[br][bc] = colorIdx;
        if (backtrack(idx + 1)) return true;
        grid[br][bc] = -1;
      }
      return false;
    }
    backtrack(0);
    return grid;
  }

  function getSudokuDifficultyLevel() {
    const scrSel = document.getElementById('scrambleCount');
    let rawVal = scrSel ? scrSel.value : 'random';
    if (rawVal === 'random') {
      const levels = ['10', '15', '20', '25', '30'];
      rawVal = levels[Math.floor(Math.random() * levels.length)];
    }
    return rawVal;
  }

  function getSudokuEmptyCount(bSize, levelVal) {
    const n = bSize * bSize;
    const totalCells = n * n;

    if (bSize === 2) {
      // Tablero 2×2 (4×4 = 16 casillas):
      // Nivel 1 ("10") ≈ 50% vacías (6 casillas)
      // Nivel 2 ("15") ≈ 60% vacías (7–8 casillas)
      // Nivel 3 ("20") ≈ 70% vacías (9 casillas)
      // Nivel 4 ("25") ≈ 80% vacías (10 casillas)
      // Nivel 5 ("30") ≈ 90% vacías (11 casillas)
      const countMap2x2 = {
        '10': 6,
        '15': Math.random() < 0.5 ? 7 : 8,
        '20': 9,
        '25': 10,
        '30': 11
      };
      return countMap2x2[levelVal] || 9;
    }

    // Tableros 3×3 (9×9), 4×4 (16×16) y 5×5 (25×25):
    // Nivel 1 ("10") ≈ 40% vacías
    // Nivel 2 ("15") ≈ 50% vacías
    // Nivel 3 ("20") ≈ 60% vacías
    // Nivel 4 ("25") ≈ 70% vacías
    // Nivel 5 ("30") ≈ 80% vacías
    const ratioMap = {
      '10': 0.40,
      '15': 0.50,
      '20': 0.60,
      '25': 0.70,
      '30': 0.80
    };
    const ratio = ratioMap[levelVal] || 0.60;
    // Garantiza al menos 1 hueco por cada uno de los `n` bloques (regiones)
    return Math.max(n, Math.min(totalCells - 1, Math.round(totalCells * ratio)));
  }

  function sdkCountSolutions(board, bSize, limit = 2) {
    const n = bSize * bSize;
    let bestR = -1;
    let bestC = -1;
    let bestCandidates = null;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (board[r][c] !== 0) continue;
        const used = new Uint8Array(n + 1);
        for (let i = 0; i < n; i++) {
          if (board[r][i]) used[board[r][i]] = 1;
          if (board[i][c]) used[board[i][c]] = 1;
        }
        const br0 = Math.floor(r / bSize) * bSize;
        const bc0 = Math.floor(c / bSize) * bSize;
        for (let dr = 0; dr < bSize; dr++) {
          for (let dc = 0; dc < bSize; dc++) {
            const v = board[br0 + dr][bc0 + dc];
            if (v) used[v] = 1;
          }
        }
        const cands = [];
        for (let v = 1; v <= n; v++) {
          if (!used[v]) cands.push(v);
        }
        if (cands.length === 0) return 0;
        if (!bestCandidates || cands.length < bestCandidates.length) {
          bestCandidates = cands;
          bestR = r;
          bestC = c;
          if (cands.length === 1) break;
        }
      }
      if (bestCandidates && bestCandidates.length === 1) break;
    }

    if (bestR === -1) return 1;

    let count = 0;
    for (const v of bestCandidates) {
      board[bestR][bestC] = v;
      count += sdkCountSolutions(board, bSize, limit - count);
      board[bestR][bestC] = 0;
      if (count >= limit) return count;
    }
    return count;
  }

  function sdkBuildBalancedRemovalOrder(bSize, levelVal, targetEmpty) {
    // Reparte los huecos entre todos los `numBlocks = bSize^2` bloques:
    // - Cada bloque recibe al menos 1 hueco (ningún bloque queda completamente lleno).
    // - A medida que sube el nivel (1 -> 5), la varianza entre bloques disminuye
    //   hasta ser prácticamente uniforme en los niveles altos.
    const n = bSize * bSize;
    const numBlocks = n;
    const blockCapacity = n;

    // Agrupar coordenadas lineales por índice de bloque [0 .. numBlocks - 1]
    const blockCells = Array.from({ length: numBlocks }, () => []);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const bIdx = Math.floor(r / bSize) * bSize + Math.floor(c / bSize);
        blockCells[bIdx].push(r * n + c);
      }
    }
    for (let b = 0; b < numBlocks; b++) {
      blockCells[b] = sdkShuffle(blockCells[b]);
    }

    const totalClamped = Math.max(numBlocks, Math.min(numBlocks * blockCapacity, targetEmpty));
    const quotas = Array(numBlocks).fill(1); // Mínimo 1 casilla vacía por bloque
    let remaining = totalClamped - numBlocks;

    // Control de dispersión según dificultad:
    // Nivel 1 ("10"): permite leve variación controlada entre bloques
    // Nivel 5 ("30"): reparto homogéneo estricto (diferencia <= 1 entre bloques)
    const spreadByLevel = { '10': 2, '15': 2, '20': 1, '25': 1, '30': 0 };
    const extraSpread = spreadByLevel[levelVal] !== undefined ? spreadByLevel[levelVal] : 1;

    while (remaining > 0) {
      const minQ = Math.min(...quotas);
      const maxAllowed = Math.min(blockCapacity, minQ + 1 + extraSpread);
      let candidates = [];
      for (let b = 0; b < numBlocks; b++) {
        if (quotas[b] < maxAllowed) candidates.push(b);
      }
      if (candidates.length === 0) {
        for (let b = 0; b < numBlocks; b++) {
          if (quotas[b] < blockCapacity) candidates.push(b);
        }
      }
      if (candidates.length === 0) break;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      quotas[chosen]++;
      remaining--;
    }

    // Intercalar la extracción ronda por ronda (round-robin sobre bloques barajados)
    // para que incluso si el tablero 2×2 se detiene antes por unicidad, todos los bloques
    // reciban huecos equilibrados desde la primera ronda.
    const orderedCoords = [];
    const maxQuota = Math.max(...quotas);
    for (let round = 0; round < maxQuota; round++) {
      const blockOrder = sdkShuffle(Array.from({ length: numBlocks }, (_, i) => i));
      for (const b of blockOrder) {
        if (round < quotas[b] && blockCells[b].length > 0) {
          orderedCoords.push(blockCells[b].pop());
        }
      }
    }
    return orderedCoords;
  }

  function sdkCreatePuzzle(solved, bSize) {
    const n = bSize * bSize;
    const levelVal = getSudokuDifficultyLevel();
    const targetEmpty = getSudokuEmptyCount(bSize, levelVal);
    const puzzle = solved.map(row => row.slice());
    const coords = sdkBuildBalancedRemovalOrder(bSize, levelVal, targetEmpty);

    const limit = Math.min(coords.length, targetEmpty);
    for (let i = 0; i < limit; i++) {
      const idx = coords[i];
      puzzle[Math.floor(idx / n)][idx % n] = 0;
    }
    return puzzle;
  }

  function sdkGetSymbol(val) {
    if (!val || val < 1) return '';
    const list = SUDOKU_EXTENDED_THEMES[currentThemeGetter()] || SUDOKU_EXTENDED_THEMES.frutas;
    return list[(val - 1) % list.length];
  }

    function sdkColLetter(cIdx) {
      return String.fromCharCode(65 + (cIdx % 26));
    }

    return {
      SUDOKU_SIZE_LIST,
      SUDOKU_PASTEL_COLORS,
      SUDOKU_EXTENDED_THEMES,
      sdkShuffle,
      sdkGenerateSolved,
      sdkGenerateRegionColors,
      getSudokuDifficultyLevel,
      getSudokuEmptyCount,
      sdkCountSolutions,
      sdkBuildBalancedRemovalOrder,
      sdkCreatePuzzle,
      sdkGetSymbol,
      sdkColLetter
    };
  }

  sudokuNS.SUDOKU_SIZE_LIST = SUDOKU_SIZE_LIST;
  sudokuNS.SUDOKU_PASTEL_COLORS = SUDOKU_PASTEL_COLORS;
  sudokuNS.SUDOKU_EXTENDED_THEMES = SUDOKU_EXTENDED_THEMES;
  sudokuNS.createGenerator = createGenerator;
})(window.GamesApp);
