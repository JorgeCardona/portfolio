/* ============================================================================
   GamesApp — Tic-Tac-Toe Module (1:1 exact port of original 3/4/5 en Raya)
   Extracted from ajedrez_y_rayas_maestro_games-v78-con-rummy_42.html:
   - Tic-Tac-Toe (3×3), Connect 4 (7×6 gravity), Connect 5 (9×7 gravity)
   - Classic, Wood, and Royal themes
   - End modes: stop (1st line), ask (prompt to continue), continue (full board)
   - AI levels 1–5 (exact Minimax for 3×3, heuristic + center bias for 4/5)
   - Undo, full bilingual ES/EN, Save/Load (internal id: 'rayas')
   ============================================================================ */
((App) => {
  'use strict';

  const ryNS = App.games.rayas = App.games.rayas || {};
  const qs = (id) => document.getElementById(id);
  const isEs = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  const MODE_KEYS = ['3', '4', '5', 'escalation', 'matryoshka'];
  const SPECIAL_MODES = new Set(['escalation', 'matryoshka']);
  const THEME_KEYS = ['classic', 'wood', 'royal'];
  const MATRYOSHKA_THEMES = [
    { key: 'dolls',          icon: '🪆', es: 'Matryoshka SVG',              en: 'Matryoshka SVG' },
    { key: 'warrior_mage',   icon: '⚔️', es: 'Guerrero vs Mago',            en: 'Warrior vs Mage' },
    { key: 'dragons',        icon: '🐉', es: 'Dragón Dorado vs Sombrío',    en: 'Gold vs Shadow Dragon' },
    { key: 'rooster_duck',   icon: '🐓', es: 'Gallo vs Pato',               en: 'Rooster vs Duck' },
    { key: 'samurai_ninja',  icon: '🥷', es: 'Samurái vs Ninja',            en: 'Samurai vs Ninja' },
    { key: 'lion_tiger',     icon: '🦁', es: 'León vs Tigre',               en: 'Lion vs Tiger' },
    { key: 'bear_wolf',      icon: '🐻', es: 'Oso vs Lobo',                 en: 'Bear vs Wolf' },
    { key: 'fire_ice',       icon: '🔥', es: 'Fuego vs Hielo',              en: 'Fire vs Ice' },
    { key: 'oak_cactus',     icon: '🌳', es: 'Roble vs Cactus',             en: 'Oak vs Cactus' },
    { key: 'shark_orca',     icon: '🦈', es: 'Tiburón vs Orca',             en: 'Shark vs Orca' },
    { key: 'dino',           icon: '🦖', es: 'T-Rex vs Triceratops',        en: 'T-Rex vs Triceratops' },
    { key: 'eagle_owl',      icon: '🦅', es: 'Águila vs Búho',              en: 'Eagle vs Owl' },
    { key: 'castle_pyramid', icon: '🏰', es: 'Castillo vs Pirámide',        en: 'Castle vs Pyramid' },
    { key: 'ruby_emerald',   icon: '💎', es: 'Rubí vs Esmeralda',           en: 'Ruby vs Emerald' },
    { key: 'rome_egypt',     icon: '🏛️', es: 'Roma vs Egipto',              en: 'Rome vs Egypt' },
    { key: 'chess_war',      icon: '⚔️', es: 'Super Chess: Peón → Caballo → Rey', en: 'Super Chess: Pawn → Knight → King' },
    { key: 'chess_royal',    icon: '👑', es: 'Super Chess: Mago → Reina → Rey',   en: 'Super Chess: Wizard → Queen → King' }
  ];
  const MATRYOSHKA_THEME_KEYS = MATRYOSHKA_THEMES.map(t => t.key);
  ryNS.MATRYOSHKA_THEMES = MATRYOSHKA_THEMES;
  const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  const BOT_LABELS = ['👩 Luna', '👩 Iris', '👨 Max', '👨 Leo', '👩 Mia', '👩 Zoe', '👨 Eli', '👨 Kai', '👩 Ada'];
  const BOT_NAMES = ['Luna', 'Iris', 'Max', 'Leo', 'Mia', 'Zoe', 'Eli', 'Kai', 'Ada'];
  const getBotLabel = (lvl) => BOT_LABELS[Math.min(9, Math.max(1, Number(lvl) || 1)) - 1];
  const getBotName = (lvl) => BOT_NAMES[Math.min(9, Math.max(1, Number(lvl) || 1)) - 1];
  const RAYAS_CONFIG = {
    '3': { rows: 3, cols: 3, win: 3, gravity: false, titleEn: 'Tic-Tac-Toe (3×3)', titleEs: 'Tic-Tac-Toe (3×3)' },
    '4': { rows: 6, cols: 7, win: 4, gravity: true,  titleEn: 'Connect 4 (7×6)',   titleEs: 'Conecta 4 (7×6)' },
    '5': { rows: 7, cols: 9, win: 5, gravity: true,  titleEn: 'Connect 5 (9×7)',   titleEs: 'Conecta 5 (9×7)' },
    'escalation': { rows: 3, cols: 3, win: 3, gravity: false, special: true, titleEn: 'Infinite Purge & Lock (3×3)', titleEs: 'Infinite Purga & Bloqueo (3×3)' },
    'matryoshka': { rows: 3, cols: 3, win: 3, gravity: false, special: true, titleEn: 'Matryoshka (3×3 S/M/L)',      titleEs: 'Matryoshka (3×3 S/M/L)' }
  };
  const opp = (c) => (c === 'w' ? 'b' : 'w');

  function getTitleForMode(modeKey) {
    const cfg = RAYAS_CONFIG[modeKey] || RAYAS_CONFIG['3'];
    const ico = modeKey === 'escalation' ? '🔒' : (modeKey === 'matryoshka' ? '🪆' : '⭕');
    return `${ico} ${isEs() ? cfg.titleEs : cfg.titleEn}`;
  }

  function cloneJson(o) {
    return JSON.parse(JSON.stringify(o));
  }

  // --- Exact logic from tictactoe_modos_especiales-v9.html ---
  function getEscalationPhase(plies, es = false) {
    if (plies < 8) {
      return {
        phase: 1,
        maxPieces: 4,
        hasBlock: false,
        label: es
          ? `Fase 1 · Apertura hasta 4 fichas (Mov. ${plies + 1}/8)`
          : `Phase 1 · Opening up to 4 pieces (Move ${plies + 1}/8)`
      };
    }
    if (plies < 22) {
      const phase2Move = plies - 8 + 1;
      return {
        phase: 2,
        maxPieces: 3,
        hasBlock: false,
        label: es
          ? `Fase 2 · Máx 3 fichas (Mov. ${phase2Move}/14)`
          : `Phase 2 · Max 3 pieces (Move ${phase2Move}/14)`
      };
    }
    return {
      phase: 3,
      maxPieces: 3,
      hasBlock: true,
      label: es
        ? `Fase 3 · Bloqueo Previo 🔒 + Máx 3 fichas (Mov. #${plies + 1})`
        : `Phase 3 · Pre-Lock 🔒 + Max 3 pieces (Move #${plies + 1})`
    };
  }

  function getValidBlockCells(s) {
    const occupied = new Set([...s.queues[1], ...s.queues[2]]);
    const valid = [];
    for (let i = 0; i < 9; i++) {
      if (!occupied.has(i)) valid.push(i);
    }
    return valid;
  }

  function checkWinnerEscalation(queues) {
    for (const p of [1, 2]) {
      const set = new Set(queues[p]);
      for (const line of WIN_LINES) {
        if (line.every(idx => set.has(idx))) return { winner: p, winLine: line };
      }
    }
    return null;
  }

  function getTop(stacks, idx) {
    const st = stacks[idx];
    return st.length ? st[st.length - 1] : null;
  }

  function checkWinnerMatryoshka(stacks) {
    for (const line of WIN_LINES) {
      const tops = line.map(i => getTop(stacks, i));
      if (tops[0] && tops[1] && tops[2] &&
          tops[0].player === tops[1].player &&
          tops[1].player === tops[2].player) {
        return { winner: tops[0].player, winLine: line };
      }
    }
    return null;
  }

  function getLegalMatryoshkaMoves(s, player) {
    const moves = [];
    for (const size of [1, 2, 3]) {
      if (s.inv[player][size] > 0) {
        for (let idx = 0; idx < 9; idx++) {
          const top = getTop(s.stacks, idx);
          if (!top || top.size < size) {
            moves.push({ type: 'inv', size, to: idx });
          }
        }
      }
    }
    const other = player === 1 ? 2 : 1;
    for (let from = 0; from < 9; from++) {
      const top = getTop(s.stacks, from);
      if (top && top.player === player) {
        const tempStacks = s.stacks.map(st => [...st]);
        const piece = tempStacks[from].pop();
        const exposedLines = [];
        for (const line of WIN_LINES) {
          const tops = line.map(i => getTop(tempStacks, i));
          if (tops[0] && tops[1] && tops[2] &&
              tops[0].player === other && tops[1].player === other && tops[2].player === other) {
            exposedLines.push(line);
          }
        }
        for (let to = 0; to < 9; to++) {
          if (to === from) continue;
          const destTop = getTop(tempStacks, to);
          if (!destTop || destTop.size < piece.size) {
            if (exposedLines.length > 0) {
              const coversAll = exposedLines.every(l => l.includes(to));
              if (!coversAll) continue;
            }
            moves.push({ type: 'board', from, to });
          }
        }
      }
    }
    return moves;
  }

  function applyEscalationActionCore(s, cellIdx) {
    const info = getEscalationPhase(s.plies, false);
    const p = s.turn;
    const other = p === 1 ? 2 : 1;

    if (info.hasBlock && s.subStep === 'block') {
      const validBlocks = getValidBlockCells(s);
      if (!validBlocks.includes(cellIdx)) return { ok: false };
      s.blockedCell = cellIdx;
      s.subStep = 'place';
      return { ok: true, event: 'block' };
    }

    const occupied = new Set([...s.queues[1], ...s.queues[2]]);
    if (occupied.has(cellIdx)) return { ok: false };
    if (info.hasBlock && cellIdx === s.blockedCell) return { ok: false };
    if (info.phase >= 2 && s.justRemovedCell === cellIdx) return { ok: false };

    if (info.phase === 1) {
      s.queues[p].push(cellIdx);
      const res = checkWinnerEscalation(s.queues);
      if (res) {
        s.winner = res.winner;
        s.winLine = res.winLine;
        return { ok: true, event: 'win' };
      }
      s.plies += 1;
      s.turn = other;
      let purged = false;
      if (s.plies === 8) {
        s.queues[1].splice(0, 2);
        s.queues[2].splice(0, 2);
        purged = true;
      }
      s.justRemovedCell = null;
      s.subStep = 'place';
      return { ok: true, event: purged ? 'purge' : 'place' };
    }

    // Legacy safety: if somehow still holding maxPieces, shift before pushing
    if (s.queues[p].length >= info.maxPieces) {
      s.queues[p].shift();
    }
    s.queues[p].push(cellIdx);

    const res = checkWinnerEscalation(s.queues);
    if (res) {
      s.winner = res.winner;
      s.winLine = res.winLine;
      s.blockedCell = null;
      s.justRemovedCell = null;
      return { ok: true, event: 'win' };
    }

    s.blockedCell = null;
    s.plies += 1;
    s.turn = other;

    const nextInfo = getEscalationPhase(s.plies, false);
    // Option 1: Remove the next player's oldest piece immediately at the start of their turn
    if (nextInfo.phase >= 2 && s.queues[other].length >= nextInfo.maxPieces) {
      s.justRemovedCell = s.queues[other].shift();
    } else {
      s.justRemovedCell = null;
    }
    if (nextInfo.hasBlock) {
      s.subStep = 'block';
      return { ok: true, event: 'next-block' };
    }
    s.subStep = 'place';
    return { ok: true, event: 'place' };
  }

  function applyMatryoshkaMoveCore(s, move) {
    const p = s.turn;
    const other = p === 1 ? 2 : 1;
    if (move.type === 'inv') {
      if (s.inv[p][move.size] <= 0) return false;
      const top = getTop(s.stacks, move.to);
      if (top && top.size >= move.size) return false;
      s.inv[p][move.size] -= 1;
      s.stacks[move.to].push({ player: p, size: move.size });
    } else {
      const topFrom = getTop(s.stacks, move.from);
      if (!topFrom || topFrom.player !== p || move.from === move.to) return false;
      const topTo = getTop(s.stacks, move.to);
      if (topTo && topTo.size >= topFrom.size) return false;
      const piece = s.stacks[move.from].pop();
      const uncoveredWin = checkWinnerMatryoshka(s.stacks);
      s.stacks[move.to].push(piece);
      const afterWin = checkWinnerMatryoshka(s.stacks);
      if (afterWin) {
        s.winner = afterWin.winner;
        s.winLine = afterWin.winLine;
        s.plies += 1;
        return true;
      }
      if (uncoveredWin && uncoveredWin.winner === other) {
        s.winner = other;
        s.winLine = uncoveredWin.winLine;
        s.plies += 1;
        return true;
      }
    }

    s.plies += 1;
    const res = checkWinnerMatryoshka(s.stacks);
    if (res) {
      s.winner = res.winner;
      s.winLine = res.winLine;
      return true;
    }

    s.turn = other;
    if (getLegalMatryoshkaMoves(s, other).length === 0) {
      s.winner = p;
      s.winLine = [];
    }
    return true;
  }

  function getBestEscalationAction(s, diff) {
    const info = getEscalationPhase(s.plies, false);
    const validCells = (info.hasBlock && s.subStep === 'block')
      ? getValidBlockCells(s)
      : (() => {
          const occ = new Set([...s.queues[1], ...s.queues[2]]);
          const arr = [];
          for (let i = 0; i < 9; i++) {
            if (!occ.has(i) && !(info.hasBlock && i === s.blockedCell) && !(info.phase >= 2 && s.justRemovedCell === i)) arr.push(i);
          }
          return arr;
        })();

    if (!validCells.length) return null;
    if (diff === 1) return validCells[Math.floor(Math.random() * validCells.length)];

    const actor = s.turn;
    const maxDepth = diff <= 2 ? 1 : (diff <= 3 ? 3 : (diff <= 5 ? 5 : (diff <= 7 ? 6 : 7)));

    function evalEsc(sim) {
      if (sim.winner === actor) return 1000;
      if (sim.winner && sim.winner !== actor) return -1000;
      let score = 0;
      const mySet = new Set(sim.queues[actor]);
      const oppSet = new Set(sim.queues[actor === 1 ? 2 : 1]);
      for (const line of WIN_LINES) {
        const myC = line.filter(i => mySet.has(i)).length;
        const opC = line.filter(i => oppSet.has(i)).length;
        if (myC === 2 && opC === 0) score += 25;
        if (opC === 2 && myC === 0) score -= 30;
      }
      if (mySet.has(4)) score += 12;
      if (oppSet.has(4)) score -= 12;
      return score;
    }

    function minimax(sim, depth, alpha, beta) {
      if (sim.winner || depth === 0) return evalEsc(sim);
      const inf = getEscalationPhase(sim.plies, false);
      const moves = (inf.hasBlock && sim.subStep === 'block')
        ? getValidBlockCells(sim)
        : (() => {
            const occ = new Set([...sim.queues[1], ...sim.queues[2]]);
            const arr = [];
            for (let i = 0; i < 9; i++) {
              if (!occ.has(i) && !(inf.hasBlock && i === sim.blockedCell) && !(inf.phase >= 2 && sim.justRemovedCell === i)) arr.push(i);
            }
            return arr;
          })();
      if (!moves.length) return 0;

      const isMax = sim.turn === actor;
      if (isMax) {
        let best = -Infinity;
        for (const m of moves) {
          const next = cloneJson(sim);
          applyEscalationActionCore(next, m);
          const val = minimax(next, depth - 1, alpha, beta);
          best = Math.max(best, val);
          alpha = Math.max(alpha, best);
          if (beta <= alpha) break;
        }
        return best;
      } else {
        let best = Infinity;
        for (const m of moves) {
          const next = cloneJson(sim);
          applyEscalationActionCore(next, m);
          const val = minimax(next, depth - 1, alpha, beta);
          best = Math.min(best, val);
          beta = Math.min(beta, best);
          if (beta <= alpha) break;
        }
        return best;
      }
    }

    let bestScore = -Infinity;
    let bestMoves = [];
    for (const m of validCells) {
      const next = cloneJson(s);
      applyEscalationActionCore(next, m);
      let val = minimax(next, maxDepth - 1, -Infinity, Infinity);
      if (diff === 2) val += (Math.random() - 0.5) * 40;
      if (diff === 3) val += (Math.random() - 0.5) * 12;
      if (val > bestScore) { bestScore = val; bestMoves = [m]; }
      else if (val === bestScore) { bestMoves.push(m); }
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  function getBestMatryoshkaMove(s, diff) {
    const p = s.turn;
    const moves = getLegalMatryoshkaMoves(s, p);
    if (!moves.length) return null;
    if (diff === 1) return moves[Math.floor(Math.random() * moves.length)];

    const maxDepth = diff <= 2 ? 1 : (diff <= 4 ? 2 : (diff <= 6 ? 3 : 4));

    function evalMat(sim) {
      if (sim.winner === p) return 10000;
      if (sim.winner && sim.winner !== p) return -10000;
      const other = p === 1 ? 2 : 1;
      let score = 0;

      for (const line of WIN_LINES) {
        let myC = 0, opC = 0;
        for (const idx of line) {
          const top = getTop(sim.stacks, idx);
          if (top) {
            if (top.player === p) myC++;
            else opC++;
          }
        }
        if (myC === 2 && opC === 0) score += 60;
        if (opC === 2 && myC === 0) score -= 75;
        if (myC === 1 && opC === 0) score += 10;
      }

      const center = getTop(sim.stacks, 4);
      if (center) score += (center.player === p ? 25 : -25) * center.size;
      for (let i = 0; i < 9; i++) {
        const top = getTop(sim.stacks, i);
        if (top) score += (top.player === p ? 12 : -12) * top.size;
      }
      score += (sim.inv[p][3] - sim.inv[other][3]) * 18;
      return score;
    }

    function minimax(sim, depth, alpha, beta) {
      if (sim.winner || depth === 0) return evalMat(sim);
      const legal = getLegalMatryoshkaMoves(sim, sim.turn);
      if (!legal.length) return sim.turn === p ? -10000 : 10000;

      legal.sort((a, b) => (b.to === 4 ? 1 : 0) - (a.to === 4 ? 1 : 0));
      if (sim.turn === p) {
        let best = -Infinity;
        for (const m of legal) {
          const next = cloneJson(sim);
          applyMatryoshkaMoveCore(next, m);
          const val = minimax(next, depth - 1, alpha, beta);
          best = Math.max(best, val);
          alpha = Math.max(alpha, best);
          if (beta <= alpha) break;
        }
        return best;
      } else {
        let best = Infinity;
        for (const m of legal) {
          const next = cloneJson(sim);
          applyMatryoshkaMoveCore(next, m);
          const val = minimax(next, depth - 1, alpha, beta);
          best = Math.min(best, val);
          beta = Math.min(beta, best);
          if (beta <= alpha) break;
        }
        return best;
      }
    }

    let bestScore = -Infinity;
    let bestMoves = [];
    for (const m of moves) {
      const next = cloneJson(s);
      applyMatryoshkaMoveCore(next, m);
      let val = minimax(next, maxDepth - 1, -Infinity, Infinity);
      if (diff === 2) val += (Math.random() - 0.5) * 80;
      if (diff === 3) val += (Math.random() - 0.5) * 20;
      if (val > bestScore) { bestScore = val; bestMoves = [m]; }
      else if (val === bestScore) { bestMoves.push(m); }
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  function checkRayasWin(board, winLen) {
    const rows = board.length;
    const cols = board[0].length;
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = board[r][c];
        if (!p) continue;
        for (const [dr, dc] of dirs) {
          const line = [{ r, c }];
          for (let k = 1; k < winLen; k++) {
            const nr = r + dr * k;
            const nc = c + dc * k;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || board[nr][nc] !== p) break;
            line.push({ r: nr, c: nc });
          }
          if (line.length === winLen) return { winner: p, line };
        }
      }
    }
    return null;
  }

  function countAllRayasLines(board, winLen) {
    const rows = board.length;
    const cols = board[0].length;
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    let wCount = 0;
    let bCount = 0;
    const wCells = new Set();
    const bCells = new Set();
    const cells = new Set();

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = board[r][c];
        if (!p) continue;
        for (const [dr, dc] of dirs) {
          const line = [{ r, c }];
          for (let k = 1; k < winLen; k++) {
            const nr = r + dr * k;
            const nc = c + dc * k;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || board[nr][nc] !== p) break;
            line.push({ r: nr, c: nc });
          }
          if (line.length === winLen) {
            if (p === 'w') {
              wCount++;
              line.forEach(pt => { wCells.add(`${pt.r},${pt.c}`); cells.add(`${pt.r},${pt.c}`); });
            } else {
              bCount++;
              line.forEach(pt => { bCells.add(`${pt.r},${pt.c}`); cells.add(`${pt.r},${pt.c}`); });
            }
          }
        }
      }
    }
    return { wCount, bCount, wCells, bCells, cells };
  }

  function isRayasBoardFull(board) {
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[0].length; c++) {
        if (!board[r][c]) return false;
      }
    }
    return true;
  }

  function getLowestEmptyRow(board, col) {
    for (let r = board.length - 1; r >= 0; r--) {
      if (!board[r][col]) return r;
    }
    return -1;
  }

  function getRayasValidMoves(board, gravity) {
    const moves = [];
    if (gravity) {
      for (let c = 0; c < board[0].length; c++) {
        const r = getLowestEmptyRow(board, c);
        if (r !== -1) moves.push({ r, c });
      }
      return moves;
    }
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[0].length; c++) {
        if (!board[r][c]) moves.push({ r, c });
      }
    }
    return moves;
  }

  function scoreRayasLine(count, openEnds, winLen) {
    if (count >= winLen) return 1000000;
    if (openEnds === 0) return 0;
    if (count === winLen - 1) return openEnds === 2 ? 50000 : 12000;
    if (count === winLen - 2) return openEnds === 2 ? 3500 : 600;
    return Math.round(Math.pow(10, (count / winLen) * 2.5) * openEnds);
  }

  function evalRayasBoard(board, color, winLen) {
    const rows = board.length;
    const cols = board[0].length;
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    let score = 0;

    const centerCol = Math.floor(cols / 2);
    for (let r = 0; r < rows; r++) {
      const p = board[r][centerCol];
      if (p === color) score += 12;
      else if (p) score -= 12;
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = board[r][c];
        if (!p) continue;
        for (const [dr, dc] of dirs) {
          const prevR = r - dr;
          const prevC = c - dc;
          if (prevR >= 0 && prevR < rows && prevC >= 0 && prevC < cols && board[prevR][prevC] === p) continue;
          let count = 0;
          let nr = r;
          let nc = c;
          while (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === p) {
            count++;
            nr += dr;
            nc += dc;
          }
          let openEnds = 0;
          if (prevR >= 0 && prevR < rows && prevC >= 0 && prevC < cols && !board[prevR][prevC]) openEnds++;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !board[nr][nc]) openEnds++;
          const val = scoreRayasLine(count, openEnds, winLen);
          score += (p === color) ? val : -val * 1.15;
        }
      }
    }
    return score;
  }

  function minimaxTTT(board, depth, isMax, aiColor) {
    const winInfo = checkRayasWin(board, 3);
    if (winInfo) return winInfo.winner === aiColor ? (100 - depth) : (depth - 100);
    if (isRayasBoardFull(board)) return 0;

    let best = isMax ? -Infinity : Infinity;
    const turnColor = isMax ? aiColor : opp(aiColor);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (board[r][c]) continue;
        board[r][c] = turnColor;
        const val = minimaxTTT(board, depth + 1, !isMax, aiColor);
        board[r][c] = null;
        if (isMax) { if (val > best) best = val; }
        else { if (val < best) best = val; }
      }
    }
    return best;
  }

  function getRomeEgyptSVG(player, size) {
    const label = size === 1 ? 'S' : (size === 2 ? 'M' : 'L');
    if (player === 1) {
      // Roma: S = Legionario, M = General/Centurión, L = Emperador
      if (size === 1) {
        return `<svg class="ry-doll-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="50" cy="92" rx="26" ry="5" fill="rgba(0,0,0,0.45)"/>
          <rect x="24" y="34" width="52" height="54" rx="8" fill="#b91c1c"/>
          <rect x="30" y="40" width="40" height="42" rx="4" fill="#dc2626"/>
          <path d="M50 38 V84 M28 61 H72" stroke="#facc15" stroke-width="5"/>
          <circle cx="50" cy="61" r="9" fill="#facc15"/>
          <circle cx="50" cy="61" r="4.5" fill="#991b1b"/>
          <path d="M36 30 Q50 10 64 30 Z" fill="#cbd5e1"/>
          <path d="M40 16 Q50 4 60 16" fill="#dc2626"/>
          <rect x="37" y="81" width="26" height="14" rx="7" fill="rgba(2,6,23,0.9)"/><text x="50" y="92" text-anchor="middle" fill="#fde047" font-size="10" font-weight="900">${label}</text>
        </svg>`;
      }
      if (size === 2) {
        return `<svg class="ry-doll-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="50" cy="92" rx="28" ry="5.5" fill="rgba(0,0,0,0.45)"/>
          <path d="M22 24 Q50 -2 78 24 Q64 28 50 28 Q36 28 22 24 Z" fill="#dc2626"/>
          <path d="M28 26 Q50 8 72 26" fill="none" stroke="#facc15" stroke-width="3.5"/>
          <path d="M24 38 C24 24 76 24 76 38 L78 72 L62 84 L50 88 L38 84 L22 72 Z" fill="#991b1b"/>
          <path d="M30 40 C30 28 70 28 70 40 L72 64 L50 74 L28 64 Z" fill="#eab308"/>
          <rect x="33" y="42" width="34" height="12" rx="3" fill="#1e293b"/>
          <rect x="46" y="42" width="8" height="30" fill="#991b1b"/>
          <path d="M26 70 L50 82 L74 70 L70 86 L30 86 Z" fill="#b91c1c"/>
          <rect x="37" y="81" width="26" height="14" rx="7" fill="rgba(2,6,23,0.9)"/><text x="50" y="92" text-anchor="middle" fill="#fde047" font-size="10" font-weight="900">${label}</text>
        </svg>`;
      }
      return `<svg class="ry-doll-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="50" cy="92" rx="30" ry="5.5" fill="rgba(0,0,0,0.48)"/>
        <path d="M18 88 L26 44 Q50 32 74 44 L82 88 Z" fill="#7f1d1d"/>
        <path d="M30 88 L36 46 L64 46 L70 88 Z" fill="#dc2626"/>
        <path d="M34 46 L50 80 L66 46" fill="none" stroke="#facc15" stroke-width="5"/>
        <circle cx="50" cy="34" r="17" fill="#f5d0a9"/>
        <path d="M30 28 Q22 14 38 14 Q46 20 50 18 Q54 20 62 14 Q78 14 70 28" fill="none" stroke="#facc15" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="44" cy="34" r="2.2" fill="#0f172a"/><circle cx="56" cy="34" r="2.2" fill="#0f172a"/>
        <path d="M44 42 Q50 46 56 42" fill="none" stroke="#7f1d1d" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="76" y="18" width="5" height="68" rx="2" fill="#facc15"/>
        <path d="M68 20 Q78 8 88 20 L78 26 Z" fill="#fde047"/>
        <rect x="37" y="81" width="26" height="14" rx="7" fill="rgba(2,6,23,0.9)"/><text x="50" y="92" text-anchor="middle" fill="#fde047" font-size="10" font-weight="900">${label}</text>
      </svg>`;
    }
    // Egipto: S = Guardia Anubis, M = Esfinge Real, L = Faraón
    if (size === 1) {
      return `<svg class="ry-doll-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="50" cy="92" rx="25" ry="5" fill="rgba(0,0,0,0.45)"/>
        <polygon points="34,36 28,6 44,28" fill="#1e293b"/><polygon points="66,36 72,6 56,28" fill="#1e293b"/>
        <polygon points="35,32 31,14 42,29" fill="#eab308"/><polygon points="65,32 69,14 58,29" fill="#eab308"/>
        <ellipse cx="50" cy="40" rx="18" ry="16" fill="#0f172a"/>
        <path d="M30 88 L36 52 H64 L70 88 Z" fill="#1e293b"/>
        <path d="M36 52 Q50 64 64 52" fill="none" stroke="#eab308" stroke-width="5"/>
        <circle cx="43" cy="39" r="2.6" fill="#facc15"/><circle cx="57" cy="39" r="2.6" fill="#facc15"/>
        <rect x="46" y="64" width="8" height="20" rx="3" fill="#eab308"/>
        <rect x="37" y="81" width="26" height="14" rx="7" fill="rgba(2,6,23,0.9)"/><text x="50" y="92" text-anchor="middle" fill="#67e8f9" font-size="10" font-weight="900">${label}</text>
      </svg>`;
    }
    if (size === 2) {
      return `<svg class="ry-doll-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="50" cy="92" rx="34" ry="5.5" fill="rgba(0,0,0,0.45)"/>
        <path d="M18 86 Q20 62 44 62 H74 Q84 62 84 86 Z" fill="#b45309"/>
        <path d="M20 86 L34 48 H66 L78 86 Z" fill="#1d4ed8"/>
        <path d="M28 86 L38 50 L62 50 L72 86 Z" fill="#eab308"/>
        <circle cx="50" cy="40" r="15" fill="#d97706"/>
        <path d="M32 34 H68 L64 20 H36 Z" fill="#1d4ed8"/>
        <path d="M34 28 H66" stroke="#facc15" stroke-width="4"/>
        <circle cx="44" cy="39" r="2.2" fill="#0f172a"/><circle cx="56" cy="39" r="2.2" fill="#0f172a"/>
        <rect x="37" y="81" width="26" height="14" rx="7" fill="rgba(2,6,23,0.9)"/><text x="50" y="92" text-anchor="middle" fill="#67e8f9" font-size="10" font-weight="900">${label}</text>
      </svg>`;
    }
    return `<svg class="ry-doll-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="50" cy="92" rx="32" ry="5.5" fill="rgba(0,0,0,0.48)"/>
      <path d="M16 74 L24 26 Q50 4 76 26 L84 74 L68 86 L32 86 Z" fill="#eab308"/>
      <path d="M19 64 H81 M22 48 H78 M28 32 H72" stroke="#1e3a8a" stroke-width="6"/>
      <ellipse cx="50" cy="44" rx="18" ry="19" fill="#0f172a"/>
      <ellipse cx="50" cy="44" rx="15" ry="16" fill="#d97706"/>
      <path d="M50 10 L44 24 H56 Z" fill="#facc15"/>
      <circle cx="43" cy="42" r="2.6" fill="#0f172a"/><circle cx="57" cy="42" r="2.6" fill="#0f172a"/>
      <rect x="46" y="60" width="8" height="22" rx="3" fill="#1e3a8a"/>
      <path d="M46 66 H54 M46 72 H54 M46 78 H54" stroke="#facc15" stroke-width="2"/>
      <rect x="37" y="81" width="26" height="14" rx="7" fill="rgba(2,6,23,0.9)"/><text x="50" y="92" text-anchor="middle" fill="#67e8f9" font-size="10" font-weight="900">${label}</text>
    </svg>`;
  }

  function getMatryoshkaPieceHTML(player, size, themeKey = 'dolls', swapSide = false) {
    const label = size === 1 ? 'S' : (size === 2 ? 'M' : 'L');
    const visualSide = swapSide ? (player === 1 ? 2 : 1) : player;
    if (themeKey === 'rome_egypt') {
      return `<div class="ry-mat-img-wrap"><img class="ry-mat-img" src="./modules/rayas/assets/matryoshka/rome_egypt_p${visualSide}_s${size}.png?v=3" alt="Rome vs Egypt" draggable="false" /><span class="ry-mat-sz-tag p${player}">${label}</span></div>`;
    }
    if (themeKey === 'chess_war' || themeKey === 'chess_royal') {
      const side = visualSide === 1 ? 'w' : 'b';
      const pieceMap = themeKey === 'chess_war' ? { 1: 'p', 2: 'n', 3: 'k' } : { 1: 'b', 2: 'q', 3: 'k' };
      const key = `${side}${pieceMap[size]}`;
      return `<div class="ry-mat-chess-sprite sp-${key}" style="background-image:url('./modules/chess/assets/sprites/${key}_idle.png?v=8');"><span class="ry-mat-sz-tag p${player}">${label}</span></div>`;
    }
    if (themeKey && themeKey !== 'dolls' && MATRYOSHKA_THEME_KEYS.includes(themeKey)) {
      return `<div class="ry-mat-img-wrap"><img class="ry-mat-img" src="./modules/rayas/assets/matryoshka/${themeKey}_p${visualSide}_s${size}.png?v=1" alt="${themeKey}" draggable="false" /><span class="ry-mat-sz-tag p${player}">${label}</span></div>`;
    }
    return getMatryoshkaDollSVG(visualSide, size);
  }

  function getMatryoshkaDollSVG(player, size) {
    const label = size === 1 ? 'S' : (size === 2 ? 'M' : 'L');
    // Harmonious per-size accents (NOT garish): S = Emerald Green, M = Soft Fuchsia, L = Royal Gold
    const ACCENTS = {
      1: { main: '#34d399', hair: '#065f46', gem: '#a7f3d0' }, // S: Verde esmeralda
      2: { main: '#f472b6', hair: '#831843', gem: '#fbcfe8' }, // M: Fucsia elegante
      3: { main: '#facc15', hair: '#78350f', gem: '#fef08a' }  // L: Amarillo dorado
    };
    const ac = ACCENTS[size] || ACCENTS[3];

    if (player === 1) {
      // Player 1 (X): Crowned Crimson Matryoshka with sharp Kokoshnik crown & bold X sash (NO outer border!)
      return `<svg class="ry-doll-svg" viewBox="0 0 80 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="40" cy="93" rx="22" ry="4.5" fill="rgba(0,0,0,0.45)"/>
        <path d="M18 28 L25 12 L40 4 L55 12 L62 28 Z" fill="${ac.main}"/>
        <path d="M24 26 L30 15 L40 9 L50 15 L56 26 Z" fill="#9f1239"/>
        <circle cx="40" cy="11" r="2.6" fill="${ac.gem}"/>
        <path d="M40 16 C27 16 19 25 19 36 C19 43 22 48 18 56 C12 68 13 84 22 91 C29 94 51 94 58 91 C67 84 68 68 62 56 C58 48 61 43 61 36 C61 25 53 16 40 16 Z" fill="#be123c"/>
        <path d="M19 56 C27 62 53 62 61 56 C65 69 63 83 56 89 C50 92 30 92 24 89 C17 83 15 69 19 56 Z" fill="#7f1d1d"/>
        <ellipse cx="40" cy="34" rx="13.5" ry="12.5" fill="#fde6c4"/>
        <path d="M27 30 Q40 20 53 30 Q51 21 40 20 Q29 21 27 30 Z" fill="${ac.hair}"/>
        <path d="M31 29 L37 31.5 M49 29 L43 31.5" stroke="#451a03" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="34.5" cy="34" r="2" fill="#0f172a"/>
        <circle cx="45.5" cy="34" r="2" fill="#0f172a"/>
        <path d="M36 39.5 Q40 42.5 44 39.5" fill="none" stroke="#9f1239" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M27 60 L53 80 M53 60 L27 80" stroke="${ac.main}" stroke-width="5.8" stroke-linecap="round"/>
        <path d="M24 47 Q40 55 56 47" fill="none" stroke="${ac.main}" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="29" y="81" width="22" height="12" rx="6" fill="rgba(2,6,23,0.88)"/>
        <text x="40" y="90.5" text-anchor="middle" fill="${ac.main}" font-size="9.5" font-weight="900" font-family="system-ui,sans-serif">${label}</text>
      </svg>`;
    }
    // Player 2 (O): Classic Round Ocean/Cyan Babushka Matryoshka with scarf bow & bold O emblem (NO outer border!)
    return `<svg class="ry-doll-svg" viewBox="0 0 80 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="40" cy="93" rx="23" ry="4.5" fill="rgba(0,0,0,0.45)"/>
      <path d="M40 9 C24 9 16 21 17 34 C17 42 20 47 16 56 C10 69 12 85 21 91 C28 94 52 94 59 91 C68 85 70 69 64 56 C60 47 63 42 63 34 C64 21 56 9 40 9 Z" fill="#0891b2"/>
      <path d="M18 57 C26 63 54 63 62 57 C66 70 64 84 57 89 C50 92 30 92 23 89 C16 84 14 70 18 57 Z" fill="#164e63"/>
      <ellipse cx="40" cy="31" rx="14.5" ry="13.5" fill="#fde6c4"/>
      <path d="M26 28 Q40 16 54 28 Q52 17 40 16 Q28 17 26 28 Z" fill="${ac.hair}"/>
      <circle cx="34.5" cy="31" r="2.2" fill="#0f172a"/>
      <circle cx="45.5" cy="31" r="2.2" fill="#0f172a"/>
      <circle cx="30.5" cy="35" r="2.8" fill="${ac.main}" opacity="0.62"/>
      <circle cx="49.5" cy="35" r="2.8" fill="${ac.main}" opacity="0.62"/>
      <path d="M35.5 36.5 Q40 40.5 44.5 36.5" fill="none" stroke="#0369a1" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="23" cy="49" r="4.5" fill="${ac.main}"/>
      <circle cx="57" cy="49" r="4.5" fill="${ac.main}"/>
      <circle cx="40" cy="70" r="10.5" fill="none" stroke="${ac.main}" stroke-width="4.8"/>
      <circle cx="40" cy="70" r="4.2" fill="${ac.gem}"/>
      <rect x="29" y="81" width="22" height="12" rx="6" fill="rgba(2,6,23,0.88)"/>
      <text x="40" y="90.5" text-anchor="middle" fill="${ac.main}" font-size="9.5" font-weight="900" font-family="system-ui,sans-serif">${label}</text>
    </svg>`;
  }

  function getPieceHTML(color, gravity, theme) {
    if (gravity) {
      const cls = color === 'w' ? 'yellow' : 'red';
      if (theme === 'royal') return `<div class="connect-disc ${cls}">🤴</div>`;
      return `<div class="connect-disc ${cls}"></div>`;
    }
    if (theme === 'royal') {
      const cls = color === 'w' ? 'white' : 'black';
      return `<div class="royal-piece ${cls}"><span>🤴</span></div>`;
    }
    if (color === 'w') {
      return `<svg class="piece-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M22 22 L78 78 M78 22 L22 78" stroke="#0f172a" stroke-width="20" stroke-linecap="round"/>
        <path d="M22 22 L78 78 M78 22 L22 78" stroke="#f8fafc" stroke-width="12" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg class="piece-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="30" fill="none" stroke="#f1f5f9" stroke-width="20"/>
      <circle cx="50" cy="50" r="30" fill="none" stroke="#1e293b" stroke-width="12"/>
    </svg>`;
  }

  function create() {
    let stageEl = null;
    let abortCtrl = null;
    let aiTimer = null;
    let turnBannerTimer = null;
    let popupTimer = null;
    let lastAnnouncedTurn = null;
    let endModal = null;
    let endOverlayDismissed = false;
    let hintMove = null;
    let specialState = null;
    let specialHistory = [];

    const playerColor = 'w';
    let modeKey = '3';
    let aiLevel = 3;
    let endMode = 'ask';
    let pieceTheme = 'classic';
    let matryoshkaTheme = 'warrior_mage';
    let swapMatryoshkaSide = false;

    let state = {
      rows: 3,
      cols: 3,
      winLen: 3,
      gravity: false,
      board: [],
      turn: 'w',
      history: [],
      moveList: [],
      lastMove: null,
      winningLine: null,
      wLines: 0,
      bLines: 0,
      firstWinShown: false,
      continuePlaying: false,
      over: false,
      aiThinking: false
    };

    function hideTurnBanner() {
      const el = qs('ryTurnBanner');
      if (el) el.classList.remove('show');
      if (turnBannerTimer) { clearTimeout(turnBannerTimer); turnBannerTimer = null; }
    }

    function flashTurnBanner(turn) {
      const el = qs('ryTurnBanner');
      if (!el || state.over) return;
      const es = isEs();
      const isPlayer = turn === playerColor;
      if (isPlayer) {
        el.textContent = es ? `⭐ TU TURNO (${colorName(turn)})` : `⭐ YOUR TURN (${colorName(turn)})`;
      } else {
        const bot = getBotLabel(aiLevel);
        el.textContent = es ? `TURNO DE ${bot.toUpperCase()} (${colorName(turn)})` : `${bot.toUpperCase()} TURN (${colorName(turn)})`;
      }
      el.classList.toggle('player', isPlayer);
      el.classList.add('show');
      if (turnBannerTimer) clearTimeout(turnBannerTimer);
      turnBannerTimer = setTimeout(() => {
        el.classList.remove('show');
        turnBannerTimer = null;
      }, 950);
    }

    function clearAi() {
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      hideTurnBanner();
      hideBoardPopup();
      state.aiThinking = false;
    }

    function showBoardPopup(icon, title, desc, autoHideMs = 2400) {
      const pop = qs('ryBoardPopup');
      if (!pop) return;
      if (popupTimer) { clearTimeout(popupTimer); popupTimer = null; }
      const ic = qs('ryBoardPopupIcon'); if (ic) ic.textContent = icon;
      const ti = qs('ryBoardPopupTitle'); if (ti) ti.textContent = title;
      const ds = qs('ryBoardPopupDesc'); if (ds) ds.textContent = desc;
      const bt = qs('ryBoardPopupBtn'); if (bt) bt.textContent = isEs() ? 'Entendido' : 'Got it';
      pop.classList.add('show');
      if (autoHideMs > 0) {
        popupTimer = setTimeout(() => { pop.classList.remove('show'); popupTimer = null; }, autoHideMs);
      }
    }

    function hideBoardPopup() {
      if (popupTimer) { clearTimeout(popupTimer); popupTimer = null; }
      const pop = qs('ryBoardPopup');
      if (pop) pop.classList.remove('show');
    }

    function autoSelectNextInv(player) {
      if (!specialState) return;
      for (const sz of [3, 2, 1]) {
        if (specialState.inv[player][sz] > 0) {
          specialState.selectedSource = { type: 'inv', size: sz };
          return;
        }
      }
      specialState.selectedSource = null;
    }

    function colorName(c) {
      const es = isEs();
      if (state.gravity) return c === 'w' ? (es ? 'Amarillas' : 'Yellow') : (es ? 'Rojas' : 'Red');
      return c === 'w' ? (es ? 'Blancas (X)' : 'White (X)') : (es ? 'Negras (O)' : 'Black (O)');
    }

    function formatScoreHTML(wCount, bCount) {
      const es = isEs();
      if (state.gravity) {
        return `<span class="ry-score-pill"><span class="dot-y"></span> ${es ? 'Amarillas' : 'Yellow'}: ${wCount}</span>` +
               `<span class="ry-score-pill"><span class="dot-r"></span> ${es ? 'Rojas' : 'Red'}: ${bCount}</span>`;
      }
      return `<span class="ry-score-pill"><span class="dot-w"></span> ${es ? 'Blancas (X)' : 'White (X)'}: ${wCount}</span>` +
             `<span class="ry-score-pill"><span class="dot-b"></span> ${es ? 'Negras (O)' : 'Black (O)'}: ${bCount}</span>`;
    }

    function syncTopbarControls() {
      const es = isEs();
      const modeSel = qs('rayasModeSelect');
      if (modeSel) {
        Array.from(modeSel.options).forEach(opt => {
          if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
          else if (RAYAS_CONFIG[opt.value]) opt.textContent = `⭕ ${es ? RAYAS_CONFIG[opt.value].titleEs : RAYAS_CONFIG[opt.value].titleEn}`;
        });
        if (App.state.activeGame === 'rayas' && modeSel.value !== 'random') modeSel.value = modeKey;
      }
      const endSel = qs('rayasEndModeSelect');
      if (endSel) {
        Array.from(endSel.options).forEach(opt => {
          if (opt.value === 'stop') opt.textContent = es ? 'Terminar en 1ra línea' : 'End on 1st line';
          else if (opt.value === 'ask') opt.textContent = es ? 'Preguntar continuar' : 'Ask to continue';
          else if (opt.value === 'continue') opt.textContent = es ? 'Continuar tablero lleno' : 'Continue full board';
        });
        if (App.state.activeGame === 'rayas') endSel.value = endMode;
      }
      const themeSel = qs('rayasThemeSelect');
      if (themeSel && App.state.activeGame === 'rayas') {
        if (modeKey === 'matryoshka') {
          if (themeSel.dataset.isMatryoshka !== '1') {
            themeSel.dataset.isMatryoshka = '1';
            themeSel.innerHTML = [
              `<option value="random">${es ? '❓ Al azar' : '❓ Random'}</option>`,
              ...MATRYOSHKA_THEMES.map(t => `<option value="${t.key}">${t.icon} ${es ? t.es : t.en}</option>`)
            ].join('');
          } else {
            Array.from(themeSel.options).forEach(opt => {
              if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
              else {
                const it = MATRYOSHKA_THEMES.find(t => t.key === opt.value);
                if (it) opt.textContent = `${it.icon} ${es ? it.es : it.en}`;
              }
            });
          }
          if (themeSel.value !== 'random') themeSel.value = matryoshkaTheme;
        } else {
          if (themeSel.dataset.isMatryoshka === '1') {
            delete themeSel.dataset.isMatryoshka;
            themeSel.innerHTML = [
              `<option value="random">${es ? '❓ Al azar' : '❓ Random'}</option>`,
              `<option value="classic">${es ? '🎨 Clásico' : '🎨 Classic'}</option>`,
              `<option value="wood">${es ? '🪵 Madera' : '🪵 Wood'}</option>`,
              `<option value="royal">🤴 Royal</option>`
            ].join('');
          } else {
            Array.from(themeSel.options).forEach(opt => {
              if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
              else if (opt.value === 'classic') opt.textContent = es ? '🎨 Clásico' : '🎨 Classic';
              else if (opt.value === 'wood') opt.textContent = es ? '🪵 Madera' : '🪵 Wood';
              else if (opt.value === 'royal') opt.textContent = '🤴 Royal';
            });
          }
          if (themeSel.value !== 'random') themeSel.value = pieceTheme;
        }
      }
      const diffSel = qs('rayasDiffSelect');
      if (diffSel && App.state.activeGame === 'rayas' && diffSel.value !== 'random') {
        diffSel.value = String(aiLevel);
      }
      const undoBtn = qs('btnRayasUndo');
      if (undoBtn) {
        const hasHist = SPECIAL_MODES.has(modeKey) ? specialHistory.length > 0 : state.history.length > 0;
        undoBtn.disabled = !hasHist || state.aiThinking;
      }
      const hintBtn = qs('btnRayasHint');
      if (hintBtn) {
        const isOver = SPECIAL_MODES.has(modeKey) ? Boolean(specialState && specialState.winner) : state.over;
        hintBtn.disabled = isOver || state.aiThinking;
        hintBtn.textContent = es ? '💡 Pista' : '💡 Hint';
      }
      const swapBtn = qs('btnRayasSwapSide');
      if (swapBtn && App.state.activeGame === 'rayas') {
        swapBtn.style.display = modeKey === 'matryoshka' ? '' : 'none';
        swapBtn.textContent = swapMatryoshkaSide
          ? (es ? '🔄 Lado: 2 (Derecha)' : '🔄 Side: 2 (Right)')
          : (es ? '🔄 Lado: 1 (Izquierda)' : '🔄 Side: 1 (Left)');
      }
      const endGrp = qs('rayasEndModeGroup');
      if (endGrp && App.state.activeGame === 'rayas') {
        endGrp.style.display = SPECIAL_MODES.has(modeKey) ? 'none' : '';
      }
      const themeGrp = qs('rayasThemeGroup');
      if (themeGrp && App.state.activeGame === 'rayas') {
        themeGrp.style.display = modeKey === 'escalation' ? 'none' : '';
      }
      const sideGrp = qs('rayasSideGroup');
      const sideLbl = qs('rayasSideLabel');
      const sideSel = qs('rayasSideSelect');
      if (sideGrp && App.state.activeGame === 'rayas') {
        sideGrp.style.display = modeKey === 'matryoshka' ? '' : 'none';
      }
      if (sideLbl) sideLbl.textContent = es ? 'Lado:' : 'Side:';
      if (sideSel && App.state.activeGame === 'rayas') {
        Array.from(sideSel.options).forEach(opt => {
          if (opt.value === '1') opt.textContent = es ? '◀ Lado 1 (Izquierda)' : '◀ Side 1 (Left)';
          else if (opt.value === '2') opt.textContent = es ? '▶ Lado 2 (Derecha)' : '▶ Side 2 (Right)';
        });
        sideSel.value = swapMatryoshkaSide ? '2' : '1';
      }
    }

    function initGame(opts = {}) {
      clearAi();
      if (App.core.fireworks) App.core.fireworks.stopCelebration();
      lastAnnouncedTurn = null;
      endModal = null;
      endOverlayDismissed = false;
      hintMove = null;
      specialHistory = [];

      const rawMode = opts.mode || modeKey;
      modeKey = rawMode === 'random'
        ? MODE_KEYS[Math.floor(Math.random() * MODE_KEYS.length)]
        : (RAYAS_CONFIG[rawMode] ? rawMode : '3');

      if (opts.difficulty !== undefined) {
        aiLevel = opts.difficulty === 'random'
          ? (1 + Math.floor(Math.random() * 9))
          : Math.min(9, Math.max(1, Number(opts.difficulty) || 3));
      }
      if (opts.theme !== undefined) {
        if (modeKey === 'matryoshka') {
          matryoshkaTheme = opts.theme === 'random'
            ? MATRYOSHKA_THEME_KEYS[Math.floor(Math.random() * MATRYOSHKA_THEME_KEYS.length)]
            : (MATRYOSHKA_THEME_KEYS.includes(opts.theme) ? opts.theme : 'warrior_mage');
        } else {
          pieceTheme = opts.theme === 'random'
            ? THEME_KEYS[Math.floor(Math.random() * THEME_KEYS.length)]
            : (THEME_KEYS.includes(opts.theme) ? opts.theme : 'classic');
        }
      }
      if (modeKey === 'matryoshka' && opts.side !== undefined) {
        if (opts.side === 'random') swapMatryoshkaSide = Math.random() < 0.5;
        else swapMatryoshkaSide = (String(opts.side) === '2');
      }
      if (opts.endMode && ['stop', 'ask', 'continue'].includes(opts.endMode)) {
        endMode = opts.endMode;
      }

      if (SPECIAL_MODES.has(modeKey)) {
        specialState = {
          mode: modeKey,
          turn: 1,
          winner: null,
          winLine: null,
          plies: 0,
          queues: { 1: [], 2: [] },
          blockedCell: null,
          justRemovedCell: null,
          subStep: 'place',
          stacks: Array.from({ length: 9 }, () => []),
          inv: { 1: { 1: 2, 2: 2, 3: 2 }, 2: { 1: 2, 2: 2, 3: 2 } },
          selectedSource: modeKey === 'matryoshka' ? { type: 'inv', size: 3 } : null,
          lastMove: null
        };
        state = {
          rows: 3, cols: 3, winLen: 3, gravity: false,
          board: Array.from({ length: 3 }, () => Array(3).fill(null)),
          turn: 'w', history: [], moveList: [], lastMove: null, winningLine: null,
          wLines: 0, bLines: 0, firstWinShown: false, continuePlaying: false,
          over: false, aiThinking: false
        };
      } else {
        specialState = null;
        const cfg = RAYAS_CONFIG[modeKey];
        state = {
          rows: cfg.rows,
          cols: cfg.cols,
          winLen: cfg.win,
          gravity: cfg.gravity,
          board: Array.from({ length: cfg.rows }, () => Array(cfg.cols).fill(null)),
          turn: 'w',
          history: [],
          moveList: [],
          lastMove: null,
          winningLine: null,
          wLines: 0,
          bLines: 0,
          firstWinShown: false,
          continuePlaying: endMode === 'continue',
          over: false,
          aiThinking: false
        };
      }
      if (App.core.timer && typeof App.core.timer.resetTimer === 'function') {
        App.core.timer.resetTimer();
      }
      render();
    }

    function chooseAIMove() {
      const board = state.board;
      const aiColor = state.turn;
      const winLen = state.winLen;
      const cands = getRayasValidMoves(board, state.gravity);
      if (cands.length === 0) return null;
      if (aiLevel === 1) return cands[Math.floor(Math.random() * cands.length)];

      for (const m of cands) {
        board[m.r][m.c] = aiColor;
        const w = checkRayasWin(board, winLen);
        board[m.r][m.c] = null;
        if (w) return m;
      }
      const enemy = opp(aiColor);
      for (const m of cands) {
        board[m.r][m.c] = enemy;
        const w = checkRayasWin(board, winLen);
        board[m.r][m.c] = null;
        if (w) return m;
      }

      if (!state.gravity && state.rows === 3) {
        let bestMove = cands[0];
        let bestScore = -Infinity;
        for (const m of cands) {
          board[m.r][m.c] = aiColor;
          let sc = minimaxTTT(board, 0, false, aiColor);
          board[m.r][m.c] = null;
          if (aiLevel === 2) sc += (Math.random() - 0.5) * 40;
          else if (aiLevel === 3) sc += (Math.random() - 0.5) * 20;
          else if (aiLevel === 4) sc += (Math.random() - 0.5) * 10;
          else if (aiLevel === 5) sc += (Math.random() - 0.5) * 5;
          if (sc > bestScore) { bestScore = sc; bestMove = m; }
        }
        return bestMove;
      }

      let bestMove = cands[0];
      let bestScore = -Infinity;
      const noise = aiLevel === 2 ? 1200 : (aiLevel === 3 ? 450 : (aiLevel === 4 ? 220 : (aiLevel === 5 ? 90 : (aiLevel === 6 ? 35 : (aiLevel === 7 ? 15 : (aiLevel === 8 ? 5 : 0))))));
      for (const m of cands) {
        board[m.r][m.c] = aiColor;
        let sc = evalRayasBoard(board, aiColor, winLen);
        board[m.r][m.c] = null;
        sc += (Math.random() - 0.5) * noise;
        if (sc > bestScore) { bestScore = sc; bestMove = m; }
      }
      return bestMove;
    }

    function triggerAI() {
      state.aiThinking = true;
      renderStatusOnly();
      syncTopbarControls();
      aiTimer = setTimeout(() => {
        aiTimer = null;
        if (state.over || App.state.activeGame !== 'rayas') { state.aiThinking = false; return; }
        const move = chooseAIMove();
        state.aiThinking = false;
        if (move) executeMove(move.r, move.c);
        else render();
      }, 950);
    }

    function executeMove(r, c) {
      if (state.turn === playerColor && App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      state.history.push({
        board: state.board.map(row => [...row]),
        turn: state.turn,
        moveList: [...state.moveList],
        lastMove: state.lastMove ? { ...state.lastMove } : null,
        wLines: state.wLines,
        bLines: state.bLines
      });

      const mark = state.turn;
      state.board[r][c] = mark;
      const sym = state.gravity ? (mark === 'w' ? '🟡' : '🔴') : (mark === 'w' ? 'X' : 'O');
      const colLbl = FILES[c] || String(c + 1);
      state.moveList.push(`${sym} ${colLbl}${state.rows - r}`);
      state.lastMove = { r, c };

      const winInfo = checkRayasWin(state.board, state.winLen);
      const boardFull = isRayasBoardFull(state.board);
      const counts = countAllRayasLines(state.board, state.winLen);
      const es = isEs();

      if (boardFull) {
        state.over = true;
        state.winningLine = Array.from(counts.cells).map(s => {
          const [rr, cc] = s.split(',').map(Number);
          return { r: rr, c: cc };
        });
        let title = es ? '¡Tablero completado!' : 'Board completed!';
        let msg = es ? 'Empate en número de líneas completadas.' : 'Draw on total completed lines.';
        if (counts.wCount > counts.bCount) {
          title = es ? `¡Ganan las ${colorName('w')}!` : `${colorName('w')} win!`;
          msg = es ? `Resultado final: ${counts.wCount} a ${counts.bCount} líneas.` : `Final score: ${counts.wCount} to ${counts.bCount} lines.`;
          if (App.core.fireworks) App.core.fireworks.startCelebration();
        } else if (counts.bCount > counts.wCount) {
          title = es ? `¡Ganan las ${colorName('b')}!` : `${colorName('b')} win!`;
          msg = es ? `Resultado final: ${counts.bCount} a ${counts.wCount} líneas.` : `Final score: ${counts.bCount} to ${counts.wCount} lines.`;
        }
        if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
          App.core.timer.completeTimerIfRunning();
        }
        endOverlayDismissed = false;
        endModal = { title, msg, canContinue: false, scoresHTML: formatScoreHTML(counts.wCount, counts.bCount) };
        render();
        return;
      }

      if (winInfo && !state.continuePlaying) {
        state.winningLine = winInfo.line;
        const winnerName = colorName(winInfo.winner);
        if (winInfo.winner === 'w' && App.core.fireworks) App.core.fireworks.startCelebration();

        if (endMode === 'stop') {
          state.over = true;
          if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
            App.core.timer.completeTimerIfRunning();
          }
          endOverlayDismissed = false;
          endModal = {
            title: es ? `¡${state.winLen} en Línea!` : `${state.winLen} in a Row!`,
            msg: es ? `${winnerName} han ganado la partida.` : `${winnerName} won the game.`,
            canContinue: false,
            scoresHTML: formatScoreHTML(counts.wCount, counts.bCount)
          };
          render();
          return;
        }

        if (!state.firstWinShown) {
          state.firstWinShown = true;
          state.over = true;
          endOverlayDismissed = false;
          endModal = {
            title: es ? `¡${state.winLen} en Línea!` : `${state.winLen} in a Row!`,
            msg: es
              ? `${winnerName} consiguieron una línea. ¿Deseas continuar jugando hasta llenar el tablero?`
              : `${winnerName} completed a line. Continue playing until the board is full?`,
            canContinue: true,
            scoresHTML: formatScoreHTML(counts.wCount, counts.bCount)
          };
          render();
          return;
        }
      }

      if (state.continuePlaying) {
        const newW = counts.wCount > state.wLines;
        const newB = counts.bCount > state.bLines;
        if (newW || newB) {
          state.wLines = counts.wCount;
          state.bLines = counts.bCount;
          state.over = true;
          const who = newW ? 'w' : 'b';
          const total = newW ? counts.wCount : counts.bCount;
          if (newW && App.core.fireworks) App.core.fireworks.startCelebration();
          endOverlayDismissed = false;
          endModal = {
            title: es ? `¡Nueva línea de ${colorName(who)}!` : `New line for ${colorName(who)}!`,
            msg: es
              ? `Completaron ${state.winLen} en línea (van ${total}). Pulsa continuar para seguir llenando el tablero.`
              : `Completed ${state.winLen} in a row (${total} total). Click continue to fill the board.`,
            canContinue: true,
            onlyContinue: true,
            scoresHTML: formatScoreHTML(counts.wCount, counts.bCount)
          };
          render();
          return;
        }
      }

      state.turn = opp(state.turn);
      render();
      if (state.turn !== playerColor) triggerAI();
    }

    function handleCellClick(r, c) {
      if (state.over || state.aiThinking || state.turn !== playerColor) return;
      if (state.gravity) {
        const targetRow = getLowestEmptyRow(state.board, c);
        if (targetRow === -1) return;
        executeMove(targetRow, c);
      } else {
        if (state.board[r][c]) return;
        executeMove(r, c);
      }
    }

    function triggerSpecialAI() {
      if (!specialState || specialState.winner || specialState.turn !== 2) return;
      state.aiThinking = true;
      renderStatusOnly();
      syncTopbarControls();
      aiTimer = setTimeout(() => {
        aiTimer = null;
        if (!specialState || specialState.winner || App.state.activeGame !== 'rayas') {
          state.aiThinking = false;
          return;
        }
        const es = isEs();
        if (specialState.mode === 'escalation') {
          const cell = getBestEscalationAction(specialState, aiLevel);
          if (cell !== null) {
            const res = applyEscalationActionCore(specialState, cell);
            specialState.lastMove = cell;
            if (res.event === 'purge') {
              showBoardPopup(
                '✨',
                es ? '¡Purga Doble Aplicada!' : 'Double Purge Applied!',
                es ? 'Se borraron las 2 fichas más antiguas de cada jugador. Ahora máximo 3 activas.' : 'The 2 oldest pieces of each player were removed. Max 3 active now.',
                2600
              );
            } else if (res.event === 'next-block') {
              showBoardPopup(
                '🔒',
                es ? '¡Bloquea una casilla!' : 'Lock a cell!',
                es ? 'Antes de hacer tu jugada, elige 1 casilla vacía o tu ficha por desaparecer para bloquearla.' : 'Before placing your piece, choose 1 empty cell or your expiring piece to lock.',
                2500
              );
            }
          }
        } else {
          const move = getBestMatryoshkaMove(specialState, aiLevel);
          if (move) {
            applyMatryoshkaMoveCore(specialState, move);
            specialState.lastMove = move.to;
            autoSelectNextInv(specialState.turn);
          }
        }
        hintMove = null;
        state.aiThinking = false;
        if (specialState.winner) handleSpecialWin();
        render();
        if (!specialState.winner && specialState.turn === 2) triggerSpecialAI();
      }, 950);
    }

    function handleSpecialWin() {
      const es = isEs();
      state.over = true;
      const p1Won = specialState.winner === 1;
      if (p1Won && App.core.fireworks) App.core.fireworks.startCelebration();
      if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
        App.core.timer.completeTimerIfRunning();
      }
      endOverlayDismissed = false;
      endModal = {
        title: p1Won ? (es ? '🏆 ¡Ganaste!' : '🏆 You won!') : (es ? `🏆 Gana ${getBotLabel(aiLevel)}` : `🏆 ${getBotLabel(aiLevel)} wins`),
        msg: es
          ? `Partida resuelta en el movimiento #${specialState.plies + 1}.`
          : `Game finished on move #${specialState.plies + 1}.`,
        canContinue: false,
        scoresHTML: ''
      };
    }

    function handleSpecialCellClick(idx) {
      if (!specialState || specialState.winner || state.aiThinking || specialState.turn !== 1) return;
      hideBoardPopup();
      if (App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      const es = isEs();

      if (specialState.mode === 'escalation') {
        const snap = cloneJson(specialState);
        const res = applyEscalationActionCore(specialState, idx);
        if (!res.ok) return;
        specialState.lastMove = idx;
        specialHistory.push(snap);
        hintMove = null;
        if (res.event === 'purge') {
          showBoardPopup(
            '✨',
            es ? '¡Purga Doble Aplicada!' : 'Double Purge Applied!',
            es ? 'Se borraron las 2 fichas más antiguas de cada jugador. Ahora máximo 3 activas.' : 'The 2 oldest pieces of each player were removed. Max 3 active now.',
            2600
          );
        }
        if (specialState.winner) handleSpecialWin();
        render();
        if (!specialState.winner && specialState.turn === 2) triggerSpecialAI();
        return;
      }

      // Matryoshka
      const p = specialState.turn;
      const top = getTop(specialState.stacks, idx);
      if (top && top.player === p) {
        const sel = specialState.selectedSource;
        if (sel && sel.type === 'inv' && sel.size > top.size && specialState.inv[p][sel.size] > 0) {
          const snap = cloneJson(specialState);
          if (applyMatryoshkaMoveCore(specialState, { type: 'inv', size: sel.size, to: idx })) {
            specialState.lastMove = idx;
            specialHistory.push(snap);
            hintMove = null;
            autoSelectNextInv(specialState.turn);
            if (specialState.winner) handleSpecialWin();
            render();
            if (!specialState.winner && specialState.turn === 2) triggerSpecialAI();
          }
          return;
        }
        if (sel && sel.type === 'board' && sel.idx === idx) {
          autoSelectNextInv(p);
        } else {
          specialState.selectedSource = { type: 'board', idx };
        }
        render();
        return;
      }

      if (!specialState.selectedSource) return;
      const move = specialState.selectedSource.type === 'inv'
        ? { type: 'inv', size: specialState.selectedSource.size, to: idx }
        : { type: 'board', from: specialState.selectedSource.idx, to: idx };

      const legal = getLegalMatryoshkaMoves(specialState, p);
      const isValid = legal.some(m =>
        m.type === move.type && m.to === move.to &&
        (m.type === 'inv' ? m.size === move.size : m.from === move.from)
      );
      if (!isValid) return;

      const snap = cloneJson(specialState);
      applyMatryoshkaMoveCore(specialState, move);
      specialState.lastMove = idx;
      specialHistory.push(snap);
      hintMove = null;
      autoSelectNextInv(specialState.turn);
      if (specialState.winner) handleSpecialWin();
      render();
      if (!specialState.winner && specialState.turn === 2) triggerSpecialAI();
    }

    function undoMove() {
      if (state.aiThinking) return;
      if (SPECIAL_MODES.has(modeKey)) {
        if (!specialHistory.length) return;
        clearAi();
        let snap = specialHistory.pop();
        while (snap && snap.turn === 2 && specialHistory.length) snap = specialHistory.pop();
        if (!snap) return;
        specialState = snap;
        hintMove = null;
        state.over = false;
        endModal = null;
        endOverlayDismissed = false;
        render();
        if (specialState.turn === 2 && !specialState.winner) triggerSpecialAI();
        return;
      }
      if (state.history.length === 0) return;
      let steps = 1;
      if (state.turn === playerColor && state.history.length >= 2) steps = 2;
      let snap = null;
      for (let i = 0; i < steps; i++) {
        if (state.history.length > 0) snap = state.history.pop();
      }
      if (!snap) return;
      state.board = snap.board;
      state.turn = snap.turn;
      state.moveList = snap.moveList;
      state.lastMove = snap.lastMove;
      state.wLines = snap.wLines || 0;
      state.bLines = snap.bLines || 0;
      state.winningLine = null;
      state.over = false;
      hintMove = null;
      endModal = null;
      endOverlayDismissed = false;
      render();
    }

    function requestHint() {
      if (state.aiThinking) return;
      if (SPECIAL_MODES.has(modeKey)) {
        if (!specialState || specialState.winner) return;
        hideBoardPopup();
        if (specialState.mode === 'escalation') {
          hintMove = getBestEscalationAction(specialState, 5);
        } else {
          hintMove = getBestMatryoshkaMove(specialState, 4);
          if (hintMove) {
            specialState.selectedSource = hintMove.type === 'inv'
              ? { type: 'inv', size: hintMove.size }
              : { type: 'board', idx: hintMove.from };
          }
        }
        render();
        return;
      }
      if (state.over || state.turn !== playerColor) return;
      const mv = chooseAIMove();
      if (mv) {
        hintMove = `${mv.r},${mv.c}`;
        render();
      }
    }

    function renderStatusOnly() {
      const es = isEs();
      const dot = qs('ryStatusDot');
      const txt = qs('ryStatusText');
      if (!txt || !dot) return;
      dot.className = 'ry-status-dot';
      if (SPECIAL_MODES.has(modeKey) && specialState) {
        if (specialState.winner) {
          dot.classList.add('check');
          txt.textContent = es ? 'Partida finalizada' : 'Game finished';
          return;
        }
        if (state.aiThinking) {
          dot.classList.add('thinking');
          txt.textContent = es ? `${getBotLabel(aiLevel)} pensando (Nivel ${aiLevel})...` : `${getBotLabel(aiLevel)} thinking (Level ${aiLevel})...`;
          return;
        }
        if (specialState.mode === 'escalation') {
          const info = getEscalationPhase(specialState.plies, es);
          if (info.hasBlock && specialState.subStep === 'block') {
            dot.classList.add('lock');
            txt.textContent = es ? '🔒 Bloquea 1 casilla vacía' : '🔒 Lock 1 empty cell';
            return;
          }
        }
        txt.textContent = specialState.turn === 1
          ? (es ? 'Tu turno (X)' : 'Your turn (X)')
          : (es ? `Turno de ${getBotName(aiLevel)} (O)` : `${getBotName(aiLevel)}'s turn (O)`);
        return;
      }
      if (state.over) {
        dot.classList.add('check');
        txt.textContent = es ? 'Partida finalizada' : 'Game finished';
        return;
      }
      if (state.aiThinking) {
        dot.classList.add('thinking');
        const bot = getBotLabel(aiLevel);
        txt.textContent = es ? `${bot} pensando (Nivel ${aiLevel})...` : `${bot} thinking (Level ${aiLevel})...`;
        return;
      }
      txt.textContent = state.turn === playerColor
        ? (es ? `Tu turno: ${colorName(state.turn)}` : `Your turn: ${colorName(state.turn)}`)
        : (es ? `Turno de ${getBotName(aiLevel)}: ${colorName(state.turn)}` : `${getBotName(aiLevel)}'s turn: ${colorName(state.turn)}`);
    }

    function buildMarkup() {
      if (!stageEl) return;
      stageEl.innerHTML = `
        <div class="ry-wrap">
          <div class="ry-topbar">
            <div class="ry-score-pills" id="ryScorePills"></div>
            <div class="ry-continue-banner" id="ryContinueBanner">
              <span id="ryContinueText"></span>
            </div>
            <div class="ry-status-pill">
              <span class="ry-status-dot" id="ryStatusDot"></span>
              <span id="ryStatusText"></span>
            </div>
          </div>
          <div class="ry-main-row">
            <div class="ry-inv-box ry-inv-side" id="ryInvP1" style="display:none;">
              <div class="ry-inv-title"><span id="ryP1Label">X</span><span id="ryP1Total"></span></div>
              <div class="ry-inv-pieces" id="ryP1Pieces"></div>
            </div>
            <div class="ry-board-host" id="ryBoardHost">
              <div class="ry-board-popup" id="ryBoardPopup" role="dialog" aria-live="assertive">
                <div class="ry-board-popup-icon" id="ryBoardPopupIcon">🔒</div>
                <div class="ry-board-popup-title" id="ryBoardPopupTitle"></div>
                <div class="ry-board-popup-desc" id="ryBoardPopupDesc"></div>
                <button type="button" class="ry-board-popup-btn" id="ryBoardPopupBtn"></button>
              </div>
              <div class="rayas-board" id="ryBoard"></div>
            </div>
            <div class="ry-inv-box ry-inv-side" id="ryInvP2" style="display:none;">
              <div class="ry-inv-title"><span id="ryP2Label">O</span><span id="ryP2Total"></span></div>
              <div class="ry-inv-pieces" id="ryP2Pieces"></div>
            </div>
          </div>
          <div class="ry-turn-banner" id="ryTurnBanner" role="status" aria-live="polite"></div>
          <div class="ry-end-overlay" id="ryEndOverlay" style="display:none;">
            <div class="ry-end-box">
              <div class="ry-end-title" id="ryEndTitle"></div>
              <div class="ry-end-msg" id="ryEndMsg"></div>
              <div class="ry-end-scores" id="ryEndScores"></div>
              <div class="ry-end-actions">
                <button type="button" class="ry-btn-cont" id="ryEndContBtn" style="display:none;"></button>
                <button type="button" class="ry-btn-new" id="ryEndNewBtn"></button>
                <button type="button" class="ry-btn-close" id="ryEndCloseBtn"></button>
              </div>
            </div>
          </div>
        </div>
      `;
      const sig = abortCtrl ? { signal: abortCtrl.signal } : undefined;
      qs('ryBoardPopupBtn')?.addEventListener('click', () => hideBoardPopup(), sig);
      qs('ryEndNewBtn')?.addEventListener('click', () => initGame(), sig);
      qs('ryEndCloseBtn')?.addEventListener('click', () => {
        endOverlayDismissed = true;
        const ov = qs('ryEndOverlay');
        if (ov) ov.style.display = 'none';
      }, sig);
      qs('ryEndContBtn')?.addEventListener('click', () => {
        state.continuePlaying = true;
        state.over = false;
        state.winningLine = null;
        endModal = null;
        endOverlayDismissed = false;
        state.turn = opp(state.turn);
        render();
        if (state.turn !== playerColor) triggerAI();
      }, sig);
      qs('rayasModeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rayas') return;
        initGame({ mode: e.target.value || '3' });
      }, sig);
      qs('rayasDiffSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rayas') return;
        initGame({ difficulty: e.target.value || 'random' });
      }, sig);
      qs('rayasEndModeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rayas') return;
        endMode = e.target.value || 'ask';
        state.continuePlaying = (endMode === 'continue');
        render();
      }, sig);
      qs('rayasThemeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rayas') return;
        const val = e.target.value || 'classic';
        if (modeKey === 'matryoshka') {
          matryoshkaTheme = val === 'random'
            ? MATRYOSHKA_THEME_KEYS[Math.floor(Math.random() * MATRYOSHKA_THEME_KEYS.length)]
            : (MATRYOSHKA_THEME_KEYS.includes(val) ? val : 'warrior_mage');
        } else {
          pieceTheme = val === 'random' ? THEME_KEYS[Math.floor(Math.random() * THEME_KEYS.length)] : val;
        }
        render();
      }, sig);
      qs('btnRayasUndo')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rayas') return;
        undoMove();
      }, sig);
      qs('btnRayasHint')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rayas') return;
        requestHint();
      }, sig);
      qs('rayasSideSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rayas' || modeKey !== 'matryoshka') return;
        swapMatryoshkaSide = (String(e.target.value) === '2');
        render();
      }, sig);
      qs('btnRayasSwapSide')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rayas' || modeKey !== 'matryoshka') return;
        swapMatryoshkaSide = !swapMatryoshkaSide;
        render();
      }, sig);
      // Also allow clicking the bot's right-side inventory on Turn #1 to pick those figures!
      qs('ryInvP2')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rayas' || modeKey !== 'matryoshka') return;
        if (!specialState || specialState.plies > 0 || specialState.winner) return;
        swapMatryoshkaSide = !swapMatryoshkaSide;
        render();
      }, sig);
    }

    function renderInventory(player, containerId, totalId) {
      const container = qs(containerId);
      const totalEl = qs(totalId);
      if (!container || !totalEl || !specialState) return;
      const es = isEs();
      const inv = specialState.inv[player];
      const total = inv[1] + inv[2] + inv[3];
      totalEl.textContent = es ? `${total} fichas` : `${total} left`;
      const canInteract = !specialState.winner && specialState.turn === player && player === 1 && !state.aiThinking;
      container.innerHTML = '';
      const labels = { 1: 'S', 2: 'M', 3: 'L' };
      for (const sz of [1, 2, 3]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ry-inv-btn';
        btn.disabled = !canInteract || inv[sz] === 0;
        if (canInteract && specialState.selectedSource &&
            specialState.selectedSource.type === 'inv' && specialState.selectedSource.size === sz) {
          btn.classList.add('selected');
        }
        const dollPx = sz === 1 ? 48 : (sz === 2 ? 68 : 88);
        btn.innerHTML = `<div class="ry-inv-doll" style="width:${dollPx}px;height:${dollPx}px;">${getMatryoshkaPieceHTML(player, sz, matryoshkaTheme, swapMatryoshkaSide)}</div><span class="ry-inv-count">${labels[sz]} ×${inv[sz]}</span>`;
        btn.addEventListener('click', () => {
          specialState.selectedSource = { type: 'inv', size: sz };
          render();
        });
        container.appendChild(btn);
      }
    }

    function renderSpecial(boardEl, hostEl) {
      const es = isEs();
      const invP1 = qs('ryInvP1');
      const invP2 = qs('ryInvP2');
      const scorePills = qs('ryScorePills');
      const cb = qs('ryContinueBanner');
      const ct = qs('ryContinueText');
      if (cb) cb.classList.remove('show');

      const sTurnChar = specialState.turn === 1 ? 'w' : 'b';
      if (specialState.winner) hideTurnBanner();
      else if (sTurnChar !== lastAnnouncedTurn) {
        lastAnnouncedTurn = sTurnChar;
        flashTurnBanner(sTurnChar);
      }

      const isMat = specialState.mode === 'matryoshka';
      if (invP1) invP1.style.display = isMat ? 'flex' : 'none';
      if (invP2) invP2.style.display = isMat ? 'flex' : 'none';

      if (scorePills) {
        if (!isMat) {
          const info = getEscalationPhase(specialState.plies, es);
          const isVeto = !specialState.winner && info.hasBlock && specialState.subStep === 'block';
          scorePills.innerHTML = `<span class="ry-phase-pill phase-${info.phase}">${info.label}</span>` +
            (isVeto
              ? `<span class="ry-phase-pill phase-3">${es ? 'Paso 1/2: Bloquea casilla' : 'Step 1/2: Lock a cell'}</span>`
              : (info.phase === 1 && specialState.plies === 7
                ? `<span class="ry-phase-pill phase-2">${es ? '⚡ ¡Purga doble tras este mov.!' : '⚡ Double purge after this move!'}</span>`
                : ''));
        } else {
          scorePills.innerHTML = `<span class="ry-phase-pill">${es ? `🪆 Matryoshka 3×3 · Turno #${specialState.plies + 1}` : `🪆 Matryoshka 3×3 · Turn #${specialState.plies + 1}`}</span>`;
        }
      }

      if (isMat) {
        const p1Lbl = qs('ryP1Label'); if (p1Lbl) p1Lbl.textContent = es ? 'Tú (X)' : 'You (X)';
        const p2Lbl = qs('ryP2Label'); if (p2Lbl) p2Lbl.textContent = `${getBotLabel(aiLevel)} (O)`;
        qs('ryInvP1')?.classList.toggle('active-turn', specialState.turn === 1 && !specialState.winner);
        qs('ryInvP2')?.classList.toggle('active-turn', specialState.turn === 2 && !specialState.winner);
        renderInventory(1, 'ryP1Pieces', 'ryP1Total');
        renderInventory(2, 'ryP2Pieces', 'ryP2Total');
      }

      const gap = 8;
      const pad = 10;
      const padTotal = pad * 2 + 2 * gap;
      const availW = Math.max(180, (hostEl.clientWidth || 640) - 24 - padTotal);
      const availH = Math.max(180, (hostEl.clientHeight || 520) - 18 - padTotal);
      const cellPx = Math.max(54, Math.floor(Math.min(availW / 3, availH / 3)));

      boardEl.className = 'rayas-board ry-special-board';
      boardEl.style.gap = `${gap}px`;
      boardEl.style.padding = `${pad}px`;
      boardEl.style.gridTemplateColumns = `repeat(3, ${cellPx}px)`;
      boardEl.style.gridTemplateRows = `repeat(3, ${cellPx}px)`;
      boardEl.style.setProperty('--ry-cell-px', `${cellPx}px`);
      boardEl.innerHTML = '';

      if (!isMat) {
        const info = getEscalationPhase(specialState.plies, es);
        const isVeto = !specialState.winner && info.hasBlock && specialState.subStep === 'block';
        const validBlocks = isVeto ? new Set(getValidBlockCells(specialState)) : null;

        for (let i = 0; i < 9; i++) {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'rayas-cell ry-sp-cell';
          cell.style.width = `${cellPx}px`;
          cell.style.height = `${cellPx}px`;
          if (info.hasBlock && specialState.blockedCell === i) {
            cell.classList.add('blocked-cell');
            cell.innerHTML = '<span class="ry-lock-icon">🔒</span>';
          }
          if (isVeto && validBlocks.has(i)) cell.classList.add('veto-candidate');
          if (!specialState.winner && info.phase >= 2 && specialState.justRemovedCell === i && specialState.blockedCell !== i) {
            cell.classList.add('ry-freed-cell');
          }
          if (specialState.winLine && specialState.winLine.includes(i)) cell.classList.add('win-cell');
          if (hintMove === i) cell.classList.add('hint-cell');
          if (specialState.lastMove === i) cell.classList.add('last-move');

          const p1Idx = specialState.queues[1].indexOf(i);
          const p2Idx = specialState.queues[2].indexOf(i);
          if (p1Idx !== -1 || p2Idx !== -1) {
            const owner = p1Idx !== -1 ? 1 : 2;
            const pc = document.createElement('div');
            pc.className = `ry-sp-piece inf-piece p${owner}`;
            pc.textContent = owner === 1 ? 'X' : 'O';
            cell.appendChild(pc);
          }
          cell.addEventListener('click', () => handleSpecialCellClick(i));
          boardEl.appendChild(cell);
        }
      } else {
        const legalMoves = !specialState.winner ? getLegalMatryoshkaMoves(specialState, specialState.turn) : [];
        for (let i = 0; i < 9; i++) {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'rayas-cell ry-sp-cell';
          cell.style.width = `${cellPx}px`;
          cell.style.height = `${cellPx}px`;
          if (specialState.winLine && specialState.winLine.includes(i)) cell.classList.add('win-cell');
          if (specialState.selectedSource && specialState.selectedSource.type === 'board' && specialState.selectedSource.idx === i) {
            cell.classList.add('selected-board-piece');
          }
          if (hintMove && typeof hintMove === 'object' && (hintMove.to === i || hintMove.from === i)) {
            cell.classList.add('hint-cell');
          }
          if (!specialState.winner && specialState.selectedSource && specialState.turn === 1 && !state.aiThinking) {
            const isTarget = legalMoves.some(m =>
              m.to === i && m.type === specialState.selectedSource.type &&
              (m.type === 'inv' ? m.size === specialState.selectedSource.size : m.from === specialState.selectedSource.idx)
            );
            if (isTarget) cell.classList.add('valid-target');
          }
          const st = specialState.stacks[i];
          if (st.length > 0) {
            const top = st[st.length - 1];
            const pc = document.createElement('div');
            pc.className = `ry-sp-piece ry-doll-wrap p${top.player} size-${top.size}`;
            pc.innerHTML = getMatryoshkaPieceHTML(top.player, top.size, matryoshkaTheme, swapMatryoshkaSide);
            cell.appendChild(pc);
            if (st.length > 1) {
              const badge = document.createElement('span');
              badge.className = 'ry-stack-badge';
              badge.textContent = es ? `Capa ${st.length}` : `Layer ${st.length}`;
              cell.appendChild(badge);
            }
          }
          cell.addEventListener('click', () => handleSpecialCellClick(i));
          boardEl.appendChild(cell);
        }
      }
      if (ct) ct.textContent = '';
    }

    function render() {
      const boardEl = qs('ryBoard');
      const hostEl = qs('ryBoardHost');
      if (!boardEl || !hostEl || !state.board.length) return;
      const es = isEs();

      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'rayas') titleEl.textContent = getTitleForMode(modeKey);
      const wrapEl = stageEl?.querySelector('.ry-wrap');
      if (wrapEl) wrapEl.classList.toggle('is-matryoshka', modeKey === 'matryoshka');
      syncTopbarControls();
      renderStatusOnly();

      if (SPECIAL_MODES.has(modeKey) && specialState) {
        renderSpecial(boardEl, hostEl);
      } else {
        const invP1 = qs('ryInvP1');
        const invP2 = qs('ryInvP2');
        if (invP1) invP1.style.display = 'none';
        if (invP2) invP2.style.display = 'none';
        if (state.over) {
          hideTurnBanner();
        } else if (state.turn !== lastAnnouncedTurn) {
          lastAnnouncedTurn = state.turn;
          flashTurnBanner(state.turn);
        }

        const counts = countAllRayasLines(state.board, state.winLen);
        const scorePills = qs('ryScorePills');
        if (scorePills) scorePills.innerHTML = formatScoreHTML(counts.wCount, counts.bCount);

        const cb = qs('ryContinueBanner');
        const ct = qs('ryContinueText');
        if (cb && ct) {
          cb.classList.toggle('show', Boolean(state.continuePlaying));
          if (state.continuePlaying) {
            ct.textContent = es ? `Modo continuo • ${state.winLen} en línea` : `Continuous mode • ${state.winLen} in a row`;
          }
        }

        const { rows, cols, gravity } = state;
        const gap = gravity ? 8 : 5;
        const pad = gravity ? 10 : 6;
        const padTotal = pad * 2 + (cols - 1) * gap;
        const vPadTotal = pad * 2 + (rows - 1) * gap;
        const availW = Math.max(200, (hostEl.clientWidth || 900) - 16 - padTotal);
        const availH = Math.max(200, (hostEl.clientHeight || 600) - 12 - vPadTotal);
        const cellPx = Math.max(28, Math.floor(Math.min(availW / cols, availH / rows)));

        boardEl.className = 'rayas-board';
        boardEl.classList.toggle('connect-mode', gravity);
        boardEl.classList.toggle('wood-theme', pieceTheme === 'wood');
        boardEl.dataset.size = String(Math.max(rows, cols));
        boardEl.style.gap = `${gap}px`;
        boardEl.style.padding = `${pad}px`;
        boardEl.style.gridTemplateColumns = `repeat(${cols}, ${cellPx}px)`;
        boardEl.style.gridTemplateRows = `repeat(${rows}, ${cellPx}px)`;
        boardEl.style.setProperty('--ry-cell-px', `${cellPx}px`);
        boardEl.innerHTML = '';

        const winSet = new Set((state.winningLine || []).map(p => `${p.r},${p.c}`));
        const liveLines = state.continuePlaying ? counts : null;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'rayas-cell';
            cell.style.width = `${cellPx}px`;
            cell.style.height = `${cellPx}px`;
            const val = state.board[r][c];
            if (val) cell.classList.add('occupied');
            if (state.over || state.aiThinking || state.turn !== playerColor) cell.classList.add('disabled');
            if (state.lastMove && state.lastMove.r === r && state.lastMove.c === c) {
              cell.classList.add('last-move');
              if (val !== playerColor) cell.classList.add('ai-move');
            }
            if (hintMove === `${r},${c}`) cell.classList.add('hint-cell');
            if (liveLines && (liveLines.wCells.has(`${r},${c}`) || liveLines.bCells.has(`${r},${c}`))) {
              cell.classList.add(liveLines.wCells.has(`${r},${c}`) ? 'winning-w' : 'winning-b');
            } else if (winSet.has(`${r},${c}`)) {
              cell.classList.add('winning');
            }

            if (r === 0 && gravity) {
              const lbl = document.createElement('span');
              lbl.className = 'rayas-coord';
              lbl.textContent = FILES[c] || String(c + 1);
              cell.appendChild(lbl);
            } else if (!gravity && (r === 0 || c === 0)) {
              const lbl = document.createElement('span');
              lbl.className = 'rayas-coord';
              lbl.textContent = (r === 0 && c === 0) ? `${FILES[c]}${rows - r}` : (r === 0 ? FILES[c] : (rows - r));
              cell.appendChild(lbl);
            }

            if (val) cell.insertAdjacentHTML('beforeend', getPieceHTML(val, gravity, pieceTheme));
            cell.addEventListener('click', () => handleCellClick(r, c));
            boardEl.appendChild(cell);
          }
        }
      }

      const ov = qs('ryEndOverlay');
      if (ov) {
        if (endModal && !endOverlayDismissed) {
          ov.style.display = 'flex';
          const tEl = qs('ryEndTitle'); if (tEl) tEl.textContent = endModal.title;
          const mEl = qs('ryEndMsg'); if (mEl) mEl.textContent = endModal.msg;
          const sEl = qs('ryEndScores'); if (sEl) sEl.innerHTML = endModal.scoresHTML || '';
          const cBtn = qs('ryEndContBtn');
          if (cBtn) {
            cBtn.style.display = endModal.canContinue ? '' : 'none';
            cBtn.textContent = es ? '▶ Continuar jugando' : '▶ Continue playing';
          }
          const nBtn = qs('ryEndNewBtn');
          if (nBtn) {
            nBtn.style.display = endModal.onlyContinue ? 'none' : '';
            nBtn.textContent = es ? '↻ Nueva partida' : '↻ New game';
          }
          const clBtn = qs('ryEndCloseBtn');
          if (clBtn) clBtn.textContent = es ? '✕ Cerrar y ver tablero' : '✕ Close & view board';
        } else {
          ov.style.display = 'none';
        }
      }
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="rayasStageArea"></div>';
      stageEl = qs('rayasStageArea');
      abortCtrl = new AbortController();
      buildMarkup();
    }

    function unmount() {
      clearAi();
      if (abortCtrl) { abortCtrl.abort(); abortCtrl = null; }
      stageEl = null;
    }

    function serializeState() {
      return {
        mode: modeKey,
        endMode,
        aiLevel,
        pieceTheme,
        matryoshkaTheme,
        swapMatryoshkaSide,
        specialState: specialState ? cloneJson(specialState) : null,
        board: state.board.map(r => r.slice()),
        turn: state.turn,
        moveList: state.moveList,
        lastMove: state.lastMove,
        winningLine: state.winningLine,
        wLines: state.wLines,
        bLines: state.bLines,
        firstWinShown: state.firstWinShown,
        continuePlaying: state.continuePlaying,
        over: state.over
      };
    }

    function deserializeState(d) {
      if (!d || (!Array.isArray(d.board) && !d.specialState)) return;
      clearAi();
      lastAnnouncedTurn = null;
      endModal = null;
      endOverlayDismissed = false;
      hintMove = null;
      specialHistory = [];
      modeKey = RAYAS_CONFIG[d.mode] ? d.mode : '3';
      endMode = d.endMode || 'ask';
      aiLevel = Number(d.aiLevel) || 3;
      pieceTheme = THEME_KEYS.includes(d.pieceTheme) ? d.pieceTheme : 'classic';
      matryoshkaTheme = MATRYOSHKA_THEME_KEYS.includes(d.matryoshkaTheme) ? d.matryoshkaTheme : 'warrior_mage';
      swapMatryoshkaSide = Boolean(d.swapMatryoshkaSide);
      if (SPECIAL_MODES.has(modeKey) && d.specialState) {
        specialState = cloneJson(d.specialState);
        state = {
          rows: 3, cols: 3, winLen: 3, gravity: false,
          board: Array.from({ length: 3 }, () => Array(3).fill(null)),
          turn: specialState.turn === 1 ? 'w' : 'b',
          history: [], moveList: [], lastMove: null, winningLine: null,
          wLines: 0, bLines: 0, firstWinShown: false, continuePlaying: false,
          over: Boolean(specialState.winner), aiThinking: false
        };
        render();
        if (!specialState.winner && specialState.turn === 2) triggerSpecialAI();
        return;
      }
      specialState = null;
      const cfg = RAYAS_CONFIG[modeKey];
      state = {
        rows: cfg.rows,
        cols: cfg.cols,
        winLen: cfg.win,
        gravity: cfg.gravity,
        board: d.board.map(r => r.slice()),
        turn: d.turn || 'w',
        history: [],
        moveList: Array.isArray(d.moveList) ? d.moveList : [],
        lastMove: d.lastMove || null,
        winningLine: d.winningLine || null,
        wLines: Number(d.wLines) || 0,
        bLines: Number(d.bLines) || 0,
        firstWinShown: Boolean(d.firstWinShown),
        continuePlaying: Boolean(d.continuePlaying),
        over: Boolean(d.over),
        aiThinking: false
      };
      render();
      if (!state.over && state.turn !== playerColor) triggerAI();
    }

    return {
      id: 'rayas',
      mount,
      unmount,
      startInitial: (o) => initGame(Object.assign({ mode: 'random', difficulty: 'random', theme: 'random' }, o || {})),
      startNew: (o) => initGame(o || {}),
      reset: () => initGame({ mode: modeKey }),
      resetCurrent: () => initGame({ mode: modeKey }),
      serializeState,
      deserializeState,
      onLanguageChange: () => render(),
      onResize: () => render(),
      getTitle: () => getTitleForMode(modeKey)
    };
  }

  ryNS.create = create;
})(window.GamesApp);
