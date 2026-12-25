/* ============================================================================
   GamesApp — Nanograms (Picross) Module: State & Rules Engine
   Cell states: 0 = empty, 1 = filled, 2 = marked X, 3 = error X
   ============================================================================ */
((App) => {
  'use strict';

  const ngNS = App.games.nanograms = App.games.nanograms || {};

  function createState() {
    return {
      size: 5,
      puzzleIdx: 0,
      puzzle: null,
      board: [],
      history: [],
      tool: 'fill', // 'fill' | 'mark'
      livesEnabled: true,
      lives: 3,
      maxLives: 3,
      errors: 0,
      hintsUsed: 0,
      won: false,
      lost: false,
      hoverR: -1,
      hoverC: -1,
      errorCell: null // { r, c }
    };
  }

  function loadPuzzle(S, size = 5, specificId = null) {
    const P = ngNS.puzzles;
    const targetSize = [5, 10, 15].includes(Number(size)) ? Number(size) : 5;
    const list = P.getPuzzlesBySize(targetSize);
    let idx = 0;
    if (specificId) {
      const found = list.findIndex(p => p.id === specificId);
      if (found >= 0) idx = found;
    } else {
      idx = (S.puzzle && S.puzzle.size === targetSize) ? ((S.puzzleIdx + 1) % list.length) : 0;
    }
    const pz = list[idx] || P.PUZZLES[0];
    S.size = pz.size;
    S.puzzleIdx = idx;
    S.puzzle = pz;
    S.board = Array.from({ length: pz.size }, () => Array(pz.size).fill(0));
    S.history = [];
    S.lives = S.maxLives;
    S.errors = 0;
    S.won = false;
    S.lost = false;
    S.hoverR = -1;
    S.hoverC = -1;
    S.errorCell = null;
  }

  function resetBoard(S) {
    if (!S.puzzle) return;
    S.board = Array.from({ length: S.size }, () => Array(S.size).fill(0));
    S.history = [];
    S.lives = S.maxLives;
    S.errors = 0;
    S.won = false;
    S.lost = false;
    S.errorCell = null;
  }

  function isRowComplete(S, r) {
    const sol = S.puzzle.grid[r];
    for (let c = 0; c < S.size; c++) {
      if (sol[c] === 1 && S.board[r][c] !== 1) return false;
      if (sol[c] === 0 && S.board[r][c] === 1) return false;
    }
    return true;
  }

  function isColComplete(S, c) {
    const sol = S.puzzle.grid;
    for (let r = 0; r < S.size; r++) {
      if (sol[r][c] === 1 && S.board[r][c] !== 1) return false;
      if (sol[r][c] === 0 && S.board[r][c] === 1) return false;
    }
    return true;
  }

  function checkWin(S) {
    for (let r = 0; r < S.size; r++) {
      for (let c = 0; c < S.size; c++) {
        if (S.puzzle.grid[r][c] === 1 && S.board[r][c] !== 1) return false;
      }
    }
    S.won = true;
    return true;
  }

  function applyCellAction(S, r, c, mode) {
    if (S.won || S.lost || !S.puzzle) return { changed: false };
    const cur = S.board[r][c];
    if (mode === 'mark') {
      if (cur === 1 || cur === 3) return { changed: false };
      const next = (cur === 2) ? 0 : 2;
      S.history.push({ r, c, prev: cur, next });
      S.board[r][c] = next;
      return { changed: true, kind: 'mark' };
    }

    // Fill mode
    if (cur === 1 || cur === 3) return { changed: false };
    if (S.puzzle.grid[r][c] === 1) {
      S.history.push({ r, c, prev: cur, next: 1 });
      S.board[r][c] = 1;
      const won = checkWin(S);
      return { changed: true, kind: 'hit', won };
    }

    // Wrong cell!
    S.errors++;
    S.errorCell = { r, c };
    if (S.livesEnabled) {
      S.lives = Math.max(0, S.lives - 1);
      S.history.push({ r, c, prev: cur, next: 3 });
      S.board[r][c] = 3;
      if (S.lives <= 0) S.lost = true;
    } else {
      S.history.push({ r, c, prev: cur, next: 3 });
      S.board[r][c] = 3;
    }
    return { changed: true, kind: 'error', lost: S.lost };
  }

  function undo(S) {
    if (S.won || S.lost || !S.history.length) return false;
    const last = S.history.pop();
    S.board[last.r][last.c] = last.prev;
    return true;
  }

  function applyHint(S) {
    if (S.won || S.lost || !S.puzzle) return null;
    const candidates = [];
    for (let r = 0; r < S.size; r++) {
      for (let c = 0; c < S.size; c++) {
        if (S.puzzle.grid[r][c] === 1 && S.board[r][c] !== 1) {
          candidates.push({ r, c });
        }
      }
    }
    if (!candidates.length) return null;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    S.history.push({ r: pick.r, c: pick.c, prev: S.board[pick.r][pick.c], next: 1 });
    S.board[pick.r][pick.c] = 1;
    S.hintsUsed++;
    const won = checkWin(S);
    return { ...pick, won };
  }

  function countRemaining(S) {
    if (!S.puzzle) return 0;
    let rem = 0;
    for (let r = 0; r < S.size; r++) {
      for (let c = 0; c < S.size; c++) {
        if (S.puzzle.grid[r][c] === 1 && S.board[r][c] !== 1) rem++;
      }
    }
    return rem;
  }

  ngNS.state = {
    createState,
    loadPuzzle,
    resetBoard,
    isRowComplete,
    isColComplete,
    checkWin,
    applyCellAction,
    undo,
    applyHint,
    countRemaining
  };
})(window.GamesApp);
