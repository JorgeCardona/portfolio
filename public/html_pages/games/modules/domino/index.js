/* ============================================================================
   GamesApp — Domino Module (1:1 exact port of original Domino & Triomino)
   Extracted from ajedrez_y_rayas_maestro_games-v78-con-rummy_42.html:
   - Classic (0–6), Double-9 (0–9), Triangular Triomino (0–5, 0–6, 0–7)
   - Full 2D Triangular Mesh SVG Engine with valid drop spots & join pop
   - Opening rule (highest triple > highest double > highest sum)
   - 1..5 AI bots (Luna, Iris, Max, Leo, Mia), bilingual ES/EN, Save/Load
   ============================================================================ */
((App) => {
  'use strict';

  const dmNS = App.games.domino = App.games.domino || {};
  const qs = (id) => document.getElementById(id);
  const isEs = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';

  const BOT_LABELS = ['👩 Luna', '👩 Iris', '👨 Max', '👨 Leo', '👩 Mia', '👩 Zoe', '👨 Eli', '👨 Kai', '👩 Ada'];
  const BOT_NAMES = ['Luna', 'Iris', 'Max', 'Leo', 'Mia', 'Zoe', 'Eli', 'Kai', 'Ada'];
  const VARIANTS = ['classic6', 'double9', 'tri5', 'tri6', 'tri7'];

  const TRI_W = 84;
  const TRI_H = 74;
  // Exact symmetric gap between all 3 edges (flat horizontal + both diagonals)
  const TRI_POLY_B = 78; // 81 - 3 in viewBox 84x74
  const TRI_POLY_H = 68; // 71 - 3 in viewBox 84x74
  const TRI_GAP = 2;     // ~70% tighter than the old ~6.5px gap, symmetric on all sides
  const TRI_COL_STEP = TRI_POLY_B / 2 + TRI_GAP * 2 / Math.sqrt(3);
  const TRI_ROW_STEP = TRI_POLY_H + TRI_GAP;

  function normalizeVariant(raw) {
    if (raw === 'domino9' || raw === 'double9') return 'double9';
    if (raw === 'dominotri' || raw === 'tri5') return 'tri5';
    if (raw === 'dominotri6' || raw === 'tri6') return 'tri6';
    if (raw === 'dominotri7' || raw === 'tri7') return 'tri7';
    return 'classic6';
  }

  function isTriVariant(v) {
    return v === 'tri5' || v === 'tri6' || v === 'tri7';
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function createDominoDeck(variant) {
    const tiles = [];
    if (isTriVariant(variant)) {
      const maxPip = variant === 'tri7' ? 7 : (variant === 'tri6' ? 6 : 5);
      let idx = 0;
      for (let a = 0; a <= maxPip; a++) {
        for (let b = a; b <= maxPip; b++) {
          for (let c = b; c <= maxPip; c++) {
            tiles.push({ id: `dt${maxPip}-${idx++}-${a}-${b}-${c}`, sides: [a, b, c] });
          }
        }
      }
      return tiles;
    }
    const maxPip = variant === 'double9' ? 9 : 6;
    for (let a = 0; a <= maxPip; a++) {
      for (let b = a; b <= maxPip; b++) {
        tiles.push({ id: `d${maxPip}-${a}-${b}`, a, b });
      }
    }
    return tiles;
  }

  function getDominoTilePipSum(tile) {
    if (tile.sides) return tile.sides.reduce((acc, v) => acc + v, 0);
    return tile.a + tile.b;
  }

  function getDominoOpeningRank(tile) {
    if (tile.sides) {
      const [a, b, c] = [...tile.sides].sort((x, y) => y - x);
      const isTriple = (a === b && b === c);
      const isDouble = (a === b || b === c);
      const sum = a + b + c;
      const tier = isTriple ? 20000 : (isDouble ? 10000 : 0);
      return tier + sum * 100 + a * 10 + b;
    }
    const hi = Math.max(tile.a, tile.b);
    const lo = Math.min(tile.a, tile.b);
    const isDouble = (tile.a === tile.b);
    return (isDouble ? 10000 : 0) + (hi + lo) * 100 + hi * 10 + lo;
  }

  function triKey(q, r) { return `${q},${r}`; }
  function isTriUp(q, r) { return ((q + r) & 1) === 0; }

  function getTriCorners(q, r) {
    if (isTriUp(q, r)) {
      return [
        { corner: 0, x: q,     y: r },
        { corner: 1, x: q - 1, y: r + 1 },
        { corner: 2, x: q + 1, y: r + 1 }
      ];
    }
    return [
      { corner: 0, x: q + 1, y: r },
      { corner: 1, x: q - 1, y: r },
      { corner: 2, x: q,     y: r + 1 }
    ];
  }

  function getTriNeighbors(q, r) {
    if (isTriUp(q, r)) {
      return [
        { side: 0, nq: q - 1, nr: r, oppSide: 0 },
        { side: 1, nq: q + 1, nr: r, oppSide: 1 },
        { side: 2, nq: q, nr: r + 1, oppSide: 2 }
      ];
    }
    return [
      { side: 0, nq: q + 1, nr: r, oppSide: 0 },
      { side: 1, nq: q - 1, nr: r, oppSide: 1 },
      { side: 2, nq: q, nr: r - 1, oppSide: 2 }
    ];
  }

  function getTriCenter(q, r) {
    return {
      x: q * TRI_COL_STEP,
      y: (r + 0.5) * TRI_ROW_STEP
    };
  }

  function getTriRotations(sides) {
    const [a, b, c] = sides;
    return [[a, b, c], [b, c, a], [c, a, b]];
  }

  function getTriOpenEdges(board) {
    const edges = [];
    const seen = new Set();
    for (const key of Object.keys(board)) {
      const node = board[key];
      for (const n of getTriNeighbors(node.q, node.r)) {
        const nk = triKey(n.nq, n.nr);
        if (board[nk] || seen.has(nk)) continue;
        seen.add(nk);
        const cornerMap = new Map();
        const candCorners = getTriCorners(n.nq, n.nr);
        for (const existingKey of Object.keys(board)) {
          const nb = board[existingKey];
          const nbCorners = getTriCorners(nb.q, nb.r);
          for (const cc of candCorners) {
            for (const nc of nbCorners) {
              if (cc.x === nc.x && cc.y === nc.y) {
                cornerMap.set(cc.corner, nb.sides[nc.corner]);
              }
            }
          }
        }
        const cornerReqs = Array.from(cornerMap.entries()).map(([corner, value]) => ({ corner, value }));
        if (cornerReqs.length > 0) edges.push({ q: n.nq, r: n.nr, cornerReqs });
      }
    }
    return edges;
  }

  function findAllTriPlacementsForTile(tile, board) {
    if (Object.keys(board).length === 0) {
      return [{ q: 0, r: 0, sides: [...tile.sides], matches: 0, joinedVal: null, score: 0 }];
    }
    const openSpots = getTriOpenEdges(board);
    const placements = [];
    for (const spot of openSpots) {
      const seenRots = new Set();
      for (const rot of getTriRotations(tile.sides)) {
        const rotKey = rot.join(',');
        if (seenRots.has(rotKey)) continue;
        seenRots.add(rotKey);
        let ok = true;
        for (const req of spot.cornerReqs) {
          if (rot[req.corner] !== req.value) { ok = false; break; }
        }
        if (ok) {
          const score = spot.cornerReqs.length * 10 - (Math.abs(spot.q) + Math.abs(spot.r)) * 0.1;
          placements.push({
            q: spot.q, r: spot.r, sides: rot,
            matches: spot.cornerReqs.length,
            joinedVal: spot.cornerReqs[0].value,
            score
          });
        }
      }
    }
    placements.sort((a, b) => b.score - a.score);
    return placements;
  }

  function findTriPlacementForTile(tile, board) {
    const all = findAllTriPlacementsForTile(tile, board);
    return all.length > 0 ? all[0] : null;
  }

  function renderTriTileSVG(sides, fill = '#f8f4e6', stroke = '#334155', matchGlow = null) {
    const [s0, s1, s2] = sides;
    const textStyle = 'font-family:"Segoe UI",system-ui,-apple-system,sans-serif;font-size:19px;font-weight:800;fill:#0f172a;';
    const glowStroke = matchGlow ? '#22c55e' : stroke;
    const glowWidth = matchGlow ? '3.5' : '2.2';
    return `<svg class="domino-tri-svg" viewBox="0 0 104 92" xmlns="http://www.w3.org/2000/svg">
      <polygon points="52,5 99,86 5,86" fill="${fill}" stroke="${glowStroke}" stroke-width="${glowWidth}" stroke-linejoin="round"/>
      <circle cx="52" cy="59" r="3.8" fill="#d4af37" stroke="#78350f" stroke-width="1"/>
      <text x="52" y="35" text-anchor="middle" dominant-baseline="central" style="${textStyle}">${s0}</text>
      <text x="31" y="72" text-anchor="middle" dominant-baseline="central" style="${textStyle}">${s1}</text>
      <text x="73" y="72" text-anchor="middle" dominant-baseline="central" style="${textStyle}">${s2}</text>
    </svg>`;
  }

  function renderTriMeshTileSVG(sides, up, fill = '#f8f4e6', stroke = '#334155', matchGlow = null, isGhost = false) {
    const pts = up ? '42,3 81,71 3,71' : '3,3 81,3 42,71';
    const textStyle = isGhost
      ? 'font-family:"Segoe UI",system-ui,-apple-system,sans-serif;font-size:15px;font-weight:800;fill:#bbf7d0;'
      : 'font-family:"Segoe UI",system-ui,-apple-system,sans-serif;font-size:15px;font-weight:800;fill:#0f172a;';
    const glowStroke = isGhost ? '#22c55e' : (matchGlow ? '#facc15' : stroke);
    const glowWidth = isGhost ? '2.8' : (matchGlow ? '3.2' : '2');
    const dashAttr = isGhost ? ' stroke-dasharray="5,3"' : '';
    const p0 = up ? { x: 42, y: 24 } : { x: 64, y: 15 };
    const p1 = up ? { x: 20, y: 59 } : { x: 20, y: 15 };
    const p2 = up ? { x: 64, y: 59 } : { x: 42, y: 50 };
    const pinY = up ? 48 : 26;
    return `<svg class="domino-tri-svg" viewBox="0 0 84 74" xmlns="http://www.w3.org/2000/svg">
      <polygon points="${pts}" fill="${fill}" stroke="${glowStroke}" stroke-width="${glowWidth}"${dashAttr} stroke-linejoin="round"/>
      ${isGhost ? '' : `<circle cx="42" cy="${pinY}" r="3" fill="#d4af37" stroke="#78350f" stroke-width="0.8"/>`}
      <text x="${p0.x}" y="${p0.y}" text-anchor="middle" dominant-baseline="central" style="${textStyle}">${sides[0]}</text>
      <text x="${p1.x}" y="${p1.y}" text-anchor="middle" dominant-baseline="central" style="${textStyle}">${sides[1]}</text>
      <text x="${p2.x}" y="${p2.y}" text-anchor="middle" dominant-baseline="central" style="${textStyle}">${sides[2]}</text>
    </svg>`;
  }

  function getTx() {
    const es = isEs();
    return {
      es,
      variants: {
        classic6: es ? '🁣 Dominó Clásico (0–6)' : '🁣 Classic Domino (0–6)',
        double9:  es ? '🁣 Doble-9 (0–9)' : '🁣 Double-9 (0–9)',
        tri5:     es ? '▲ Triominó (0–5)' : '▲ Triomino (0–5)',
        tri6:     es ? '▲ Triominó (0–6)' : '▲ Triomino (0–6)',
        tri7:     es ? '▲ Triominó (0–7)' : '▲ Triomino (0–7)'
      },
      you: es ? 'Tú' : 'You',
      boneyard: (n) => es ? `Pozo (${n})` : `Boneyard (${n})`,
      draw: (n) => es ? `🁢 Robar (${n})` : `🁢 Draw (${n})`,
      pass: es ? '⏭ Pasar' : '⏭ Pass',
      hand: (n) => es ? `TU MANO (${n} FICHAS)` : `YOUR HAND (${n} TILES)`,
      endsFree: es ? 'Extremos: libre' : 'Ends: open',
      endsVal: (l, r) => es ? `Extremos: ${l} ↔ ${r}` : `Ends: ${l} ↔ ${r}`,
      openStart: es ? 'Lados libres: inicio' : 'Open edges: start',
      openCount: (n) => es ? `Lados libres: ${n}` : `Open edges: ${n}`,
      emptyTable: es ? 'Selecciona una ficha válida de tu mano para iniciar la figura.' : 'Select a valid tile from your hand to start the chain.',
      tileWord: (n) => es ? (n === 1 ? 'ficha' : 'fichas') : (n === 1 ? 'tile' : 'tiles'),
      openingYou: es ? 'Salida obligatoria • Juega la ficha más alta' : 'Opening move • Play highest tile',
      turnPlay: es ? 'Tu turno • Elige una ficha' : 'Your turn • Pick a tile',
      turnPlayRadar: es ? 'Tu turno • Rojo: izq • Azul: der' : 'Your turn • Red: left • Blue: right',
      chooseSide: es ? 'Elige lado: ← / →, arrastra o toca en la mesa' : 'Pick side: ← / →, drag, or tap on table',
      invalidTile: es ? 'Esa ficha no encaja en ningún extremo' : 'That tile does not match either end',
      invalidSpot: es ? 'Ahí no encaja esa ficha' : 'That tile does not fit there',
      turnDraw: es ? 'Tu turno • Roba del pozo' : 'Your turn • Draw from boneyard',
      turnPass: es ? 'Tu turno • Pasa turno' : 'Your turn • Pass turn',
      placeSpotTitle: es ? 'Toca aquí para colocar tu ficha' : 'Click here to place your tile',
      newBtn: es ? '↻ Nueva partida' : '↻ New game',
      closeBtn: es ? '✕ Cerrar y ver tablero' : '✕ Close & view board'
    };
  }

  function create() {
    let stageEl = null;
    let abortCtrl = null;
    let aiTimer = null;
    let turnBannerTimer = null;
    let lastAnnouncedTurn = null;
    let endData = null;
    let endOverlayDismissed = false;
    let oppCount = 1;
    let radarEnabled = false;
    let showSpotsEnabled = false;
    let dragState = null;
    let lastTriLayout = null;
    let invalidMsgTimer = null;
    let invalidMsg = '';

    let dominoState = {
      variant: 'classic6',
      oppCount: 1,
      turnOrder: ['player', 'ai1'],
      playerHand: [],
      aiHands: {},
      boneyard: [],
      chain: [],
      leftEnd: null,
      rightEnd: null,
      turn: 'player',
      passes: 0,
      over: false,
      moves: [],
      lastJoinedId: null,
      lastJoinedValue: null,
      triBoard: {},
      selectedTriTileIndex: null,
      selectedRectTileIndex: null,
      openingTileId: null
    };

    function hideTurnBanner() {
      const el = qs('dmTurnBanner');
      if (el) el.classList.remove('show');
      if (turnBannerTimer) { clearTimeout(turnBannerTimer); turnBannerTimer = null; }
    }

    function clearTimers() {
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      hideTurnBanner();
      if (invalidMsgTimer) { clearTimeout(invalidMsgTimer); invalidMsgTimer = null; }
      cleanupDrag();
    }

    function flashInvalidMsg(msg) {
      invalidMsg = msg;
      if (invalidMsgTimer) clearTimeout(invalidMsgTimer);
      invalidMsgTimer = setTimeout(() => {
        invalidMsg = '';
        invalidMsgTimer = null;
        const stEl = qs('dmStatusText');
        if (stEl && !dominoState.over && dominoState.turn === 'player') {
          renderDominoAll();
        }
      }, 900);
      const stEl = qs('dmStatusText');
      if (stEl) stEl.textContent = msg;
    }

    function getTileSides(tile) {
      if (isTriVariant(dominoState.variant)) {
        const ok = canPlayDominoTile(tile);
        return { left: ok, right: false, count: ok ? 1 : 0 };
      }
      if (dominoState.chain.length === 0) {
        const ok = !dominoState.openingTileId || tile.id === dominoState.openingTileId;
        return { left: ok, right: false, count: ok ? 1 : 0 };
      }
      const left = tile.a === dominoState.leftEnd || tile.b === dominoState.leftEnd;
      const right = tile.a === dominoState.rightEnd || tile.b === dominoState.rightEnd;
      return { left, right, count: (left ? 1 : 0) + (right ? 1 : 0) };
    }

    function cleanupDrag() {
      if (dragState && dragState.ghost && dragState.ghost.parentNode) {
        dragState.ghost.parentNode.removeChild(dragState.ghost);
      }
      if (dragState && dragState.originEl) {
        dragState.originEl.classList.remove('dragging-origin');
      }
      dragState = null;
    }

    function updateRadarButtonUI() {
      const btn = qs('btnDominoRadar');
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(radarEnabled));
      btn.classList.toggle('active', radarEnabled);
      btn.textContent = radarEnabled ? '📡 Radar: ON' : '📡 Radar: OFF';
    }

    function updateSpotsButtonUI() {
      const btn = qs('btnDominoSpots');
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(showSpotsEnabled));
      btn.classList.toggle('active', showSpotsEnabled);
      btn.textContent = showSpotsEnabled ? '🎯 Show Spots: ON' : '🎯 Show Spots: OFF';
    }

    function getActorLabel(who, withEmoji = false) {
      if (who === 'player') return withEmoji ? `⭐ ${getTx().you}` : getTx().you;
      const m = /^ai(\d+)$/.exec(who);
      if (m) {
        const idx = parseInt(m[1], 10) - 1;
        return withEmoji ? (BOT_LABELS[idx] || `🤖 AI ${idx + 1}`) : (BOT_NAMES[idx] || `AI ${idx + 1}`);
      }
      return who;
    }

    function getNextTurn(current) {
      const order = dominoState.turnOrder || ['player', 'ai1'];
      const idx = order.indexOf(current);
      return order[(idx + 1) % order.length];
    }

    function getHand(who) {
      if (who === 'player') return dominoState.playerHand;
      return (dominoState.aiHands && dominoState.aiHands[who]) || [];
    }

    function canPlayDominoTile(tile) {
      if (dominoState.chain.length === 0) {
        if (dominoState.openingTileId) return tile.id === dominoState.openingTileId;
        return true;
      }
      if (!isTriVariant(dominoState.variant)) {
        return tile.a === dominoState.leftEnd || tile.b === dominoState.leftEnd ||
               tile.a === dominoState.rightEnd || tile.b === dominoState.rightEnd;
      }
      return findTriPlacementForTile(tile, dominoState.triBoard || {}) !== null;
    }

    function findOpeningTurn() {
      const order = dominoState.turnOrder || ['player', 'ai1'];
      let bestWho = 'player';
      let bestTileId = null;
      let bestRank = -1;
      for (const who of order) {
        for (const tile of getHand(who)) {
          const rank = getDominoOpeningRank(tile);
          if (rank > bestRank) { bestRank = rank; bestWho = who; bestTileId = tile.id; }
        }
      }
      return { who: bestWho, tileId: bestTileId };
    }

    function flashTurnBanner(turnKey) {
      const el = qs('dmTurnBanner');
      if (!el || dominoState.over) return;
      const es = isEs();
      const isPlayer = turnKey === 'player';
      if (isPlayer) {
        el.textContent = es ? '⭐ TU TURNO' : '⭐ YOUR TURN';
      } else {
        const lbl = getActorLabel(turnKey, true);
        el.textContent = es ? `TURNO DE ${lbl.toUpperCase()}` : `${lbl.toUpperCase()} TURN`;
      }
      el.classList.toggle('player', isPlayer);
      el.classList.add('show');
      if (turnBannerTimer) clearTimeout(turnBannerTimer);
      turnBannerTimer = setTimeout(() => {
        el.classList.remove('show');
        turnBannerTimer = null;
      }, 750);
    }

    function initDominoGame(opts = {}) {
      clearTimers();
      endData = null;
      endOverlayDismissed = false;
      radarEnabled = false;
      showSpotsEnabled = false;
      invalidMsg = '';
      updateRadarButtonUI();
      updateSpotsButtonUI();
      lastAnnouncedTurn = null;
      const rawVar = opts.mode || opts.variant || dominoState.variant;
      const variant = rawVar === 'random'
        ? VARIANTS[Math.floor(Math.random() * VARIANTS.length)]
        : normalizeVariant(rawVar);
      if (opts.opponents) {
        oppCount = opts.opponents === 'random'
          ? (1 + Math.floor(Math.random() * 9))
          : Math.min(9, Math.max(1, Number(opts.opponents) || 1));
      }

      const isTri = isTriVariant(variant);
      const isDouble9 = variant === 'double9';
      const deck = shuffleArray(createDominoDeck(variant));
      const totalPlayers = 1 + oppCount;
      let handSize;
      if (variant === 'tri7') handSize = oppCount >= 7 ? 7 : (oppCount >= 5 ? 10 : (oppCount >= 3 ? 12 : 16));
      else if (variant === 'tri6') handSize = oppCount >= 7 ? 6 : (oppCount >= 5 ? 8 : (oppCount >= 3 ? 10 : 12));
      else if (isTri) handSize = oppCount >= 7 ? 5 : (oppCount >= 5 ? 6 : (oppCount === 3 ? 7 : 9));
      else if (isDouble9) handSize = oppCount >= 7 ? 5 : (oppCount >= 5 ? 6 : (oppCount >= 3 ? 9 : 10));
      else handSize = Math.max(2, Math.floor((deck.length - 4) / totalPlayers));

      const aiIds = Array.from({ length: oppCount }, (_, idx) => `ai${idx + 1}`);
      const aiHands = {};
      for (const id of aiIds) aiHands[id] = deck.splice(0, handSize);

      dominoState = {
        variant,
        oppCount,
        turnOrder: ['player', ...aiIds],
        playerHand: deck.splice(0, handSize),
        aiHands,
        boneyard: deck,
        chain: [],
        leftEnd: null,
        rightEnd: null,
        turn: 'player',
        passes: 0,
        over: false,
        moves: [],
        lastJoinedId: null,
        lastJoinedValue: null,
        triBoard: {},
        selectedTriTileIndex: null,
        selectedRectTileIndex: null,
        openingTileId: null
      };

      const opening = findOpeningTurn();
      dominoState.turn = opening.who;
      dominoState.openingTileId = opening.tileId;

      if (App.core.timer && typeof App.core.timer.resetTimer === 'function') {
        App.core.timer.resetTimer();
      }
      renderDominoAll();
      if (dominoState.turn !== 'player') {
        aiTimer = setTimeout(runDominoAITurn, 1000);
      }
    }

    function finishDominoRound(title, reason) {
      dominoState.over = true;
      clearTimers();
      const pills = [];
      for (const who of dominoState.turnOrder) {
        const h = getHand(who);
        const sum = h.reduce((acc, t) => acc + getDominoTilePipSum(t), 0);
        pills.push(`${getActorLabel(who, true)}: ${sum} pts (${h.length})`);
      }
      endData = { title, reason, pills };
      if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
        App.core.timer.completeTimerIfRunning();
      }
      renderDominoAll();
    }

    function placeDominoTile(who, tileIndex, explicitPlacement = null) {
      if (dominoState.over) return;
      if (who === 'player' && App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      const hand = getHand(who);
      const tile = hand[tileIndex];
      if (!tile || !canPlayDominoTile(tile)) return;

      hand.splice(tileIndex, 1);
      if (!isTriVariant(dominoState.variant)) {
        const canLeft = tile.a === dominoState.leftEnd || tile.b === dominoState.leftEnd;
        const canRight = tile.a === dominoState.rightEnd || tile.b === dominoState.rightEnd;
        if (dominoState.chain.length === 0) {
          dominoState.leftEnd = tile.a;
          dominoState.rightEnd = tile.b;
          dominoState.chain.push({ ...tile, flip: false });
        } else {
          let chosenSide = (explicitPlacement === 'left' || explicitPlacement === 'right') ? explicitPlacement : null;
          if (chosenSide === 'left' && !canLeft) chosenSide = null;
          if (chosenSide === 'right' && !canRight) chosenSide = null;
          if (!chosenSide) chosenSide = canLeft ? 'left' : 'right';

          if (chosenSide === 'left') {
            const matchA = tile.a === dominoState.leftEnd;
            dominoState.leftEnd = matchA ? tile.b : tile.a;
            dominoState.chain.unshift({ ...tile, flip: matchA });
          } else {
            const matchB = tile.b === dominoState.rightEnd;
            dominoState.rightEnd = matchB ? tile.a : tile.b;
            dominoState.chain.push({ ...tile, flip: matchB });
          }
        }
        dominoState.selectedRectTileIndex = null;
        dominoState.lastJoinedId = tile.id;
        dominoState.moves.push(`${getActorLabel(who)}: [${tile.a}|${tile.b}]`);
      } else {
        if (!dominoState.triBoard) dominoState.triBoard = {};
        const placement = explicitPlacement || findTriPlacementForTile(tile, dominoState.triBoard);
        if (!placement) return;
        dominoState.selectedTriTileIndex = null;
        const node = { id: tile.id, q: placement.q, r: placement.r, sides: placement.sides, joinedVal: placement.joinedVal };
        dominoState.triBoard[triKey(node.q, node.r)] = node;
        dominoState.chain.push(node);
        dominoState.lastJoinedId = tile.id;
        dominoState.lastJoinedValue = placement.joinedVal;
        dominoState.moves.push(`${getActorLabel(who)}: <${node.sides.join('/')}>`);
      }

      dominoState.openingTileId = null;
      dominoState.passes = 0;
      if (hand.length === 0) {
        const es = isEs();
        const winnerLbl = getActorLabel(who);
        if (who === 'player' && App.core.fireworks) App.core.fireworks.startCelebration();
        finishDominoRound(
          who === 'player' ? (es ? '🏆 ¡Ganaste!' : '🏆 You won!') : (es ? `🤖 ¡Ganó ${winnerLbl}!` : `🤖 ${winnerLbl} won!`),
          who === 'player' ? (es ? 'Te quedaste sin fichas primero.' : 'You ran out of tiles first.') : (es ? `${winnerLbl} se quedó sin fichas primero.` : `${winnerLbl} ran out of tiles first.`)
        );
        return;
      }
      dominoState.turn = getNextTurn(who);
      renderDominoAll();
      if (dominoState.turn !== 'player') aiTimer = setTimeout(runDominoAITurn, 1000);
    }

    function drawDominoFor(who) {
      if (dominoState.over || dominoState.turn !== who || dominoState.boneyard.length === 0) return;
      if (who === 'player' && App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      getHand(who).push(dominoState.boneyard.pop());
      dominoState.moves.push(`${getActorLabel(who)} drew`);
      renderDominoAll();
    }

    function passDominoTurn(who) {
      if (dominoState.over || dominoState.turn !== who) return;
      dominoState.passes++;
      dominoState.moves.push(`${getActorLabel(who)} passed`);
      const totalPlayers = dominoState.turnOrder.length;
      if (dominoState.passes >= totalPlayers && dominoState.boneyard.length === 0) {
        const es = isEs();
        let bestWho = 'player';
        let bestSum = Infinity;
        let tie = false;
        for (const p of dominoState.turnOrder) {
          const s = getHand(p).reduce((acc, t) => acc + getDominoTilePipSum(t), 0);
          if (s < bestSum) { bestSum = s; bestWho = p; tie = false; }
          else if (s === bestSum) tie = true;
        }
        const title = tie
          ? (es ? '🤝 ¡Empate por cierre!' : '🤝 Draw (blocked)!')
          : (bestWho === 'player' ? (es ? '🏆 ¡Ganaste por cierre!' : '🏆 You won (blocked)!') : (es ? `🤖 ¡Ganó ${getActorLabel(bestWho)}!` : `🤖 ${getActorLabel(bestWho)} won!`));
        finishDominoRound(title, es ? 'Juego trancado sin jugadas posibles.' : 'Blocked game with no valid moves.');
        return;
      }
      dominoState.turn = getNextTurn(who);
      renderDominoAll();
      if (dominoState.turn !== 'player') aiTimer = setTimeout(runDominoAITurn, 1000);
    }

    function runDominoAITurn() {
      aiTimer = null;
      if (dominoState.over || App.state.activeGame !== 'domino' || dominoState.turn === 'player') return;
      const who = dominoState.turn;
      const hand = getHand(who);
      let idx = hand.findIndex(t => canPlayDominoTile(t));
      while (idx === -1 && dominoState.boneyard.length > 0) {
        hand.push(dominoState.boneyard.pop());
        idx = hand.findIndex(t => canPlayDominoTile(t));
      }
      if (idx !== -1) placeDominoTile(who, idx);
      else passDominoTurn(who);
    }

    function buildMarkup() {
      if (!stageEl) return;
      const tx = getTx();
      stageEl.innerHTML = `
        <div class="domino-wrap" id="dominoWrap">
          <div class="domino-topbar">
            <div class="domino-ai-chips" id="dmAiChips"></div>
            <div class="domino-status-pill">
              <span class="domino-status-dot" id="dmStatusDot"></span>
              <span id="dmStatusText"></span>
            </div>
          </div>
          <div class="domino-table" id="dmTable"></div>
          <div class="domino-bottom-row">
            <div class="domino-controls-side">
              <button type="button" class="dm-draw-btn" id="dmDrawBtn">${tx.draw(0)}</button>
              <button type="button" class="dm-pass-btn" id="dmPassBtn">${tx.pass}</button>
            </div>
            <div class="domino-hand-bar" id="dmPlayerBar">
              <div class="domino-hand-label">
                <span id="dmPlayerLbl">${tx.hand(0)}</span>
                <span id="dmEndsLbl">${tx.endsFree}</span>
              </div>
              <div class="domino-hand-tiles" id="dmPlayerHand"></div>
            </div>
          </div>
          <div class="domino-turn-banner" id="dmTurnBanner" role="status" aria-live="polite"></div>
          <div class="domino-end-overlay" id="dmEndOverlay" style="display:none;">
            <div class="domino-end-box">
              <div class="domino-end-title" id="dmEndTitle"></div>
              <div class="domino-end-msg" id="dmEndMsg"></div>
              <div class="domino-score-pills" id="dmEndPills"></div>
              <div class="domino-end-actions">
                <button type="button" class="domino-btn-new" id="dmEndNewBtn">${tx.newBtn}</button>
                <button type="button" class="domino-btn-close" id="dmEndCloseBtn">${tx.closeBtn}</button>
              </div>
            </div>
          </div>
        </div>
      `;
      const sig = abortCtrl ? { signal: abortCtrl.signal } : undefined;
      qs('dmDrawBtn')?.addEventListener('click', () => drawDominoFor('player'), sig);
      qs('dmPassBtn')?.addEventListener('click', () => passDominoTurn('player'), sig);
      qs('dmEndNewBtn')?.addEventListener('click', () => initDominoGame({ variant: dominoState.variant }), sig);
      qs('dmEndCloseBtn')?.addEventListener('click', () => {
        endOverlayDismissed = true;
        const endOv = qs('dmEndOverlay');
        if (endOv) endOv.style.display = 'none';
      }, sig);
      qs('dominoModeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'domino') return;
        initDominoGame({ mode: e.target.value || 'classic6' });
      }, sig);
      qs('dominoOpponentsSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'domino') return;
        initDominoGame({ variant: dominoState.variant, opponents: e.target.value || 'random' });
      }, sig);
      qs('btnDominoRadar')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'domino') return;
        radarEnabled = !radarEnabled;
        updateRadarButtonUI();
        renderDominoAll();
      }, sig);
      qs('btnDominoSpots')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'domino') return;
        showSpotsEnabled = !showSpotsEnabled;
        updateSpotsButtonUI();
        renderDominoAll();
      }, sig);
      document.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'domino' || dominoState.over || dominoState.turn !== 'player') return;
        if (isTriVariant(dominoState.variant)) {
          const isArrow = e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight';
          if (e.key === 'Escape') {
            if (dominoState.selectedTriTileIndex !== null) {
              e.preventDefault();
              dominoState.selectedTriTileIndex = null;
              renderDominoAll();
            }
            return;
          }
          if (!isArrow && e.key !== 'Enter' && e.key !== ' ') return;

          let targetIdx = dominoState.selectedTriTileIndex;
          if (targetIdx === null || targetIdx === undefined) {
            if (dominoState.chain.length === 0) {
              const openIdx = dominoState.playerHand.findIndex(t => canPlayDominoTile(t));
              if (openIdx !== -1) {
                e.preventDefault();
                placeDominoTile('player', openIdx, { q: 0, r: 0, sides: [...dominoState.playerHand[openIdx].sides], matches: 0, joinedVal: null });
              }
              return;
            }
            const playableIdxs = [];
            dominoState.playerHand.forEach((t, idx) => {
              if (canPlayDominoTile(t)) playableIdxs.push(idx);
            });
            if (playableIdxs.length === 1) targetIdx = playableIdxs[0];
            else return;
          }

          const tile = dominoState.playerHand[targetIdx];
          if (!tile) return;
          if (dominoState.chain.length === 0) {
            e.preventDefault();
            placeDominoTile('player', targetIdx, { q: 0, r: 0, sides: [...tile.sides], matches: 0, joinedVal: null });
            return;
          }
          const spots = findAllTriPlacementsForTile(tile, dominoState.triBoard || {});
          if (spots.length === 0) return;

          if (e.key === 'Enter' || e.key === ' ' || spots.length === 1) {
            e.preventDefault();
            placeDominoTile('player', targetIdx, spots[0]);
            return;
          }

          // Pick the valid spot furthest in the pressed arrow direction
          let bestSpot = spots[0];
          let bestVal = -Infinity;
          for (const s of spots) {
            const c = getTriCenter(s.q, s.r);
            const val = e.key === 'ArrowLeft' ? -c.x
                      : e.key === 'ArrowRight' ? c.x
                      : e.key === 'ArrowUp' ? -c.y
                      : c.y;
            if (val > bestVal) { bestVal = val; bestSpot = s; }
          }
          e.preventDefault();
          placeDominoTile('player', targetIdx, bestSpot);
          return;
        }
        const selIdx = dominoState.selectedRectTileIndex;
        if (selIdx !== null && selIdx !== undefined) {
          const tile = dominoState.playerHand[selIdx];
          if (!tile) return;
          const sides = getTileSides(tile);
          if (e.key === 'ArrowLeft' && sides.left) {
            e.preventDefault();
            placeDominoTile('player', selIdx, 'left');
          } else if (e.key === 'ArrowRight' && sides.right) {
            e.preventDefault();
            placeDominoTile('player', selIdx, 'right');
          } else if (e.key === 'Escape') {
            e.preventDefault();
            dominoState.selectedRectTileIndex = null;
            renderDominoAll();
          }
          return;
        }
        // No tile selected: if ArrowLeft/ArrowRight has exactly 1 matching tile in hand, play it!
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const side = e.key === 'ArrowLeft' ? 'left' : 'right';
          const matches = [];
          dominoState.playerHand.forEach((tile, idx) => {
            const sides = getTileSides(tile);
            if (sides[side]) matches.push(idx);
          });
          if (matches.length === 1) {
            e.preventDefault();
            placeDominoTile('player', matches[0], side);
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          if (dominoState.chain.length === 0) {
            const openIdx = dominoState.playerHand.findIndex(t => canPlayDominoTile(t));
            if (openIdx !== -1) {
              e.preventDefault();
              placeDominoTile('player', openIdx);
            }
          } else {
            const playable = [];
            dominoState.playerHand.forEach((tile, idx) => {
              const sides = getTileSides(tile);
              if (sides.count > 0) playable.push({ idx, sides });
            });
            if (playable.length === 1 && playable[0].sides.count === 1) {
              e.preventDefault();
              placeDominoTile('player', playable[0].idx, playable[0].sides.left ? 'left' : 'right');
            }
          }
        }
      }, sig);
    }

    function syncTopbarControls() {
      const tx = getTx();
      const modeSel = qs('dominoModeSelect');
      if (modeSel) {
        const curVal = modeSel.value === 'random' ? 'random' : dominoState.variant;
        const labels = {
          random: tx.es ? '❓ Al azar' : '❓ Random',
          classic6: tx.variants.classic6,
          double9: tx.variants.double9,
          tri5: tx.variants.tri5,
          tri6: tx.variants.tri6,
          tri7: tx.variants.tri7
        };
        Array.from(modeSel.options).forEach(opt => {
          if (labels[opt.value]) opt.textContent = labels[opt.value];
        });
        if (App.state.activeGame === 'domino' && modeSel.value !== 'random') {
          modeSel.value = curVal;
        }
      }
      const oppSel = qs('dominoOpponentsSelect');
      if (oppSel) {
        Array.from(oppSel.options).forEach(opt => {
          if (opt.value === 'random') opt.textContent = tx.es ? '❓ Al azar' : '❓ Random';
          else {
            const n = Number(opt.value);
            opt.textContent = tx.es ? `${n} ${n === 1 ? 'IA' : 'IAs'}` : `${n} ${n === 1 ? 'AI' : 'AIs'}`;
          }
        });
        if (App.state.activeGame === 'domino' && oppSel.value !== 'random') {
          oppSel.value = String(dominoState.oppCount);
        }
      }
      const diffLbl = qs('difficultyLabel');
      if (diffLbl && App.state.activeGame === 'domino') {
        diffLbl.textContent = tx.es ? 'Oponentes:' : 'Opponents:';
      }
    }

    function buildSnakeBoard(tableEl) {
      const LONG = 92;
      const SHORT = 56;
      const GAP = 2;
      const PAD = 14;
      const DROP_W = 62;
      const DROP_H = 56;
      const tableW = Math.max(260, (tableEl.clientWidth || 900) - 20);
      const tableH = Math.max(180, (tableEl.clientHeight || 420) - 20);
      // Reserve space on both sides for drop zones so the snake wraps before overflowing
      const horizReserve = DROP_W * 2 + PAD * 2 + 24;
      const availW = Math.max(LONG * 3, tableW - horizReserve);
      const maxRowX = availW;

      const placed = [];
      let rowY = 0;       // midline Y of the current horizontal row
      let dir = 1;        // 1 = left->right, -1 = right->left
      let cursorX = 0;    // next edge X (left edge if dir=1, right edge if dir=-1)
      let rowMinY = -LONG / 2;
      let rowMaxY = LONG / 2;
      let prevPlaced = null;

      for (let i = 0; i < dominoState.chain.length; i++) {
        const tile = dominoState.chain[i];
        const v1 = tile.flip ? tile.b : tile.a;
        const v2 = tile.flip ? tile.a : tile.b;
        const isDouble = tile.a === tile.b;

        const w = isDouble ? SHORT : LONG;
        const h = isDouble ? LONG : SHORT;

        const wouldOverflow = prevPlaced && (
          dir === 1 ? (cursorX + w > maxRowX) : (cursorX - w < 0)
        );

        if (wouldOverflow) {
          // Place this tile vertically as the elbow/turn piece connecting the previous row to the next
          const turnW = SHORT;
          const turnH = LONG;
          const turnX = dir === 1
            ? (prevPlaced.x + prevPlaced.w - turnW)
            : prevPlaced.x;
          const turnY = Math.max(prevPlaced.y + prevPlaced.h, rowY + SHORT / 2) + GAP;

          const turnItem = {
            tile,
            v1, // top half touches the previous row's end
            v2, // bottom half touches the next row's start
            x: turnX,
            y: turnY,
            w: turnW,
            h: turnH,
            vertical: true,
            isDouble,
            isTurn: true,
            dir,
            rowY: turnY + turnH / 2
          };
          placed.push(turnItem);

          // Switch direction and start next row directly below the turn tile
          dir = -dir;
          rowY = turnY + turnH + GAP + SHORT / 2;
          rowMinY = turnY + turnH + GAP;
          rowMaxY = rowY + LONG / 2;
          cursorX = dir === 1 ? turnX : (turnX + turnW);
          prevPlaced = turnItem;
          continue;
        }

        const x = dir === 1 ? cursorX : (cursorX - w);
        const y = rowY - h / 2;
        const item = {
          tile,
          v1: dir === 1 ? v1 : v2,
          v2: dir === 1 ? v2 : v1,
          x,
          y,
          w,
          h,
          vertical: isDouble,
          isDouble,
          isTurn: false,
          dir,
          rowY
        };
        placed.push(item);
        rowMinY = Math.min(rowMinY, y);
        rowMaxY = Math.max(rowMaxY, y + h);
        cursorX = dir === 1 ? (x + w + GAP) : (x - GAP);
        prevPlaced = item;
      }

      // Compute drop zones for left and right ends when player can act
      const isPlayerTurn = !dominoState.over && dominoState.turn === 'player' && dominoState.chain.length > 0;
      const activeIdx = dragState ? dragState.tileIndex : dominoState.selectedRectTileIndex;
      const activeTile = (isPlayerTurn && activeIdx !== null && activeIdx !== undefined)
        ? dominoState.playerHand[activeIdx]
        : null;
      const activeSides = activeTile ? getTileSides(activeTile) : null;
      const showZones = isPlayerTurn && (activeTile !== null || showSpotsEnabled);

      const zones = [];
      if (showZones && placed.length > 0) {
        const first = placed[0];
        const last = placed[placed.length - 1];
        const leftRect = {
          side: 'left',
          label: `← ${dominoState.leftEnd}`,
          x: first.x - DROP_W - GAP - 2,
          y: (first.rowY ?? (first.y + first.h / 2)) - DROP_H / 2,
          w: DROP_W,
          h: DROP_H
        };
        const rightRect = last.isTurn
          ? {
              side: 'right',
              label: `${dominoState.rightEnd} ↓`,
              x: last.x + (last.w - DROP_W) / 2,
              y: last.y + last.h + GAP + 2,
              w: DROP_W,
              h: DROP_H
            }
          : (last.dir === -1
              ? {
                  side: 'right',
                  label: `← ${dominoState.rightEnd}`,
                  x: last.x - DROP_W - GAP - 2,
                  y: (last.rowY ?? (last.y + last.h / 2)) - DROP_H / 2,
                  w: DROP_W,
                  h: DROP_H
                }
              : {
                  side: 'right',
                  label: `${dominoState.rightEnd} →`,
                  x: last.x + last.w + GAP + 2,
                  y: (last.rowY ?? (last.y + last.h / 2)) - DROP_H / 2,
                  w: DROP_W,
                  h: DROP_H
                });

        if (activeTile) {
          if (activeSides.left) zones.push({ ...leftRect, color: 'green' });
          if (activeSides.right) zones.push({ ...rightRect, color: 'green' });
        } else if (showSpotsEnabled) {
          let handCanLeft = false;
          let handCanRight = false;
          for (const t of dominoState.playerHand) {
            const s = getTileSides(t);
            if (s.left) handCanLeft = true;
            if (s.right) handCanRight = true;
            if (handCanLeft && handCanRight) break;
          }
          if (handCanLeft) zones.push({ ...leftRect, color: 'red' });
          if (handCanRight) zones.push({ ...rightRect, color: 'blue' });
        }
      }

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of [...placed, ...zones]) {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x + p.w);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y + p.h);
      }
      const bw = Math.max(200, Math.ceil(maxX - minX + PAD * 2));
      const bh = Math.max(120, Math.ceil(maxY - minY + PAD * 2));

      const board = document.createElement('div');
      board.className = 'domino-snake-board';
      board.style.width = `${bw}px`;
      board.style.height = `${bh}px`;
      const fitScale = Math.min(1, tableW / bw, tableH / bh);
      if (fitScale < 0.999) {
        board.style.transform = `scale(${fitScale.toFixed(4)})`;
      }

      for (const p of placed) {
        const isLatest = radarEnabled && p.tile.id === dominoState.lastJoinedId;
        const el = document.createElement('div');
        el.className = `domino-tile rect chain-tile${p.vertical ? ' vertical' : ''}${p.isDouble ? ' is-double' : ''}${isLatest ? ' latest-join' : ''}`;
        el.style.left = `${Math.round(p.x - minX + PAD)}px`;
        el.style.top = `${Math.round(p.y - minY + PAD)}px`;
        el.innerHTML = `<span class="domino-half">${p.v1}</span><span class="domino-half">${p.v2}</span>`;
        board.appendChild(el);
      }

      for (const z of zones) {
        const dz = document.createElement('div');
        dz.className = `dm-drop-zone dm-drop-${z.color}`;
        dz.dataset.side = z.side;
        dz.style.left = `${Math.round(z.x - minX + PAD)}px`;
        dz.style.top = `${Math.round(z.y - minY + PAD)}px`;
        dz.textContent = z.label;
        if (activeTile) {
          dz.addEventListener('click', () => {
            if (dominoState.selectedRectTileIndex !== null && dominoState.selectedRectTileIndex !== undefined) {
              placeDominoTile('player', dominoState.selectedRectTileIndex, z.side);
            }
          });
        }
        board.appendChild(dz);
      }
      return board;
    }

    function bindRectTileInteraction(el, tile, i, sides, playable) {
      let startX = 0;
      let startY = 0;
      let moved = false;
      let pointerId = null;

      function getClosestHotSide(clientX, clientY) {
        const tableEl = qs('dmTable');
        if (!tableEl) return null;
        const dzEls = Array.from(tableEl.querySelectorAll('.dm-drop-zone'));
        let bestSide = null;
        let bestDist = Infinity;
        for (const dz of dzEls) {
          const r = dz.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const d = Math.hypot(clientX - cx, clientY - cy);
          if (d < bestDist) { bestDist = d; bestSide = dz.dataset.side; }
        }
        if (!bestSide) {
          const tr = tableEl.getBoundingClientRect();
          const ratio = (clientX - tr.left) / Math.max(1, tr.width);
          if (sides.left && sides.right) bestSide = ratio < 0.5 ? 'left' : 'right';
          else if (sides.left) bestSide = 'left';
          else if (sides.right) bestSide = 'right';
        }
        return bestSide;
      }

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startX = e.clientX;
        startY = e.clientY;
        moved = false;
        pointerId = e.pointerId;
        el.setPointerCapture?.(pointerId);
      });

      el.addEventListener('pointermove', (e) => {
        if (pointerId !== e.pointerId) return;
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (!moved && dist > 10) {
          moved = true;
          if (!playable) {
            flashInvalidMsg(getTx().invalidTile);
            return;
          }
          const ghost = document.createElement('div');
          ghost.className = 'dm-drag-ghost';
          ghost.innerHTML = `<span class="domino-half">${tile.a}</span><span class="domino-half">${tile.b}</span>`;
          ghost.style.left = `${e.clientX}px`;
          ghost.style.top = `${e.clientY}px`;
          document.body.appendChild(ghost);
          el.classList.add('dragging-origin');
          dragState = { tileIndex: i, tile, ghost, originEl: el };
          renderRectSnakeOnly();
        }
        if (dragState && dragState.ghost) {
          dragState.ghost.style.left = `${e.clientX}px`;
          dragState.ghost.style.top = `${e.clientY}px`;
          const tableEl = qs('dmTable');
          if (tableEl) {
            const tr = tableEl.getBoundingClientRect();
            const insideTable = e.clientY >= tr.top - 24 && e.clientY <= tr.bottom + 24 && e.clientX >= tr.left - 24 && e.clientX <= tr.right + 24;
            const hotSide = insideTable ? getClosestHotSide(e.clientX, e.clientY) : null;
            tableEl.querySelectorAll('.dm-drop-zone').forEach(dz => {
              dz.classList.toggle('drag-hot', Boolean(hotSide && dz.dataset.side === hotSide));
            });
          }
        }
      });

      const endPointer = (e) => {
        if (pointerId !== e.pointerId) return;
        pointerId = null;
        if (moved && dragState) {
          const tableEl = qs('dmTable');
          const tr = tableEl ? tableEl.getBoundingClientRect() : null;
          const insideTable = tr && e.clientY >= tr.top - 24 && e.clientY <= tr.bottom + 24 && e.clientX >= tr.left - 24 && e.clientX <= tr.right + 24;
          const chosenSide = insideTable ? getClosestHotSide(e.clientX, e.clientY) : null;
          cleanupDrag();
          if (insideTable && playable) {
            if (dominoState.chain.length === 0) placeDominoTile('player', i);
            else if (chosenSide && sides[chosenSide]) placeDominoTile('player', i, chosenSide);
            else if (sides.count === 1) placeDominoTile('player', i, sides.left ? 'left' : 'right');
            else renderRectSnakeOnly();
          } else {
            renderRectSnakeOnly();
          }
          return;
        }
        if (moved) return;
        // Tap / click
        if (!playable) {
          flashInvalidMsg(getTx().invalidTile);
          return;
        }
        if (dominoState.chain.length === 0 || sides.count === 1) {
          dominoState.selectedRectTileIndex = null;
          placeDominoTile('player', i, sides.left ? 'left' : 'right');
        } else {
          dominoState.selectedRectTileIndex = (dominoState.selectedRectTileIndex === i) ? null : i;
          renderDominoAll();
        }
      };

      el.addEventListener('pointerup', endPointer);
      el.addEventListener('pointercancel', endPointer);
    }

    function bindTriTileInteraction(el, tile, i, playable) {
      let startX = 0;
      let startY = 0;
      let moved = false;
      let pointerId = null;

      function findDropSpotAt(clientX, clientY) {
        const inner = document.querySelector('#dmTable .domino-tri-board');
        if (!inner || !lastTriLayout) return null;
        const rect = inner.getBoundingClientRect();
        const scaleX = rect.width / Math.max(1, inner.offsetWidth || rect.width);
        const scaleY = rect.height / Math.max(1, inner.offsetHeight || rect.height);
        const localX = (clientX - rect.left) / scaleX;
        const localY = (clientY - rect.top) / scaleY;
        const spots = findAllTriPlacementsForTile(tile, dominoState.triBoard || {});
        if (!spots.length) return null;
        let best = null;
        let bestDist = Infinity;
        for (const s of spots) {
          const c = getTriCenter(s.q, s.r);
          const sx = c.x - lastTriLayout.minX + lastTriLayout.pad;
          const sy = c.y - lastTriLayout.minY + lastTriLayout.pad;
          const d = Math.hypot(localX - sx, localY - sy);
          if (d < bestDist) { bestDist = d; best = s; }
        }
        return bestDist <= 68 ? best : null;
      }

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startX = e.clientX;
        startY = e.clientY;
        moved = false;
        pointerId = e.pointerId;
        el.setPointerCapture?.(pointerId);
      });

      el.addEventListener('pointermove', (e) => {
        if (pointerId !== e.pointerId) return;
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (!moved && dist > 10) {
          moved = true;
          const ghost = document.createElement('div');
          ghost.className = 'dm-tri-drag-ghost';
          ghost.innerHTML = renderTriTileSVG(tile.sides, '#f0fdf4', '#22c55e', true);
          ghost.style.left = `${e.clientX}px`;
          ghost.style.top = `${e.clientY}px`;
          document.body.appendChild(ghost);
          el.classList.add('dragging-origin');
          dragState = { tileIndex: i, tile, ghost, originEl: el, isTri: true };
        }
        if (dragState && dragState.ghost) {
          dragState.ghost.style.left = `${e.clientX}px`;
          dragState.ghost.style.top = `${e.clientY}px`;
        }
      });

      const endPointer = (e) => {
        if (pointerId !== e.pointerId) return;
        pointerId = null;
        if (moved && dragState) {
          const tableEl = qs('dmTable');
          const tr = tableEl ? tableEl.getBoundingClientRect() : null;
          const insideTable = tr && e.clientY >= tr.top - 24 && e.clientY <= tr.bottom + 24 && e.clientX >= tr.left - 24 && e.clientX <= tr.right + 24;
          const matchedSpot = insideTable ? (dominoState.chain.length === 0 && playable ? { q: 0, r: 0, sides: [...tile.sides], matches: 0, joinedVal: null } : findDropSpotAt(e.clientX, e.clientY)) : null;
          cleanupDrag();
          if (insideTable) {
            if (matchedSpot && playable) {
              placeDominoTile('player', i, matchedSpot);
            } else {
              flashInvalidMsg(playable ? getTx().invalidSpot : getTx().invalidTile);
            }
          }
          return;
        }
        if (moved) return;
        if (!playable) {
          flashInvalidMsg(getTx().invalidTile);
          return;
        }
        if (dominoState.chain.length === 0) {
          placeDominoTile('player', i, { q: 0, r: 0, sides: [...tile.sides], matches: 0, joinedVal: null });
        } else {
          dominoState.selectedTriTileIndex = (dominoState.selectedTriTileIndex === i) ? null : i;
          renderDominoAll();
        }
      };

      el.addEventListener('pointerup', endPointer);
      el.addEventListener('pointercancel', endPointer);
    }

    function renderRectSnakeOnly() {
      const tableEl = qs('dmTable');
      if (!tableEl || isTriVariant(dominoState.variant) || dominoState.chain.length === 0) return;
      tableEl.classList.add('snake-chain');
      tableEl.innerHTML = '';
      tableEl.appendChild(buildSnakeBoard(tableEl));
    }

    function renderDominoAll() {
      const tableEl = qs('dmTable');
      const handEl = qs('dmPlayerHand');
      if (!tableEl || !handEl) return;
      const tx = getTx();
      const isTri = isTriVariant(dominoState.variant);

      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'domino') titleEl.textContent = tx.variants[dominoState.variant] || tx.variants.classic6;
      syncTopbarControls();

      const aiOrder = (dominoState.turnOrder || ['player', 'ai1']).filter(x => x !== 'player');
      const aiChips = qs('dmAiChips');
      if (aiChips) {
        aiChips.innerHTML = aiOrder.map(id => {
          const h = getHand(id);
          const active = dominoState.turn === id && !dominoState.over;
          return `<span class="domino-ai-chip${active ? ' active' : ''}">${getActorLabel(id, true)}: ${h.length} ${tx.tileWord(h.length)}</span>`;
        }).join('') + `<span class="domino-ai-chip">🁢 ${tx.boneyard(dominoState.boneyard.length)}</span>`;
      }

      const hasPlayable = dominoState.playerHand.some(t => canPlayDominoTile(t));
      const drawBtn = qs('dmDrawBtn');
      const passBtn = qs('dmPassBtn');
      if (drawBtn) {
        drawBtn.textContent = tx.draw(dominoState.boneyard.length);
        drawBtn.disabled = dominoState.over || dominoState.turn !== 'player' || dominoState.boneyard.length === 0 || hasPlayable;
      }
      if (passBtn) {
        passBtn.textContent = tx.pass;
        passBtn.disabled = dominoState.over || dominoState.turn !== 'player' || dominoState.boneyard.length > 0 || hasPlayable;
      }

      const pLbl = qs('dmPlayerLbl');
      const eLbl = qs('dmEndsLbl');
      if (pLbl) pLbl.textContent = tx.hand(dominoState.playerHand.length);
      if (eLbl) {
        if (isTri) {
          const openCount = dominoState.chain.length === 0 ? 0 : getTriOpenEdges(dominoState.triBoard || {}).length;
          eLbl.textContent = dominoState.chain.length === 0 ? tx.openStart : tx.openCount(openCount);
        } else {
          eLbl.textContent = dominoState.chain.length === 0 ? tx.endsFree : tx.endsVal(dominoState.leftEnd, dominoState.rightEnd);
        }
      }

      const stEl = qs('dmStatusText');
      const stDot = qs('dmStatusDot');
      if (stDot) stDot.className = dominoState.over ? 'domino-status-dot check' : (dominoState.turn !== 'player' ? 'domino-status-dot thinking' : 'domino-status-dot');
      if (stEl && !dominoState.over) {
        if (invalidMsg) {
          stEl.textContent = invalidMsg;
        } else if (dominoState.turn === 'player') {
          if (dominoState.chain.length === 0 && dominoState.openingTileId) {
            stEl.textContent = tx.openingYou;
          } else if (!isTri && dominoState.selectedRectTileIndex !== null) {
            stEl.textContent = tx.chooseSide;
          } else if (hasPlayable) {
            stEl.textContent = (!isTri && radarEnabled) ? tx.turnPlayRadar : tx.turnPlay;
          } else {
            stEl.textContent = dominoState.boneyard.length > 0 ? tx.turnDraw : tx.turnPass;
          }
        } else {
          const nm = getActorLabel(dominoState.turn);
          stEl.textContent = tx.es ? `Turno de ${nm}...` : `${nm} turn...`;
        }
      }

      if (!dominoState.over && dominoState.turn !== lastAnnouncedTurn) {
        lastAnnouncedTurn = dominoState.turn;
        flashTurnBanner(dominoState.turn);
      }

      tableEl.classList.toggle('tri-chain', isTri);
      tableEl.classList.toggle('snake-chain', !isTri && dominoState.chain.length > 0);
      if (dominoState.chain.length === 0) {
        tableEl.innerHTML = `<div class="domino-empty-table">${tx.emptyTable}</div>`;
      } else if (isTri) {
        const nodes = Object.values(dominoState.triBoard || {});
        const selIdx = dominoState.selectedTriTileIndex;
        const selTile = (selIdx !== null && dominoState.turn === 'player' && !dominoState.over) ? dominoState.playerHand[selIdx] : null;
        const validSpots = (showSpotsEnabled && selTile)
          ? findAllTriPlacementsForTile(selTile, dominoState.triBoard || {}).map(s => ({ ...s, tileIndex: selIdx }))
          : [];

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const n of [...nodes, ...validSpots]) {
          const c = getTriCenter(n.q, n.r);
          minX = Math.min(minX, c.x - TRI_W / 2); maxX = Math.max(maxX, c.x + TRI_W / 2);
          minY = Math.min(minY, c.y - TRI_H / 2); maxY = Math.max(maxY, c.y + TRI_H / 2);
        }
        const pad = 28;
        lastTriLayout = { minX, minY, pad };
        const bw = Math.max(260, Math.ceil(maxX - minX + pad * 2));
        const bh = Math.max(180, Math.ceil(maxY - minY + pad * 2));

        const inner = document.createElement('div');
        inner.className = 'domino-tri-board';
        inner.style.width = `${bw}px`;
        inner.style.height = `${bh}px`;
        const tW = Math.max(260, (tableEl.clientWidth || 900) - 16);
        const tH = Math.max(180, (tableEl.clientHeight || 420) - 16);
        const fitScale = Math.min(1, tW / bw, tH / bh);
        if (fitScale < 0.999) {
          inner.style.transform = `scale(${fitScale.toFixed(4)})`;
        }

        for (const n of nodes) {
          const c = getTriCenter(n.q, n.r);
          const isLatest = radarEnabled && n.id === dominoState.lastJoinedId;
          const div = document.createElement('div');
          div.className = `domino-tri-node${isLatest ? ' latest-join' : ''}`;
          div.style.left = `${Math.round(c.x - TRI_W / 2 - minX + pad)}px`;
          div.style.top = `${Math.round(c.y - TRI_H / 2 - minY + pad)}px`;
          div.innerHTML = renderTriMeshTileSVG(n.sides, isTriUp(n.q, n.r), isLatest ? '#fef9c3' : '#f8f4e6', '#334155', isLatest, false);
          inner.appendChild(div);
        }

        for (const spot of validSpots) {
          const c = getTriCenter(spot.q, spot.r);
          const div = document.createElement('div');
          div.className = 'domino-tri-node valid-spot';
          div.style.left = `${Math.round(c.x - TRI_W / 2 - minX + pad)}px`;
          div.style.top = `${Math.round(c.y - TRI_H / 2 - minY + pad)}px`;
          div.title = tx.placeSpotTitle;
          div.innerHTML = renderTriMeshTileSVG(spot.sides, isTriUp(spot.q, spot.r), 'rgba(34, 197, 94, 0.25)', '#22c55e', false, true);
          div.addEventListener('click', () => placeDominoTile('player', spot.tileIndex, spot));
          inner.appendChild(div);
        }

        tableEl.innerHTML = '';
        tableEl.appendChild(inner);
      } else {
        tableEl.innerHTML = '';
        tableEl.appendChild(buildSnakeBoard(tableEl));
      }

      const pBar = qs('dmPlayerBar');
      if (pBar) pBar.classList.toggle('domino-tri-player-bar', isTri);
      handEl.classList.toggle('domino-tri-player-grid', isTri);
      handEl.innerHTML = '';

      const indexed = dominoState.playerHand.map((tile, i) => {
        const sides = getTileSides(tile);
        return {
          tile,
          i,
          sides,
          playable: !dominoState.over && dominoState.turn === 'player' && sides.count > 0
        };
      });
      if (radarEnabled) {
        indexed.sort((a, b) => (a.playable === b.playable ? a.i - b.i : (a.playable ? -1 : 1)));
      }

      indexed.forEach(({ tile, i, sides, playable }) => {
        const isSelected = isTri
          ? (dominoState.selectedTriTileIndex === i)
          : (dominoState.selectedRectTileIndex === i);
        const el = document.createElement('div');
        const classes = ['domino-tile', isTri ? 'domino-tri-tile' : 'rect'];

        if (isSelected) {
          classes.push(isTri ? 'selected' : 'selected-green');
        } else if (radarEnabled && !dominoState.over && dominoState.turn === 'player') {
          if (!playable) {
            classes.push('disabled');
          } else if (isTri || dominoState.chain.length === 0) {
            classes.push('playable');
          } else if (sides.left && sides.right) {
            classes.push('hint-both');
          } else if (sides.left) {
            classes.push('hint-left');
          } else if (sides.right) {
            classes.push('hint-right');
          }
        }
        el.className = classes.join(' ');

        if (isTri) {
          el.innerHTML = renderTriTileSVG(tile.sides, isSelected ? '#fef9c3' : (radarEnabled && playable ? '#f0fdf4' : '#f8f4e6'), radarEnabled && playable ? '#22c55e' : '#334155', radarEnabled && playable);
          if (!dominoState.over && dominoState.turn === 'player') {
            bindTriTileInteraction(el, tile, i, playable);
          }
        } else {
          el.innerHTML = `<span class="domino-half">${tile.a}</span><span class="domino-half">${tile.b}</span>`;
          if (!dominoState.over && dominoState.turn === 'player') {
            bindRectTileInteraction(el, tile, i, sides, playable);
          }
        }
        handEl.appendChild(el);
      });

      const endOv = qs('dmEndOverlay');
      if (endOv) {
        if (endData && !endOverlayDismissed) {
          endOv.style.display = 'flex';
          const tEl = qs('dmEndTitle'); if (tEl) tEl.textContent = endData.title;
          const mEl = qs('dmEndMsg'); if (mEl) mEl.textContent = endData.reason;
          const pEl = qs('dmEndPills');
          if (pEl) pEl.innerHTML = endData.pills.map(p => `<span class="domino-score-pill">${p}</span>`).join('');
          const nEl = qs('dmEndNewBtn'); if (nEl) nEl.textContent = tx.newBtn;
          const cEl = qs('dmEndCloseBtn'); if (cEl) cEl.textContent = tx.closeBtn;
        } else {
          endOv.style.display = 'none';
        }
      }
    }

    function serializeState() {
      return {
        variant: dominoState.variant,
        oppCount: dominoState.oppCount,
        turnOrder: dominoState.turnOrder,
        playerHand: dominoState.playerHand,
        aiHands: dominoState.aiHands,
        boneyard: dominoState.boneyard,
        chain: dominoState.chain,
        leftEnd: dominoState.leftEnd,
        rightEnd: dominoState.rightEnd,
        turn: dominoState.turn,
        passes: dominoState.passes,
        over: dominoState.over,
        moves: dominoState.moves,
        lastJoinedId: dominoState.lastJoinedId,
        lastJoinedValue: dominoState.lastJoinedValue,
        triBoard: dominoState.triBoard,
        openingTileId: dominoState.openingTileId
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.playerHand)) return;
      clearTimers();
      endData = null;
      endOverlayDismissed = false;
      lastAnnouncedTurn = null;
      oppCount = Math.min(9, Math.max(1, Number(d.oppCount) || 1));
      dominoState = {
        variant: normalizeVariant(d.variant),
        oppCount,
        turnOrder: Array.isArray(d.turnOrder) ? d.turnOrder : ['player', 'ai1'],
        playerHand: d.playerHand,
        aiHands: d.aiHands || {},
        boneyard: Array.isArray(d.boneyard) ? d.boneyard : [],
        chain: Array.isArray(d.chain) ? d.chain : [],
        leftEnd: d.leftEnd ?? null,
        rightEnd: d.rightEnd ?? null,
        turn: d.turn || 'player',
        passes: Number(d.passes) || 0,
        over: Boolean(d.over),
        moves: Array.isArray(d.moves) ? d.moves : [],
        lastJoinedId: d.lastJoinedId || null,
        lastJoinedValue: d.lastJoinedValue ?? null,
        triBoard: d.triBoard || {},
        selectedTriTileIndex: null,
        openingTileId: d.openingTileId || null
      };
      renderDominoAll();
      if (!dominoState.over && dominoState.turn !== 'player') aiTimer = setTimeout(runDominoAITurn, 1000);
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="dominoStageArea"></div>';
      stageEl = qs('dominoStageArea');
      abortCtrl = new AbortController();
      buildMarkup();
      updateRadarButtonUI();
      updateSpotsButtonUI();
    }

    function unmount() {
      clearTimers();
      if (abortCtrl) { abortCtrl.abort(); abortCtrl = null; }
      stageEl = null;
    }

    return {
      id: 'domino',
      mount,
      unmount,
      startInitial: (o) => initDominoGame(Object.assign({ mode: 'random', opponents: 'random' }, o || {})),
      startNew: (o) => initDominoGame(o || {}),
      reset: () => initDominoGame({ variant: dominoState.variant }),
      resetCurrent: () => initDominoGame({ variant: dominoState.variant }),
      serializeState,
      deserializeState,
      onLanguageChange: () => renderDominoAll(),
      onResize: () => renderRectSnakeOnly(),
      getTitle: () => getTx().variants[dominoState.variant] || '🁣 Domino'
    };
  }

  dmNS.create = create;
})(window.GamesApp);
