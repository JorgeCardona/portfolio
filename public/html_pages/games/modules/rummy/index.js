/* ============================================================================
   GamesApp — Rummy Module (1:1 exact port of original Rummy Clásico & Rummy 500)
   Extracted from ajedrez_y_rayas_maestro_games-v78-con-rummy_42.html:
   - Classic (10 cards, goal 100, Rummy ×2 bonus) & Rummy 500 (13/7 cards, discard fan, goal 500)
   - Difficulty Levels 1..5 (Lvl 4 = 2 IAs, Lvl 5 = 3 IAs)
   - Card Themes: Alterno (4-color: ♥ red, ♠ purple, ♦ blue, ♣ green) & Clásico (red/black)
   - Auto-overlap & auto-scale layout for hand, discard fan, and center melds
   - Playable green pulse, newly-drawn red pulse, dual pulse, green lay-off glow
   - Coach banner, Undo stack, Sort (Jugada / Palo / Valor / Centro), Save/Load
   ============================================================================ */
((App) => {
  'use strict';

  const rmNS = App.games.rummy = App.games.rummy || {};
  const qs = (id) => document.getElementById(id);
  const isEs = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';

  const RUMI_SUITS = [
    { id: 'H', sym: '♥', color: 'red' },
    { id: 'D', sym: '♦', color: 'red' },
    { id: 'C', sym: '♣', color: 'black' },
    { id: 'S', sym: '♠', color: 'black' }
  ];
  const RUMI_RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const RUMMY_ALT_SUIT_ORDER = { H: 0, S: 1, D: 2, C: 3 };
  const RUMMY_BOT_NAMES = ['Luna', 'Iris', 'Max', 'Leo', 'Mia', 'Zoe', 'Eli', 'Kai', 'Ada'];
  const RUMMY_BOT_LABELS = ['👩 Luna', '👩 Iris', '👨 Max', '👨 Leo', '👩 Mia', '👩 Zoe', '👨 Eli', '👨 Kai', '👩 Ada'];
  const getBotLabel = (idx) => RUMMY_BOT_LABELS[idx] || `🤖 AI ${idx + 1}`;
  const getBotName = (idx) => RUMMY_BOT_NAMES[idx] || `AI ${idx + 1}`;

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normalizeVariant(raw) {
    if (raw === 'rummy-500' || raw === 'rummy500') return 'rummy500';
    return 'rumi';
  }

  function isValidRumiMeld(cards) {
    if (!Array.isArray(cards) || cards.length < 3) return false;
    // Set (trío / póker): mismo valor, palos distintos
    const sameVal = cards.every(c => c.val === cards[0].val);
    if (sameVal) {
      const suits = new Set(cards.map(c => c.suit));
      return suits.size === cards.length;
    }
    // Run (escalera): mismo palo, valores consecutivos (permite A-2-3 y Q-K-A)
    const sameSuit = cards.every(c => c.suit === cards[0].suit);
    if (sameSuit) {
      const vals = cards.map(c => c.val).sort((a, b) => a - b);
      let lowOk = true;
      for (let k = 1; k < vals.length; k++) {
        if (vals[k] !== vals[k - 1] + 1) { lowOk = false; break; }
      }
      if (lowOk) return true;
      if (vals.includes(1)) {
        const hiVals = vals.map(v => v === 1 ? 14 : v).sort((a, b) => a - b);
        let hiOk = true;
        for (let k = 1; k < hiVals.length; k++) {
          if (hiVals[k] !== hiVals[k - 1] + 1) { hiOk = false; break; }
        }
        if (hiOk) return true;
      }
    }
    return false;
  }

  function sortMeldCards(cards) {
    const vals = cards.map(c => c.val).sort((a, b) => a - b);
    const useAceHigh = vals.includes(1) && vals.includes(13) && !vals.includes(2);
    return [...cards].sort((a, b) => {
      const va = (useAceHigh && a.val === 1) ? 14 : a.val;
      const vb = (useAceHigh && b.val === 1) ? 14 : b.val;
      return va - vb;
    });
  }

  function canLayOffOnMeld(card, meldCards) {
    return isValidRumiMeld([...meldCards, card]);
  }

  function getRumiCardPoints(card, isClassic = false, inMeld = false, meldCards = null) {
    if (card.val === 1) {
      if (isClassic) return 1;
      if (inMeld && Array.isArray(meldCards)) {
        const vals = meldCards.map(c => c.val);
        if (vals.includes(2) && vals.includes(3)) return 1;
      }
      return 15;
    }
    if (card.val >= 10) return 10;
    return card.val;
  }

  function scoreRemainingHand(hand) {
    return hand.reduce((acc, c) => acc + getRumiCardPoints(c), 0);
  }

  function createRumiDeck() {
    const d = [];
    let id = 0;
    for (const s of RUMI_SUITS) {
      for (let r = 0; r < RUMI_RANKS.length; r++) {
        d.push({ id: `r-${id++}`, suit: s.id, sym: s.sym, color: s.color, rank: RUMI_RANKS[r], val: r + 1 });
      }
    }
    return shuffleArray(d);
  }

  function hasDuplicateExactCards(cards) {
    const seen = new Set();
    for (const c of cards) {
      const key = `${c.suit}-${c.val}`;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }

  function findFirstMeldInHand(hand) {
    // 1) Tríos / pókers con palos distintos
    const byVal = {};
    for (const c of hand) {
      if (!byVal[c.val]) byVal[c.val] = [];
      byVal[c.val].push(c);
    }
    for (const k of Object.keys(byVal)) {
      const unique = [];
      const seen = new Set();
      for (const c of byVal[k]) {
        if (!seen.has(c.suit)) { seen.add(c.suit); unique.push(c); }
      }
      if (unique.length >= 3) return unique.slice(0, 3);
    }
    // 2) Escaleras (3+ consecutivas del mismo palo)
    const bySuit = {};
    for (const c of hand) {
      if (!bySuit[c.suit]) bySuit[c.suit] = [];
      bySuit[c.suit].push(c);
    }
    for (const s of Object.keys(bySuit)) {
      const sorted = bySuit[s].slice().sort((a, b) => a.val - b.val);
      let run = [sorted[0]];
      for (let idx = 1; idx < sorted.length; idx++) {
        if (sorted[idx].val === run[run.length - 1].val + 1) {
          run.push(sorted[idx]);
          if (run.length >= 3) return run;
        } else if (sorted[idx].val !== run[run.length - 1].val) {
          run = [sorted[idx]];
        }
      }
    }
    return null;
  }

  const RUMMY_CARD_THEMES = ['alt', 'classic', 'royal', 'animals', 'fruits'];

  function renderRumiCardHTML(card, extraClass = '', theme = 'alt') {
    const suitCls = card && card.suit ? `suit-${card.suit}` : '';
    let centerHtml = card.sym;
    if ((theme === 'royal' || theme === 'animals' || theme === 'fruits') && App.games.solitaire && typeof App.games.solitaire.getCardCenterHtml === 'function') {
      centerHtml = App.games.solitaire.getCardCenterHtml({ suit: card.sym, rank: card.rank }, theme) || card.sym;
    }
    return `<div class="rumi-card ${card.color} ${suitCls} ${extraClass}" data-cid="${card.id}">
      <div class="rumi-corner top-left">
        <span class="rumi-corner-rank">${card.rank}</span>
        <span class="rumi-corner-suit">${card.sym}</span>
      </div>
      <div class="rumi-center-pip">${centerHtml}</div>
      <div class="rumi-corner bottom-right">
        <span class="rumi-corner-rank">${card.rank}</span>
        <span class="rumi-corner-suit">${card.sym}</span>
      </div>
    </div>`;
  }

  function getTx() {
    const es = isEs();
    return {
      es,
      you: es ? 'Tú' : 'You',
      ai: es ? 'IA' : 'AI',
      titleClassic: es ? '🃏 Rummy Clásico' : '🃏 Rummy Classic',
      title500: '🃏 Rummy 500',
      diffs: es ? [
        'Rummy Nv.1 — Muy fácil',
        'Rummy Nv.2 — Fácil',
        'Rummy Nv.3 — Intermedio',
        'Rummy Nv.4 — Difícil (2 IAs)',
        'Rummy Nv.5 — Extremo (3 IAs)',
        'Rummy Nv.6 — Maestro (3 IAs)',
        'Rummy Nv.7 — Gran Maestro (3 IAs)',
        'Rummy Nv.8 — Leyenda (3 IAs)',
        'Rummy Nv.9 — Imposible (3 IAs)'
      ] : [
        'Rummy Lvl 1 — Very Easy',
        'Rummy Lvl 2 — Easy',
        'Rummy Lvl 3 — Medium',
        'Rummy Lvl 4 — Hard (2 AIs)',
        'Rummy Lvl 5 — Extreme (3 AIs)',
        'Rummy Lvl 6 — Master (3 AIs)',
        'Rummy Lvl 7 — Grandmaster (3 AIs)',
        'Rummy Lvl 8 — Legend (3 AIs)',
        'Rummy Lvl 9 — Impossible (3 AIs)'
      ],
      themes: {
        alt: es ? '🎨 Cartas: Alterno (4 col.)' : '🎨 Cards: Alternate (4-color)',
        classic: es ? '🃏 Cartas: Clásico' : '🃏 Cards: Classic',
        royal: es ? '👑 Cartas: Royal Fantasy' : '👑 Cards: Royal Fantasy',
        animals: es ? '🐾 Cartas: Animales' : '🐾 Cards: Animals',
        fruits: es ? '🍓 Cartas: Frutas' : '🍓 Cards: Fruits'
      },
      newBtn: es ? '↻ Nueva' : '↻ New',
      deck: es ? 'MAZO' : 'DECK',
      discardLabel: es ? 'DESCARTE' : 'DISCARD',
      drawDeck: es ? '➕ Robar mazo' : '➕ Draw deck',
      undo: es ? '↩ Deshacer' : '↩ Undo',
      drawDiscard: es ? '↩ Tomar descarte' : '↩ Take discard',
      meld: es ? '✅ Bajar jugada' : '✅ Play meld',
      discard: es ? '🗑 Descartar' : '🗑 Discard',
      sortPlay: es ? '🎯 Jugada' : '🎯 Best play',
      sortSuit: es ? '♠ Palo' : '♠ Suit',
      sortRank: es ? '🔢 Valor' : '🔢 Rank',
      sortCenter: es ? '🏛🔢 Centro' : '🏛🔢 Center',
      emptyMelds: es ? 'Baja tríos (mismo valor) o escaleras (mismo palo, 3+ cartas).' : 'Play sets (same rank) or runs (same suit, 3+ cards).',
      yourHand: (n) => es ? `TU MANO (${n} CARTAS)` : `YOUR HAND (${n} CARDS)`,
      selected: (n) => es ? `SELECCIONADAS: ${n}` : `SELECTED: ${n}`,
      phaseOver: es ? 'Partida finalizada' : 'Game over',
      phaseDraw: es ? 'Tu turno: roba 1 carta' : 'Your turn: draw 1 card',
      phasePlay: es ? 'Tu turno: baja jugada, añade o descarta 1' : 'Your turn: meld, lay off, or discard 1',
      phaseAi: es ? 'Turno de la IA...' : 'AI turn...',
      endNew: es ? '↻ Nueva partida' : '↻ New game',
      deckTitle: es ? 'Robar del mazo' : 'Draw from deck',
      takeCard: (c) => es ? `Tomar ${c}` : `Take ${c}`,
      layoffTitle: (c) => es ? `Acoplar ${c} aquí` : `Lay off ${c} here`,
      errDup: es ? 'Error: carta duplicada detectada (baraja única de 52 cartas)' : 'Error: duplicate card detected (single 52-card deck)',
      errDupMeld: (c) => es ? `Error: ya existe ${c} en esa jugada del centro` : `Error: ${c} already exists in that center meld`,
      errInvalid: es ? 'Jugada inválida (trío/escalera 3+ o 1 carta acoplable)' : 'Invalid play (set/run 3+ or 1 lay-off card)',
      errDiscardOne: es ? 'Selecciona exactamente 1 carta para descartar' : 'Select exactly 1 card to discard'
    };
  }

  function create() {
    let stageEl = null;
    let abortCtrl = null;
    let aiTimer = null;

    let rummyDifficulty = 3;
    let rummyCardTheme = 'alt';
    let showCoachAssist = false;
    let showPlayableHighlight = false;
    let showControlsBar = true;
    let sortMode = 'suit'; // 'suit' | 'rank'
    let undoStack = [];
    let endModalData = null;
    let turnBannerTimer = null;
    let lastAnnouncedTurn = null;

    let rumiState = {
      variant: 'rumi',
      deck: [], discard: [], playerHand: [],
      aiHands: [[]], aiScores: [0], aiCount: 1,
      aiHasMelded: [false], playerHasMelded: false,
      aiHand: [], aiScore: 0,
      melds: [], selectedIds: new Set(), turn: 'player',
      phase: 'draw', over: false, moves: [],
      playerScore: 0, recycles: 0,
      requiredDiscardCardId: null,
      discardSnapshot: null,
      newlyDrawnIds: new Set()
    };

    function clearAi() {
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      if (turnBannerTimer) { clearTimeout(turnBannerTimer); turnBannerTimer = null; }
    }

    function flashTurnBanner(turnKey, phaseKey) {
      const el = qs('rumiTurnBanner');
      if (!el || rumiState.over) return;
      const tx = getTx();
      let text = '';
      let isPlayer = false;
      if (turnKey === 'player') {
        isPlayer = true;
        if (phaseKey === 'draw') {
          text = tx.es ? '⭐ TU TURNO · ROBA DEL MAZO O DESCARTE' : '⭐ YOUR TURN · TAKE FROM DECK OR DISCARD';
        } else {
          text = tx.es ? '⭐ BAJA JUGADA O DESCARTA 1 CARTA' : '⭐ PLAY MELD OR DISCARD A CARD';
        }
      } else if (typeof turnKey === 'string' && turnKey.startsWith('ai')) {
        const aiIdx = parseInt(turnKey.slice(2), 10);
        const botLbl = getBotLabel(aiIdx);
        text = tx.es ? `TURNO DE ${botLbl.toUpperCase()}` : `${botLbl.toUpperCase()} TURN`;
      } else {
        return;
      }
      el.textContent = text;
      el.classList.toggle('player', isPlayer);
      el.classList.add('show');
      if (turnBannerTimer) clearTimeout(turnBannerTimer);
      turnBannerTimer = setTimeout(() => {
        el.classList.remove('show');
        turnBannerTimer = null;
      }, 1150);
    }

    function compareRumiSuit(aSuit, bSuit) {
      if (rummyCardTheme === 'alt') {
        const oa = RUMMY_ALT_SUIT_ORDER[aSuit] ?? 99;
        const ob = RUMMY_ALT_SUIT_ORDER[bSuit] ?? 99;
        if (oa !== ob) return oa - ob;
      }
      return String(aSuit || '').localeCompare(String(bSuit || ''));
    }

    function getRumiAiCountForDifficulty(diff = rummyDifficulty) {
      if (diff >= 5) return 3;
      if (diff === 4) return 2;
      return 1;
    }

    function pushUndoSnapshot() {
      undoStack.push(JSON.stringify({
        deck: rumiState.deck,
        discard: rumiState.discard,
        playerHand: rumiState.playerHand,
        aiHands: rumiState.aiHands,
        aiScores: rumiState.aiScores,
        aiHasMelded: rumiState.aiHasMelded,
        playerHasMelded: rumiState.playerHasMelded,
        melds: rumiState.melds,
        turn: rumiState.turn,
        phase: rumiState.phase,
        playerScore: rumiState.playerScore,
        moves: rumiState.moves,
        newlyDrawnIds: Array.from(rumiState.newlyDrawnIds || [])
      }));
      if (undoStack.length > 25) undoStack.shift();
    }

    function undo() {
      if (!undoStack.length || rumiState.over) return;
      clearAi();
      const snap = JSON.parse(undoStack.pop());
      rumiState.deck = snap.deck;
      rumiState.discard = snap.discard;
      rumiState.playerHand = snap.playerHand;
      rumiState.aiHands = snap.aiHands;
      rumiState.aiScores = snap.aiScores;
      rumiState.aiHasMelded = snap.aiHasMelded;
      rumiState.playerHasMelded = snap.playerHasMelded;
      rumiState.aiHand = rumiState.aiHands[0] || [];
      rumiState.aiScore = rumiState.aiScores[0] || 0;
      rumiState.melds = snap.melds;
      rumiState.turn = snap.turn;
      rumiState.phase = snap.phase;
      rumiState.playerScore = snap.playerScore;
      rumiState.moves = snap.moves || [];
      rumiState.selectedIds = new Set();
      rumiState.newlyDrawnIds = new Set(snap.newlyDrawnIds || []);
      renderRumiAll();
    }

    function hasAnyRumiMove(hand) {
      if (findFirstMeldInHand(hand)) return true;
      return hand.some(c => rumiState.melds.some(m => canLayOffOnMeld(c, m.cards)));
    }

    function showEndOverlay(title, msg) {
      endModalData = { title, msg };
      if (App.core.timer && typeof App.core.timer.completeTimerIfRunning === 'function') {
        App.core.timer.completeTimerIfRunning();
      }
      renderRumiAll();
    }

    function finishRumiByStalemate() {
      rumiState.over = true;
      const pRem = scoreRemainingHand(rumiState.playerHand);
      const pTotal = rumiState.variant === 'rummy500' ? (rumiState.playerScore - pRem) : -pRem;
      const results = [{ name: isEs() ? 'Tú' : 'You', total: pTotal, table: rumiState.playerScore, rem: pRem }];
      for (let idx = 0; idx < rumiState.aiHands.length; idx++) {
        const rem = scoreRemainingHand(rumiState.aiHands[idx]);
        const tbl = rumiState.aiScores[idx] || 0;
        const tot = rumiState.variant === 'rummy500' ? (tbl - rem) : -rem;
        results.push({ name: `IA ${idx + 1}`, total: tot, table: tbl, rem });
      }
      results.sort((a, b) => b.total - a.total);
      const winner = results[0];
      const es = isEs();
      const title = winner.name === (es ? 'Tú' : 'You')
        ? (es ? '¡Ganaste por cierre!' : 'You won by stalemate!')
        : (es ? `¡Ganó ${winner.name} por cierre!` : `${winner.name} won by stalemate!`);
      const summary = results.map(r =>
        rumiState.variant === 'rummy500'
          ? (es ? `${r.name}: ${r.total} pts (mesa ${r.table} - mano ${r.rem})` : `${r.name}: ${r.total} pts (table ${r.table} - hand ${r.rem})`)
          : (es ? `${r.name}: ${r.rem} pts en mano` : `${r.name}: ${r.rem} pts in hand`)
      ).join(' | ');
      showEndOverlay(title, `${es ? 'Mazo agotado.' : 'Deck exhausted.'} ${summary}`);
    }

    function recycleRumiDeckIfNeeded() {
      if (rumiState.deck.length === 0) {
        const pCan = hasAnyRumiMove(rumiState.playerHand);
        const aiCan = rumiState.aiHands.some(h => hasAnyRumiMove(h));
        if (rumiState.discard.length <= 1 || (!pCan && !aiCan)) {
          finishRumiByStalemate();
          return false;
        }
        const top = rumiState.discard.pop();
        rumiState.deck = shuffleArray(rumiState.discard);
        rumiState.discard = [top];
        rumiState.moves.push('Mazo agotado: se reutilizó el descarte una vez');
      }
      return true;
    }

    function finishClassicRumiRound(winnerKey) {
      rumiState.over = true;
      let oppPoints = 0;
      oppPoints += (winnerKey === 'player' ? 0 : scoreRemainingHand(rumiState.playerHand));
      for (let i = 0; i < rumiState.aiHands.length; i++) {
        const key = `ai${i}`;
        if (key !== winnerKey) oppPoints += scoreRemainingHand(rumiState.aiHands[i]);
      }
      const isRummyBonus = winnerKey === 'player'
        ? (!rumiState.playerHasMelded && rumiState.melds.some(m => m.owner === 'Tú'))
        : false;
      const aiIdx = winnerKey.startsWith('ai') ? parseInt(winnerKey.slice(2), 10) : -1;
      const aiRummyBonus = aiIdx >= 0 ? (!rumiState.aiHasMelded[aiIdx] && rumiState.melds.some(m => m.owner === (rumiState.aiCount > 1 ? `IA ${aiIdx + 1}` : 'IA'))) : false;
      const mult = (isRummyBonus || aiRummyBonus) ? 2 : 1;
      const roundPts = oppPoints * mult;

      if (winnerKey === 'player') rumiState.playerScore += roundPts;
      else if (aiIdx >= 0) rumiState.aiScores[aiIdx] = (rumiState.aiScores[aiIdx] || 0) + roundPts;

      const winnerName = winnerKey === 'player' ? (isEs() ? 'Tú' : 'You') : (rumiState.aiCount > 1 ? `${isEs() ? 'IA' : 'AI'} ${aiIdx + 1}` : (isEs() ? 'IA' : 'AI'));
      const goal = 100;
      const hasMatchWinner = rumiState.playerScore >= goal || rumiState.aiScores.some(s => s >= goal);
      const es = isEs();
      const title = hasMatchWinner
        ? (winnerKey === 'player'
            ? (es ? '¡Ganaste la partida de Rummy Clásico!' : 'You won Rummy Classic!')
            : (es ? `¡${winnerName} ganó la partida!` : `${winnerName} won the match!`))
        : (es ? `¡${winnerName} cerró la ronda! (+${roundPts} pts)` : `${winnerName} closed the round! (+${roundPts} pts)`);
      const msg = `${mult === 2 ? (es ? '¡RUMMY! (×2) ' : 'RUMMY! (×2) ') : ''}${es ? 'Puntos de ronda' : 'Round points'}: +${roundPts}. ${es ? 'Acumulado — Tú' : 'Total — You'}: ${rumiState.playerScore} / ${goal}` +
        rumiState.aiScores.map((s, i) => ` • ${rumiState.aiCount > 1 ? `${es ? 'IA' : 'AI'} ${i + 1}` : (es ? 'IA' : 'AI')}: ${s}`).join('');
      if (winnerKey === 'player' && App.core.fireworks) App.core.fireworks.startCelebration();
      showEndOverlay(title, msg);
    }

    function finishRummy500Round(closerKey) {
      rumiState.over = true;
      const calcPlayer = (ownerLabel, hand, baseScore) => {
        const meldPts = rumiState.melds
          .filter(m => m.owner === ownerLabel)
          .reduce((acc, m) => acc + m.cards.reduce((s, c) => s + getRumiCardPoints(c, false, true, m.cards), 0), 0);
        const handPts = hand.reduce((acc, c) => acc + getRumiCardPoints(c, false, false), 0);
        return baseScore + meldPts - handPts;
      };
      rumiState.playerScore = calcPlayer('Tú', rumiState.playerHand, rumiState.playerScore);
      for (let i = 0; i < rumiState.aiHands.length; i++) {
        const lbl = rumiState.aiCount > 1 ? `IA ${i + 1}` : 'IA';
        rumiState.aiScores[i] = calcPlayer(lbl, rumiState.aiHands[i], rumiState.aiScores[i] || 0);
      }
      const totals = [{ name: 'Tú', pts: rumiState.playerScore }].concat(
        rumiState.aiScores.map((pts, i) => ({ name: rumiState.aiCount > 1 ? `IA ${i + 1}` : 'IA', pts }))
      ).sort((a, b) => b.pts - a.pts);
      const leader = totals[0];
      const reached500 = leader.pts >= 500;
      const es = isEs();
      const closerLabel = closerKey === 'player'
        ? (es ? 'Tú' : 'You')
        : (closerKey && closerKey.startsWith('ai')
            ? (rumiState.aiCount > 1 ? `${es ? 'IA' : 'AI'} ${parseInt(closerKey.slice(2), 10) + 1}` : (es ? 'IA' : 'AI'))
            : null);
      const summary = totals.map(t => `${t.name}: ${t.pts} pts`).join(' | ');
      const title = reached500
        ? (es ? `¡${leader.name} ganó Rummy 500 (${leader.pts} pts)!` : `${leader.name} won Rummy 500 (${leader.pts} pts)!`)
        : (closerLabel === (es ? 'Tú' : 'You')
            ? (es ? '¡Ganaste! Dejaste todas tus cartas' : 'You won! You cleared your hand')
            : (closerLabel
                ? (es ? `¡Ganó ${closerLabel}! Dejó todas sus cartas` : `${closerLabel} won! Hand cleared`)
                : (es ? `Fin de partida — Líder: ${leader.name}` : `Game over — Leader: ${leader.name}`)));
      if (closerKey === 'player' && App.core.fireworks) App.core.fireworks.startCelebration();
      showEndOverlay(title, summary);
    }

    function checkRumiEnd(who) {
      const is500 = rumiState.variant === 'rummy500';
      if (who === 'player') {
        if (rumiState.playerHand.length === 0) {
          if (is500) finishRummy500Round('player');
          else finishClassicRumiRound('player');
          return true;
        }
        return false;
      }
      const idx = typeof who === 'number' ? who : 0;
      if (rumiState.aiHands[idx] && rumiState.aiHands[idx].length === 0) {
        if (is500) finishRummy500Round(`ai${idx}`);
        else finishClassicRumiRound(`ai${idx}`);
        return true;
      }
      return false;
    }

    function initRumiGame(opts = {}) {
      clearAi();
      lastAnnouncedTurn = null;
      endModalData = null;
      undoStack = [];
      const rawVar = opts.mode || opts.variant || rumiState.variant;
      const variant = rawVar === 'random'
        ? (Math.random() < 0.5 ? 'rumi' : 'rummy500')
        : normalizeVariant(rawVar);
      if (opts.theme) {
        if (opts.theme === 'random') {
          const pool = RUMMY_CARD_THEMES.filter(t => t !== rummyCardTheme);
          rummyCardTheme = pool[Math.floor(Math.random() * pool.length)] || 'alt';
        } else {
          rummyCardTheme = RUMMY_CARD_THEMES.includes(opts.theme) ? opts.theme : 'alt';
        }
      }
      if (opts.difficulty !== undefined && opts.difficulty !== null && opts.difficulty !== '') {
        const numDiff = Number(opts.difficulty);
        if (opts.difficulty === 'random' || !Number.isFinite(numDiff) || numDiff < 1 || numDiff > 9) {
          const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => d !== rummyDifficulty);
          rummyDifficulty = pool[Math.floor(Math.random() * pool.length)] || 3;
        } else {
          rummyDifficulty = Math.round(numDiff);
        }
      }
      const modeSel = qs('rummyModeSelect');
      if (modeSel) modeSel.value = variant === 'rummy500' ? 'rummy-500' : 'rummy-classic';

      const is500 = variant === 'rummy500';
      const aiCount = Math.min(3, Math.max(1, getRumiAiCountForDifficulty(rummyDifficulty)));
      const totalPlayers = 1 + aiCount;
      const seenKeys = new Set();
      const rawDeck = createRumiDeck().filter(c => {
        const key = `${c.suit}-${c.rank}`;
        if (seenKeys.has(key)) return false;
        seenKeys.add(key);
        return true;
      });
      const deck = shuffleArray(rawDeck);
      const dealCount = is500
        ? (totalPlayers === 2 ? 13 : 7)
        : (totalPlayers === 4 ? 7 : 10);

      const playerHand = deck.splice(0, dealCount);
      const aiHands = [];
      const aiScores = [];
      const aiHasMelded = [];
      for (let k = 0; k < aiCount; k++) {
        aiHands.push(deck.splice(0, dealCount));
        aiScores.push(0);
        aiHasMelded.push(false);
      }
      const discard = deck.length > 0 ? [deck.pop()] : [];
      rumiState = {
        variant,
        deck, discard, playerHand,
        aiHands, aiScores, aiCount,
        aiHasMelded, playerHasMelded: false,
        aiHand: aiHands[0], aiScore: 0,
        melds: [], selectedIds: new Set(),
        turn: 'player', phase: 'draw', over: false, moves: [],
        playerScore: 0, recycles: 0,
        requiredDiscardCardId: null,
        discardSnapshot: null,
        newlyDrawnIds: new Set()
      };
      if (App.core.timer && typeof App.core.timer.resetTimer === 'function') {
        App.core.timer.resetTimer();
      }
      sortRumiHandByMode(sortMode);
      renderRumiAll();
    }

    function rumiDraw(fromDiscard, discardIndex = null) {
      if (rumiState.over || rumiState.turn !== 'player' || rumiState.phase !== 'draw') return;
      if (App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      pushUndoSnapshot();
      const is500 = rumiState.variant === 'rummy500';
      if (fromDiscard && rumiState.discard.length > 0) {
        if (!is500) {
          const c = rumiState.discard.pop();
          rumiState.playerHand.push(c);
          rumiState.newlyDrawnIds = new Set([c.id]);
          rumiState.requiredDiscardCardId = null;
          rumiState.discardSnapshot = null;
          rumiState.moves.push(`Tú tomaste ${c.rank}${c.sym} del descarte`);
        } else {
          const idx = (typeof discardIndex === 'number' && discardIndex >= 0 && discardIndex < rumiState.discard.length)
            ? discardIndex
            : rumiState.discard.length - 1;
          const [targetCard] = rumiState.discard.splice(idx, 1);
          rumiState.playerHand.push(targetCard);
          rumiState.newlyDrawnIds = new Set([targetCard.id]);
          rumiState.requiredDiscardCardId = null;
          rumiState.discardSnapshot = null;
          rumiState.takenDiscardIds = null;
          rumiState.moves.push(`Tú tomaste ${targetCard.rank}${targetCard.sym} del descarte`);
        }
      } else {
        if (rumiState.deck.length === 0) {
          if (rumiState.discard.length > 1) {
            const top = rumiState.discard.pop();
            rumiState.deck = shuffleArray(rumiState.discard);
            rumiState.discard = [top];
            rumiState.moves.push('Mazo agotado: se barajó el descarte para continuar');
          } else {
            if (is500) finishRummy500Round('stalemate');
            else finishRumiByStalemate();
            return;
          }
        }
        const c = rumiState.deck.pop();
        rumiState.playerHand.push(c);
        rumiState.newlyDrawnIds = new Set([c.id]);
        rumiState.requiredDiscardCardId = null;
        rumiState.discardSnapshot = null;
        rumiState.moves.push('Tú robaste del mazo');
      }
      rumiState.phase = 'play';
      sortRumiHandByMode(sortMode);
      renderRumiAll();
    }

    function rumiPlayMeld() {
      if (rumiState.over || rumiState.turn !== 'player' || rumiState.phase !== 'play') return;
      const sel = rumiState.playerHand.filter(c => rumiState.selectedIds.has(c.id));
      const phaseEl = qs('rumiPhaseLabel');
      const tx = getTx();
      if (hasDuplicateExactCards(sel)) {
        if (phaseEl) phaseEl.textContent = tx.errDup;
        return;
      }
      if (isValidRumiMeld(sel)) {
        pushUndoSnapshot();
        const ordered = sortMeldCards(sel);
        rumiState.melds.push({ owner: 'Tú', cards: ordered });
        rumiState.playerHasMelded = true;
        if (rumiState.variant === 'rummy500') {
          rumiState.playerScore += ordered.reduce((acc, c) => acc + getRumiCardPoints(c, false, true, ordered), 0);
        }
        if (rumiState.requiredDiscardCardId && (sel.some(c => c.id === rumiState.requiredDiscardCardId) || (rumiState.takenDiscardIds && sel.some(c => rumiState.takenDiscardIds.has(c.id))))) {
          rumiState.requiredDiscardCardId = null;
          rumiState.discardSnapshot = null;
          rumiState.takenDiscardIds = null;
        }
        rumiState.playerHand = rumiState.playerHand.filter(c => !rumiState.selectedIds.has(c.id));
        rumiState.selectedIds.clear();
        sortRumiHandByMode(sortMode);
        rumiState.moves.push(`Tú bajaste: ${ordered.map(c => c.rank + c.sym).join(' ')}`);
        if (!checkRumiEnd('player')) renderRumiAll();
        return;
      }
      if (sel.length === 1 && rumiState.melds.length > 0) {
        const card = sel[0];
        const dupMeld = rumiState.melds.find(m => m.cards.some(x => x.suit === card.suit && x.val === card.val));
        if (dupMeld) {
          if (phaseEl) phaseEl.textContent = tx.errDupMeld(`${card.rank}${card.sym}`);
          return;
        }
        const target = rumiState.melds.find(m => canLayOffOnMeld(card, m.cards));
        if (target) {
          pushUndoSnapshot();
          target.cards = sortMeldCards([...target.cards, card]);
          if (rumiState.variant === 'rummy500') {
            rumiState.playerScore += getRumiCardPoints(card, false, true, target.cards);
          }
          if (rumiState.requiredDiscardCardId && (card.id === rumiState.requiredDiscardCardId || (rumiState.takenDiscardIds && rumiState.takenDiscardIds.has(card.id)))) {
            rumiState.requiredDiscardCardId = null;
            rumiState.discardSnapshot = null;
            rumiState.takenDiscardIds = null;
          }
          rumiState.playerHand = rumiState.playerHand.filter(c => c.id !== card.id);
          rumiState.selectedIds.clear();
          rumiState.moves.push(`Tú añadiste ${card.rank}${card.sym} a una jugada`);
          if (!checkRumiEnd('player')) renderRumiAll();
          return;
        }
      }
      if (phaseEl) phaseEl.textContent = tx.errInvalid;
    }

    function rumiDiscardSelected() {
      if (rumiState.over || rumiState.turn !== 'player' || rumiState.phase !== 'play') return;
      const phaseEl = qs('rumiPhaseLabel');
      const tx = getTx();
      if (rumiState.selectedIds.size !== 1) {
        if (phaseEl) phaseEl.textContent = tx.errDiscardOne;
        return;
      }
      pushUndoSnapshot();
      if (rumiState.variant === 'rummy500' && rumiState.requiredDiscardCardId) {
        rumiState.requiredDiscardCardId = null;
        rumiState.discardSnapshot = null;
        rumiState.takenDiscardIds = null;
      }
      const id = Array.from(rumiState.selectedIds)[0];
      const idx = rumiState.playerHand.findIndex(c => c.id === id);
      if (idx === -1) return;
      const [card] = rumiState.playerHand.splice(idx, 1);
      rumiState.discard.push(card);
      rumiState.selectedIds.clear();
      if (rumiState.newlyDrawnIds) rumiState.newlyDrawnIds.clear();
      rumiState.moves.push(`Tú descartaste ${card.rank}${card.sym}`);
      if (checkRumiEnd('player')) return;
      rumiState.turn = 'ai0';
      rumiState.phase = 'draw';
      sortRumiHandByMode(sortMode);
      renderRumiAll();
      aiTimer = setTimeout(() => runRumiAITurn(0), 1050);
    }

    function runRumiAITurn(aiIdx = 0) {
      clearAi();
      if (rumiState.over || App.state.activeGame !== 'rummy') return;
      if (!rumiState.aiHands[aiIdx]) {
        rumiState.turn = 'player';
        rumiState.phase = 'draw';
        renderRumiAll();
        return;
      }
      if (!recycleRumiDeckIfNeeded()) return;
      const hand = rumiState.aiHands[aiIdx];
      const aiLabel = rumiState.aiCount > 1 ? `IA ${aiIdx + 1}` : 'IA';
      let tookDiscard = false;
      if (rumiState.discard.length > 0) {
        const top = rumiState.discard[rumiState.discard.length - 1];
        const aiWantsDiscard = findFirstMeldInHand([...hand, top]) ||
          (rummyDifficulty >= 2 && rumiState.melds.some(m => canLayOffOnMeld(top, m.cards))) ||
          (rummyDifficulty >= 4 && top.val <= 5 && hand.some(c => c.val === top.val || (c.suit === top.suit && Math.abs(c.val - top.val) === 1)));
        if (aiWantsDiscard) {
          hand.push(rumiState.discard.pop());
          rumiState.moves.push(`${aiLabel} tomó ${top.rank}${top.sym} del descarte`);
          tookDiscard = true;
        }
      }
      if (!tookDiscard) {
        if (rumiState.deck.length > 0) hand.push(rumiState.deck.pop());
        else if (rumiState.discard.length > 0) hand.push(rumiState.discard.pop());
      }
      let meld = findFirstMeldInHand(hand);
      while (meld) {
        const ids = new Set(meld.map(x => x.id));
        const ordered = sortMeldCards(meld);
        rumiState.aiHands[aiIdx] = rumiState.aiHands[aiIdx].filter(c => !ids.has(c.id));
        rumiState.melds.push({ owner: aiLabel, cards: ordered });
        if (rumiState.variant === 'rummy500') {
          rumiState.aiScores[aiIdx] = (rumiState.aiScores[aiIdx] || 0) + ordered.reduce((acc, c) => acc + getRumiCardPoints(c), 0);
        }
        rumiState.moves.push(`${aiLabel} bajó: ${ordered.map(c => c.rank + c.sym).join(' ')}`);
        meld = findFirstMeldInHand(rumiState.aiHands[aiIdx]);
      }
      const curHand = rumiState.aiHands[aiIdx];
      for (let idx = curHand.length - 1; idx >= 0; idx--) {
        const card = curHand[idx];
        const target = rumiState.melds.find(m => canLayOffOnMeld(card, m.cards));
        if (target) {
          target.cards = sortMeldCards([...target.cards, card]);
          curHand.splice(idx, 1);
          if (rumiState.variant === 'rummy500') {
            rumiState.aiScores[aiIdx] = (rumiState.aiScores[aiIdx] || 0) + getRumiCardPoints(card);
          }
          rumiState.moves.push(`${aiLabel} añadió ${card.rank}${card.sym}`);
        }
      }
      rumiState.aiHand = rumiState.aiHands[0] || [];
      rumiState.aiScore = rumiState.aiScores[0] || 0;
      if (checkRumiEnd(aiIdx)) return;
      if (curHand.length > 0) {
        curHand.sort((a, b) => {
          if (rummyDifficulty >= 4) {
            const aLay = rumiState.melds.some(m => canLayOffOnMeld(a, m.cards)) ? 1 : 0;
            const bLay = rumiState.melds.some(m => canLayOffOnMeld(b, m.cards)) ? 1 : 0;
            if (rummyDifficulty >= 5 && aLay !== bLay) return aLay - bLay;
            const aConn = curHand.some(o => o.id !== a.id && (o.val === a.val || (o.suit === a.suit && Math.abs(o.val - a.val) === 1))) ? 1 : 0;
            const bConn = curHand.some(o => o.id !== b.id && (o.val === b.val || (o.suit === b.suit && Math.abs(o.val - b.val) === 1))) ? 1 : 0;
            if (aConn !== bConn) return aConn - bConn;
            if (rummyDifficulty >= 5) return getRumiCardPoints(b) - getRumiCardPoints(a);
          }
          return b.val - a.val;
        });
        const dropIdx = (rummyDifficulty === 1 && curHand.length > 1 && Math.random() < 0.45) ? curHand.length - 1 : 0;
        const [drop] = curHand.splice(dropIdx, 1);
        rumiState.discard.push(drop);
        rumiState.moves.push(`${aiLabel} descartó ${drop.rank}${drop.sym}`);
      }
      if (checkRumiEnd(aiIdx)) return;
      const nextIdx = aiIdx + 1;
      if (nextIdx < rumiState.aiHands.length) {
        rumiState.turn = `ai${nextIdx}`;
        renderRumiAll();
        aiTimer = setTimeout(() => runRumiAITurn(nextIdx), 1050);
      } else {
        rumiState.turn = 'player';
        rumiState.phase = 'draw';
        renderRumiAll();
      }
    }

    function getPlayableRumiCardIds() {
      const playable = new Set();
      if (rumiState.over || rumiState.turn !== 'player' || rumiState.phase !== 'play') return playable;
      const hand = rumiState.playerHand;
      const sel = hand.filter(c => rumiState.selectedIds.has(c.id));

      for (const c of hand) {
        if (rumiState.melds.some(m => canLayOffOnMeld(c, m.cards))) playable.add(c.id);
      }
      if (sel.length > 0) {
        for (const c of hand) {
          if (rumiState.selectedIds.has(c.id)) { playable.add(c.id); continue; }
          if (isValidRumiMeld([...sel, c])) playable.add(c.id);
        }
      }
      const byVal = {};
      for (const c of hand) { (byVal[c.val] = byVal[c.val] || []).push(c); }
      for (const k of Object.keys(byVal)) {
        const uniqueSuits = [];
        const seen = new Set();
        for (const c of byVal[k]) {
          if (!seen.has(c.suit)) { seen.add(c.suit); uniqueSuits.push(c); }
        }
        if (uniqueSuits.length >= 3) uniqueSuits.forEach(c => playable.add(c.id));
      }
      const bySuit = {};
      for (const c of hand) { (bySuit[c.suit] = bySuit[c.suit] || []).push(c); }
      for (const s of Object.keys(bySuit)) {
        const list = bySuit[s];
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            for (let k = j + 1; k < list.length; k++) {
              const trio = [list[i], list[j], list[k]];
              if (isValidRumiMeld(trio)) trio.forEach(x => playable.add(x.id));
            }
          }
        }
      }
      return playable;
    }

    function getRumiPlayReasonsMap() {
      const reasons = new Map();
      if (rumiState.over || rumiState.turn !== 'player') return reasons;
      const hand = rumiState.playerHand;
      const sel = hand.filter(c => rumiState.selectedIds.has(c.id));

      const tx = getTx();
      for (const c of hand) {
        if (rumiState.melds.some(m => canLayOffOnMeld(c, m.cards))) {
          reasons.set(c.id, tx.es
            ? `Acopla ${c.rank}${c.sym} a una jugada ya bajada en la mesa (reduce puntos en mano).`
            : `Lay off ${c.rank}${c.sym} onto a center meld (reduces hand points).`);
        }
      }
      if (sel.length > 0) {
        for (const c of hand) {
          if (rumiState.selectedIds.has(c.id)) continue;
          if (isValidRumiMeld([...sel, c])) {
            reasons.set(c.id, tx.es
              ? `Completa una jugada válida junto con tus cartas seleccionadas.`
              : `Completes a valid meld with your selected cards.`);
          }
        }
      }
      const byVal = {};
      for (const c of hand) { (byVal[c.val] = byVal[c.val] || []).push(c); }
      for (const k of Object.keys(byVal)) {
        const uniqueSuits = [];
        const seen = new Set();
        for (const c of byVal[k]) {
          if (!seen.has(c.suit)) { seen.add(c.suit); uniqueSuits.push(c); }
        }
        if (uniqueSuits.length >= 3) {
          uniqueSuits.forEach(c => {
            if (!reasons.has(c.id)) reasons.set(c.id, tx.es
              ? `Forma trío/póker de ${c.rank} (mismo valor, palos distintos).`
              : `Forms a set of ${c.rank} (same rank, distinct suits).`);
          });
        }
      }
      const bySuit = {};
      for (const c of hand) { (bySuit[c.suit] = bySuit[c.suit] || []).push(c); }
      for (const s of Object.keys(bySuit)) {
        const list = bySuit[s];
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            for (let k = j + 1; k < list.length; k++) {
              const trio = [list[i], list[j], list[k]];
              if (isValidRumiMeld(trio)) {
                trio.forEach(c => {
                  if (!reasons.has(c.id)) reasons.set(c.id, tx.es
                    ? `Forma escalera en ${c.sym} (valores consecutivos).`
                    : `Forms a run in ${c.sym} (consecutive ranks).`);
                });
              }
            }
          }
        }
      }
      return reasons;
    }

    function sortRumiHandByMode(explicitMode) {
      const mode = explicitMode || 'play';
      const playableIds = getPlayableRumiCardIds();
      const reasons = getRumiPlayReasonsMap();
      rumiState.playerHand.sort((a, b) => {
        if (mode === 'play') {
          const pa = playableIds.has(a.id) ? 1 : 0;
          const pb = playableIds.has(b.id) ? 1 : 0;
          if (pa !== pb) return pb - pa;
          const ra = reasons.has(a.id) ? 1 : 0;
          const rb = reasons.has(b.id) ? 1 : 0;
          if (ra !== rb) return rb - ra;
          return a.val - b.val || a.suit.localeCompare(b.suit);
        }
        if (mode === 'rank') return a.val - b.val || compareRumiSuit(a.suit, b.suit);
        return compareRumiSuit(a.suit, b.suit) || a.val - b.val;
      });
    }

    function syncTopbarControls() {
      const tx = getTx();
      const diffSel = qs('rummyDiffSelect');
      if (diffSel) {
        Array.from(diffSel.options).forEach((opt) => {
          if (opt.value === 'random') opt.textContent = tx.es ? '❓ Al azar' : '❓ Random';
          else {
            const idx = Number(opt.value) - 1;
            if (idx >= 0 && tx.diffs[idx]) opt.textContent = tx.diffs[idx];
          }
        });
        diffSel.value = String(rummyDifficulty);
      }
      const themeSel = qs('themeSelect');
      if (themeSel && App.state.activeGame === 'rummy') {
        themeSel.dataset.isRummyThemes = '1';
        delete themeSel.dataset.isSolitaireThemes;
        delete themeSel.dataset.isSlidingThemes;
        themeSel.innerHTML = [
          `<option value="random">${tx.es ? '❓ Al azar' : '❓ Random'}</option>`,
          ...RUMMY_CARD_THEMES.map(k => `<option value="${k}">${tx.themes[k]}</option>`)
        ].join('');
        themeSel.value = rummyCardTheme;
      }
      const modeSel = qs('rummyModeSelect');
      if (modeSel) {
        Array.from(modeSel.options).forEach((opt) => {
          if (opt.value === 'random') opt.textContent = tx.es ? '❓ Al azar' : '❓ Random';
          else if (opt.value === 'rummy-classic') opt.textContent = tx.es ? '🃏 Clásico' : '🃏 Classic';
          else if (opt.value === 'rummy-500') opt.textContent = '🃏 Rummy 500';
        });
        modeSel.value = rumiState.variant === 'rummy500' ? 'rummy-500' : 'rummy-classic';
      }
      const hlBtn = qs('btnRummyHighlight');
      if (hlBtn) {
        hlBtn.textContent = tx.es
          ? (showPlayableHighlight ? '💚 Resaltar Cartas: ON' : '💚 Resaltar Cartas: OFF')
          : (showPlayableHighlight ? '💚 Highlight Cards: ON' : '💚 Highlight Cards: OFF');
        hlBtn.classList.toggle('active', showPlayableHighlight);
        hlBtn.setAttribute('aria-pressed', String(showPlayableHighlight));
      }
      const undoTopBtn = qs('btnRummyUndo');
      if (undoTopBtn) undoTopBtn.textContent = tx.undo;
      const ctrlBtn = qs('btnRummyControls');
      if (ctrlBtn) {
        ctrlBtn.textContent = tx.es
          ? (showControlsBar ? '🎛 Controles: ON' : '🎛 Controles: OFF')
          : (showControlsBar ? '🎛 Controls: ON' : '🎛 Controls: OFF');
        ctrlBtn.classList.toggle('active', showControlsBar);
        ctrlBtn.setAttribute('aria-pressed', String(showControlsBar));
      }
      const ctrlPanel = document.querySelector('#rummyStageArea .rumi-controls-side');
      if (ctrlPanel) ctrlPanel.style.display = showControlsBar ? 'grid' : 'none';
    }

    function buildMarkup() {
      if (!stageEl) return;
      const tx = getTx();
      stageEl.innerHTML = `
        <div class="rumi-wrap rumi-theme-alt" id="rumiWrap" aria-label="Rummy">
          <div class="rumi-topbar">
            <div class="rumi-ai-chips" id="rumiAiChips"></div>
            <div class="rumi-coach-inline" id="rumiCoachBanner"></div>
            <div class="rumi-status-pill">
              <span class="rumi-status-dot" id="rumiStatusDot"></span>
              <span id="rumiPhaseLabel">${tx.phaseDraw}</span>
            </div>
          </div>

          <div class="rumi-table">
            <div class="rumi-piles">
              <div class="rumi-pile-box">
                <div class="rumi-pile-label"><span id="rumiDeckLbl">${tx.deck}</span> (<span id="rumiDeckCount">0</span>)</div>
                <div class="rumi-card back" id="rumiDeckBtn" title="${tx.deckTitle}">🂠</div>
              </div>
              <div class="rumi-pile-box">
                <div class="rumi-pile-label" id="rumiDiscardLbl">${tx.discardLabel}</div>
                <div id="rumiDiscardSlot"></div>
              </div>
            </div>
            <div class="rumi-melds-area" id="rumiMeldsArea">
              <div style="font-size:0.78rem;color:rgba(238,242,246,0.7);">${tx.emptyMelds}</div>
            </div>
          </div>

          <div class="rumi-bottom-row">
            <div class="rumi-controls-side">
              <button type="button" id="rumiDrawDeckBtn" class="primary">${tx.drawDeck}</button>
              <button type="button" id="rumiDiscardActionBtn">${tx.drawDiscard}</button>
              <button type="button" id="rumiMeldBtn" class="accent-win">${tx.meld}</button>
              <button type="button" id="rumiSortPlayBtn">${tx.sortPlay}</button>
              <button type="button" id="rumiSortToggleBtn">${sortMode === 'suit' ? tx.sortRank : tx.sortSuit}</button>
            </div>
            <div class="rumi-bar rumi-hand-panel">
              <div class="rumi-label">
                <span id="rumiPlayerLabel">${tx.yourHand(0)}</span>
                <span id="rumiSelectedLabel">${tx.selected(0)}</span>
              </div>
              <div class="rumi-hand" id="rumiPlayerHand"></div>
            </div>
          </div>

          <div class="rumi-turn-banner" id="rumiTurnBanner" role="status" aria-live="polite"></div>

          <div class="rumi-end-overlay" id="rumiEndOverlay" style="display:none;">
            <div class="rumi-end-box">
              <div class="rumi-end-title" id="rumiEndTitle"></div>
              <div class="rumi-end-msg" id="rumiEndMsg"></div>
              <button type="button" class="rumi-top-btn primary" id="rumiEndNewBtn">${tx.endNew}</button>
            </div>
          </div>
        </div>
      `;

      const sig = abortCtrl ? { signal: abortCtrl.signal } : undefined;
      qs('rumiEndNewBtn')?.addEventListener('click', () => initRumiGame({ variant: rumiState.variant }), sig);
      qs('rumiDrawDeckBtn')?.addEventListener('click', () => rumiDraw(false), sig);
      qs('rumiDiscardActionBtn')?.addEventListener('click', () => {
        if (rumiState.phase === 'draw') rumiDraw(true);
        else rumiDiscardSelected();
      }, sig);
      qs('rumiMeldBtn')?.addEventListener('click', () => rumiPlayMeld(), sig);
      qs('rumiSortPlayBtn')?.addEventListener('click', () => { sortRumiHandByMode('play'); renderRumiAll(); }, sig);
      qs('rumiSortToggleBtn')?.addEventListener('click', () => {
        sortMode = sortMode === 'suit' ? 'rank' : 'suit';
        sortRumiHandByMode(sortMode);
        renderRumiAll();
      }, sig);
    }

    function autoSortCenterAndDiscard() {
      rumiState.melds.forEach(m => { m.cards = sortMeldCards(m.cards); });
      rumiState.melds.sort((a, b) => {
        const va = (a.cards[0] && a.cards[0].val === 1) ? 14 : (a.cards[0] ? a.cards[0].val : 0);
        const vb = (b.cards[0] && b.cards[0].val === 1) ? 14 : (b.cards[0] ? b.cards[0].val : 0);
        return va - vb;
      });
      if (rumiState.variant === 'rummy500' && rumiState.discard.length > 1) {
        rumiState.discard.sort((a, b) => {
          const suitCmp = compareRumiSuit(a.suit, b.suit);
          if (suitCmp !== 0) return suitCmp;
          const va = a.val === 1 ? 14 : a.val;
          const vb = b.val === 1 ? 14 : b.val;
          return va - vb;
        });
      }
    }

    function autoFitCards() {
      const handEl = qs('rumiPlayerHand');
      if (handEl && rumiState.playerHand.length > 1) {
        const availW = Math.max(200, handEl.clientWidth - 20);
        const cardW = 83;
        const n = rumiState.playerHand.length;
        const idealGap = 6;
        const needed = n * cardW + (n - 1) * idealGap;
        if (needed > availW) {
          const overlap = Math.min(cardW - 24, Math.ceil((needed - availW) / (n - 1)) - idealGap);
          handEl.style.setProperty('--hand-overlap', `-${overlap}px`);
        } else {
          handEl.style.setProperty('--hand-overlap', `${idealGap}px`);
        }
      }

      const fanEl = qs('rumiDiscardFan');
      if (fanEl && rumiState.discard.length > 0) {
        fanEl.style.transform = '';
        fanEl.style.transformOrigin = 'center center';
        const tableBox = fanEl.closest('.rumi-piles') || fanEl.parentElement;
        const availW = Math.max(180, (tableBox ? tableBox.clientWidth : 600) - 180);
        const cardW = 101;
        const n = rumiState.discard.length;
        const idealGap = 6;
        const neededOpen = n * cardW + Math.max(0, n - 1) * idealGap;
        if (n <= 1 || neededOpen <= availW) {
          fanEl.style.setProperty('--discard-overlap', `${idealGap}px`);
        } else {
          const maxOverlap = cardW - 26;
          const reqOverlap = Math.ceil((neededOpen - availW) / (n - 1)) - idealGap;
          const appliedOverlap = Math.min(maxOverlap, Math.max(0, reqOverlap));
          fanEl.style.setProperty('--discard-overlap', `-${appliedOverlap}px`);
          if (reqOverlap > maxOverlap) {
            const actualW = n * cardW - (n - 1) * appliedOverlap;
            const scale = Math.max(0.5, availW / actualW);
            fanEl.style.transform = `scale(${scale.toFixed(3)})`;
          }
        }
      }

      const meldsEl = qs('rumiMeldsArea');
      if (meldsEl && rumiState.melds.length > 0) {
        meldsEl.style.transform = '';
        meldsEl.style.transformOrigin = 'center center';
        meldsEl.style.setProperty('--meld-overlap', '6px');
        const clientW = meldsEl.clientWidth;
        if (clientW > 0 && meldsEl.scrollWidth > clientW) {
          const totalCards = rumiState.melds.reduce((acc, m) => acc + m.cards.length, 0);
          const totalPairs = Math.max(1, rumiState.melds.reduce((acc, m) => acc + Math.max(0, m.cards.length - 1), 0));
          const cardW = 101;
          const idealGap = 6;
          const groupOverhead = rumiState.melds.length * 18;
          const neededOpen = totalCards * cardW + totalPairs * idealGap + groupOverhead;
          const maxOverlap = cardW - 30;
          const reqOverlap = Math.ceil((neededOpen - (clientW - 8)) / totalPairs) - idealGap;
          const appliedOverlap = Math.min(maxOverlap, Math.max(0, reqOverlap));
          meldsEl.style.setProperty('--meld-overlap', `-${appliedOverlap}px`);
          if (meldsEl.scrollWidth > clientW) {
            const scale = Math.max(0.45, (clientW - 8) / meldsEl.scrollWidth);
            meldsEl.style.transform = `scale(${scale.toFixed(3)})`;
          }
        }
      }
    }

    function renderRumiAll() {
      const wrapEl = qs('rumiWrap');
      if (!wrapEl) return;
      autoSortCenterAndDiscard();
      const tx = getTx();
      wrapEl.classList.remove('rumi-theme-alt', 'rumi-theme-classic', 'rumi-theme-royal', 'rumi-theme-animals', 'rumi-theme-fruits');
      wrapEl.classList.add(`rumi-theme-${rummyCardTheme}`);

      syncTopbarControls();

      const setTxt = (id, v) => { const el = qs(id); if (el) el.textContent = v; };
      setTxt('rumiDeckLbl', tx.deck);
      setTxt('rumiDiscardLbl', tx.discardLabel);
      setTxt('rumiDrawDeckBtn', tx.drawDeck);
      setTxt('rumiUndoBtn', tx.undo);
      setTxt('rumiDrawDiscardBtn', tx.drawDiscard);
      setTxt('rumiMeldBtn', tx.meld);
      setTxt('rumiDiscardBtn', tx.discard);
      setTxt('rumiSortPlayBtn', tx.sortPlay);
      setTxt('rumiSortToggleBtn', sortMode === 'suit' ? tx.sortRank : tx.sortSuit);
      setTxt('rumiEndNewBtn', tx.endNew);
      const deckBtn = qs('rumiDeckBtn');
      if (deckBtn) {
        deckBtn.title = tx.deckTitle;
        deckBtn.onpointerdown = (e) => {
          if (rumiState.over || rumiState.turn !== 'player' || rumiState.phase !== 'draw') return;
          if (e.button && e.button !== 0) return;
          startCardDrag(e, deckBtn, { type: 'deck' });
        };
      }

      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'rummy') {
        titleEl.textContent = rumiState.variant === 'rummy500' ? tx.title500 : tx.titleClassic;
      }

      const aiChipsEl = qs('rumiAiChips');
      if (aiChipsEl) {
        aiChipsEl.innerHTML = (rumiState.aiHands || []).map((h, i) => {
          const botLbl = getBotLabel(i);
          const cnt = h.length;
          const cardWord = tx.es ? (cnt === 1 ? 'carta' : 'cartas') : (cnt === 1 ? 'card' : 'cards');
          const sc = rumiState.variant === 'rummy500' ? ` · ${(rumiState.aiScores && rumiState.aiScores[i]) || 0} pts` : '';
          return `<span class="rumi-ai-chip${rumiState.turn === `ai${i}` ? ' active' : ''}">${botLbl}: ${cnt} ${cardWord}${sc}</span>`;
        }).join('') + (rumiState.variant === 'rummy500'
          ? `<span class="rumi-ai-chip${rumiState.turn === 'player' ? ' active' : ''}">⭐ ${tx.you}: ${rumiState.playerScore} pts</span>`
          : '');
      }

      const playerLabelEl = qs('rumiPlayerLabel');
      const selectedLabelEl = qs('rumiSelectedLabel');
      const deckCountEl = qs('rumiDeckCount');
      const phaseLabelEl = qs('rumiPhaseLabel');
      const statusDotEl = qs('rumiStatusDot');

      if (playerLabelEl) playerLabelEl.textContent = tx.yourHand(rumiState.playerHand.length);
      if (selectedLabelEl) selectedLabelEl.textContent = tx.selected(rumiState.selectedIds.size);
      if (deckCountEl) deckCountEl.textContent = String(rumiState.deck.length);

      let aiTurnText = tx.phaseAi;
      if (typeof rumiState.turn === 'string' && rumiState.turn.startsWith('ai')) {
        const aiIdx = parseInt(rumiState.turn.slice(2), 10);
        const botName = getBotName(aiIdx);
        aiTurnText = tx.es ? `Turno de ${botName}...` : `${botName} turn...`;
      }
      const phaseText = rumiState.over
        ? tx.phaseOver
        : (rumiState.turn === 'player'
            ? (rumiState.phase === 'draw' ? tx.phaseDraw : tx.phasePlay)
            : aiTurnText);
      if (phaseLabelEl) phaseLabelEl.textContent = phaseText;
      if (statusDotEl) {
        statusDotEl.className = rumiState.over
          ? 'rumi-status-dot check'
          : (rumiState.turn !== 'player' ? 'rumi-status-dot thinking' : 'rumi-status-dot');
      }
      const turnPhaseKey = `${rumiState.turn}|${rumiState.phase}`;
      if (!rumiState.over && turnPhaseKey !== lastAnnouncedTurn) {
        lastAnnouncedTurn = turnPhaseKey;
        flashTurnBanner(rumiState.turn, rumiState.phase);
      }

      const isDraw = !rumiState.over && rumiState.turn === 'player' && rumiState.phase === 'draw';
      const isPlay = !rumiState.over && rumiState.turn === 'player' && rumiState.phase === 'play';
      const canDrawDeck = rumiState.deck.length > 0 || rumiState.discard.length > 1;
      const drawDeckBtn = qs('rumiDrawDeckBtn');
      const discardActionBtn = qs('rumiDiscardActionBtn');
      const meldBtn = qs('rumiMeldBtn');
      const undoBtn = qs('btnRummyUndo');

      if (drawDeckBtn) drawDeckBtn.disabled = !isDraw || !canDrawDeck;
      if (undoBtn) undoBtn.disabled = !undoStack.length || rumiState.over;
      if (isDraw && rumiState.deck.length === 0 && rumiState.discard.length <= 1) {
        if (rumiState.variant === 'rummy500') finishRummy500Round('stalemate');
        else finishRumiByStalemate();
        return;
      }
      const sel = rumiState.playerHand.filter(c => rumiState.selectedIds.has(c.id));
      if (discardActionBtn) {
        if (rumiState.phase === 'draw') {
          discardActionBtn.textContent = tx.drawDiscard;
          discardActionBtn.classList.remove('accent-warn');
          discardActionBtn.disabled = !isDraw || rumiState.discard.length === 0;
        } else {
          discardActionBtn.textContent = tx.discard;
          discardActionBtn.classList.add('accent-warn');
          discardActionBtn.disabled = !isPlay || rumiState.selectedIds.size !== 1;
        }
      }
      const canLayOff = sel.length === 1 && rumiState.melds.some(m => canLayOffOnMeld(sel[0], m.cards));
      if (meldBtn) meldBtn.disabled = !isPlay || !(isValidRumiMeld(sel) || canLayOff);

      const discardSlotEl = qs('rumiDiscardSlot');
      if (deckBtn) deckBtn.classList.toggle('rumi-draw-deck-active', isDraw && canDrawDeck);
      if (discardSlotEl) discardSlotEl.classList.toggle('rumi-draw-discard-active', isDraw && rumiState.discard.length > 0);
      const topDiscard = rumiState.discard.length > 0 ? rumiState.discard[rumiState.discard.length - 1] : null;
      const discardHelps = Boolean(
        showPlayableHighlight && topDiscard && isDraw && (
          findFirstMeldInHand([...rumiState.playerHand, topDiscard]) ||
          rumiState.melds.some(m => canLayOffOnMeld(topDiscard, m.cards))
        )
      );
      if (discardSlotEl) {
        if (rumiState.variant === 'rummy500' && rumiState.discard.length > 0) {
          const fan = document.createElement('div');
          fan.className = 'rumi-discard-fan';
          fan.id = 'rumiDiscardFan';
          rumiState.discard.forEach((dc, dIdx) => {
            const wrap = document.createElement('div');
            wrap.innerHTML = renderRumiCardHTML(dc, 'small', rummyCardTheme);
            const el = wrap.firstElementChild;
            el.style.zIndex = String(dIdx + 1);
            if (isDraw) {
              el.title = tx.takeCard(`${dc.rank}${dc.sym}`);
              el.addEventListener('pointerdown', (e) => {
                if (e.button && e.button !== 0) return;
                startCardDrag(e, el, { type: 'discard', idx: dIdx });
              });
            }
            fan.appendChild(el);
          });
          discardSlotEl.innerHTML = '';
          discardSlotEl.appendChild(fan);
        } else {
          discardSlotEl.innerHTML = topDiscard
            ? renderRumiCardHTML(topDiscard, `small${discardHelps ? ' playable' : ''}`, rummyCardTheme)
            : '<div class="rumi-card small disabled" style="background:rgba(255,255,255,0.08);border-style:dashed;display:flex;align-items:center;justify-content:center;color:#94a3b8;">—</div>';
          if (topDiscard && isDraw) {
            const topEl = discardSlotEl.querySelector('.rumi-card');
            if (topEl) {
              topEl.addEventListener('pointerdown', (e) => {
                if (e.button && e.button !== 0) return;
                startCardDrag(e, topEl, { type: 'discard', idx: rumiState.discard.length - 1 });
              });
            }
          }
        }
      }

      const meldsAreaEl = qs('rumiMeldsArea');
      const selectedSingleCard = (isPlay && rumiState.selectedIds.size === 1)
        ? rumiState.playerHand.find(c => rumiState.selectedIds.has(c.id))
        : null;
      if (meldsAreaEl) {
        if (rumiState.melds.length === 0) {
          meldsAreaEl.innerHTML = `<div style="font-size:0.78rem;color:rgba(238,242,246,0.7);">${tx.emptyMelds}</div>`;
        } else {
          meldsAreaEl.innerHTML = '';
          rumiState.melds.forEach((m) => {
            const canDropHere = Boolean(selectedSingleCard && canLayOffOnMeld(selectedSingleCard, m.cards));
            const groupEl = document.createElement('div');
            groupEl.className = `rumi-meld-group${canDropHere ? ' can-layoff' : ''}`;
            if (canDropHere) {
              groupEl.title = tx.layoffTitle(`${selectedSingleCard.rank}${selectedSingleCard.sym}`);
              groupEl.addEventListener('click', () => {
                if (rumiState.over || rumiState.turn !== 'player' || rumiState.phase !== 'play') return;
                const dup = m.cards.some(x => x.suit === selectedSingleCard.suit && x.val === selectedSingleCard.val);
                if (dup) {
                  if (phaseLabelEl) phaseLabelEl.textContent = tx.errDupMeld(`${selectedSingleCard.rank}${selectedSingleCard.sym}`);
                  return;
                }
                pushUndoSnapshot();
                m.cards = sortMeldCards([...m.cards, selectedSingleCard]);
                if (rumiState.variant === 'rummy500') {
                  rumiState.playerScore += getRumiCardPoints(selectedSingleCard, false, true, m.cards);
                }
                rumiState.playerHand = rumiState.playerHand.filter(c => c.id !== selectedSingleCard.id);
                rumiState.selectedIds.clear();
                rumiState.moves.push(`Tú añadiste ${selectedSingleCard.rank}${selectedSingleCard.sym} a una jugada`);
                if (!checkRumiEnd('player')) renderRumiAll();
              });
            }
            groupEl.innerHTML = m.cards.map((c, ci) =>
              renderRumiCardHTML(c, 'small', rummyCardTheme).replace('data-cid="', `style="z-index:${ci + 1};" data-cid="`)
            ).join('');
            meldsAreaEl.appendChild(groupEl);
          });
        }
      }

      const handEl = qs('rumiPlayerHand');
      const playableIds = showPlayableHighlight ? getPlayableRumiCardIds() : new Set();
      if (handEl) {
        handEl.innerHTML = '';
        rumiState.playerHand.forEach(c => {
          const wrap = document.createElement('div');
          const classes = [];
          if (rumiState.selectedIds.has(c.id)) classes.push('selected');
          if (rumiState.newlyDrawnIds && rumiState.newlyDrawnIds.has(c.id)) classes.push('newly-drawn');
          if (playableIds.has(c.id)) classes.push('playable');
          wrap.innerHTML = renderRumiCardHTML(c, classes.join(' '), rummyCardTheme);
          const el = wrap.firstElementChild;
          el.addEventListener('pointerdown', (e) => {
            if (rumiState.over || rumiState.turn !== 'player') return;
            if (e.button && e.button !== 0) return;
            startCardDrag(e, el, { type: 'hand', card: c });
          });
          handEl.appendChild(el);
        });
      }

      const coachEl = qs('rumiCoachBanner');
      if (coachEl) {
        if (!showCoachAssist) {
          coachEl.textContent = '';
          coachEl.style.visibility = 'hidden';
        } else {
          coachEl.style.visibility = 'visible';
          const reasons = getRumiPlayReasonsMap();
          const selCards = rumiState.playerHand.filter(c => rumiState.selectedIds.has(c.id));
          if (rumiState.over) {
            coachEl.textContent = tx.es ? 'Partida finalizada. Pulsa Nueva para jugar otra mano.' : 'Game over. Press New to play another hand.';
          } else if (rumiState.turn !== 'player') {
            const aiIdx = typeof rumiState.turn === 'string' && rumiState.turn.startsWith('ai')
              ? parseInt(rumiState.turn.slice(2), 10)
              : 0;
            const botName = getBotName(aiIdx);
            coachEl.textContent = tx.es ? `Turno de ${botName}…` : `${botName} turn…`;
          } else if (rumiState.phase === 'draw') {
            coachEl.textContent = discardHelps
              ? (tx.es
                  ? `💡 Toma ${topDiscard.rank}${topDiscard.sym} del descarte: te ayuda a bajar o acoplar una jugada.`
                  : `💡 Take ${topDiscard.rank}${topDiscard.sym} from discard: it helps you meld or lay off.`)
              : (tx.es
                  ? '💡 Roba del mazo para buscar tríos (mismo valor) o escaleras (mismo palo).'
                  : '💡 Draw from the deck to build sets (same rank) or runs (same suit).');
          } else if (selCards.length > 0 && isValidRumiMeld(selCards)) {
            coachEl.textContent = tx.es
              ? `✅ Jugada válida (${selCards.map(c => c.rank + c.sym).join(' ')}): bájala para reducir puntos y acercarte al cierre.`
              : `✅ Valid meld (${selCards.map(c => c.rank + c.sym).join(' ')}): play it to reduce points and get closer to winning.`;
          } else if (selCards.length === 1 && rumiState.melds.some(m => canLayOffOnMeld(selCards[0], m.cards))) {
            coachEl.textContent = tx.es
              ? `✅ Acopla ${selCards[0].rank}${selCards[0].sym} a la mesa: quitas cartas altas sin necesitar 3 cartas.`
              : `✅ Lay off ${selCards[0].rank}${selCards[0].sym} onto the table: shed cards without needing a set of 3.`;
          } else if (reasons.size > 0) {
            const firstReason = Array.from(reasons.values())[0];
            coachEl.textContent = tx.es ? `💡 Prioriza las verdes: ${firstReason}` : `💡 Prioritize green cards: ${firstReason}`;
          } else if (rumiState.playerHand.length === 1) {
            coachEl.textContent = tx.es ? '💡 Te queda 1 carta: pulsa Descartar para cerrar y ganar la mano.' : '💡 1 card left: press Discard to close and win the hand.';
          } else {
            coachEl.textContent = tx.es ? '💡 Sin jugada lista: selecciona 1 carta y pulsa Descartar para pasar el turno.' : '💡 No meld ready: select 1 card and press Discard to end your turn.';
          }
        }
      }

      const endOv = qs('rumiEndOverlay');
      if (endOv) {
        if (endModalData) {
          endOv.style.display = 'flex';
          const tEl = qs('rumiEndTitle');
          const mEl = qs('rumiEndMsg');
          if (tEl) tEl.textContent = endModalData.title;
          if (mEl) mEl.textContent = endModalData.msg;
        } else {
          endOv.style.display = 'none';
        }
      }

      requestAnimationFrame(autoFitCards);
    }

    function serializeState() {
      return {
        variant: rumiState.variant,
        difficulty: rummyDifficulty,
        cardTheme: rummyCardTheme,
        deck: rumiState.deck,
        discard: rumiState.discard,
        playerHand: rumiState.playerHand,
        aiHands: rumiState.aiHands,
        aiScores: rumiState.aiScores,
        aiCount: rumiState.aiCount,
        aiHasMelded: rumiState.aiHasMelded,
        playerHasMelded: rumiState.playerHasMelded,
        melds: rumiState.melds,
        turn: rumiState.turn,
        phase: rumiState.phase,
        over: rumiState.over,
        moves: rumiState.moves,
        playerScore: rumiState.playerScore,
        newlyDrawnIds: Array.from(rumiState.newlyDrawnIds || [])
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.playerHand)) return;
      clearAi();
      lastAnnouncedTurn = null;
      endModalData = null;
      undoStack = [];
      rummyDifficulty = Math.min(9, Math.max(1, Number(d.difficulty) || 3));
      rummyCardTheme = RUMMY_CARD_THEMES.includes(d.cardTheme) ? d.cardTheme : 'alt';
      rumiState = {
        variant: normalizeVariant(d.variant),
        deck: Array.isArray(d.deck) ? d.deck : [],
        discard: Array.isArray(d.discard) ? d.discard : [],
        playerHand: d.playerHand,
        aiHands: Array.isArray(d.aiHands) ? d.aiHands : [[]],
        aiScores: Array.isArray(d.aiScores) ? d.aiScores : [0],
        aiCount: Number(d.aiCount) || 1,
        aiHasMelded: Array.isArray(d.aiHasMelded) ? d.aiHasMelded : [false],
        playerHasMelded: Boolean(d.playerHasMelded),
        aiHand: (Array.isArray(d.aiHands) && d.aiHands[0]) ? d.aiHands[0] : [],
        aiScore: (Array.isArray(d.aiScores) && d.aiScores[0]) ? d.aiScores[0] : 0,
        melds: Array.isArray(d.melds) ? d.melds : [],
        selectedIds: new Set(),
        turn: d.turn || 'player',
        phase: d.phase || 'draw',
        over: Boolean(d.over),
        moves: Array.isArray(d.moves) ? d.moves : [],
        playerScore: Number(d.playerScore) || 0,
        recycles: 0,
        requiredDiscardCardId: null,
        discardSnapshot: null,
        newlyDrawnIds: new Set(Array.isArray(d.newlyDrawnIds) ? d.newlyDrawnIds : [])
      };
      const modeSel = qs('rummyModeSelect');
      if (modeSel) modeSel.value = rumiState.variant === 'rummy500' ? 'rummy-500' : 'rummy-classic';
      renderRumiAll();
    }

    let activeDrag = null;
    function clearDragHighlights() {
      qs('rumiDiscardSlot')?.classList.remove('rumi-drop-hover');
      qs('rumiMeldsArea')?.classList.remove('rumi-drop-hover');
      qs('rumiPlayerHand')?.classList.remove('rumi-drop-hover');
    }

    function hitTest(el, x, y) {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12;
    }

    function startCardDrag(ev, sourceEl, info) {
      if (activeDrag) return;
      const startX = ev.clientX;
      const startY = ev.clientY;
      let ghost = null;
      let dragging = false;

      const onMove = (e) => {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) > 12) {
          dragging = true;
          ghost = sourceEl.cloneNode(true);
          ghost.classList.add('rumi-drag-ghost');
          ghost.style.width = `${sourceEl.offsetWidth || 83}px`;
          ghost.style.height = `${sourceEl.offsetHeight || 122}px`;
          ghost.style.color = getComputedStyle(sourceEl).color;
          ghost.style.background = getComputedStyle(sourceEl).background;
          ghost.style.borderRadius = '10px';
          document.body.appendChild(ghost);
          sourceEl.style.opacity = '0.35';
        }
        if (dragging && ghost) {
          ghost.style.left = `${e.clientX}px`;
          ghost.style.top = `${e.clientY}px`;
          clearDragHighlights();
          if (info.type === 'deck' || info.type === 'discard') {
            if (hitTest(qs('rumiPlayerHand'), e.clientX, e.clientY) || (e.clientY - startY) >= 35) {
              qs('rumiPlayerHand')?.classList.add('rumi-drop-hover');
            }
          } else if (info.type === 'hand' && rumiState.phase === 'play') {
            const meldsEl = qs('rumiMeldsArea');
            const meldsTop = meldsEl ? meldsEl.getBoundingClientRect().top : 0;
            const onDiscard = hitTest(qs('rumiDiscardSlot'), e.clientX, e.clientY);
            const aboveMelds = meldsEl && e.clientY < meldsTop - 8;
            const onMelds = hitTest(meldsEl, e.clientX, e.clientY);
            const candidate = info.card
              ? rumiState.playerHand.filter(x => rumiState.selectedIds.has(x.id) || x.id === info.card.id)
              : [];
            if ((onDiscard || aboveMelds) && candidate.length <= 1) {
              qs('rumiDiscardSlot')?.classList.add('rumi-drop-hover');
            } else if (onMelds) {
              qs('rumiMeldsArea')?.classList.add('rumi-drop-hover');
            }
          }
        }
      };

      const onUp = (e) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        clearDragHighlights();
        if (ghost) { ghost.remove(); ghost = null; }
        sourceEl.style.opacity = '';
        activeDrag = null;

        if (!dragging) {
          // Short tap / click behavior
          if (info.type === 'deck') {
            rumiDraw(false);
          } else if (info.type === 'discard') {
            rumiDraw(true, info.idx);
          } else if (info.type === 'hand' && info.card) {
            if (rumiState.selectedIds.has(info.card.id)) rumiState.selectedIds.delete(info.card.id);
            else rumiState.selectedIds.add(info.card.id);
            renderRumiAll();
          }
          return;
        }

        // Relaxed drag release behavior (mobile-friendly!)
        if (info.type === 'deck') {
          if (hitTest(qs('rumiPlayerHand'), e.clientX, e.clientY) || (e.clientY - startY) >= 35) {
            rumiDraw(false);
          }
        } else if (info.type === 'discard') {
          if (hitTest(qs('rumiPlayerHand'), e.clientX, e.clientY) || (e.clientY - startY) >= 35) {
            rumiDraw(true, info.idx);
          }
        } else if (info.type === 'hand' && info.card && rumiState.phase === 'play') {
          const card = info.card;
          const meldsEl = qs('rumiMeldsArea');
          const meldsTop = meldsEl ? meldsEl.getBoundingClientRect().top : 0;
          const onDiscard = hitTest(qs('rumiDiscardSlot'), e.clientX, e.clientY);
          const aboveMelds = meldsEl && e.clientY < meldsTop - 8;
          const onMelds = hitTest(meldsEl, e.clientX, e.clientY);
          const candidate = rumiState.playerHand.filter(x => rumiState.selectedIds.has(x.id) || x.id === card.id);
          const isValidMultiMeld = candidate.length >= 3 && isValidRumiMeld(candidate);

          // Above the flop/melds zone or directly on DISCARD -> discard (single card only)
          if (onDiscard || aboveMelds) {
            if (candidate.length <= 1) {
              rumiState.selectedIds = new Set([card.id]);
              rumiDiscardSelected();
            } else {
              const phaseEl = qs('rumiPhaseLabel');
              if (phaseEl) phaseEl.textContent = getTx().errDiscardOne;
            }
            return;
          }

          // Strict zone separation: FLOP / MELDS zone ONLY melds or lays off (NEVER discards!)
          if (onMelds) {
            if (isValidMultiMeld) {
              rumiState.selectedIds.add(card.id);
              rumiPlayMeld();
              return;
            }
            if (candidate.length <= 1) {
              const meldGroups = document.querySelectorAll('#rumiMeldsArea .rumi-meld-group');
              let droppedOnMeld = false;
              meldGroups.forEach((gEl, mIdx) => {
                if (droppedOnMeld || !hitTest(gEl, e.clientX, e.clientY)) return;
                const m = rumiState.melds[mIdx];
                if (m && canLayOffOnMeld(card, m.cards)) {
                  const dup = m.cards.some(x => x.suit === card.suit && x.val === card.val);
                  if (!dup) {
                    pushUndoSnapshot();
                    m.cards = sortMeldCards([...m.cards, card]);
                    if (rumiState.variant === 'rummy500') {
                      rumiState.playerScore += getRumiCardPoints(card, false, true, m.cards);
                    }
                    rumiState.playerHand = rumiState.playerHand.filter(x => x.id !== card.id);
                    rumiState.selectedIds.delete(card.id);
                    rumiState.moves.push(`Tú añadiste ${card.rank}${card.sym} a una jugada`);
                    droppedOnMeld = true;
                    if (!checkRumiEnd('player')) renderRumiAll();
                  }
                }
              });
              if (!droppedOnMeld) {
                const phaseEl = qs('rumiPhaseLabel');
                if (phaseEl) phaseEl.textContent = getTx().errInvalid;
              }
            } else {
              const phaseEl = qs('rumiPhaseLabel');
              if (phaseEl) phaseEl.textContent = getTx().errInvalid;
            }
          }
        }
      };

      activeDrag = { onMove, onUp };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="rummyStageArea"></div>';
      stageEl = qs('rummyStageArea');
      abortCtrl = new AbortController();
      buildMarkup();
      const sig = { signal: abortCtrl.signal };
      qs('rummyModeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rummy') return;
        const val = e.target.value;
        const nextMode = val === 'random'
          ? (rumiState.variant === 'rummy500' ? 'rummy-classic' : 'rummy-500')
          : val;
        initRumiGame({ mode: nextMode });
      }, sig);
      qs('rummyDiffSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rummy') return;
        const val = e.target.value;
        if (val === 'random') {
          initRumiGame({ variant: rumiState.variant, difficulty: 'random' });
        } else {
          rummyDifficulty = Math.min(9, Math.max(1, Number(val) || 3));
          initRumiGame({ variant: rumiState.variant, difficulty: rummyDifficulty });
        }
      }, sig);
      qs('themeSelect')?.addEventListener('change', (e) => {
        if (App.state.activeGame !== 'rummy') return;
        const val = e.target.value;
        if (val === 'random') {
          const pool = RUMMY_CARD_THEMES.filter(t => t !== rummyCardTheme);
          rummyCardTheme = pool[Math.floor(Math.random() * pool.length)] || 'alt';
        } else {
          rummyCardTheme = RUMMY_CARD_THEMES.includes(val) ? val : 'alt';
        }
        renderRumiAll();
      }, sig);
      qs('btnRandomTheme')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rummy') return;
        const pool = RUMMY_CARD_THEMES.filter(t => t !== rummyCardTheme);
        rummyCardTheme = pool[Math.floor(Math.random() * pool.length)] || 'alt';
        renderRumiAll();
      }, sig);
      qs('btnRummyUndo')?.addEventListener('click', () => {
        if (App.state.activeGame === 'rummy') undo();
      }, sig);
      qs('btnRummyHighlight')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rummy') return;
        showPlayableHighlight = !showPlayableHighlight;
        renderRumiAll();
      }, sig);
      qs('btnRummyControls')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rummy') return;
        showControlsBar = !showControlsBar;
        renderRumiAll();
      }, sig);
      syncTopbarControls();
    }

    function unmount() {
      clearAi();
      if (abortCtrl) { abortCtrl.abort(); abortCtrl = null; }
      stageEl = null;
    }

    const inst = {
      id: 'rummy',
      mount,
      unmount,
      startInitial: (o) => initRumiGame(Object.assign({ mode: 'random', difficulty: 'random', theme: 'random' }, o || {})),
      startNew: (o) => initRumiGame(o || {}),
      reset: () => initRumiGame({ variant: rumiState.variant }),
      resetCurrent: () => initRumiGame({ variant: rumiState.variant }),
      serializeState,
      deserializeState,
      requestAssist: () => {
        showCoachAssist = !showCoachAssist;
        const btn = qs('btnAssist');
        if (btn) {
          btn.classList.toggle('active', showCoachAssist);
          btn.setAttribute('aria-pressed', String(showCoachAssist));
        }
        renderRumiAll();
      },
      undo,
      onLanguageChange: () => renderRumiAll(),
      onResize: () => requestAnimationFrame(autoFitCards),
      getTitle: () => rumiState.variant === 'rummy500' ? getTx().title500 : getTx().titleClassic
    };
    rmNS.instance = inst;
    return inst;
  }

  rmNS.create = create;
})(window.GamesApp);
