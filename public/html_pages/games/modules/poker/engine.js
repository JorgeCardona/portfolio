/* ============================================================================
   GamesApp — Poker Module: Multi-Variant Game Engine
   Supports 11 playable variants:
     1. texas-holdem     6. razz
     2. omaha            7. short-deck
     3. omaha-hilo       8. badugi
     4. seven-card-stud  9. horse (rotates H-O-R-S-E each hand)
     5. five-card-draw  10. caribbean-stud (vs Dealer)
                        11. three-card-poker (vs Dealer)
   ============================================================================ */
((App) => {
  'use strict';

  const pkNS = App.games.poker = App.games.poker || {};

  const POKER_MODES = [
    'texas-holdem',
    'omaha',
    'omaha-hilo',
    'seven-card-stud',
    'five-card-draw',
    'razz',
    'short-deck',
    'badugi',
    'horse',
    'caribbean-stud',
    'three-card-poker',
    'blackjack'
  ];

  const HORSE_ORDER = ['texas-holdem', 'omaha-hilo', 'razz', 'seven-card-stud', 'stud-hilo'];

  const MODE_LABELS = {
    'texas-holdem':     { en: '♠ Poker - Texas Hold\'em',    es: '♠ Poker - Texas Hold\'em' },
    'omaha':            { en: '♦ Poker - Omaha',             es: '♦ Poker - Omaha' },
    'omaha-hilo':       { en: '♦ Poker - Omaha Hi-Lo',       es: '♦ Poker - Omaha Hi-Lo' },
    'seven-card-stud':  { en: '♣ Poker - Seven-Card Stud',   es: '♣ Poker - Seven-Card Stud' },
    'five-card-draw':   { en: '♥ Poker - Five-Card Draw',    es: '♥ Poker - Five-Card Draw' },
    'razz':             { en: '♠ Poker - Razz',              es: '♠ Poker - Razz' },
    'short-deck':       { en: '♦ Poker - Short Deck (6+)',   es: '♦ Poker - Baraja Corta (6+)' },
    'badugi':           { en: '♣ Poker - Badugi',            es: '♣ Poker - Badugi' },
    'horse':            { en: '♥ Poker - H.O.R.S.E.',        es: '♥ Poker - H.O.R.S.E.' },
    'caribbean-stud':   { en: '♠ Poker - Caribbean Stud',    es: '♠ Poker - Póker Caribeño' },
    'three-card-poker': { en: '♦ Poker - Three Card Poker',  es: '♦ Poker - Póker 3 Cartas' },
    'blackjack':        { en: '🂡 21 (Blackjack)',            es: '🂡 21 (Blackjack)' },
    'stud-hilo':        { en: '♣ Poker - Stud Hi-Lo',        es: '♣ Poker - Stud Hi-Lo' }
  };

  let nextCardId = 1;

  function createDeck(isShortDeck = false) {
    const E = pkNS.evaluator;
    const ranks = isShortDeck ? E.RANKS_SHORT : E.RANKS_STD;
    const deck = [];
    for (const suit of E.SUITS) {
      for (const rank of ranks) {
        deck.push({ id: `pk-${nextCardId++}`, suit, rank, faceUp: true });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function createInitialState() {
    return {
      mode: 'texas-holdem',
      activeVariant: 'texas-holdem',
      horseIdx: 0,
      themeMode: 'royal',
      activeTheme: 'royal',
      difficulty: 3,
      smallBlind: 10,
      bigBlind: 20,
      anteAmount: 20,
      startingChips: 5000,
      targetChips: 10000,
      bankrupt: false,
      sessionWon: false,
      handNum: 0,
      winsCount: 0,
      biggestPotWon: 0,
      autoAdvance: false,
      autoAdvanceTimer: null,
      deck: [],
      board: [],
      pot: 0,
      currentBet: 0,
      phase: 'idle', // 'idle' | 'betting' | 'draw' | 'showdown' | 'house-deal'
      street: 0,
      drawsDone: 0,
      maxDraws: 1,
      isHouseGame: false,
      dealerHand: [],
      dealerRevealed: false,
      activeSeat: 0,
      dealerBtn: 0,
      lastAggressor: -1,
      actionsThisStreet: 0,
      selectedDiscards: new Set(),
      winnerIds: [],
      winnerSummaryEn: '',
      winnerSummaryEs: '',
      assistData: null,
      actionLog: [],
      players: [
        { id: 0, nameEn: '🧑 You',  nameEs: '🧑 Tú',   isBot: false, chips: 5000, bet: 0, totalBet: 0, hole: [], folded: false, allIn: false, eliminated: false, lastAction: '', evalHigh: null, evalLow: null },
        { id: 1, nameEn: '👩 Luna', nameEs: '👩 Luna', isBot: true,  chips: 5000, bet: 0, totalBet: 0, hole: [], folded: false, allIn: false, eliminated: false, lastAction: '', evalHigh: null, evalLow: null },
        { id: 2, nameEn: '👨 Max',  nameEs: '👨 Max',  isBot: true,  chips: 5000, bet: 0, totalBet: 0, hole: [], folded: false, allIn: false, eliminated: false, lastAction: '', evalHigh: null, evalLow: null },
        { id: 3, nameEn: '👩 Iris', nameEs: '👩 Iris', isBot: true,  chips: 5000, bet: 0, totalBet: 0, hole: [], folded: false, allIn: false, eliminated: false, lastAction: '', evalHigh: null, evalLow: null }
      ]
    };
  }

  function resolveVariantForHand(S) {
    if (S.mode === 'horse') {
      const v = HORSE_ORDER[S.horseIdx % HORSE_ORDER.length];
      return v;
    }
    return S.mode;
  }

  function isStudVariant(v) {
    return v === 'seven-card-stud' || v === 'razz' || v === 'stud-hilo';
  }

  function isDrawVariant(v) {
    return v === 'five-card-draw' || v === 'badugi';
  }

  function isCommunityVariant(v) {
    return v === 'texas-holdem' || v === 'omaha' || v === 'omaha-hilo' || v === 'short-deck';
  }

  function isHouseVariant(v) {
    return v === 'caribbean-stud' || v === 'three-card-poker';
  }

  function logAction(S, en, es) {
    S.actionLog.unshift({ en, es });
    if (S.actionLog.length > 6) S.actionLog.pop();
  }

  function postChips(S, p, amt) {
    const paid = Math.min(p.chips, Math.max(0, Math.round(amt)));
    p.chips -= paid;
    p.bet += paid;
    p.totalBet += paid;
    S.pot += paid;
    if (p.chips === 0) p.allIn = true;
    return paid;
  }

  function updateEliminations(S) {
    if (S.isHouseGame) {
      if (S.players[0].chips <= 0) {
        S.players[0].chips = 0;
        S.players[0].eliminated = true;
        S.bankrupt = true;
      } else if (S.players[0].chips >= (S.targetChips || S.startingChips * 2)) {
        S.sessionWon = true;
      }
      return;
    }
    S.players.forEach(p => {
      if (p.chips <= 0) {
        p.chips = 0;
        p.eliminated = true;
        p.folded = true;
      }
    });
    if (S.players[0].eliminated || S.players[0].chips <= 0) {
      S.bankrupt = true;
      return;
    }
    const botsAlive = S.players.slice(1).filter(b => !b.eliminated && b.chips > 0);
    if (botsAlive.length === 0) {
      S.sessionWon = true;
    }
  }

  function reloadChips(S) {
    const stack = Math.min(20000, Math.max(1000, Number(S.startingChips) || 5000));
    S.players.forEach(p => {
      p.chips = stack;
      p.eliminated = false;
      p.folded = false;
      p.allIn = false;
    });
    S.bankrupt = false;
    S.sessionWon = false;
  }

  function startHand(S) {
    S.assistData = null;
    S.selectedDiscards.clear();
    S.winnerIds = [];
    S.winnerSummaryEn = '';
    S.winnerSummaryEs = '';
    S.actionLog = [];
    S.board = [];
    S.dealerHand = [];
    S.dealerRevealed = false;
    S.pot = 0;
    S.currentBet = 0;
    S.street = 0;
    S.drawsDone = 0;
    S.actionsThisStreet = 0;

    // Never auto-reload on bankruptcy/elimination — respect real session state
    S.players.forEach((p) => {
      if (p.chips <= 0) p.eliminated = true;
      p.bet = 0;
      p.totalBet = 0;
      p.hole = [];
      p.folded = Boolean(p.eliminated);
      p.allIn = false;
      p.lastAction = p.eliminated ? 'OUT' : '';
      p.evalHigh = null;
      p.evalLow = null;
    });

    if (S.players[0].eliminated || S.players[0].chips <= 0) {
      S.bankrupt = true;
      S.phase = 'showdown';
      return;
    }

    S.handNum++;
    if (S.mode === 'horse' && S.handNum > 1) {
      S.horseIdx = (S.horseIdx + 1) % HORSE_ORDER.length;
    }
    const v = resolveVariantForHand(S);
    S.activeVariant = v;
    S.isHouseGame = isHouseVariant(v);
    S.maxDraws = v === 'badugi' ? 3 : (v === 'five-card-draw' ? 1 : 0);
    S.deck = createDeck(v === 'short-deck');

    if (S.isHouseGame) {
      const ante = Math.min(S.players[0].chips, S.anteAmount);
      postChips(S, S.players[0], ante);
      const count = v === 'three-card-poker' ? 3 : 5;
      for (let i = 0; i < count; i++) {
        const pc = S.deck.pop(); pc.faceUp = true; S.players[0].hole.push(pc);
        const dc = S.deck.pop(); dc.faceUp = (i === 0); S.dealerHand.push(dc);
      }
      S.players.slice(1).forEach(b => { b.folded = true; });
      S.phase = 'betting';
      S.activeSeat = 0;
      logAction(S, `Ante posted: ${ante}. Play (Call) or Fold?`, `Ante puesto: ${ante}. ¿Jugar o Retirarse?`);
      return;
    }

    // Standard multi-player hand vs remaining active bots
    const liveSeats = S.players.filter(p => !p.eliminated && p.chips > 0);
    if (liveSeats.length <= 1) {
      updateEliminations(S);
      S.phase = 'showdown';
      return;
    }
    S.dealerBtn = nextEligibleSeat(S, S.dealerBtn);
    const sbSeat = nextEligibleSeat(S, S.dealerBtn);
    const bbSeat = nextEligibleSeat(S, sbSeat);

    if (isStudVariant(v)) {
      // Ante + 3rd street (2 down, 1 up) — skip eliminated players
      liveSeats.forEach(p => postChips(S, p, Math.min(5, S.smallBlind)));
      liveSeats.forEach(p => {
        for (let i = 0; i < 3; i++) {
          const c = S.deck.pop();
          c.faceUp = (i === 2) || !p.isBot;
          p.hole.push(c);
        }
      });
      S.currentBet = S.bigBlind;
      S.activeSeat = nextActiveSeat(S, -1);
      S.phase = 'betting';
      logAction(S, '3rd Street dealt. Your action.', '3.ª calle repartida. Tu turno.');
    } else {
      // Blinds (keep exact blind amounts unchanged)
      if (sbSeat >= 0) postChips(S, S.players[sbSeat], S.smallBlind);
      if (bbSeat >= 0) postChips(S, S.players[bbSeat], S.bigBlind);
      S.currentBet = S.bigBlind;

      const holeCount = (v === 'omaha' || v === 'omaha-hilo' || v === 'badugi') ? 4 : (v === 'five-card-draw' ? 5 : 2);
      liveSeats.forEach(p => {
        for (let i = 0; i < holeCount; i++) {
          const c = S.deck.pop();
          c.faceUp = !p.isBot;
          p.hole.push(c);
        }
      });
      S.phase = 'betting';
      S.activeSeat = nextActiveSeat(S, bbSeat >= 0 ? bbSeat : S.dealerBtn);
      S.lastAggressor = bbSeat;
      logAction(S, `Hand #${S.handNum} dealt · ${MODE_LABELS[v].en}`, `Mano #${S.handNum} · ${MODE_LABELS[v].es}`);
    }
  }

  function nextEligibleSeat(S, fromSeat) {
    for (let step = 1; step <= S.players.length; step++) {
      const idx = (Math.max(-1, fromSeat) + step) % S.players.length;
      const p = S.players[idx];
      if (!p.eliminated && p.chips > 0) return idx;
    }
    return 0;
  }

  function alivePlayers(S) {
    return S.players.filter(p => !p.eliminated && !p.folded);
  }

  function evaluatePlayerForVariant(S, p) {
    const E = pkNS.evaluator;
    const v = S.activeVariant;
    const all = p.hole.concat(S.board);
    p.evalHigh = null;
    p.evalLow = null;

    if (v === 'badugi') {
      p.evalHigh = E.evalBadugi(p.hole);
    } else if (v === 'three-card-poker') {
      p.evalHigh = E.eval3Card(p.hole);
    } else if (v === 'razz') {
      p.evalHigh = all.length >= 5 ? E.bestRazzFromCards(all) : null;
    } else if (v === 'omaha') {
      p.evalHigh = E.bestOmahaHigh(p.hole, S.board);
    } else if (v === 'omaha-hilo') {
      p.evalHigh = E.bestOmahaHigh(p.hole, S.board);
      p.evalLow = E.bestOmahaLow8(p.hole, S.board);
    } else if (v === 'stud-hilo') {
      p.evalHigh = all.length >= 5 ? E.bestHighFromCards(all, false) : null;
      p.evalLow = all.length >= 5 ? E.bestLow8FromCards(all) : null;
    } else if (v === 'short-deck') {
      p.evalHigh = all.length >= 5 ? E.bestHighFromCards(all, true) : null;
    } else {
      p.evalHigh = all.length >= 5 ? E.bestHighFromCards(all, false) : null;
    }
  }

  function resolveShowdown(S) {
    const E = pkNS.evaluator;
    const v = S.activeVariant;
    S.phase = 'showdown';
    S.assistData = null;

    // Reveal all surviving cards
    S.players.forEach(p => {
      if (!p.folded) p.hole.forEach(c => { c.faceUp = true; });
    });

    const contenders = alivePlayers(S);
    if (contenders.length === 1) {
      const w = contenders[0];
      w.chips += S.pot;
      S.winnerIds = [w.id];
      S.winnerSummaryEn = `${w.nameEn} wins ${S.pot} (others folded)`;
      S.winnerSummaryEs = `${w.nameEs} gana ${S.pot} (los demás se retiraron)`;
      if (w.id === 0) {
        S.winsCount++;
        if (S.pot > S.biggestPotWon) S.biggestPotWon = S.pot;
      }
      logAction(S, S.winnerSummaryEn, S.winnerSummaryEs);
      updateEliminations(S);
      return;
    }

    contenders.forEach(p => evaluatePlayerForVariant(S, p));

    // Hi-Lo split pot
    if (v === 'omaha-hilo' || v === 'stud-hilo') {
      let bestHi = null;
      contenders.forEach(p => {
        if (!bestHi || E.compareScoreVec(p.evalHigh?.score, bestHi.score) > 0) bestHi = p.evalHigh;
      });
      const hiWinners = contenders.filter(p => E.compareScoreVec(p.evalHigh?.score, bestHi?.score) === 0);

      let bestLo = null;
      contenders.forEach(p => {
        if (p.evalLow && (!bestLo || E.compareScoreVec(p.evalLow.score, bestLo.score) > 0)) bestLo = p.evalLow;
      });
      const loWinners = bestLo ? contenders.filter(p => p.evalLow && E.compareScoreVec(p.evalLow.score, bestLo.score) === 0) : [];

      const hiPot = loWinners.length ? Math.ceil(S.pot / 2) : S.pot;
      const loPot = loWinners.length ? Math.floor(S.pot / 2) : 0;

      const hiShare = Math.floor(hiPot / hiWinners.length);
      hiWinners.forEach(w => { w.chips += hiShare; });
      if (loWinners.length) {
        const loShare = Math.floor(loPot / loWinners.length);
        loWinners.forEach(w => { w.chips += loShare; });
      }

      const ids = new Set([...hiWinners.map(w => w.id), ...loWinners.map(w => w.id)]);
      S.winnerIds = Array.from(ids);
      const hiNamesEn = hiWinners.map(w => w.nameEn).join(', ');
      const hiNamesEs = hiWinners.map(w => w.nameEs).join(', ');
      if (loWinners.length) {
        const loNamesEn = loWinners.map(w => w.nameEn).join(', ');
        const loNamesEs = loWinners.map(w => w.nameEs).join(', ');
        S.winnerSummaryEn = `HIGH: ${hiNamesEn} (${bestHi.nameEn}) · LOW: ${loNamesEn} (${bestLo.nameEn})`;
        S.winnerSummaryEs = `ALTA: ${hiNamesEs} (${bestHi.nameEs}) · BAJA: ${loNamesEs} (${bestLo.nameEs})`;
      } else {
        S.winnerSummaryEn = `${hiNamesEn} scoops ${S.pot} (${bestHi.nameEn} · No Low)`;
        S.winnerSummaryEs = `${hiNamesEs} se lleva ${S.pot} (${bestHi.nameEs} · Sin Baja)`;
      }
      if (ids.has(0)) {
        S.winsCount++;
        if (S.pot > S.biggestPotWon) S.biggestPotWon = S.pot;
      }
      logAction(S, S.winnerSummaryEn, S.winnerSummaryEs);
      updateEliminations(S);
      return;
    }

    // Single winner (or exact tie split)
    let bestScore = null;
    let bestLabelEn = '';
    let bestLabelEs = '';
    contenders.forEach(p => {
      if (!bestScore || E.compareScoreVec(p.evalHigh?.score, bestScore) > 0) {
        bestScore = p.evalHigh?.score;
        bestLabelEn = p.evalHigh?.nameEn || '';
        bestLabelEs = p.evalHigh?.nameEs || '';
      }
    });
    const winners = contenders.filter(p => E.compareScoreVec(p.evalHigh?.score, bestScore) === 0);
    const share = Math.floor(S.pot / winners.length);
    winners.forEach(w => { w.chips += share; });
    S.winnerIds = winners.map(w => w.id);
    const namesEn = winners.map(w => w.nameEn).join(' & ');
    const namesEs = winners.map(w => w.nameEs).join(' y ');
    S.winnerSummaryEn = winners.length > 1
      ? `TIE (${namesEn}) split ${S.pot} · ${bestLabelEn}`
      : `${namesEn} wins ${S.pot} · ${bestLabelEn}`;
    S.winnerSummaryEs = winners.length > 1
      ? `EMPATE (${namesEs}) dividen ${S.pot} · ${bestLabelEs}`
      : `${namesEs} gana ${S.pot} · ${bestLabelEs}`;
    if (S.winnerIds.includes(0)) {
      S.winsCount++;
      if (S.pot > S.biggestPotWon) S.biggestPotWon = S.pot;
    }
    logAction(S, S.winnerSummaryEn, S.winnerSummaryEs);
    updateEliminations(S);
  }

  function advanceHouseGame(S, action) {
    const E = pkNS.evaluator;
    const hero = S.players[0];
    const ante = hero.totalBet;
    S.dealerHand.forEach(c => { c.faceUp = true; });
    S.dealerRevealed = true;
    S.phase = 'showdown';
    S.assistData = null;

    if (action === 'fold') {
      hero.folded = true;
      S.winnerIds = [];
      S.winnerSummaryEn = `Folded. Lost Ante (${ante}).`;
      S.winnerSummaryEs = `Retirado. Pierdes el Ante (${ante}).`;
      logAction(S, S.winnerSummaryEn, S.winnerSummaryEs);
      updateEliminations(S);
      return;
    }

    const raiseMult = S.activeVariant === 'three-card-poker' ? 1 : 2;
    const raiseAmt = Math.min(hero.chips, ante * raiseMult);
    postChips(S, hero, raiseAmt);

    const pEval = S.activeVariant === 'three-card-poker'
      ? E.eval3Card(hero.hole)
      : E.bestHighFromCards(hero.hole, false);
    const dEval = S.activeVariant === 'three-card-poker'
      ? E.eval3Card(S.dealerHand)
      : E.bestHighFromCards(S.dealerHand, false);

    hero.evalHigh = pEval;
    const dealerQual = S.activeVariant === 'three-card-poker'
      ? E.dealerQualifiesThreeCard(dEval)
      : E.dealerQualifiesCaribbean(dEval);

    if (!dealerQual) {
      const winAmt = ante * 2 + raiseAmt;
      hero.chips += winAmt;
      S.winnerIds = [0];
      S.winsCount++;
      if (winAmt > S.biggestPotWon) S.biggestPotWon = winAmt;
      S.winnerSummaryEn = `Dealer does not qualify (${dEval.nameEn}). You win Ante! (+${ante})`;
      S.winnerSummaryEs = `La banca no califica (${dEval.nameEs}). ¡Ganas el Ante! (+${ante})`;
      logAction(S, S.winnerSummaryEn, S.winnerSummaryEs);
      updateEliminations(S);
      return;
    }

    const cmp = E.compareScoreVec(pEval.score, dEval.score);
    if (cmp > 0) {
      // Payout bonus table for Caribbean Stud / Three Card
      let mult = 1;
      if (S.activeVariant === 'caribbean-stud') {
        const pay = { 9: 100, 8: 50, 7: 20, 6: 7, 5: 5, 4: 4, 3: 3, 2: 2 };
        mult = pay[pEval.category] || 1;
      } else {
        const pay3 = { 5: 5, 4: 4, 3: 1 };
        mult = pay3[pEval.category] || 1;
      }
      const totalReturn = ante * 2 + raiseAmt + raiseAmt * mult;
      hero.chips += totalReturn;
      S.winnerIds = [0];
      S.winsCount++;
      if (totalReturn > S.biggestPotWon) S.biggestPotWon = totalReturn;
      S.winnerSummaryEn = `You WIN with ${pEval.nameEn} vs Dealer ${dEval.nameEn}! (+${ante + raiseAmt * mult})`;
      S.winnerSummaryEs = `¡GANAS con ${pEval.nameEs} vs Banca ${dEval.nameEs}! (+${ante + raiseAmt * mult})`;
    } else if (cmp === 0) {
      hero.chips += ante + raiseAmt;
      S.winnerIds = [0];
      S.winnerSummaryEn = `PUSH! Tie (${pEval.nameEn}). Bets returned.`;
      S.winnerSummaryEs = `¡EMPATE! (${pEval.nameEs}). Apuestas devueltas.`;
    } else {
      S.winnerIds = [];
      S.winnerSummaryEn = `Dealer wins: ${dEval.nameEn} beats your ${pEval.nameEn}.`;
      S.winnerSummaryEs = `La banca gana: ${dEval.nameEs} vence a ${pEval.nameEs}.`;
    }
    logAction(S, S.winnerSummaryEn, S.winnerSummaryEs);
    updateEliminations(S);
  }

  function advanceStreetOrDraw(S) {
    S.players.forEach(p => { p.bet = 0; });
    S.currentBet = 0;
    S.actionsThisStreet = 0;
    S.assistData = null;

    if (alivePlayers(S).length <= 1) {
      resolveShowdown(S);
      return;
    }

    const v = S.activeVariant;
    if (isCommunityVariant(v)) {
      if (S.street === 0) {
        // Flop (3 cards)
        for (let i = 0; i < 3; i++) { const c = S.deck.pop(); c.faceUp = true; S.board.push(c); }
        S.street = 1;
        logAction(S, 'Flop dealt.', 'Flop repartido.');
      } else if (S.street === 1) {
        // Turn
        const c = S.deck.pop(); c.faceUp = true; S.board.push(c);
        S.street = 2;
        logAction(S, 'Turn dealt.', 'Turn repartido.');
      } else if (S.street === 2) {
        // River
        const c = S.deck.pop(); c.faceUp = true; S.board.push(c);
        S.street = 3;
        logAction(S, 'River dealt.', 'River repartido.');
      } else {
        resolveShowdown(S);
        return;
      }
      if (!canAnyoneAct(S)) {
        S.players.forEach(p => { if (!p.eliminated && !p.folded) p.hole.forEach(c => { c.faceUp = true; }); });
        S.activeSeat = -1;
        S.phase = 'runout';
        logAction(S, 'All-In! Dealing remaining cards…', '¡All-In! Repartiendo cartas restantes…');
      } else {
        S.activeSeat = nextActiveSeat(S, S.dealerBtn);
        if (S.activeSeat === -1) {
          S.phase = 'runout';
        } else {
          S.phase = 'betting';
        }
      }
      return;
    }

    if (isStudVariant(v)) {
      if (S.street < 4) {
        S.street++;
        const faceUp = (S.street < 4); // 4th, 5th, 6th up; 7th down
        S.players.forEach(p => {
          if (p.eliminated || p.folded) return;
          const c = S.deck.pop();
          if (c) {
            c.faceUp = faceUp || !p.isBot;
            p.hole.push(c);
          }
        });
        logAction(S, `${S.street + 3}th Street dealt.`, `${S.street + 3}.ª calle repartida.`);
        if (!canAnyoneAct(S)) {
          S.players.forEach(p => { if (!p.eliminated && !p.folded) p.hole.forEach(c => { c.faceUp = true; }); });
          S.activeSeat = -1;
          S.phase = 'runout';
        } else {
          S.activeSeat = nextActiveSeat(S, -1);
          S.phase = S.activeSeat === -1 ? 'runout' : 'betting';
        }
        return;
      }
      resolveShowdown(S);
      return;
    }

    if (isDrawVariant(v)) {
      if (S.drawsDone < S.maxDraws) {
        S.phase = 'draw';
        S.activeSeat = 0;
        logAction(S, `Draw round ${S.drawsDone + 1}/${S.maxDraws}: pick cards to replace.`, `Ronda de descarte ${S.drawsDone + 1}/${S.maxDraws}: elige cartas a cambiar.`);
      } else {
        resolveShowdown(S);
      }
    }
  }

  function canAnyoneAct(S) {
    const live = S.players.filter(p => !p.eliminated && !p.folded);
    if (live.length <= 1) return false;
    const ableToBet = live.filter(p => !p.allIn && p.chips > 0);
    if (ableToBet.length === 0) return false;
    if (ableToBet.length === 1) {
      return ableToBet[0].bet < S.currentBet;
    }
    return true;
  }

  function nextActiveSeat(S, fromSeat) {
    for (let step = 1; step <= S.players.length; step++) {
      const idx = (fromSeat + step) % S.players.length;
      const p = S.players[idx];
      if (!p.eliminated && !p.folded && !p.allIn) return idx;
    }
    return -1;
  }

  function isBettingRoundComplete(S) {
    const active = S.players.filter(p => !p.eliminated && !p.folded && !p.allIn);
    if (active.length === 0) return true;
    if (S.actionsThisStreet < active.length) return false;
    return active.every(p => p.bet === S.currentBet);
  }

  function applyPlayerAction(S, seatIdx, action, amount = 0) {
    const p = S.players[seatIdx];
    if (!p || p.folded) return;
    S.assistData = null;

    if (S.isHouseGame) {
      advanceHouseGame(S, action);
      return;
    }

    const toCall = Math.max(0, S.currentBet - p.bet);
    if (action === 'fold') {
      p.folded = true;
      p.lastAction = 'FOLD';
      logAction(S, `${p.nameEn} folds.`, `${p.nameEs} se retira.`);
    } else if (action === 'check') {
      p.lastAction = 'CHECK';
      logAction(S, `${p.nameEn} checks.`, `${p.nameEs} pasa.`);
    } else if (action === 'call') {
      const paid = postChips(S, p, toCall);
      p.lastAction = p.allIn ? 'ALL-IN' : `CALL ${paid}`;
      logAction(S, `${p.nameEn} calls ${paid}.`, `${p.nameEs} iguala ${paid}.`);
    } else if (action === 'raise') {
      const targetBet = Math.max(S.currentBet + S.bigBlind, Math.round(amount || S.currentBet + S.bigBlind));
      const need = targetBet - p.bet;
      const paid = postChips(S, p, need);
      if (p.bet > S.currentBet) {
        S.currentBet = p.bet;
        S.lastAggressor = seatIdx;
        S.actionsThisStreet = 0; // reset so others respond
      }
      p.lastAction = p.allIn ? 'ALL-IN' : `RAISE ${p.bet}`;
      logAction(S, `${p.nameEn} raises to ${p.bet}.`, `${p.nameEs} sube a ${p.bet}.`);
    }

    S.actionsThisStreet++;

    if (alivePlayers(S).length <= 1) {
      resolveShowdown(S);
      return;
    }

    if (isBettingRoundComplete(S)) {
      advanceStreetOrDraw(S);
    } else {
      const next = nextActiveSeat(S, seatIdx);
      if (next === -1) advanceStreetOrDraw(S);
      else S.activeSeat = next;
    }
  }

  function applyDrawRound(S, heroDiscardIndices) {
    // Hero discards
    const hero = S.players[0];
    if (hero && !hero.folded && heroDiscardIndices.length) {
      heroDiscardIndices.forEach(idx => {
        if (idx >= 0 && idx < hero.hole.length) {
          const nc = S.deck.pop();
          if (nc) { nc.faceUp = true; hero.hole[idx] = nc; }
        }
      });
      logAction(S, `You drew ${heroDiscardIndices.length} card(s).`, `Cambiaste ${heroDiscardIndices.length} carta(s).`);
    } else if (hero && !hero.folded) {
      logAction(S, 'You stand pat.', 'Te quedas servido.');
    }

    // Bots discard
    for (let i = 1; i < S.players.length; i++) {
      const b = S.players[i];
      if (b.folded) continue;
      const disc = pkNS.ai.decideDiscards(S.activeVariant, b.hole);
      disc.forEach(idx => {
        const nc = S.deck.pop();
        if (nc) { nc.faceUp = false; b.hole[idx] = nc; }
      });
      b.lastAction = disc.length ? `DRAW ${disc.length}` : 'STAND PAT';
    }

    S.selectedDiscards.clear();
    S.drawsDone++;
    S.players.forEach(p => { p.bet = 0; });
    S.currentBet = 0;
    S.actionsThisStreet = 0;
    S.phase = 'betting';
    S.activeSeat = nextActiveSeat(S, -1);
    if (S.activeSeat === -1) resolveShowdown(S);
  }

  pkNS.engine = {
    POKER_MODES,
    HORSE_ORDER,
    MODE_LABELS,
    createInitialState,
    startHand,
    reloadChips,
    applyPlayerAction,
    applyDrawRound,
    advanceStreetOrDraw,
    canAnyoneAct,
    nextActiveSeat,
    isBettingRoundComplete,
    evaluatePlayerForVariant,
    resolveShowdown
  };
})(window.GamesApp);
