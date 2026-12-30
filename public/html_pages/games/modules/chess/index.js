/* ============================================================================
   GamesApp — Chess Module (Full Engine + Minimax Alpha-Beta AI Lvl 1..5)
   Castling, En Passant, Pawn Promotion Modal, Undo, Flip Board,
   Green/Wood boards, Classic/Royal piece sets.
   ============================================================================ */
((App) => {
  'use strict';

  const chNS = App.games.chess = App.games.chess || {};
  const qs = (id) => document.getElementById(id);

  const GLYPHS = {
    classic: { K:'♔', Q:'♕', R:'♖', B:'♗', N:'♘', P:'♙', k:'♚', q:'♛', r:'♜', b:'♝', n:'♞', p:'♟' },
    royal:   { K:'👑', Q:'👸', R:'🏰', B:'🧙', N:'🐴', P:'🛡️', k:'🤴', q:'🦹', r:'🏯', b:'🧛', n:'🦓', p:'⚔️' }
  };
  const VALS = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  const isW = (pc) => pc && pc === pc.toUpperCase();
  const isB = (pc) => pc && pc === pc.toLowerCase();
  const colorOf = (pc) => (pc ? (isW(pc) ? 'w' : 'b') : null);
  const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function initBoard() {
    return [
      ['r','n','b','q','k','b','n','r'],
      ['p','p','p','p','p','p','p','p'],
      ['','','','','','','',''],
      ['','','','','','','',''],
      ['','','','','','','',''],
      ['','','','','','','',''],
      ['P','P','P','P','P','P','P','P'],
      ['R','N','B','Q','K','B','N','R']
    ];
  }

  function cloneState(S) {
    return {
      board: S.board.map(r => r.slice()),
      turn: S.turn,
      castling: { ...S.castling },
      ep: S.ep ? { ...S.ep } : null,
      lastMove: S.lastMove ? { ...S.lastMove } : null
    };
  }

  function pseudoMoves(S, color) {
    const out = [];
    const opp = color === 'w' ? 'b' : 'w';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const pc = S.board[r][c];
        if (!pc || colorOf(pc) !== color) continue;
        const t = pc.toLowerCase();
        if (t === 'p') {
          const dir = color === 'w' ? -1 : 1;
          const start = color === 'w' ? 6 : 1;
          if (inB(r + dir, c) && !S.board[r + dir][c]) {
            out.push({ fr: r, fc: c, tr: r + dir, tc: c });
            if (r === start && !S.board[r + dir * 2][c]) out.push({ fr: r, fc: c, tr: r + dir * 2, tc: c, doublePawn: true });
          }
          for (const dc of [-1, 1]) {
            const nr = r + dir, nc = c + dc;
            if (!inB(nr, nc)) continue;
            if (S.board[nr][nc] && colorOf(S.board[nr][nc]) === opp) out.push({ fr: r, fc: c, tr: nr, tc: nc });
            if (S.ep && S.ep.r === nr && S.ep.c === nc) out.push({ fr: r, fc: c, tr: nr, tc: nc, enPassant: true });
          }
        } else if (t === 'n') {
          for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
            const nr = r + dr, nc = c + dc;
            if (inB(nr, nc) && colorOf(S.board[nr][nc]) !== color) out.push({ fr: r, fc: c, tr: nr, tc: nc });
          }
        } else if (t === 'b' || t === 'r' || t === 'q') {
          const dirs = [];
          if (t !== 'r') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
          if (t !== 'b') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
          for (const [dr, dc] of dirs) {
            let nr = r + dr, nc = c + dc;
            while (inB(nr, nc)) {
              if (!S.board[nr][nc]) out.push({ fr: r, fc: c, tr: nr, tc: nc });
              else {
                if (colorOf(S.board[nr][nc]) === opp) out.push({ fr: r, fc: c, tr: nr, tc: nc });
                break;
              }
              nr += dr; nc += dc;
            }
          }
        } else if (t === 'k') {
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nr = r + dr, nc = c + dc;
            if (inB(nr, nc) && colorOf(S.board[nr][nc]) !== color) out.push({ fr: r, fc: c, tr: nr, tc: nc });
          }
          // Castling
          const homeR = color === 'w' ? 7 : 0;
          if (r === homeR && c === 4) {
            const ks = color === 'w' ? S.castling.wK : S.castling.bK;
            const qs = color === 'w' ? S.castling.wQ : S.castling.bQ;
            if (ks && !S.board[homeR][5] && !S.board[homeR][6]) out.push({ fr: homeR, fc: 4, tr: homeR, tc: 6, castle: 'K' });
            if (qs && !S.board[homeR][3] && !S.board[homeR][2] && !S.board[homeR][1]) out.push({ fr: homeR, fc: 4, tr: homeR, tc: 2, castle: 'Q' });
          }
        }
      }
    }
    return out;
  }

  function applyMove(S, mv, promoPiece = 'Q') {
    const ns = cloneState(S);
    const pc = ns.board[mv.fr][mv.fc];
    const col = colorOf(pc);
    ns.board[mv.fr][mv.fc] = '';
    if (mv.enPassant) ns.board[mv.fr][mv.tc] = '';
    let placed = pc;
    if (pc.toLowerCase() === 'p' && (mv.tr === 0 || mv.tr === 7)) {
      placed = col === 'w' ? promoPiece.toUpperCase() : promoPiece.toLowerCase();
    }
    ns.board[mv.tr][mv.tc] = placed;
    if (mv.castle === 'K') {
      ns.board[mv.tr][5] = ns.board[mv.tr][7];
      ns.board[mv.tr][7] = '';
    } else if (mv.castle === 'Q') {
      ns.board[mv.tr][3] = ns.board[mv.tr][0];
      ns.board[mv.tr][0] = '';
    }
    // Update castling rights
    if (pc === 'K') { ns.castling.wK = false; ns.castling.wQ = false; }
    if (pc === 'k') { ns.castling.bK = false; ns.castling.bQ = false; }
    if (mv.fr === 7 && mv.fc === 0) ns.castling.wQ = false;
    if (mv.fr === 7 && mv.fc === 7) ns.castling.wK = false;
    if (mv.fr === 0 && mv.fc === 0) ns.castling.bQ = false;
    if (mv.fr === 0 && mv.fc === 7) ns.castling.bK = false;

    ns.ep = mv.doublePawn ? { r: (mv.fr + mv.tr) / 2, c: mv.fc } : null;
    ns.turn = col === 'w' ? 'b' : 'w';
    ns.lastMove = { fr: mv.fr, fc: mv.fc, tr: mv.tr, tc: mv.tc };
    return ns;
  }

  function isInCheck(S, color) {
    let kr = -1, kc = -1;
    const target = color === 'w' ? 'K' : 'k';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (S.board[r][c] === target) { kr = r; kc = c; }
    if (kr === -1) return true;
    const opp = color === 'w' ? 'b' : 'w';
    return pseudoMoves(S, opp).some(m => m.tr === kr && m.tc === kc);
  }

  function legalMoves(S, color) {
    return pseudoMoves(S, color).filter(mv => {
      if (mv.castle) {
        if (isInCheck(S, color)) return false;
        const stepC = mv.castle === 'K' ? 5 : 3;
        const mid = applyMove(S, { fr: mv.fr, fc: mv.fc, tr: mv.fr, tc: stepC });
        if (isInCheck(mid, color)) return false;
      }
      const next = applyMove(S, mv);
      return !isInCheck(next, color);
    });
  }

  function evaluate(S) {
    let score = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const pc = S.board[r][c];
      if (!pc) continue;
      const v = VALS[pc.toLowerCase()] || 0;
      const centerBonus = (3.5 - Math.abs(r - 3.5)) + (3.5 - Math.abs(c - 3.5));
      score += isW(pc) ? (v + centerBonus * 3) : -(v + centerBonus * 3);
    }
    return score;
  }

  function alphaBeta(S, depth, alpha, beta, maxing) {
    const col = maxing ? 'w' : 'b';
    const mvs = legalMoves(S, col);
    if (depth === 0 || !mvs.length) {
      if (!mvs.length) return isInCheck(S, col) ? (maxing ? -99999 - depth : 99999 + depth) : 0;
      return evaluate(S);
    }
    if (maxing) {
      let best = -Infinity;
      for (const mv of mvs) {
        best = Math.max(best, alphaBeta(applyMove(S, mv), depth - 1, alpha, beta, false));
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const mv of mvs) {
        best = Math.min(best, alphaBeta(applyMove(S, mv), depth - 1, alpha, beta, true));
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  function pickAiMove(S, level) {
    const mvs = legalMoves(S, 'b');
    if (!mvs.length) return null;
    if (level === 1) return mvs[Math.floor(Math.random() * mvs.length)];
    const depth = level >= 4 ? 2 : 1;
    let bestScore = Infinity;
    let bestMove = mvs[0];
    for (const mv of mvs) {
      const sc = alphaBeta(applyMove(S, mv), depth - 1, -Infinity, Infinity, true);
      const jitter = level <= 2 ? (Math.random() * 80 - 40) : 0;
      if (sc + jitter < bestScore) { bestScore = sc + jitter; bestMove = mv; }
    }
    return bestMove;
  }

  function create() {
    let stageEl = null;
    let aiTimer = null;
    const S = {
      board: initBoard(),
      turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      ep: null,
      lastMove: null,
      history: [],
      selected: null,
      aiLevel: 3,
      woodBoard: false,
      royalPieces: false,
      flipped: false,
      pendingPromo: null,
      msg: 'Tu turno (Blancas)'
    };

    function clearAi() { if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; } }

    function resetGame() {
      clearAi();
      S.board = initBoard();
      S.turn = 'w';
      S.castling = { wK: true, wQ: true, bK: true, bQ: true };
      S.ep = null;
      S.lastMove = null;
      S.history = [];
      S.selected = null;
      S.pendingPromo = null;
      S.msg = 'Tu turno (Blancas)';
      render();
    }

    function commitMove(mv, promo = 'Q') {
      S.history.push(cloneState(S));
      const next = applyMove(S, mv, promo);
      S.board = next.board; S.turn = next.turn; S.castling = next.castling; S.ep = next.ep; S.lastMove = next.lastMove;
      S.selected = null; S.pendingPromo = null;
      const mvs = legalMoves(S, S.turn);
      if (!mvs.length) {
        if (isInCheck(S, S.turn)) {
          S.msg = S.turn === 'b' ? '🏆 ¡Jaque mate! Ganaste' : '♛ Jaque mate — gana la IA';
          if (S.turn === 'b' && App.core.fireworks) App.core.fireworks.startCelebration();
        } else {
          S.msg = '🤝 Tablas por ahogado';
        }
        render();
        return;
      }
      S.msg = isInCheck(S, S.turn) ? (S.turn === 'w' ? '⚠ Jaque — tu turno' : '⚠ Jaque a las Negras…') : (S.turn === 'w' ? 'Tu turno (Blancas)' : 'Pensando IA…');
      render();
      if (S.turn === 'b') {
        clearAi();
        aiTimer = setTimeout(() => {
          const aiMv = pickAiMove(S, S.aiLevel);
          if (aiMv) commitMove(aiMv, 'Q');
        }, 320);
      }
    }

    function undo() {
      if (!S.history.length) return;
      clearAi();
      // Undo player + AI pair if possible
      const prev = S.history.pop();
      const target = (prev.turn === 'b' && S.history.length) ? S.history.pop() : prev;
      S.board = target.board; S.turn = target.turn; S.castling = target.castling; S.ep = target.ep; S.lastMove = target.lastMove;
      S.selected = null; S.pendingPromo = null; S.msg = 'Tu turno (Blancas)';
      render();
    }

    function render() {
      if (!stageEl) return;
      stageEl.classList.toggle('board-wood', S.woodBoard);
      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'chess') {
        const es = (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
        titleEl.textContent = es ? '♛ Ajedrez Maestro' : '♛ Chess';
      }
      const sq = Math.max(36, Math.min(68, Math.floor(Math.min((window.innerWidth || 1024) - 48, (window.innerHeight || 760) - 165) / 8)));
      stageEl.style.setProperty('--ch-sq', `${sq}px`);
      const glyph = S.royalPieces ? GLYPHS.royal : GLYPHS.classic;
      const legalSet = new Set();
      if (S.selected) {
        legalMoves(S, 'w').filter(m => m.fr === S.selected.r && m.fc === S.selected.c).forEach(m => legalSet.add(`${m.tr},${m.tc}`));
      }

      let cellsHtml = '';
      for (let ri = 0; ri < 8; ri++) {
        for (let ci = 0; ci < 8; ci++) {
          const r = S.flipped ? 7 - ri : ri;
          const c = S.flipped ? 7 - ci : ci;
          const isDark = (r + c) % 2 === 1;
          const pc = S.board[r][c];
          const cls = ['ch-sq'];
          if (isDark) cls.push('dark');
          if (S.selected && S.selected.r === r && S.selected.c === c) cls.push('sel');
          if (legalSet.has(`${r},${c}`)) cls.push('legal');
          if (S.lastMove && ((S.lastMove.fr === r && S.lastMove.fc === c) || (S.lastMove.tr === r && S.lastMove.tc === c))) cls.push('last');
          cellsHtml += `<button type="button" class="${cls.join(' ')}" data-r="${r}" data-c="${c}">${pc ? glyph[pc] : ''}</button>`;
        }
      }

      const promoHtml = S.pendingPromo ? `
        <div class="ch-promo-backdrop">
          <div class="ch-promo-card">
            <strong>Coronar peón:</strong>
            <div class="ch-promo-row">
              ${['Q','R','B','N'].map(p => `<button type="button" class="ch-promo-btn" data-promo="${p}">${glyph[p]}</button>`).join('')}
            </div>
          </div>
        </div>
      ` : '';

      stageEl.innerHTML = `
        <div class="ch-hud">
          <select id="chAiSel" class="ch-btn">
            ${[1,2,3,4,5].map(l => `<option value="${l}" ${S.aiLevel === l ? 'selected' : ''}>IA Lvl ${l}</option>`).join('')}
          </select>
          <button type="button" class="ch-btn" id="chBoardBtn">${S.woodBoard ? '🪵 Madera' : '🟩 Verde'}</button>
          <button type="button" class="ch-btn" id="chPiecesBtn">${S.royalPieces ? '👑 Royal' : '♟ Clásico'}</button>
          <button type="button" class="ch-btn" id="chFlipBtn">↕ Girar</button>
          <button type="button" class="ch-btn" id="chUndoBtn" ${S.history.length ? '' : 'disabled'}>↩ Deshacer</button>
          <button type="button" class="ch-btn green" id="chNewBtn">↻ Nuevo</button>
        </div>
        <div class="ch-pill" style="border-color:#facc15;color:#fef08a;">${S.msg}</div>
        <div class="ch-board">${cellsHtml}</div>
        ${promoHtml}
      `;

      qs('chAiSel')?.addEventListener('change', (e) => { S.aiLevel = Number(e.target.value); });
      qs('chBoardBtn')?.addEventListener('click', () => { S.woodBoard = !S.woodBoard; render(); });
      qs('chPiecesBtn')?.addEventListener('click', () => { S.royalPieces = !S.royalPieces; render(); });
      qs('chFlipBtn')?.addEventListener('click', () => { S.flipped = !S.flipped; render(); });
      qs('chUndoBtn')?.addEventListener('click', undo);
      qs('chNewBtn')?.addEventListener('click', resetGame);
      stageEl.querySelectorAll('[data-promo]').forEach(b => {
        b.addEventListener('click', () => {
          if (S.pendingPromo) commitMove(S.pendingPromo, b.dataset.promo);
        });
      });
      stageEl.querySelectorAll('.ch-sq').forEach(b => {
        b.addEventListener('click', () => {
          if (S.turn !== 'w' || S.pendingPromo) return;
          const r = parseInt(b.dataset.r, 10), c = parseInt(b.dataset.c, 10);
          const pc = S.board[r][c];
          if (S.selected) {
            const mv = legalMoves(S, 'w').find(m => m.fr === S.selected.r && m.fc === S.selected.c && m.tr === r && m.tc === c);
            if (mv) {
              if (S.board[mv.fr][mv.fc] === 'P' && mv.tr === 0) {
                S.pendingPromo = mv;
                render();
                return;
              }
              commitMove(mv, 'Q');
              return;
            }
          }
          if (pc && isW(pc)) { S.selected = { r, c }; render(); }
          else { S.selected = null; render(); }
        });
      });
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="chessStageArea"></div>';
      stageEl = qs('chessStageArea');
    }
    function unmount() { clearAi(); stageEl = null; }

    function serializeState() {
      return {
        board: S.board.map(r => r.slice()),
        turn: S.turn,
        castling: { ...S.castling },
        ep: S.ep ? { ...S.ep } : null,
        lastMove: S.lastMove ? { ...S.lastMove } : null,
        history: Array.isArray(S.history) ? S.history.slice(-20) : [],
        aiLevel: S.aiLevel,
        flipped: Boolean(S.flipped),
        boardTheme: S.boardTheme,
        pieceSet: S.pieceSet,
        status: S.status || ''
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.board)) return;
      clearAi();
      S.board = d.board.map(r => r.slice());
      S.turn = d.turn === 'b' ? 'b' : 'w';
      S.castling = Object.assign({ wK: true, wQ: true, bK: true, bQ: true }, d.castling || {});
      S.ep = d.ep || null;
      S.lastMove = d.lastMove || null;
      S.history = Array.isArray(d.history) ? d.history : [];
      if (d.aiLevel) S.aiLevel = Number(d.aiLevel);
      S.flipped = Boolean(d.flipped);
      if (d.boardTheme) S.boardTheme = d.boardTheme;
      if (d.pieceSet) S.pieceSet = d.pieceSet;
      S.status = d.status || '';
      S.selected = null;
      S.pendingPromo = null;
      render();
    }

    return {
      id: 'chess', mount, unmount,
      startInitial: resetGame, startNew: resetGame, reset: resetGame, resetCurrent: resetGame,
      serializeState, deserializeState,
      undo, onLanguageChange: () => render(), onResize: () => render(),
      getTitle: () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es' ? '♛ Ajedrez Maestro' : '♛ Chess'
    };
  }

  chNS.create = create;
})(window.GamesApp);
