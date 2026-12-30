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
  const MODE_KEYS = ['3', '4', '5'];
  const THEME_KEYS = ['classic', 'wood', 'royal'];
  const BOT_LABELS = ['👩 Luna', '👩 Iris', '👨 Max', '👨 Leo', '👩 Mia'];
  const BOT_NAMES = ['Luna', 'Iris', 'Max', 'Leo', 'Mia'];
  const getBotLabel = (lvl) => BOT_LABELS[Math.min(5, Math.max(1, Number(lvl) || 1)) - 1];
  const getBotName = (lvl) => BOT_NAMES[Math.min(5, Math.max(1, Number(lvl) || 1)) - 1];
  const RAYAS_CONFIG = {
    '3': { rows: 3, cols: 3, win: 3, gravity: false, titleEn: 'Tic-Tac-Toe (3×3)', titleEs: 'Tic-Tac-Toe (3×3)' },
    '4': { rows: 6, cols: 7, win: 4, gravity: true,  titleEn: 'Connect 4 (7×6)',   titleEs: 'Conecta 4 (7×6)' },
    '5': { rows: 7, cols: 9, win: 5, gravity: true,  titleEn: 'Connect 5 (9×7)',   titleEs: 'Conecta 5 (9×7)' }
  };
  const opp = (c) => (c === 'w' ? 'b' : 'w');

  function getTitleForMode(modeKey) {
    const cfg = RAYAS_CONFIG[modeKey] || RAYAS_CONFIG['3'];
    return `⭕ ${isEs() ? cfg.titleEs : cfg.titleEn}`;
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
    let lastAnnouncedTurn = null;
    let endModal = null;
    let endOverlayDismissed = false;

    const playerColor = 'w';
    let modeKey = '3';
    let aiLevel = 3;
    let endMode = 'ask';
    let pieceTheme = 'classic';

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
      state.aiThinking = false;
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
      if (themeSel) {
        Array.from(themeSel.options).forEach(opt => {
          if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
          else if (opt.value === 'classic') opt.textContent = es ? '🎨 Clásico' : '🎨 Classic';
          else if (opt.value === 'wood') opt.textContent = es ? '🪵 Madera' : '🪵 Wood';
          else if (opt.value === 'royal') opt.textContent = '🤴 Royal';
        });
        if (App.state.activeGame === 'rayas' && themeSel.value !== 'random') themeSel.value = pieceTheme;
      }
      const diffSel = qs('rayasDiffSelect');
      if (diffSel && App.state.activeGame === 'rayas' && diffSel.value !== 'random') {
        diffSel.value = String(aiLevel);
      }
      const undoBtn = qs('btnRayasUndo');
      if (undoBtn) {
        undoBtn.disabled = state.history.length === 0 || state.aiThinking;
      }
    }

    function initGame(opts = {}) {
      clearAi();
      lastAnnouncedTurn = null;
      endModal = null;
      endOverlayDismissed = false;

      const rawMode = opts.mode || modeKey;
      modeKey = rawMode === 'random'
        ? MODE_KEYS[Math.floor(Math.random() * MODE_KEYS.length)]
        : (RAYAS_CONFIG[rawMode] ? rawMode : '3');

      if (opts.difficulty !== undefined) {
        aiLevel = opts.difficulty === 'random'
          ? (1 + Math.floor(Math.random() * 5))
          : Math.min(5, Math.max(1, Number(opts.difficulty) || 3));
      }
      if (opts.theme !== undefined) {
        pieceTheme = opts.theme === 'random'
          ? THEME_KEYS[Math.floor(Math.random() * THEME_KEYS.length)]
          : (THEME_KEYS.includes(opts.theme) ? opts.theme : 'classic');
      }
      if (opts.endMode && ['stop', 'ask', 'continue'].includes(opts.endMode)) {
        endMode = opts.endMode;
      }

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
          else if (aiLevel === 3) sc += (Math.random() - 0.5) * 14;
          if (sc > bestScore) { bestScore = sc; bestMove = m; }
        }
        return bestMove;
      }

      let bestMove = cands[0];
      let bestScore = -Infinity;
      const noise = aiLevel === 2 ? 1200 : (aiLevel === 3 ? 250 : 20);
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

    function undoMove() {
      if (state.history.length === 0 || state.aiThinking) return;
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
      endModal = null;
      endOverlayDismissed = false;
      render();
    }

    function renderStatusOnly() {
      const es = isEs();
      const dot = qs('ryStatusDot');
      const txt = qs('ryStatusText');
      if (!txt || !dot) return;
      dot.className = 'ry-status-dot';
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
          <div class="ry-board-host" id="ryBoardHost">
            <div class="rayas-board" id="ryBoard"></div>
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
        pieceTheme = val === 'random' ? THEME_KEYS[Math.floor(Math.random() * THEME_KEYS.length)] : val;
        render();
      }, sig);
      qs('btnRayasUndo')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rayas') return;
        undoMove();
      }, sig);
    }

    function render() {
      const boardEl = qs('ryBoard');
      const hostEl = qs('ryBoardHost');
      if (!boardEl || !hostEl || !state.board.length) return;
      const es = isEs();

      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'rayas') titleEl.textContent = getTitleForMode(modeKey);
      syncTopbarControls();
      renderStatusOnly();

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
      if (!d || !Array.isArray(d.board)) return;
      clearAi();
      lastAnnouncedTurn = null;
      endModal = null;
      endOverlayDismissed = false;
      modeKey = RAYAS_CONFIG[d.mode] ? d.mode : '3';
      endMode = d.endMode || 'ask';
      aiLevel = Number(d.aiLevel) || 3;
      pieceTheme = THEME_KEYS.includes(d.pieceTheme) ? d.pieceTheme : 'classic';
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
