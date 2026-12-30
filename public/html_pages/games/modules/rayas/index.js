/* ============================================================================
   GamesApp — Rayas Module (3 en Raya, 4 en Línea, 5 en Línea)
   Gravity for 4/5 in a row, AI levels 1..5, end modes, line celebration.
   ============================================================================ */
((App) => {
  'use strict';

  const ryNS = App.games.rayas = App.games.rayas || {};
  const qs = (id) => document.getElementById(id);

  const MODES = {
    '3': { labelEn: 'Tic-Tac-Toe (3×3)', labelEs: '3 en Raya (3×3)', rows: 3, cols: 3, k: 3, gravity: false },
    '4': { labelEn: 'Connect 4 (7×6)',   labelEs: '4 en Línea (7×6)', rows: 6, cols: 7, k: 4, gravity: true },
    '5': { labelEn: 'Connect 5 (9×7)',   labelEs: '5 en Línea (9×7)', rows: 7, cols: 9, k: 5, gravity: true }
  };
  const isEs = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
  const mLabel = (k) => { const m = MODES[k] || MODES['4']; return isEs() ? m.labelEs : m.labelEn; };

  function findLines(board, rows, cols, k, player) {
    const dirs = [[0,1],[1,0],[1,1],[1,-1]];
    const lines = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c] !== player) continue;
        for (const [dr, dc] of dirs) {
          const cells = [];
          for (let i = 0; i < k; i++) {
            const nr = r + dr * i, nc = c + dc * i;
            if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || board[nr][nc] !== player) break;
            cells.push([nr, nc]);
          }
          if (cells.length === k) lines.push(cells);
        }
      }
    }
    return lines;
  }

  function create() {
    let stageEl = null;
    let aiTimer = null;
    const S = {
      mode: '4',
      endMode: 'stop', // 'ask' | 'continue' | 'stop'
      aiLevel: 3,
      altTheme: false,
      board: [],
      turn: 1,
      done: false,
      winCells: new Set(),
      score1: 0,
      score2: 0,
      msg: ''
    };

    function clearAi() { if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; } }

    function startNew(opts = {}) {
      clearAi();
      if (opts.mode && MODES[opts.mode]) S.mode = opts.mode;
      const cfg = MODES[S.mode];
      S.board = Array.from({ length: cfg.rows }, () => Array(cfg.cols).fill(0));
      S.turn = 1;
      S.done = false;
      S.winCells.clear();
      S.score1 = 0;
      S.score2 = 0;
      S.msg = 'Tu turno (🔵)';
      render();
    }

    function dropRow(col) {
      const cfg = MODES[S.mode];
      for (let r = cfg.rows - 1; r >= 0; r--) if (S.board[r][col] === 0) return r;
      return -1;
    }

    function place(r, c) {
      const cfg = MODES[S.mode];
      const rr = cfg.gravity ? dropRow(c) : r;
      if (rr < 0 || S.board[rr][c] !== 0 || S.done) return false;
      S.board[rr][c] = S.turn;

      const lines = findLines(S.board, cfg.rows, cfg.cols, cfg.k, S.turn);
      if (lines.length) {
        lines.forEach(ln => ln.forEach(([x, y]) => S.winCells.add(`${x},${y}`)));
        if (S.turn === 1) S.score1 = lines.length;
        else S.score2 = lines.length;
        if (S.endMode === 'stop') {
          S.done = true;
          S.msg = S.turn === 1 ? '🏆 ¡Ganaste!' : '🤖 Gana la IA';
          if (S.turn === 1 && App.core.fireworks) App.core.fireworks.startCelebration();
          render();
          return true;
        }
        S.msg = `✨ Línea lograda (${S.score1} - ${S.score2})`;
      }

      const full = S.board.every(row => row.every(v => v !== 0));
      if (full) {
        S.done = true;
        S.msg = S.score1 > S.score2 ? `🏆 ¡Ganaste (${S.score1}-${S.score2})!`
          : (S.score2 > S.score1 ? `🤖 Gana IA (${S.score2}-${S.score1})` : '🤝 Empate');
        render();
        return true;
      }

      S.turn = S.turn === 1 ? 2 : 1;
      S.msg = S.turn === 1 ? 'Tu turno (🔵)' : 'Turno IA (🔴)…';
      render();
      if (S.turn === 2) runAi();
      return true;
    }

    function runAi() {
      clearAi();
      aiTimer = setTimeout(() => {
        const cfg = MODES[S.mode];
        const moves = [];
        for (let r = 0; r < cfg.rows; r++) {
          for (let c = 0; c < cfg.cols; c++) {
            if (cfg.gravity) { if (r === 0 && dropRow(c) >= 0) moves.push([dropRow(c), c]); }
            else if (S.board[r][c] === 0) moves.push([r, c]);
          }
        }
        if (!moves.length) return;
        // Try win, then block, then center bias
        let pick = null;
        if (S.aiLevel >= 2) {
          for (const [mr, mc] of moves) {
            S.board[mr][mc] = 2;
            if (findLines(S.board, cfg.rows, cfg.cols, cfg.k, 2).length) pick = [mr, mc];
            S.board[mr][mc] = 0;
            if (pick) break;
          }
        }
        if (!pick && S.aiLevel >= 2) {
          for (const [mr, mc] of moves) {
            S.board[mr][mc] = 1;
            if (findLines(S.board, cfg.rows, cfg.cols, cfg.k, 1).length) pick = [mr, mc];
            S.board[mr][mc] = 0;
            if (pick) break;
          }
        }
        if (!pick) {
          moves.sort((a, b) => Math.abs(a[1] - (cfg.cols - 1) / 2) - Math.abs(b[1] - (cfg.cols - 1) / 2));
          pick = S.aiLevel >= 3 ? moves[0] : moves[Math.floor(Math.random() * moves.length)];
        }
        place(pick[0], pick[1]);
      }, 380);
    }

    function render() {
      if (!stageEl || !S.board.length) return;
      const es = isEs();
      const cfg = MODES[S.mode];
      stageEl.classList.toggle('theme-classic', S.altTheme);
      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'rayas') titleEl.textContent = `⭕ ${mLabel(S.mode)}`;
      const cellPx = cfg.cols >= 9 ? 46 : (cfg.cols >= 7 ? 56 : 86);
      stageEl.style.setProperty('--ry-cell', `${Math.min(cellPx, Math.floor(((window.innerWidth || 1024) - 60) / cfg.cols))}px`);
      stageEl.innerHTML = `
        <div class="ry-hud">
          <select id="ryModeSel" class="ry-btn">
            ${Object.keys(MODES).map(k => `<option value="${k}" ${S.mode === k ? 'selected' : ''}>${mLabel(k)}</option>`).join('')}
          </select>
          <select id="ryEndSel" class="ry-btn">
            <option value="stop" ${S.endMode === 'stop' ? 'selected' : ''}>${es ? 'Terminar en 1ra línea' : 'End on 1st line'}</option>
            <option value="continue" ${S.endMode === 'continue' ? 'selected' : ''}>${es ? 'Continuar automático' : 'Auto continue'}</option>
            <option value="ask" ${S.endMode === 'ask' ? 'selected' : ''}>${es ? 'Preguntar continuar' : 'Ask to continue'}</option>
          </select>
          <select id="ryAiSel" class="ry-btn">
            ${[1,2,3,4,5].map(l => `<option value="${l}" ${S.aiLevel === l ? 'selected' : ''}>${es ? 'IA' : 'AI'} Lvl ${l}</option>`).join('')}
          </select>
          <button type="button" class="ry-btn" id="ryThemeBtn">${S.altTheme ? (es ? '🎨 Clásico' : '🎨 Classic') : (es ? '🎨 Azul' : '🎨 Blue')}</button>
          <button type="button" class="ry-btn green" id="ryNewBtn">↻ ${es ? 'Nuevo' : 'New'}</button>
        </div>
        <div class="ry-pill" style="border-color:#facc15;color:#fef08a;">${S.msg} · 🔵 ${S.score1} – ${S.score2} 🔴</div>
        <div class="ry-board" style="grid-template-columns:repeat(${cfg.cols},auto);">
          ${S.board.map((row, r) => row.map((v, c) => {
            const cls = ['ry-cell'];
            if (v === 1) cls.push('p1');
            else if (v === 2) cls.push('p2');
            if (S.winCells.has(`${r},${c}`)) cls.push('win');
            const sym = S.altTheme ? (v === 1 ? 'X' : (v === 2 ? 'O' : '')) : (v === 1 ? '●' : (v === 2 ? '●' : ''));
            return `<button type="button" class="${cls.join(' ')}" data-rr="${r}" data-cc="${c}">${sym}</button>`;
          }).join('')).join('')}
        </div>
      `;
      qs('ryModeSel')?.addEventListener('change', (e) => startNew({ mode: e.target.value }));
      qs('ryEndSel')?.addEventListener('change', (e) => { S.endMode = e.target.value; });
      qs('ryAiSel')?.addEventListener('change', (e) => { S.aiLevel = Number(e.target.value); });
      qs('ryThemeBtn')?.addEventListener('click', () => { S.altTheme = !S.altTheme; render(); });
      qs('ryNewBtn')?.addEventListener('click', () => startNew());
      stageEl.querySelectorAll('.ry-cell').forEach(b => {
        b.addEventListener('click', () => {
          if (S.turn !== 1 || S.done) return;
          place(parseInt(b.dataset.rr, 10), parseInt(b.dataset.cc, 10));
        });
      });
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="rayasStageArea"></div>';
      stageEl = qs('rayasStageArea');
    }
    function unmount() { clearAi(); stageEl = null; }

    function serializeState() {
      return {
        mode: S.mode,
        endMode: S.endMode,
        aiLevel: S.aiLevel,
        altTheme: S.altTheme,
        board: S.board.map(r => r.slice()),
        turn: S.turn,
        done: S.done,
        winCells: Array.from(S.winCells),
        score1: S.score1,
        score2: S.score2,
        msg: S.msg
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.board)) return;
      clearAi();
      S.mode = MODES[d.mode] ? d.mode : '4';
      S.endMode = d.endMode || 'stop';
      S.aiLevel = Number(d.aiLevel) || 3;
      S.altTheme = Boolean(d.altTheme);
      S.board = d.board.map(r => r.slice());
      S.turn = Number(d.turn) || 1;
      S.done = Boolean(d.done);
      S.winCells = new Set(Array.isArray(d.winCells) ? d.winCells : []);
      S.score1 = Number(d.score1) || 0;
      S.score2 = Number(d.score2) || 0;
      S.msg = d.msg || '';
      render();
      if (!S.done && S.turn === 2) runAi();
    }

    return {
      id: 'rayas', mount, unmount,
      startInitial: () => startNew(), startNew, reset: () => startNew(), resetCurrent: () => startNew(),
      serializeState, deserializeState,
      onLanguageChange: () => render(), onResize: () => render(),
      getTitle: () => `⭕ ${mLabel(S.mode)}`
    };
  }

  ryNS.create = create;
})(window.GamesApp);
