/* ============================================================================
   GamesApp — Chess Module (1:1 Staunton SVGs + Full Engine + Alpha-Beta AI)
   Castling, En Passant, Pawn Promotion Modal, Undo, Flip Board,
   Green/Wood boards, Classic SVG/Royal pieces, Bot names, ES/EN, Save/Load.
   ============================================================================ */
((App) => {
  'use strict';

  const chNS = App.games.chess = App.games.chess || {};
  const qs = (id) => document.getElementById(id);
  const isEs = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const BOT_LABELS = ['👩 Luna', '👩 Iris', '👨 Max', '👨 Leo', '👩 Mia'];
  const BOT_NAMES = ['Luna', 'Iris', 'Max', 'Leo', 'Mia'];
  const getBotLabel = (lvl) => BOT_LABELS[Math.min(5, Math.max(1, Number(lvl) || 1)) - 1];
  const getBotName = (lvl) => BOT_NAMES[Math.min(5, Math.max(1, Number(lvl) || 1)) - 1];

  const ROYAL_EMOJIS = {
    k: '🤴', q: '👸', r: '🏰', b: '🧙', n: '🐴', p: '🤺'
  };

  const PIECE_SETS = ['icefire', 'classic', 'neo', 'goldsilver', 'neon', 'wood', 'jewels', 'flat', 'gothic', 'royalviolet', 'royal'];

  function getPieceSetLabels(es) {
    return {
      random: es ? '❓ Al azar' : '❓ Random',
      icefire: es ? '❄️🔥 Hielo & Fuego' : '❄️🔥 Ice & Fire',
      classic: es ? '♟ Staunton Clásico' : '♟ Classic Staunton',
      neo: es ? '✨ Neo Moderno' : '✨ Neo Modern',
      goldsilver: es ? '👑 Oro & Plata' : '👑 Gold & Silver',
      neon: '⚡ Cyber Neon',
      wood: es ? '🪵 Madera Tallada' : '🪵 Carved Wood',
      jewels: es ? '💎 Esmeralda & Rubí' : '💎 Emerald & Ruby',
      flat: es ? '◾ Flat Contraste' : '◾ Flat Contrast',
      gothic: es ? '🗡 Gótico Afilado' : '🗡 Gothic',
      royalviolet: es ? '💜 Real Violeta' : '💜 Royal Violet',
      royal: '🤴 Royal Emoji'
    };
  }

  function getBaseShape(type, fill, stroke, accent, detail, sw = 1.6) {
    const shapes = {
      p: `<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 38.5h19" stroke="${detail}" stroke-width="1.3" stroke-linecap="round"/>`,
      r: `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M14 29.5h17" fill="none" stroke="${detail}" stroke-width="1.2"/></g>`,
      n: `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="1.2" fill="${stroke}" stroke="none"/><path d="M24 11.5c5.5 2 10.5 7 11.5 24" fill="none" stroke="${detail}" stroke-width="1.3"/></g>`,
      b: `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="${detail}" stroke-width="1.4"/></g>`,
      q: `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="22.5" cy="8" r="2"/><circle cx="31" cy="9" r="2"/><circle cx="39" cy="12" r="2"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="${detail}" stroke-width="1.3"/></g>`,
      k: `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="${accent}"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" fill="none" stroke="${detail}" stroke-width="1.3"/></g>`
    };
    return shapes[type];
  }

  function getGothicShape(type, fill, stroke) {
    const s = {
      k: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M22.5 4v7M19.5 7h6" stroke-width="2.1"/><path d="M16 14l6.5-3 6.5 3-2 10h-9z"/><path d="M13 38l3-14h13l3 14z"/><path d="M10 39h25v-3H10z"/></g>`,
      q: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M10 15l4 10 4-13 4.5 11 4.5-11 4 13 4-10-3 14H13z"/><path d="M12 38l2-9h17l2 9z"/><path d="M9 39h27v-3H9z"/></g>`,
      r: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M11 8h5v4h4V8h5v4h4V8h5v8l-3 3v12l3 4v4H11v-4l3-4V19l-3-3z"/></g>`,
      b: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M22.5 5l6 10-3 11h-6l-3-11z"/><path d="M22.5 13v7M19.5 16.5h6" fill="none"/><path d="M14 36l4-10h9l4 10z"/><path d="M10 39h25v-3H10z"/></g>`,
      n: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M14 38l3-13-6-5 8-12 7 3 8 10-4 5 2 12z"/><path d="M10 39h25v-3H10z"/><circle cx="21" cy="14" r="1.4" fill="${stroke}"/></g>`,
      p: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M22.5 8l5.5 7-5.5 6-5.5-6z"/><path d="M14 36l5-15h7l5 15z"/><path d="M11 39h23v-3H11z"/></g>`
    };
    return s[type];
  }

  let _svgUid = 0;
  function renderPieceHTML(pc, pieceSet) {
    const color = pc === pc.toUpperCase() ? 'w' : 'b';
    const type = pc.toLowerCase();
    const isW = color === 'w';
    if (pieceSet === 'royal') {
      return `<div class="ch-royal-piece ${isW ? 'white' : 'black'}">${ROYAL_EMOJIS[type]}</div>`;
    }
    if (pieceSet === 'gothic') {
      return `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">${getGothicShape(type, isW ? '#fafaf9' : '#1c1917', isW ? '#292524' : '#eab308')}</svg>`;
    }
    if (pieceSet === 'neon') {
      const col = isW ? '#22d3ee' : '#f472b6';
      return `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 4px ${col})">${getBaseShape(type, 'rgba(15,23,42,0.58)', col, 'transparent', col, 1.9)}</svg>`;
    }
    if (pieceSet === 'flat') {
      return `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">${getBaseShape(type, isW ? '#ffffff' : '#0f172a', '#0f172a', isW ? '#e2e8f0' : '#334155', isW ? '#ffffff' : '#0f172a', 2.2)}</svg>`;
    }
    if (pieceSet === 'neo') {
      return `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">${getBaseShape(type, isW ? '#ffffff' : '#111827', isW ? '#475569' : '#38bdf8', isW ? '#dbeafe' : '#1e293b', isW ? '#64748b' : '#7dd3fc', 2.0)}</svg>`;
    }
    if (pieceSet === 'classic') {
      return `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">${getBaseShape(type, isW ? '#f8fafc' : '#1e293b', isW ? '#0f172a' : '#f1f5f9', isW ? '#cbd5e1' : '#334155', isW ? '#334155' : '#94a3b8', 1.7)}</svg>`;
    }
    // Gradient sets: icefire (default), goldsilver, wood, jewels, royalviolet
    const gid = `cg_${++_svgUid}`;
    let stops = '';
    let stroke = '';
    let accent = '';
    let detail = '';
    if (pieceSet === 'goldsilver') {
      stops = isW
        ? '<stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#64748b"/>'
        : '<stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#eab308"/><stop offset="100%" stop-color="#92400e"/>';
      stroke = isW ? '#1e293b' : '#451a03'; accent = isW ? '#94a3b8' : '#ca8a04'; detail = isW ? '#334155' : '#fef08a';
    } else if (pieceSet === 'wood') {
      stops = isW
        ? '<stop offset="0%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#d6b385"/>'
        : '<stop offset="0%" stop-color="#92400e"/><stop offset="100%" stop-color="#451a03"/>';
      stroke = isW ? '#5c3317' : '#fef3c7'; accent = isW ? '#b58863' : '#78350f'; detail = isW ? '#78350f' : '#d97706';
    } else if (pieceSet === 'jewels') {
      stops = isW
        ? '<stop offset="0%" stop-color="#6ee7b7"/><stop offset="100%" stop-color="#047857"/>'
        : '<stop offset="0%" stop-color="#fda4af"/><stop offset="100%" stop-color="#9f1239"/>';
      stroke = isW ? '#022c22' : '#4c0519'; accent = isW ? '#a7f3d0' : '#fecdd3'; detail = isW ? '#ecfdf5' : '#fff1f2';
    } else if (pieceSet === 'royalviolet') {
      stops = isW
        ? '<stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#ddd6fe"/>'
        : '<stop offset="0%" stop-color="#c084fc"/><stop offset="100%" stop-color="#4c1d95"/>';
      stroke = isW ? '#4c1d95' : '#faf5ff'; accent = isW ? '#c4b5fd' : '#7e22ce'; detail = isW ? '#5b21b6' : '#fde047';
    } else {
      // Default: Ice & Fire (icefire)
      stops = isW
        ? '<stop offset="0%" stop-color="#e0f2fe"/><stop offset="55%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0369a1"/>'
        : '<stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f97316"/><stop offset="100%" stop-color="#b91c1c"/>';
      stroke = isW ? '#0c4a6e' : '#7f1d1d'; accent = isW ? '#bae6fd' : '#fca5a5'; detail = isW ? '#ffffff' : '#fef08a';
    }
    return `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs>${getBaseShape(type, `url(#${gid})`, stroke, accent, detail, 1.5)}</svg>`;
  }

  const VALS = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  const isW = (pc) => pc && pc === pc.toUpperCase();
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
    if (pc === 'K') { ns.castling.wK = false; ns.castling.wQ = false; }
    if (pc === 'k') { ns.castling.bK = false; ns.castling.bQ = false; }
    if (mv.fr === 7 && mv.fc === 0) ns.castling.wQ = false;
    if (mv.fr === 7 && mv.fc === 7) ns.castling.wK = false;
    if (mv.fr === 0 && mv.fc === 0) ns.castling.bQ = false;
    if (mv.fr === 0 && mv.fc === 7) ns.castling.bK = false;

    ns.ep = mv.doublePawn ? { r: (mv.fr + mv.tr) / 2, c: mv.fc } : null;
    ns.turn = col === 'w' ? 'b' : 'w';
    ns.lastMove = { fr: mv.fr, fc: mv.fc, tr: mv.tr, tc: mv.tc, by: col };
    return ns;
  }

  function findKing(S, color) {
    const target = color === 'w' ? 'K' : 'k';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (S.board[r][c] === target) return { r, c };
      }
    }
    return null;
  }

  function isInCheck(S, color) {
    const k = findKing(S, color);
    if (!k) return true;
    const opp = color === 'w' ? 'b' : 'w';
    return pseudoMoves(S, opp).some(m => m.tr === k.r && m.tc === k.c);
  }

  function legalMoves(S, color) {
    return pseudoMoves(S, color).filter(mv => {
      if (mv.castle) {
        if (isInCheck(S, color)) return false;
        const stepC = mv.castle === 'K' ? 5 : 3;
        const mid = applyMove(S, { fr: mv.fr, fc: mv.fc, tr: mv.fr, tc: stepC });
        if (isInCheck(mid, color)) return false;
      }
      return !isInCheck(applyMove(S, mv), color);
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
    let abortCtrl = null;
    let aiTimer = null;
    let turnBannerTimer = null;
    let lastAnnouncedTurn = null;
    let endData = null;
    let endOverlayDismissed = false;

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
      pieceSet: 'icefire',
      flipped: false,
      pendingPromo: null,
      over: false
    };

    function hideTurnBanner() {
      const el = qs('chTurnBanner');
      if (el) el.classList.remove('show');
      if (turnBannerTimer) { clearTimeout(turnBannerTimer); turnBannerTimer = null; }
    }

    function flashTurnBanner(turn) {
      const el = qs('chTurnBanner');
      if (!el || S.over) return;
      const es = isEs();
      const isPlayer = turn === 'w';
      if (isPlayer) {
        el.textContent = es ? '⭐ TU TURNO (Blancas)' : '⭐ YOUR TURN (White)';
      } else {
        const bot = getBotLabel(S.aiLevel);
        el.textContent = es ? `TURNO DE ${bot.toUpperCase()}` : `${bot.toUpperCase()} TURN`;
      }
      el.classList.toggle('player', isPlayer);
      el.classList.add('show');
      if (turnBannerTimer) clearTimeout(turnBannerTimer);
      turnBannerTimer = setTimeout(() => {
        el.classList.remove('show');
        turnBannerTimer = null;
      }, 900);
    }

    function clearAi() {
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      hideTurnBanner();
    }

    function syncTopbarControls() {
      const es = isEs();
      const themeSel = qs('chessThemeSelect');
      if (themeSel) {
        Array.from(themeSel.options).forEach(opt => {
          if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
          else if (opt.value === 'green') opt.textContent = es ? '🟩 Verde' : '🟩 Green';
          else if (opt.value === 'wood') opt.textContent = es ? '🪵 Madera' : '🪵 Wood';
        });
        if (App.state.activeGame === 'chess' && themeSel.value !== 'random') {
          themeSel.value = S.woodBoard ? 'wood' : 'green';
        }
      }
      const pcSel = qs('chessPiecesSelect');
      if (pcSel) {
        const labels = getPieceSetLabels(es);
        Array.from(pcSel.options).forEach(opt => {
          if (labels[opt.value]) opt.textContent = labels[opt.value];
        });
        if (App.state.activeGame === 'chess' && pcSel.value !== 'random') pcSel.value = S.pieceSet;
      }
      const diffSel = qs('chessDiffSelect');
      if (diffSel && App.state.activeGame === 'chess' && diffSel.value !== 'random') {
        diffSel.value = String(S.aiLevel);
      }
      const undoBtn = qs('btnChessUndo');
      if (undoBtn) undoBtn.disabled = S.history.length === 0 || S.turn !== 'w';
    }

    function resetGame(opts = {}) {
      clearAi();
      lastAnnouncedTurn = null;
      endData = null;
      endOverlayDismissed = false;
      if (opts.difficulty !== undefined) {
        S.aiLevel = opts.difficulty === 'random'
          ? (1 + Math.floor(Math.random() * 5))
          : Math.min(5, Math.max(1, Number(opts.difficulty) || 3));
      }
      if (opts.theme !== undefined) {
        S.woodBoard = opts.theme === 'random'
          ? Math.random() < 0.5
          : (opts.theme === 'wood');
      }
      if (opts.pieces !== undefined) {
        S.pieceSet = opts.pieces === 'random'
          ? PIECE_SETS[Math.floor(Math.random() * PIECE_SETS.length)]
          : (PIECE_SETS.includes(opts.pieces) ? opts.pieces : 'icefire');
      }
      S.board = initBoard();
      S.turn = 'w';
      S.castling = { wK: true, wQ: true, bK: true, bQ: true };
      S.ep = null;
      S.lastMove = null;
      S.history = [];
      S.selected = null;
      S.pendingPromo = null;
      S.over = false;
      if (App.core.timer && typeof App.core.timer.resetTimer === 'function') {
        App.core.timer.resetTimer();
      }
      render();
    }

    function commitMove(mv, promo = 'Q') {
      if (S.turn === 'w' && App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      S.history.push(cloneState(S));
      const next = applyMove(S, mv, promo);
      S.board = next.board; S.turn = next.turn; S.castling = next.castling; S.ep = next.ep; S.lastMove = next.lastMove;
      S.selected = null; S.pendingPromo = null;
      const es = isEs();
      const mvs = legalMoves(S, S.turn);
      if (!mvs.length) {
        S.over = true;
        if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
          App.core.timer.completeTimerIfRunning();
        }
        if (isInCheck(S, S.turn)) {
          const whiteWon = S.turn === 'b';
          if (whiteWon && App.core.fireworks) App.core.fireworks.startCelebration();
          endData = {
            title: whiteWon ? (es ? '🏆 ¡Jaque mate!' : '🏆 Checkmate!') : (es ? '♛ Jaque mate' : '♛ Checkmate'),
            msg: whiteWon
              ? (es ? `Ganaste a ${getBotLabel(S.aiLevel)}.` : `You defeated ${getBotLabel(S.aiLevel)}.`)
              : (es ? `Gana ${getBotLabel(S.aiLevel)}.` : `${getBotLabel(S.aiLevel)} wins.`)
          };
        } else {
          endData = {
            title: es ? '🤝 Tablas' : '🤝 Stalemate',
            msg: es ? 'Partida empatada por ahogado.' : 'Draw by stalemate.'
          };
        }
        endOverlayDismissed = false;
        render();
        return;
      }
      render();
      if (S.turn === 'b') {
        clearAi();
        aiTimer = setTimeout(() => {
          aiTimer = null;
          if (S.over || App.state.activeGame !== 'chess') return;
          const aiMv = pickAiMove(S, S.aiLevel);
          if (aiMv) commitMove(aiMv, 'Q');
        }, 950);
      }
    }

    function undo() {
      if (!S.history.length) return;
      clearAi();
      const prev = S.history.pop();
      const target = (prev.turn === 'b' && S.history.length) ? S.history.pop() : prev;
      S.board = target.board; S.turn = target.turn; S.castling = target.castling; S.ep = target.ep; S.lastMove = target.lastMove;
      S.selected = null; S.pendingPromo = null; S.over = false; endData = null; endOverlayDismissed = false;
      render();
    }

    function buildMarkup() {
      if (!stageEl) return;
      stageEl.innerHTML = `
        <div class="ch-wrap">
          <div class="ch-topbar">
            <div class="ch-status-pill" id="chBotPill"></div>
            <div class="ch-status-pill">
              <span class="ch-status-dot" id="chStatusDot"></span>
              <span id="chStatusText"></span>
            </div>
          </div>
          <div class="ch-board-host" id="chBoardHost">
            <div class="ch-board" id="chBoard"></div>
          </div>
          <div class="ch-turn-banner" id="chTurnBanner" role="status" aria-live="polite"></div>
          <div class="ch-promo-backdrop" id="chPromoModal" style="display:none;">
            <div class="ch-promo-card">
              <strong id="chPromoTitle"></strong>
              <div class="ch-promo-row" id="chPromoRow"></div>
            </div>
          </div>
          <div class="ch-end-overlay" id="chEndOverlay" style="display:none;">
            <div class="ch-end-box">
              <div class="ch-end-title" id="chEndTitle"></div>
              <div class="ch-end-msg" id="chEndMsg"></div>
              <div class="ch-end-actions">
                <button type="button" class="ch-btn-new" id="chEndNewBtn"></button>
                <button type="button" class="ch-btn-close" id="chEndCloseBtn"></button>
              </div>
            </div>
          </div>
        </div>
      `;
      const sig = abortCtrl ? { signal: abortCtrl.signal } : undefined;
      qs('chEndNewBtn')?.addEventListener('click', () => resetGame(), sig);
      qs('chEndCloseBtn')?.addEventListener('click', () => {
        endOverlayDismissed = true;
        const ov = qs('chEndOverlay');
        if (ov) ov.style.display = 'none';
      }, sig);
      qs('chessDiffSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        resetGame({ difficulty: e.target.value || 'random' });
      }, sig);
      qs('chessThemeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        const v = e.target.value || 'green';
        S.woodBoard = v === 'random' ? Math.random() < 0.5 : (v === 'wood');
        render();
      }, sig);
      qs('chessPiecesSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        const v = e.target.value || 'icefire';
        S.pieceSet = v === 'random'
          ? PIECE_SETS[Math.floor(Math.random() * PIECE_SETS.length)]
          : (PIECE_SETS.includes(v) ? v : 'icefire');
        render();
      }, sig);
      qs('btnChessUndo')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'chess') return;
        undo();
      }, sig);
      qs('btnChessFlip')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'chess') return;
        S.flipped = !S.flipped;
        render();
      }, sig);
    }

    function render() {
      const boardEl = qs('chBoard');
      const hostEl = qs('chBoardHost');
      if (!stageEl || !boardEl || !hostEl) return;
      const es = isEs();

      stageEl.classList.toggle('board-wood', S.woodBoard);
      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'chess') titleEl.textContent = es ? '♛ Ajedrez' : '♛ Chess';
      syncTopbarControls();

      const botPill = qs('chBotPill');
      if (botPill) botPill.textContent = `${getBotLabel(S.aiLevel)} • ${es ? 'Nivel' : 'Lvl'} ${S.aiLevel}`;

      const inCheckNow = !S.over && isInCheck(S, S.turn);
      const dot = qs('chStatusDot');
      const stTxt = qs('chStatusText');
      if (dot && stTxt) {
        dot.className = 'ch-status-dot' + (S.over ? '' : (inCheckNow ? ' check' : (S.turn === 'b' ? ' thinking' : '')));
        if (S.over) stTxt.textContent = es ? 'Partida finalizada' : 'Game over';
        else if (inCheckNow) stTxt.textContent = S.turn === 'w' ? (es ? '⚠ Jaque — tu turno' : '⚠ Check — your turn') : (es ? `⚠ Jaque a ${getBotName(S.aiLevel)}` : `⚠ Check on ${getBotName(S.aiLevel)}`);
        else if (S.turn === 'w') stTxt.textContent = es ? 'Tu turno (Blancas)' : 'Your turn (White)';
        else stTxt.textContent = es ? `${getBotName(S.aiLevel)} pensando...` : `${getBotName(S.aiLevel)} thinking...`;
      }

      if (S.over) {
        hideTurnBanner();
      } else if (S.turn !== lastAnnouncedTurn) {
        lastAnnouncedTurn = S.turn;
        flashTurnBanner(S.turn);
      }

      const availW = Math.max(240, (hostEl.clientWidth || 720) - 20);
      const availH = Math.max(240, (hostEl.clientHeight || 560) - 16);
      const sq = Math.max(30, Math.floor(Math.min(availW, availH) / 8));
      stageEl.style.setProperty('--ch-sq', `${sq}px`);

      const legalList = S.selected ? legalMoves(S, 'w').filter(m => m.fr === S.selected.r && m.fc === S.selected.c) : [];
      const legalSet = new Set(legalList.map(m => `${m.tr},${m.tc}`));
      const kingPos = inCheckNow ? findKing(S, S.turn) : null;

      boardEl.innerHTML = '';
      for (let ri = 0; ri < 8; ri++) {
        for (let ci = 0; ci < 8; ci++) {
          const r = S.flipped ? 7 - ri : ri;
          const c = S.flipped ? 7 - ci : ci;
          const isDark = (r + c) % 2 === 1;
          const pc = S.board[r][c];
          const cls = ['ch-sq'];
          if (isDark) cls.push('dark');
          if (S.selected && S.selected.r === r && S.selected.c === c) cls.push('sel');
          if (legalSet.has(`${r},${c}`)) {
            cls.push('legal');
            if (pc) cls.push('capture');
          }
          if (S.lastMove) {
            if (S.lastMove.fr === r && S.lastMove.fc === c) cls.push('last');
            if (S.lastMove.tr === r && S.lastMove.tc === c) {
              cls.push('last', 'last-to');
              if (S.lastMove.by === 'b') cls.push('ai-move');
            }
          }
          if (kingPos && kingPos.r === r && kingPos.c === c) cls.push('in-check');

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = cls.join(' ');
          let html = pc ? renderPieceHTML(pc, S.pieceSet) : '';
          if (ri === 7) html += `<span class="ch-coord-file">${FILES[c]}</span>`;
          if (ci === 0) html += `<span class="ch-coord-rank">${8 - r}</span>`;
          btn.innerHTML = html;
          btn.addEventListener('click', () => {
            if (S.over || S.turn !== 'w' || S.pendingPromo) return;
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
          boardEl.appendChild(btn);
        }
      }

      const promoEl = qs('chPromoModal');
      if (promoEl) {
        if (S.pendingPromo) {
          promoEl.style.display = 'flex';
          const pt = qs('chPromoTitle');
          if (pt) pt.textContent = es ? 'Coronar peón:' : 'Promote pawn:';
          const pr = qs('chPromoRow');
          if (pr) {
            pr.innerHTML = '';
            ['Q', 'R', 'B', 'N'].forEach(p => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'ch-promo-btn';
              b.innerHTML = renderPieceHTML(p, S.pieceSet);
              b.addEventListener('click', () => {
                if (S.pendingPromo) commitMove(S.pendingPromo, p);
              });
              pr.appendChild(b);
            });
          }
        } else {
          promoEl.style.display = 'none';
        }
      }

      const ov = qs('chEndOverlay');
      if (ov) {
        if (endData && !endOverlayDismissed) {
          ov.style.display = 'flex';
          const tEl = qs('chEndTitle'); if (tEl) tEl.textContent = endData.title;
          const mEl = qs('chEndMsg'); if (mEl) mEl.textContent = endData.msg;
          const nBtn = qs('chEndNewBtn'); if (nBtn) nBtn.textContent = es ? '↻ Nueva partida' : '↻ New game';
          const cBtn = qs('chEndCloseBtn'); if (cBtn) cBtn.textContent = es ? '✕ Cerrar y ver tablero' : '✕ Close & view board';
        } else {
          ov.style.display = 'none';
        }
      }
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="chessStageArea"></div>';
      stageEl = qs('chessStageArea');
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
        board: S.board.map(r => r.slice()),
        turn: S.turn,
        castling: { ...S.castling },
        ep: S.ep ? { ...S.ep } : null,
        lastMove: S.lastMove ? { ...S.lastMove } : null,
        history: Array.isArray(S.history) ? S.history.slice(-20) : [],
        aiLevel: S.aiLevel,
        flipped: Boolean(S.flipped),
        woodBoard: Boolean(S.woodBoard),
        pieceSet: S.pieceSet,
        over: Boolean(S.over)
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.board)) return;
      clearAi();
      lastAnnouncedTurn = null;
      endData = null;
      endOverlayDismissed = false;
      S.board = d.board.map(r => r.slice());
      S.turn = d.turn === 'b' ? 'b' : 'w';
      S.castling = Object.assign({ wK: true, wQ: true, bK: true, bQ: true }, d.castling || {});
      S.ep = d.ep || null;
      S.lastMove = d.lastMove || null;
      S.history = Array.isArray(d.history) ? d.history : [];
      if (d.aiLevel) S.aiLevel = Number(d.aiLevel);
      S.flipped = Boolean(d.flipped);
      S.woodBoard = Boolean(d.woodBoard);
      S.pieceSet = PIECE_SETS.includes(d.pieceSet) ? d.pieceSet : (d.royalPieces ? 'royal' : 'icefire');
      S.over = Boolean(d.over);
      S.selected = null;
      S.pendingPromo = null;
      render();
    }

    return {
      id: 'chess',
      mount,
      unmount,
      startInitial: (o) => resetGame(Object.assign({ difficulty: 'random', theme: 'random' }, o || {})),
      startNew: (o) => resetGame(o || {}),
      reset: () => resetGame(),
      resetCurrent: () => resetGame(),
      serializeState,
      deserializeState,
      undo,
      onLanguageChange: () => render(),
      onResize: () => render(),
      getTitle: () => isEs() ? '♛ Ajedrez' : '♛ Chess'
    };
  }

  chNS.create = create;
})(window.GamesApp);
