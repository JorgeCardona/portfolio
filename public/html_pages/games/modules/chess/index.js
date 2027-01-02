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
  const BOT_LABELS = ['👩 Luna', '👩 Iris', '👨 Max', '👨 Leo', '👩 Mia', '👩 Zoe', '👨 Eli', '👨 Kai', '👩 Ada'];
  const BOT_NAMES = ['Luna', 'Iris', 'Max', 'Leo', 'Mia', 'Zoe', 'Eli', 'Kai', 'Ada'];
  const getBotLabel = (lvl) => BOT_LABELS[Math.min(9, Math.max(1, Number(lvl) || 1)) - 1];
  const getBotName = (lvl) => BOT_NAMES[Math.min(9, Math.max(1, Number(lvl) || 1)) - 1];

  const ROYAL_EMOJIS = {
    k: '🤴', q: '👸', r: '🏰', b: '🧙', n: '🐴', p: '🤺'
  };

  const PIECE_SETS = ['icefire', 'roma_egipto', 'classic', 'neo', 'goldsilver', 'neon', 'wood', 'jewels', 'flat', 'gothic', 'royalviolet', 'royal'];
  const CHESS_MODES = ['classic', 'super'];
  const BOARD_THEMES = ['green', 'wood', 'rome', 'egypt', 'roma_egipto'];
  // Pieces that have real 4-frame fighting-game idle sprite sheets
  // ('wp' reuses 'bp_idle.jpg' tinted to Ice/Silver until image quota resets for native wp_idle.jpg)
  const ANIM_SPRITES = new Set(['bk', 'bq', 'br', 'bb', 'bn', 'bp', 'wk', 'wq', 'wr', 'wb', 'wn', 'wp']);
  // Sprites whose native frame art faces LEFT (all others face RIGHT / forward-right)
  const NATURALLY_FACES_LEFT = new Set(['bb']);

  function getPieceSetLabels(es) {
    return {
      random: es ? '❓ Al azar' : '❓ Random',
      icefire: es ? '❄️🔥 Hielo & Fuego' : '❄️🔥 Ice & Fire',
      roma_egipto: es ? '🏛️ Roma vs Egipto 3D' : '🏛️ Rome vs Egypt 3D',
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

  function buildIdleAuraHTML(pc, delaySec = 0) {
    const isW = pc === pc.toUpperCase();
    const t = pc.toLowerCase();
    const col = isW ? '#38bdf8' : (t === 'b' || t === 'q' ? '#c084fc' : '#f97316');
    if (t === 'n') {
      // Knights breathe fire (black) or frost sparkles (white)
      return `<div class="ch-idle-aura" style="--aura-col:${col};"><span class="ch-aura-breath"></span><span class="ch-aura-breath p2"></span></div>`;
    }
    if (t === 'q') {
      // Queen: glowing rune ring + 4 diagonal X-orbiting arcane spheres (Athena KOF style)
      return `<div class="ch-idle-aura" style="--aura-col:${col};"><span class="ch-aura-rune"></span><span class="ch-aura-orb d1"></span><span class="ch-aura-orb d2"></span><span class="ch-aura-orb d3"></span><span class="ch-aura-orb d4"></span></div>`;
    }
    if (t === 'b') {
      // Bishop/Wizard: glowing rune ring + 2 orbiting arcane spheres
      return `<div class="ch-idle-aura" style="--aura-col:${col};"><span class="ch-aura-rune"></span><span class="ch-aura-orb"></span><span class="ch-aura-orb o2"></span></div>`;
    }
    if (t === 'r') {
      return `<div class="ch-idle-aura" style="--aura-col:${col};"><span class="ch-aura-rook-top"></span><span class="ch-aura-mist"></span></div>`;
    }
    if (t === 'k') {
      return `<div class="ch-idle-aura" style="--aura-col:${col};"><span class="ch-aura-mist"></span></div>`;
    }
    return '';
  }

  let _svgUid = 0;
  function renderPieceHTML(pc, pieceSet, gameMode = 'classic', delaySec = 0, mirrorX = false, promoTier = 0, variantIdx = 0) {
    const color = pc === pc.toUpperCase() ? 'w' : 'b';
    const type = pc.toLowerCase();
    const isW = color === 'w';
    const tierCls = promoTier > 0 ? ` promo-tier-${((promoTier - 1) % 8) + 1}` : '';
    if (gameMode === 'super') {
      const key = `${color}${type}`;
      const mCls = mirrorX ? ' mirror-x' : '';
      if (pieceSet === 'roma_egipto') {
        const useVar = (type === 'n' || type === 'b' || type === 'r');
        const fname = useVar ? `${key}${variantIdx === 2 ? '2' : '1'}` : key;
        return `<img class="ch-re-piece ${isW ? 'white' : 'black'}${mCls}${tierCls}" src="./modules/chess/assets/roma_egipto/${fname}.png?v=4" alt="${fname}" draggable="false" />`;
      }
      const ds = delaySec ? `animation-delay:-${delaySec.toFixed(2)}s;` : '';
      if (ANIM_SPRITES.has(key)) {
        const cacheBust = '?v=8';
        const url = `./modules/chess/assets/sprites/${key}_idle.png${cacheBust}`;
        if ((type === 'q' || key === 'wb') && promoTier > 0) {
          const maskUrl = `./modules/chess/assets/sprites/${key}_orb_mask.png?v=1`;
          return `<div class="ch-sprite-anim ${isW ? 'white' : 'black'} sp-${key}${mCls} queen-orbs-only" style="background-image:url('${url}');${ds}"><div class="ch-queen-orb-tint${tierCls}" style="background-image:url('${maskUrl}');${ds}"></div></div>`;
        }
        return `<div class="ch-sprite-anim ${isW ? 'white' : 'black'} sp-${key}${mCls}${tierCls}" style="background-image:url('${url}');${ds}"></div>`;
      }
      return `<img class="ch-super-piece ${isW ? 'white' : 'black'} pt-${type}"${ds ? ` style="${ds}"` : ''} src="./modules/chess/assets/${key}.png" alt="${key}" draggable="false" />${buildIdleAuraHTML(pc, delaySec)}`;
    }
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

  function initPromoTiers() {
    return Array.from({ length: 8 }, () => Array(8).fill(0));
  }

  function cloneState(S) {
    return {
      board: S.board.map(r => r.slice()),
      promoTiers: S.promoTiers ? S.promoTiers.map(r => r.slice()) : initPromoTiers(),
      promoCounts: S.promoCounts ? { ...S.promoCounts } : {},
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

  function pickAiMove(S, level, aiColor = 'b') {
    const mvs = legalMoves(S, aiColor);
    if (!mvs.length) return null;
    if (level === 1) return mvs[Math.floor(Math.random() * mvs.length)];
    const depth = level >= 7 ? 3 : (level >= 4 ? 2 : 1);
    const isMax = aiColor === 'w';
    let bestScore = isMax ? -Infinity : Infinity;
    let bestMove = mvs[0];
    const jitterAmt = level <= 2 ? 80 : (level === 3 ? 40 : (level === 5 ? 12 : (level === 6 ? 4 : (level === 8 ? 2 : 0))));
    for (const mv of mvs) {
      const sc = alphaBeta(applyMove(S, mv), depth - 1, -Infinity, Infinity, !isMax);
      const jitter = jitterAmt > 0 ? (Math.random() * jitterAmt * 2 - jitterAmt) : 0;
      const tot = sc + jitter;
      if (isMax ? (tot > bestScore) : (tot < bestScore)) { bestScore = tot; bestMove = mv; }
    }
    return bestMove;
  }

  function create() {
    let stageEl = null;
    let abortCtrl = null;
    let aiTimer = null;
    let turnBannerTimer = null;
    let fxTimer = null;
    let lastAnnouncedTurn = null;
    let endData = null;
    let endOverlayDismissed = false;
    let showMovesHint = false;
    let showDangerHint = false;
    let showLastMoveHint = false;
    let showCodesCard = false;
    let lastCaptureFx = null;
    let cinemaTimer = null;
    let cinemaAfterCb = null;

    const S = {
      board: initBoard(),
      promoTiers: initPromoTiers(),
      promoCounts: {},
      turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      ep: null,
      lastMove: null,
      history: [],
      selected: null,
      aiLevel: 3,
      chessMode: 'super',
      playerColor: 'w',
      woodBoard: false,
      boardTheme: 'green',
      pieceSet: 'icefire',
      reView: 'flat',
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
      const isPlayer = turn === S.playerColor;
      const sideLabel = turn === 'w' ? (es ? 'Blancas' : 'White') : (es ? 'Negras' : 'Black');
      if (isPlayer) {
        el.textContent = es ? `⭐ TU TURNO (${sideLabel})` : `⭐ YOUR TURN (${sideLabel})`;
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

    function hideCinema() {
      if (cinemaTimer) { clearTimeout(cinemaTimer); cinemaTimer = null; }
      const el = qs('chCinemaOverlay');
      if (el) el.style.display = 'none';
      const cb = cinemaAfterCb;
      cinemaAfterCb = null;
      if (typeof cb === 'function') cb();
    }

    function clearAi() {
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      if (fxTimer) { clearTimeout(fxTimer); fxTimer = null; }
      if (cinemaTimer) { clearTimeout(cinemaTimer); cinemaTimer = null; cinemaAfterCb = null; }
      hideTurnBanner();
    }

    function playCinemaCutscene(fx, onDone) {
      const ov = qs('chCinemaOverlay');
      if (!ov) { if (onDone) onDone(); return; }
      const es = isEs();
      const isWhiteAttacker = fx.by === 'w';
      const type = fx.attacker.toLowerCase();
      const col = isWhiteAttacker
        ? (type === 'q' ? '#7dd3fc' : '#38bdf8')
        : (type === 'q' || type === 'b' ? '#c084fc' : '#f97316');
      const titles = {
        k: es ? '⚔️ ¡TAJO REAL!' : '⚔️ ROYAL SLASH!',
        q: es ? '✨ ¡NOVA ARCANA!' : '✨ ARCANE NOVA!',
        r: es ? '💥 ¡IMPACTO METEÓRICO!' : '💥 METEOR SLAM!',
        b: es ? '⚡ ¡RAYO ARCANO!' : '⚡ ARCANE LIGHTNING!',
        n: es ? '🔥 ¡EMBESTIDA LETAL!' : '🔥 DEADLY CHARGE!',
        p: es ? '🛡️ ¡GOLPE DE ESCUDO!' : '🛡️ SHIELD BASH!'
      };
      let fxBody = '';
      if (type === 'k') fxBody = '<div class="ch-fx-slash"></div><div class="ch-fx-slash cross"></div><div class="ch-fx-ring"></div>';
      else if (type === 'q') fxBody = '<div class="ch-fx-burst"></div><div class="ch-fx-ring"></div><div class="ch-fx-ring delay"></div>';
      else if (type === 'r') fxBody = '<div class="ch-fx-beam"></div><div class="ch-fx-ring"></div>';
      else if (type === 'b') fxBody = `<svg class="ch-fx-bolt" viewBox="0 0 60 100"><polygon points="34,0 10,50 28,50 18,100 50,42 32,42" fill="#ffffff" stroke="${col}" stroke-width="3"/></svg><div class="ch-fx-burst"></div>`;
      else if (type === 'n') fxBody = '<div class="ch-fx-slash"></div><div class="ch-fx-burst"></div><div class="ch-fx-ring"></div>';
      else fxBody = '<div class="ch-fx-burst"></div><div class="ch-fx-ring"></div>';

      let sparks = '';
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI * 2) / 16 + (Math.random() * 0.2);
        const rad = 90 + Math.random() * 90;
        const dx = Math.round(Math.cos(ang) * rad);
        const dy = Math.round(Math.sin(ang) * rad);
        sparks += `<span class="ch-fx-spark" style="--dx:${dx}px;--dy:${dy}px;--fx-col:${col};"></span>`;
      }

      const isCaster = (type === 'b' || type === 'q');
      const panicIcon = type === 'b' ? '😱⚡' : (type === 'q' ? '😱✨' : (type === 'r' ? '😨☄️' : (type === 'n' ? '😨🔥' : '😨❗')));
      const skyStrike = (type === 'b' || type === 'r' || type === 'q')
        ? `<div class="ch-sky-strike"><svg viewBox="0 0 80 220" width="100%" height="100%" style="filter:drop-shadow(0 0 14px ${col});"><polygon points="48,0 14,104 42,104 22,220 72,88 44,88" fill="#ffffff" stroke="${col}" stroke-width="5"/></svg></div>`
        : '';

      const attKey = fx.attacker.toLowerCase() === fx.attacker ? `b${fx.attacker}` : `w${fx.attacker.toLowerCase()}`;
      const vicKey = fx.victim.toLowerCase() === fx.victim ? `b${fx.victim}` : `w${fx.victim.toLowerCase()}`;
      const attFlip = NATURALLY_FACES_LEFT.has(attKey);
      const vicFlip = !NATURALLY_FACES_LEFT.has(vicKey);

      ov.style.setProperty('--fx-col', col);
      ov.innerHTML = `
        <div class="ch-cinema-title">${titles[type] || '💥!'}</div>
        <div class="ch-cinema-arena ch-cinema-shake">
          <div class="ch-stage-spot left"></div>
          <div class="ch-stage-spot right"></div>
          <div class="ch-fighter attacker${isCaster ? ' caster' : ''}">
            <div class="${attFlip ? 'ch-face-left' : 'ch-face-normal'}">${renderPieceHTML(fx.attacker, S.pieceSet, S.chessMode, 0, false, fx.attackerTier || 0)}</div>
          </div>
          <div class="ch-fighter victim">
            <span class="ch-panic-bubble">${panicIcon}</span>
            <div class="${vicFlip ? 'ch-face-left' : 'ch-face-normal'}">${renderPieceHTML(fx.victim, S.pieceSet, S.chessMode, 0, false, fx.victimTier || 0)}</div>
          </div>
          ${skyStrike}
          <div class="ch-combo-hit h1"><div class="ch-fx-slash"></div></div>
          <div class="ch-combo-hit h2"><div class="ch-fx-slash cross"></div></div>
          <div class="ch-combo-hit h3">${fxBody}${sparks}</div>
          <div class="ch-combo-count" style="animation-delay:0.65s;">1 HIT!</div>
          <div class="ch-combo-count" style="animation-delay:1.15s;">2 HITS!</div>
          <div class="ch-combo-count" style="animation-delay:1.55s;">K.O.!</div>
          <div class="ch-cinema-flash"></div>
          <div class="ch-cinema-ko">${es ? '💀 ¡DESTRUIDO!' : '💀 DESTROYED!'}</div>
        </div>
        <button type="button" class="ch-cinema-skip">${es ? 'Saltar ⏭' : 'Skip ⏭'}</button>
      `;
      ov.style.display = 'flex';
      cinemaAfterCb = onDone || null;
      if (cinemaTimer) clearTimeout(cinemaTimer);
      cinemaTimer = setTimeout(() => hideCinema(), 2550);
    }

    function buildCaptureFxHTML(fx) {
      const es = isEs();
      const isWhiteAttacker = fx.by === 'w';
      const type = fx.attacker.toLowerCase();
      const col = isWhiteAttacker
        ? (type === 'q' ? '#7dd3fc' : '#38bdf8')
        : (type === 'q' || type === 'b' ? '#c084fc' : '#f97316');
      const labels = {
        k: es ? '⚔️ ¡TAJO REAL!' : '⚔️ ROYAL SLASH!',
        q: es ? '✨ ¡NOVA ARCANA!' : '✨ ARCANE NOVA!',
        r: es ? '💥 ¡IMPACTO!' : '💥 METEOR SLAM!',
        b: es ? '⚡ ¡RAYO!' : '⚡ LIGHTNING!',
        n: es ? '🔥 ¡EMBESTIDA!' : '🔥 CHARGE!',
        p: es ? '🛡️ ¡GOLPE!' : '🛡️ SHIELD BASH!'
      };
      let fxBody = '';
      if (type === 'k') {
        fxBody = '<div class="ch-fx-slash"></div><div class="ch-fx-slash cross"></div><div class="ch-fx-ring"></div>';
      } else if (type === 'q') {
        fxBody = '<div class="ch-fx-burst"></div><div class="ch-fx-ring"></div><div class="ch-fx-ring delay"></div>';
      } else if (type === 'r') {
        fxBody = '<div class="ch-fx-beam"></div><div class="ch-fx-ring"></div>';
      } else if (type === 'b') {
        fxBody = '<svg class="ch-fx-bolt" viewBox="0 0 60 100"><polygon points="34,0 10,50 28,50 18,100 50,42 32,42" fill="#ffffff" stroke="' + col + '" stroke-width="3"/></svg><div class="ch-fx-burst"></div>';
      } else if (type === 'n') {
        fxBody = '<div class="ch-fx-slash"></div><div class="ch-fx-burst"></div><div class="ch-fx-ring"></div>';
      } else {
        fxBody = '<div class="ch-fx-burst"></div><div class="ch-fx-ring"></div>';
      }
      // 8 radial sparks
      let sparks = '';
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI * 2) / 8 + (Math.random() * 0.25);
        const rad = 38 + Math.random() * 24;
        const dx = Math.round(Math.cos(ang) * rad);
        const dy = Math.round(Math.sin(ang) * rad);
        sparks += `<span class="ch-fx-spark" style="--dx:${dx}px;--dy:${dy}px;--fx-col:${col};"></span>`;
      }
      const victimHtml = fx.victim
        ? `<div class="ch-fx-victim" style="--fx-col:${col};">${renderPieceHTML(fx.victim, S.pieceSet, S.chessMode)}</div>`
        : '';
      return `${victimHtml}<div class="ch-fx-layer" style="--fx-col:${col};">${fxBody}${sparks}<span class="ch-fx-label">${labels[type] || '💥!'}</span></div>`;
    }

    function syncTopbarControls() {
      const es = isEs();
      const modeSel = qs('chessModeSelect');
      if (modeSel) {
        Array.from(modeSel.options).forEach(opt => {
          if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
          else if (opt.value === 'classic') opt.textContent = es ? '♟ Ajedrez Clásico' : '♟ Classic Chess';
          else if (opt.value === 'super') opt.textContent = es ? '🔥 Super Ajedrez 3D' : '🔥 Super Chess 3D';
        });
        if (App.state.activeGame === 'chess' && modeSel.value !== 'random') modeSel.value = S.chessMode;
      }
      const pcGroup = qs('chessPiecesGroup');
      if (pcGroup && App.state.activeGame === 'chess') {
        pcGroup.style.display = '';
      }
      const isReActive = (S.chessMode === 'super' && S.pieceSet === 'roma_egipto');
      const is3DViewSupported = true;
      const themeSel = qs('chessThemeSelect');
      const themeGrp = qs('chessThemeGroup');
      if (themeGrp && App.state.activeGame === 'chess') {
        themeGrp.style.display = isReActive ? 'none' : '';
      }
      const reViewGrp = qs('chessReViewGroup');
      const reViewSel = qs('chessReViewSelect');
      if (reViewGrp && App.state.activeGame === 'chess') {
        reViewGrp.style.display = is3DViewSupported ? '' : 'none';
      }
      if (reViewSel) {
        Array.from(reViewSel.options).forEach(opt => {
          if (opt.value === 'flat') opt.textContent = es ? '📐 Plana' : '📐 Flat';
          else if (opt.value === 'relief3d') opt.textContent = es ? '🏛️ Vista 3D' : '🏛️ 3D View';
        });
        if (App.state.activeGame === 'chess') reViewSel.value = S.reView === 'relief3d' ? 'relief3d' : 'flat';
      }
      const reViewBtn = qs('btnChessReView');
      if (reViewBtn) {
        reViewBtn.style.display = (App.state.activeGame === 'chess' && is3DViewSupported) ? 'inline-flex' : 'none';
        const is3d = S.reView === 'relief3d';
        reViewBtn.classList.toggle('active', is3d);
        reViewBtn.textContent = is3d
          ? (es ? '📐 Vista Plana' : '📐 Flat View')
          : (es ? '🏛️ Vista 3D' : '🏛️ 3D View');
        reViewBtn.title = es
          ? 'Cambiar entre vista plana y tablero diagonal 3D con relieve'
          : 'Switch between flat view and 3D diagonal relief board';
      }
      if (themeSel) {
        Array.from(themeSel.options).forEach(opt => {
          if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
          else if (opt.value === 'green') opt.textContent = es ? '🟩 Verde' : '🟩 Green';
          else if (opt.value === 'wood') opt.textContent = es ? '🪵 Madera' : '🪵 Wood';
          else if (opt.value === 'rome') opt.textContent = es ? '🏛️ Mármol Romano' : '🏛️ Roman Marble';
          else if (opt.value === 'egypt') opt.textContent = es ? '🐪 Arena Egipcia' : '🐪 Egyptian Sandstone';
        });
        if (App.state.activeGame === 'chess' && themeSel.value !== 'random') {
          themeSel.value = S.boardTheme || (S.woodBoard ? 'wood' : 'green');
        }
      }
      const pcSel = qs('chessPiecesSelect');
      if (pcSel) {
        const labels = getPieceSetLabels(es);
        Array.from(pcSel.options).forEach(opt => {
          if (labels[opt.value]) opt.textContent = labels[opt.value];
          if (S.chessMode === 'super') {
            opt.hidden = !['random', 'icefire', 'roma_egipto'].includes(opt.value);
          } else {
            opt.hidden = (opt.value === 'roma_egipto');
          }
        });
        if (S.chessMode === 'super' && !['icefire', 'roma_egipto'].includes(S.pieceSet)) {
          S.pieceSet = 'icefire';
        }
        if (App.state.activeGame === 'chess' && pcSel.value !== 'random') pcSel.value = S.pieceSet;
      }
      const diffSel = qs('chessDiffSelect');
      if (diffSel && App.state.activeGame === 'chess' && diffSel.value !== 'random') {
        diffSel.value = String(S.aiLevel);
      }
      const undoBtn = qs('btnChessUndo');
      if (undoBtn) undoBtn.disabled = S.history.length === 0 || S.turn !== S.playerColor;
      const sideSel = qs('chessSideSelect');
      if (sideSel) {
        Array.from(sideSel.options).forEach(opt => {
          if (opt.value === 'random') opt.textContent = es ? '❓ Al azar' : '❓ Random';
          else if (opt.value === 'w') opt.textContent = es ? '⚪ Blancas' : '⚪ White';
          else if (opt.value === 'b') opt.textContent = es ? '⚫ Negras' : '⚫ Black';
        });
        if (App.state.activeGame === 'chess' && sideSel.value !== 'random') sideSel.value = S.playerColor;
      }
      const hintBtn = qs('btnChessHints');
      if (hintBtn) {
        hintBtn.setAttribute('aria-pressed', String(showMovesHint));
        hintBtn.classList.toggle('active', showMovesHint);
        hintBtn.textContent = showMovesHint ? (es ? '🎯 Ver Jugadas: ON' : '🎯 Show Moves: ON') : (es ? '🎯 Ver Jugadas: OFF' : '🎯 Show Moves: OFF');
      }
      const dangerBtn = qs('btnChessDanger');
      if (dangerBtn) {
        dangerBtn.setAttribute('aria-pressed', String(showDangerHint));
        dangerBtn.classList.toggle('active', showDangerHint);
        dangerBtn.textContent = showDangerHint ? (es ? '⚠️ Peligro: ON' : '⚠️ Show Danger: ON') : (es ? '⚠️ Peligro: OFF' : '⚠️ Show Danger: OFF');
      }
      const lastBtn = qs('btnChessLastMove');
      if (lastBtn) {
        lastBtn.setAttribute('aria-pressed', String(showLastMoveHint));
        lastBtn.classList.toggle('active', showLastMoveHint);
        lastBtn.textContent = showLastMoveHint ? (es ? '👣 Última Jugada: ON' : '👣 Last Move: ON') : (es ? '👣 Última Jugada: OFF' : '👣 Last Move: OFF');
      }
      const codesBtn = qs('btnChessCodes');
      if (codesBtn) {
        codesBtn.setAttribute('aria-pressed', String(showCodesCard));
        codesBtn.classList.toggle('active', showCodesCard);
        codesBtn.textContent = showCodesCard ? (es ? '🔑 Códigos: ON' : '🔑 Codes: ON') : (es ? '🔑 Códigos: OFF' : '🔑 Codes: OFF');
      }
    }

    function scheduleAiIfNeeded() {
      if (S.over || S.turn === S.playerColor || App.state.activeGame !== 'chess') return;
      if (aiTimer || cinemaTimer) return;
      aiTimer = setTimeout(() => {
        aiTimer = null;
        if (S.over || S.turn === S.playerColor || App.state.activeGame !== 'chess') return;
        try {
          const aiMv = pickAiMove(S, S.aiLevel, S.turn);
          if (aiMv) commitMove(aiMv, 'Q');
          else render();
        } catch (err) {
          console.error('[Chess AI error]', err);
        }
      }, 950);
    }

    function applyPawnTransformCode(targetType) {
      if (S.over) return;
      const es = isEs();
      const t = targetType.toLowerCase();
      if (!['q', 'n', 'b', 'r'].includes(t)) return;
      const pawnChar = S.playerColor === 'w' ? 'P' : 'p';
      const newChar = S.playerColor === 'w' ? t.toUpperCase() : t;
      let changed = 0;
      const nextBoard = S.board.map(r => r.slice());
      const nextTiers = (S.promoTiers || initPromoTiers()).map(r => r.slice());
      const nextCounts = { ...(S.promoCounts || {}) };
      const countKey = `${S.playerColor}${t}`;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (nextBoard[r][c] === pawnChar) {
            nextBoard[r][c] = newChar;
            const nextTier = (nextCounts[countKey] || 0) + 1;
            nextCounts[countKey] = nextTier;
            nextTiers[r][c] = nextTier;
            changed++;
          }
        }
      }
      if (!changed) {
        const el = qs('chTurnBanner');
        if (el) {
          el.textContent = es ? '⚠️ No tienes peones para cambiar' : '⚠️ No pawns left to transform';
          el.classList.add('show');
          if (turnBannerTimer) clearTimeout(turnBannerTimer);
          turnBannerTimer = setTimeout(() => { el.classList.remove('show'); turnBannerTimer = null; }, 1100);
        }
        return;
      }
      S.history.push(cloneState(S));
      S.board = nextBoard;
      S.promoTiers = nextTiers;
      S.promoCounts = nextCounts;
      S.selected = null;
      const names = es
        ? { q: 'Reinas 👑', n: 'Caballos 🐴', b: 'Alfiles 🧙', r: 'Torres 🏰' }
        : { q: 'Queens 👑', n: 'Knights 🐴', b: 'Bishops 🧙', r: 'Rooks 🏰' };
      const el = qs('chTurnBanner');
      if (el) {
        el.textContent = es ? `🔑 ¡${changed} peones → ${names[t]}!` : `🔑 ${changed} pawns → ${names[t]}!`;
        el.classList.add('player', 'show');
        if (turnBannerTimer) clearTimeout(turnBannerTimer);
        turnBannerTimer = setTimeout(() => { el.classList.remove('show'); turnBannerTimer = null; }, 1200);
      }
      render();
    }

    function updateCodesCardUI() {
      const card = qs('chCodesCard');
      if (!card) return;
      card.style.display = showCodesCard ? 'flex' : 'none';
      if (!showCodesCard) return;
      const es = isEs();
      card.innerHTML = `
        <div class="ch-codes-header">
          <span>${es ? '🔑 Códigos Secretos' : '🔑 Secret Codes'}</span>
          <button type="button" class="ch-codes-close" id="chCodesCloseBtn" title="${es ? 'Cerrar' : 'Close'}">✕</button>
        </div>
        <div class="ch-codes-sub">${es ? 'Clic para transformar tus peones:' : 'Click to transform your pawns:'}</div>
        <button type="button" class="ch-code-item" data-ch-code="q">
          <span class="ch-code-name">👑 ${es ? 'Peones → Reinas' : 'Pawns → Queens'}</span>
          <span class="ch-code-seq">Q-Q-Q</span>
        </button>
        <button type="button" class="ch-code-item" data-ch-code="n">
          <span class="ch-code-name">🐴 ${es ? 'Peones → Caballos' : 'Pawns → Knights'}</span>
          <span class="ch-code-seq">N-N-N</span>
        </button>
        <button type="button" class="ch-code-item" data-ch-code="b">
          <span class="ch-code-name">🧙 ${es ? 'Peones → Alfiles' : 'Pawns → Bishops'}</span>
          <span class="ch-code-seq">B-B-B</span>
        </button>
        <button type="button" class="ch-code-item" data-ch-code="r">
          <span class="ch-code-name">🏰 ${es ? 'Peones → Torres' : 'Pawns → Rooks'}</span>
          <span class="ch-code-seq">R-R-R</span>
        </button>
      `;
      card.querySelector('#chCodesCloseBtn')?.addEventListener('click', () => {
        showCodesCard = false;
        syncTopbarControls();
        updateCodesCardUI();
      });
      card.querySelectorAll('[data-ch-code]').forEach(btn => {
        btn.addEventListener('click', () => applyPawnTransformCode(btn.dataset.chCode));
      });
    }

    function resetGame(opts = {}) {
      clearAi();
      if (App.core.fireworks) App.core.fireworks.stopCelebration();
      lastAnnouncedTurn = null;
      endData = null;
      endOverlayDismissed = false;
      showMovesHint = false;
      showDangerHint = false;
      showLastMoveHint = false;
      showCodesCard = false;
      if (opts.mode !== undefined) {
        S.chessMode = opts.mode === 'random'
          ? CHESS_MODES[Math.floor(Math.random() * CHESS_MODES.length)]
          : (CHESS_MODES.includes(opts.mode) ? opts.mode : 'super');
      }
      if (opts.difficulty !== undefined) {
        S.aiLevel = opts.difficulty === 'random'
          ? (1 + Math.floor(Math.random() * 9))
          : Math.min(9, Math.max(1, Number(opts.difficulty) || 3));
      }
      if (opts.theme !== undefined) {
        const picked = opts.theme === 'random'
          ? BOARD_THEMES[Math.floor(Math.random() * BOARD_THEMES.length)]
          : (BOARD_THEMES.includes(opts.theme) ? opts.theme : 'green');
        S.boardTheme = picked;
        S.woodBoard = (picked === 'wood');
      }
      if (opts.pieces !== undefined) {
        S.pieceSet = opts.pieces === 'random'
          ? PIECE_SETS[Math.floor(Math.random() * PIECE_SETS.length)]
          : (PIECE_SETS.includes(opts.pieces) ? opts.pieces : 'icefire');
      }
      if (opts.side !== undefined) {
        S.playerColor = opts.side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : (opts.side === 'b' ? 'b' : 'w');
      }
      S.flipped = (S.playerColor === 'b');
      S.board = initBoard();
      S.promoTiers = initPromoTiers();
      S.promoCounts = {};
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
      scheduleAiIfNeeded();
    }

    function commitMove(mv, promo = 'Q') {
      if (S.turn === 'w' && App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      const attackerPc = S.board[mv.fr][mv.fc];
      const victimPc = mv.enPassant ? S.board[mv.fr][mv.tc] : S.board[mv.tr][mv.tc];
      const attackerTier = (S.promoTiers && S.promoTiers[mv.fr]) ? (S.promoTiers[mv.fr][mv.fc] || 0) : 0;
      const victimTier = victimPc && S.promoTiers ? (mv.enPassant ? S.promoTiers[mv.fr][mv.tc] : S.promoTiers[mv.tr][mv.tc]) : 0;
      if (victimPc) {
        lastCaptureFx = {
          tr: mv.tr,
          tc: mv.tc,
          attacker: attackerPc,
          victim: victimPc,
          attackerTier,
          victimTier,
          by: colorOf(attackerPc)
        };
        if (fxTimer) clearTimeout(fxTimer);
        fxTimer = setTimeout(() => {
          lastCaptureFx = null;
          fxTimer = null;
          const boardEl = qs('chBoard');
          if (boardEl) {
            boardEl.classList.remove('ch-shake');
            boardEl.querySelectorAll('.ch-fx-layer, .ch-fx-victim').forEach(n => n.remove());
          }
        }, 820);
      } else {
        lastCaptureFx = null;
      }
      S.history.push(cloneState(S));
      const isPromo = attackerPc.toLowerCase() === 'p' && (mv.tr === 0 || mv.tr === 7);
      const nextTiers = S.promoTiers.map(r => r.slice());
      const movingTier = nextTiers[mv.fr][mv.fc] || 0;
      nextTiers[mv.fr][mv.fc] = 0;
      if (mv.enPassant) nextTiers[mv.fr][mv.tc] = 0;
      if (isPromo) {
        const key = `${colorOf(attackerPc)}${promo.toLowerCase()}`;
        const nextCount = (S.promoCounts[key] || 0) + 1;
        S.promoCounts[key] = nextCount;
        nextTiers[mv.tr][mv.tc] = nextCount;
      } else {
        nextTiers[mv.tr][mv.tc] = movingTier;
      }
      if (mv.castle === 'K') { nextTiers[mv.tr][5] = nextTiers[mv.tr][7]; nextTiers[mv.tr][7] = 0; }
      else if (mv.castle === 'Q') { nextTiers[mv.tr][3] = nextTiers[mv.tr][0]; nextTiers[mv.tr][0] = 0; }
      const next = applyMove(S, mv, promo);
      S.board = next.board; S.promoTiers = nextTiers; S.turn = next.turn; S.castling = next.castling; S.ep = next.ep; S.lastMove = next.lastMove;
      S.selected = null; S.pendingPromo = null;
      const es = isEs();
      const mvs = legalMoves(S, S.turn);
      if (!mvs.length) {
        S.over = true;
        if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
          App.core.timer.completeTimerIfRunning();
        }
      const playerWon = S.turn !== S.playerColor;
      if (isInCheck(S, S.turn)) {
          if (playerWon && App.core.fireworks) App.core.fireworks.startCelebration();
          endData = {
            title: playerWon ? (es ? '🏆 ¡Jaque mate!' : '🏆 Checkmate!') : (es ? '♛ Jaque mate' : '♛ Checkmate'),
            msg: playerWon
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
      const afterMove = () => {
        if (S.over) { render(); return; }
        render();
        if (S.turn !== S.playerColor) {
          clearAi();
          scheduleAiIfNeeded();
        }
      };

      if (victimPc && lastCaptureFx) {
        render();
        playCinemaCutscene(lastCaptureFx, afterMove);
        return;
      }
      afterMove();
    }

    function undo() {
      if (!S.history.length) return;
      clearAi();
      const prev = S.history.pop();
      const target = (prev.turn !== S.playerColor && S.history.length) ? S.history.pop() : prev;
      S.board = target.board; S.promoTiers = target.promoTiers ? target.promoTiers.map(r => r.slice()) : initPromoTiers(); S.promoCounts = target.promoCounts ? { ...target.promoCounts } : {}; S.turn = target.turn; S.castling = target.castling; S.ep = target.ep; S.lastMove = target.lastMove;
      S.selected = null; S.pendingPromo = null; S.over = false; endData = null; endOverlayDismissed = false;
      render();
      scheduleAiIfNeeded();
    }

    function buildMarkup() {
      if (!stageEl) return;
      stageEl.innerHTML = `
        <div class="ch-wrap">
          <div class="ch-board-host" id="chBoardHost">
            <div class="ch-board" id="chBoard"></div>
          </div>
          <div class="ch-turn-banner" id="chTurnBanner" role="status" aria-live="polite"></div>
          <div class="ch-codes-card" id="chCodesCard" style="display:none;"></div>
          <div class="ch-cinema-overlay" id="chCinemaOverlay" style="display:none;"></div>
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
      qs('chCinemaOverlay')?.addEventListener('click', () => hideCinema(), sig);
      qs('chEndCloseBtn')?.addEventListener('click', () => {
        endOverlayDismissed = true;
        const ov = qs('chEndOverlay');
        if (ov) ov.style.display = 'none';
      }, sig);
      qs('chessModeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        const v = e.target.value || 'super';
        S.chessMode = v === 'random' ? CHESS_MODES[Math.floor(Math.random() * CHESS_MODES.length)] : v;
        render();
      }, sig);
      qs('chessDiffSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        resetGame({ difficulty: e.target.value || 'random' });
      }, sig);
      qs('chessThemeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        const v = e.target.value || 'green';
        const picked = v === 'random'
          ? BOARD_THEMES[Math.floor(Math.random() * BOARD_THEMES.length)]
          : (BOARD_THEMES.includes(v) ? v : 'green');
        S.boardTheme = picked;
        S.woodBoard = (picked === 'wood');
        render();
      }, sig);
      qs('chessPiecesSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        const v = e.target.value || 'icefire';
        S.pieceSet = v === 'random'
          ? PIECE_SETS[Math.floor(Math.random() * PIECE_SETS.length)]
          : (PIECE_SETS.includes(v) ? v : 'icefire');
        if (S.chessMode === 'super' && S.pieceSet === 'roma_egipto') {
          S.boardTheme = 'roma_egipto';
          S.woodBoard = false;
        } else if (S.pieceSet === 'icefire') {
          S.boardTheme = 'green';
          S.woodBoard = false;
        } else if (S.boardTheme === 'roma_egipto') {
          S.boardTheme = 'green';
          S.woodBoard = false;
        }
        render();
      }, sig);
      qs('chessReViewSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        S.reView = e.target.value === 'relief3d' ? 'relief3d' : 'flat';
        render();
      }, sig);
      qs('btnChessReView')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'chess') return;
        S.reView = S.reView === 'relief3d' ? 'flat' : 'relief3d';
        render();
      }, sig);
      qs('chessSideSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'chess') return;
        resetGame({ side: e.target.value || 'w' });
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
      qs('btnChessHints')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'chess') return;
        showMovesHint = !showMovesHint;
        syncTopbarControls();
        render();
      }, sig);
      qs('btnChessDanger')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'chess') return;
        showDangerHint = !showDangerHint;
        syncTopbarControls();
        render();
      }, sig);
      qs('btnChessLastMove')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'chess') return;
        showLastMoveHint = !showLastMoveHint;
        syncTopbarControls();
        render();
      }, sig);
      qs('btnChessCodes')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'chess') return;
        showCodesCard = !showCodesCard;
        syncTopbarControls();
        updateCodesCardUI();
      }, sig);
    }

    function render() {
      const boardEl = qs('chBoard');
      const hostEl = qs('chBoardHost');
      if (!stageEl || !boardEl || !hostEl) return;
      const es = isEs();

      const bt = (S.chessMode === 'super' && S.pieceSet === 'roma_egipto')
        ? 'roma_egipto'
        : (S.boardTheme || (S.woodBoard ? 'wood' : 'green'));
      const isRe3D = (S.reView === 'relief3d');
      stageEl.classList.toggle('board-wood', bt === 'wood');
      stageEl.classList.toggle('board-rome', bt === 'rome');
      stageEl.classList.toggle('board-egypt', bt === 'egypt');
      stageEl.classList.toggle('board-roma-egipto', bt === 'roma_egipto');
      stageEl.classList.toggle('re-view-3d', isRe3D);
      stageEl.classList.toggle('mode-super', S.chessMode === 'super');
      stageEl.classList.toggle('mode-roma-egipto', S.chessMode === 'roma_egipto');
      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'chess') {
        titleEl.textContent = S.chessMode === 'roma_egipto'
          ? (es ? '🏛️ Ajedrez: Roma vs Egipto' : '🏛️ Chess: Rome vs Egypt')
          : (S.chessMode === 'super'
            ? (es ? '🔥 Super Ajedrez 3D' : '🔥 Super Chess 3D')
            : (es ? '♛ Ajedrez Clásico' : '♛ Classic Chess'));
      }
      syncTopbarControls();

      const botPill = qs('chBotPill');
      if (botPill) {
        botPill.style.display = (App.state.activeGame === 'chess') ? 'inline-flex' : 'none';
        botPill.textContent = `${getBotLabel(S.aiLevel)} • ${es ? 'Nivel' : 'Lvl'} ${S.aiLevel}`;
      }

      const inCheckNow = !S.over && isInCheck(S, S.turn);
      const dot = qs('chStatusDot');
      const stTxt = qs('chStatusText');
      const aiColor = S.playerColor === 'w' ? 'b' : 'w';
      const playerSideTxt = S.playerColor === 'w' ? (es ? 'Blancas' : 'White') : (es ? 'Negras' : 'Black');
      if (dot && stTxt) {
        dot.className = 'ch-status-dot' + (S.over ? '' : (inCheckNow ? ' check' : (S.turn !== S.playerColor ? ' thinking' : '')));
        if (S.over) stTxt.textContent = es ? 'Partida finalizada' : 'Game over';
        else if (inCheckNow) stTxt.textContent = S.turn === S.playerColor ? (es ? '⚠ Jaque — tu turno' : '⚠ Check — your turn') : (es ? `⚠ Jaque a ${getBotName(S.aiLevel)}` : `⚠ Check on ${getBotName(S.aiLevel)}`);
        else if (S.turn === S.playerColor) stTxt.textContent = es ? `Tu turno (${playerSideTxt})` : `Your turn (${playerSideTxt})`;
        else stTxt.textContent = es ? `${getBotName(S.aiLevel)} pensando...` : `${getBotName(S.aiLevel)} thinking...`;
      }

      if (S.over) {
        hideTurnBanner();
      } else if (S.turn !== lastAnnouncedTurn) {
        lastAnnouncedTurn = S.turn;
        flashTurnBanner(S.turn);
      }

      const availW = Math.max(260, (hostEl.clientWidth || 720) - 20);
      const availH = Math.max(240, (hostEl.clientHeight || 560) - 16);
      const baseSq = Math.max(30, Math.floor(Math.min(availW, availH) / 8));

      let colW;
      let rowH;
      if (bt === 'roma_egipto') {
        // Keep tablero_flat.jpg (1024x1024) at exact 1:1 aspect ratio inside availW x availH
        // Measured carved border grooves: L=70, R=72, T=71, B=71 px on 1024x1024
        const padLRatio = 70 / 1024;
        const padRRatio = 72 / 1024;
        const padTRatio = 71 / 1024;
        const padBRatio = 71 / 1024;
        const boardOuterPx = isRe3D
          ? Math.max(280, Math.floor(Math.min((availW - 48) / 1.02, (availH - 104) / 0.86)))
          : Math.max(280, Math.floor(Math.min(availW, availH)));
        const padLpx = Math.round(boardOuterPx * padLRatio);
        const padRpx = Math.round(boardOuterPx * padRRatio);
        const padTpx = Math.round(boardOuterPx * padTRatio);
        const padBpx = Math.round(boardOuterPx * padBRatio);
        colW = Math.max(28, Math.floor((boardOuterPx - padLpx - padRpx) / 8));
        rowH = Math.max(28, Math.floor((boardOuterPx - padTpx - padBpx) / 8));
        const gridW = colW * 8;
        const gridH = rowH * 8;
        const finalPadL = Math.round(gridW * (padLRatio / (1 - padLRatio - padRRatio)));
        const finalPadR = Math.round(gridW * (padRRatio / (1 - padLRatio - padRRatio)));
        const finalPadT = Math.round(gridH * (padTRatio / (1 - padTRatio - padBRatio)));
        const finalPadB = Math.round(gridH * (padBRatio / (1 - padTRatio - padBRatio)));
        boardEl.style.padding = `${finalPadT}px ${finalPadR}px ${finalPadB}px ${finalPadL}px`;
      } else if (isRe3D) {
        boardEl.style.padding = '';
        const boardOuterPx = Math.max(280, Math.floor(Math.min((availW - 48) / 1.02, (availH - 104) / 0.86)));
        const sq = Math.max(28, Math.floor(boardOuterPx / 8));
        colW = sq;
        rowH = sq;
      } else {
        boardEl.style.padding = '';
        // Widen columns ~22% in Super Chess with equal fixed rows (no resizing mid-game!)
        colW = S.chessMode === 'super'
          ? Math.max(baseSq, Math.floor(Math.min(availW / 8, baseSq * 1.22)))
          : baseSq;
        rowH = Math.max(30, Math.floor(availH / 8));
      }

      stageEl.style.setProperty('--ch-sq', `${Math.min(colW, rowH)}px`);
      boardEl.style.gridTemplateColumns = `repeat(8, ${colW}px)`;
      boardEl.style.gridTemplateRows = `repeat(8, ${rowH}px)`;
      boardEl.style.setProperty('--ch-col-w', `${colW}px`);

      const legalList = S.selected ? legalMoves(S, S.playerColor).filter(m => m.fr === S.selected.r && m.fc === S.selected.c) : [];
      const legalSet = new Set(legalList.map(m => `${m.tr},${m.tc}`));
      const dangerSet = new Set();
      if (showDangerHint && !S.over) {
        for (const m of pseudoMoves(S, aiColor)) {
          if (S.board[m.tr][m.tc] && colorOf(S.board[m.tr][m.tc]) === S.playerColor) {
            dangerSet.add(`${m.tr},${m.tc}`);
          }
        }
      }
      const kingPos = inCheckNow ? findKing(S, S.turn) : null;
      const whiteKing = findKing(S, 'w');
      const blackKing = findKing(S, 'b');
      const toVisC = (col) => (S.flipped ? 7 - col : col);

      boardEl.classList.toggle('ch-shake', Boolean(lastCaptureFx));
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
          if (dangerSet.has(`${r},${c}`)) {
            cls.push('danger');
          }
          if (showLastMoveHint && S.lastMove) {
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
          btn.dataset.r = String(r);
          btn.dataset.c = String(c);
          btn.style.width = `${colW}px`;
          btn.style.height = `${rowH}px`;
          if (isRe3D) {
            btn.style.zIndex = String(10 + ri * 8 + ci);
          }
          const isLegalTarget = legalSet.has(`${r},${c}`);
          btn.addEventListener('pointerenter', () => {
            if (!isRe3D || !S.selected || S.over || S.turn !== S.playerColor || S.pendingPromo) return;
            btn.classList.add('hover-target');
            if (isLegalTarget) btn.classList.add('hover-legal');
          });
          btn.addEventListener('pointerleave', () => {
            btn.classList.remove('hover-target', 'hover-legal');
          });
          const idleDelay = ((r * 3 + c * 5) % 11) * 0.27;
          let mirrorSide = false;
          if (pc) {
            const pcColor = colorOf(pc);
            const enemyKing = pcColor === 'w' ? blackKing : whiteKing;
            const pcKey = `${pcColor}${pc.toLowerCase()}`;
            const facesLeftNaturally = NATURALLY_FACES_LEFT.has(pcKey);
            if (isRe3D) {
              // In diagonal 3D view, armies face each other across the board
              // (Egypt top-left faces right-forward toward Rome; Rome bottom-right faces left-back toward Egypt)
              const isUpperArmy = S.flipped ? (pcColor === 'w') : (pcColor === 'b');
              const shouldFaceRight = isUpperArmy;
              mirrorSide = shouldFaceRight ? facesLeftNaturally : !facesLeftNaturally;
            } else if (enemyKing && c !== enemyKing.c) {
              const shouldFaceRight = toVisC(enemyKing.c) > ci;
              mirrorSide = shouldFaceRight ? facesLeftNaturally : !facesLeftNaturally;
            }
          }
          const tier = (S.promoTiers && S.promoTiers[r]) ? (S.promoTiers[r][c] || 0) : 0;
          const vIdx = (c >= 4) ? 2 : 1;
          let html = pc ? renderPieceHTML(pc, S.pieceSet, S.chessMode, idleDelay, mirrorSide, tier, vIdx) : '';
          if (showMovesHint && legalSet.has(`${r},${c}`)) {
            html += `<svg class="ch-legal-svg" viewBox="0 0 100 100" preserveAspectRatio="none"><rect class="fill-tint" x="2" y="2" width="96" height="96" fill="rgba(34,197,94,0.14)" stroke="#22c55e" stroke-width="5"/><rect class="ch-legal-dash" x="2" y="2" width="96" height="96" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="10 10"/></svg>`;
          }
          if (showDangerHint && dangerSet.has(`${r},${c}`)) {
            html += `<svg class="ch-danger-svg" viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="2" y="2" width="96" height="96" fill="rgba(239,68,68,0.16)" stroke="#ef4444" stroke-width="5"/><rect class="ch-danger-dash" x="2" y="2" width="96" height="96" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="10 10"/></svg>`;
          }
          if (lastCaptureFx && lastCaptureFx.tr === r && lastCaptureFx.tc === c) {
            html += buildCaptureFxHTML(lastCaptureFx);
          }
          if (ri === 7) html += `<span class="ch-coord-file">${FILES[c]}</span>`;
          if (ci === 0) html += `<span class="ch-coord-rank">${8 - r}</span>`;
          btn.innerHTML = html;
          btn.addEventListener('click', () => {
            if (S.over || S.turn !== S.playerColor || S.pendingPromo) return;
            if (S.selected) {
              const mv = legalMoves(S, S.playerColor).find(m => m.fr === S.selected.r && m.fc === S.selected.c && m.tr === r && m.tc === c);
              if (mv) {
                const mvPc = S.board[mv.fr][mv.fc];
                if (mvPc.toLowerCase() === 'p' && (mv.tr === 0 || mv.tr === 7)) {
                  S.pendingPromo = mv;
                  render();
                  return;
                }
                commitMove(mv, 'Q');
                return;
              }
            }
            if (pc && colorOf(pc) === S.playerColor) { S.selected = { r, c }; render(); }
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
            const pNames = es
              ? { Q: 'Dama', R: 'Torre', B: 'Alfil', N: 'Caballo' }
              : { Q: 'Queen', R: 'Rook', B: 'Bishop', N: 'Knight' };
            pr.innerHTML = '';
            ['Q', 'R', 'B', 'N'].forEach(p => {
              const promoPc = S.playerColor === 'w' ? p : p.toLowerCase();
              const previewTier = (S.promoCounts[`${S.playerColor}${p.toLowerCase()}`] || 0) + 1;
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'ch-promo-btn';
              b.innerHTML = `<div class="ch-promo-piece-box">${renderPieceHTML(promoPc, S.pieceSet, S.chessMode, 0, false, previewTier)}</div><span class="ch-promo-label">${pNames[p]}</span>`;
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
      updateCodesCardUI();
      scheduleAiIfNeeded();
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
        promoTiers: S.promoTiers ? S.promoTiers.map(r => r.slice()) : initPromoTiers(),
        promoCounts: S.promoCounts ? { ...S.promoCounts } : {},
        turn: S.turn,
        castling: { ...S.castling },
        ep: S.ep ? { ...S.ep } : null,
        lastMove: S.lastMove ? { ...S.lastMove } : null,
        history: Array.isArray(S.history) ? S.history.slice(-20) : [],
        aiLevel: S.aiLevel,
        playerColor: S.playerColor,
        flipped: Boolean(S.flipped),
        woodBoard: Boolean(S.woodBoard),
        boardTheme: S.boardTheme || (S.woodBoard ? 'wood' : 'green'),
        chessMode: S.chessMode,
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
      showMovesHint = false;
      showDangerHint = false;
      showLastMoveHint = false;
      showCodesCard = false;
      S.board = d.board.map(r => r.slice());
      S.promoTiers = Array.isArray(d.promoTiers) ? d.promoTiers.map(r => r.slice()) : initPromoTiers();
      S.promoCounts = d.promoCounts && typeof d.promoCounts === 'object' ? { ...d.promoCounts } : {};
      S.turn = d.turn === 'b' ? 'b' : 'w';
      S.castling = Object.assign({ wK: true, wQ: true, bK: true, bQ: true }, d.castling || {});
      S.ep = d.ep || null;
      S.lastMove = d.lastMove || null;
      S.history = Array.isArray(d.history) ? d.history : [];
      if (d.aiLevel) S.aiLevel = Number(d.aiLevel);
      S.playerColor = d.playerColor === 'b' ? 'b' : 'w';
      S.flipped = Boolean(d.flipped);
      S.woodBoard = Boolean(d.woodBoard);
      S.boardTheme = BOARD_THEMES.includes(d.boardTheme) ? d.boardTheme : (S.woodBoard ? 'wood' : 'green');
      S.chessMode = CHESS_MODES.includes(d.chessMode) ? d.chessMode : 'classic';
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
      startInitial: (o) => resetGame(Object.assign({ mode: 'random', difficulty: 'random', theme: 'random' }, o || {})),
      startNew: (o) => resetGame(o || {}),
      reset: () => resetGame(),
      resetCurrent: () => resetGame(),
      serializeState,
      deserializeState,
      undo,
      onLanguageChange: () => render(),
      onResize: () => render(),
      getTitle: () => S.chessMode === 'super'
        ? (isEs() ? '🔥 Super Ajedrez 3D' : '🔥 Super Chess 3D')
        : (isEs() ? '♛ Ajedrez Clásico' : '♛ Classic Chess')
    };
  }

  chNS.create = create;
})(window.GamesApp);
