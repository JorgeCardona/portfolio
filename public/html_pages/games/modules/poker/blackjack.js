/* ============================================================================
   GamesApp — Blackjack (21) 4-Player Square Table Module
   Seats: Dealer/Max (Top), Luna (Left, 90deg), Iris (Right, -90deg), You (Bottom)
   Turn order: Luna -> Iris -> You -> Dealer (Stand on 17)
   Features: Realistic basic-strategy bot AI, dynamic Ace 1/11, Natural 3:2,
             Hit, Stand, Double Down, Split (2 hands), Win/Loss/Push colors,
             and Out of Chips! modal with full Play Again reset.
   ============================================================================ */
((App) => {
  'use strict';

  const pkNS = App.games.poker = App.games.poker || {};
  const qs = (id) => document.getElementById(id);

  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = ['♠', '♥', '♦', '♣'];
  let nextBjCardId = 1;

  function cardBaseVal(rank) {
    if (rank === 'A') return 11;
    if (rank === 'J' || rank === 'Q' || rank === 'K') return 10;
    return parseInt(rank, 10) || 0;
  }

  function calcHandValue(cards) {
    let total = 0;
    let aces = 0;
    for (const c of (cards || [])) {
      total += cardBaseVal(c.rank);
      if (c.rank === 'A') aces++;
    }
    while (total > 21 && aces > 0) {
      total -= 10;
      aces--;
    }
    const isSoft = aces > 0 && total <= 21;
    const isBlackjack = (cards && cards.length === 2 && total === 21);
    const isBust = total > 21;
    return { total, isSoft, isBlackjack, isBust };
  }

  function createDeck() {
    const deck = [];
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({ id: `bj-${nextBjCardId++}`, suit, rank, faceUp: true });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function createState(startingChips = 5000) {
    const stack = Math.min(20000, Math.max(1000, Number(startingChips) || 5000));
    return {
      startingChips: stack,
      chips: stack,
      bet: Math.min(100, stack),
      handNum: 0,
      deck: [],
      dealer: [],
      dealerRevealed: false,
      bots: [
        { id: 'luna', nameEn: '👩 Luna', nameEs: '👩 Luna', pos: 'left',  chips: stack, bet: 100, cards: [], done: false, result: '', resultCls: '', eliminated: false },
        { id: 'iris', nameEn: '👩 Iris', nameEs: '👩 Iris', pos: 'right', chips: stack, bet: 100, cards: [], done: false, result: '', resultCls: '', eliminated: false }
      ],
      hands: [{ cards: [], bet: 0, done: false, result: '', resultCls: '' }],
      activeHandIdx: 0,
      turnOwner: 'none', // 'luna' | 'iris' | 'you' | 'dealer' | 'done'
      phase: 'betting',  // 'betting' | 'playing' | 'done'
      bankrupt: false,
      summaryEn: '',
      summaryEs: '',
      summaryCls: '',
      turnTimer: null
    };
  }

  function clearBjTimer(bj) {
    if (bj && bj.turnTimer) {
      clearTimeout(bj.turnTimer);
      bj.turnTimer = null;
    }
  }

  function drawCard(bj, faceUp = true) {
    if (bj.deck.length < 12) bj.deck = createDeck();
    const c = bj.deck.pop();
    c.faceUp = faceUp;
    return c;
  }

  // Realistic basic-strategy Blackjack decision for bots (Luna & Iris)
  function decideBotAction(bot, dealerUpVal) {
    const v = calcHandValue(bot.cards);
    if (v.isBust || v.total >= 21) return 'stand';
    if (bot.cards.length === 2 && bot.chips >= bot.bet) {
      if (v.total === 11) return 'double';
      if (v.total === 10 && dealerUpVal <= 9) return 'double';
      if (v.isSoft && (v.total === 16 || v.total === 17) && dealerUpVal >= 3 && dealerUpVal <= 6) return 'double';
    }
    if (v.isSoft) {
      if (v.total <= 17) return 'hit';
      if (v.total === 18 && dealerUpVal >= 9) return 'hit';
      return 'stand';
    }
    if (v.total <= 11) return 'hit';
    if (v.total >= 17) return 'stand';
    // 12..16: stand vs weak dealer (2..6), hit vs strong dealer (7..11)
    if (dealerUpVal >= 2 && dealerUpVal <= 6) {
      if (v.total === 12 && (dealerUpVal === 2 || dealerUpVal === 3)) return 'hit';
      return 'stand';
    }
    return 'hit';
  }

  function playBotOneStep(bj, botIdx) {
    const bot = bj.bots[botIdx];
    if (!bot || bot.done || bot.eliminated) return true;
    const upVal = cardBaseVal(bj.dealer[1]?.rank || '10');
    const act = decideBotAction(bot, upVal);
    if (act === 'double') {
      bot.chips -= bot.bet;
      bot.bet *= 2;
      bot.cards.push(drawCard(bj, true));
      bot.done = true;
      return true;
    }
    if (act === 'hit') {
      bot.cards.push(drawCard(bj, true));
      const v = calcHandValue(bot.cards);
      if (v.isBust || v.total >= 21) {
        bot.done = true;
        return true;
      }
      return false; // bot continues hitting on next tick
    }
    bot.done = true;
    return true;
  }

  function scheduleBotSequence(bj, callbacks) {
    clearBjTimer(bj);
    const step = () => {
      bj.turnTimer = null;
      if (bj.phase !== 'playing') return;
      if (bj.turnOwner === 'luna') {
        const done = playBotOneStep(bj, 0);
        if (done) {
          bj.turnOwner = (!bj.bots[1].eliminated && !bj.bots[1].done) ? 'iris' : 'you';
        }
        callbacks.onUpdate();
        if (bj.turnOwner === 'luna' || bj.turnOwner === 'iris') {
          bj.turnTimer = setTimeout(step, 520);
        }
        return;
      }
      if (bj.turnOwner === 'iris') {
        const done = playBotOneStep(bj, 1);
        if (done) {
          bj.turnOwner = 'you';
          // Check if hero already has natural blackjack -> auto-advance to dealer
          if (calcHandValue(bj.hands[0].cards).isBlackjack) {
            bj.hands[0].done = true;
            advanceAfterHand(bj);
          }
        }
        callbacks.onUpdate();
        if (bj.turnOwner === 'iris') {
          bj.turnTimer = setTimeout(step, 520);
        }
      }
    };
    bj.turnTimer = setTimeout(step, 480);
  }

  function dealRound(bj, callbacks) {
    clearBjTimer(bj);
    if (bj.chips <= 0) { bj.bankrupt = true; bj.phase = 'done'; return; }
    const stake = Math.min(bj.chips, Math.max(10, Number(bj.bet) || 100));
    bj.bet = stake;
    bj.chips -= stake;
    bj.handNum++;
    bj.deck = createDeck();
    bj.dealerRevealed = false;
    bj.summaryEn = '';
    bj.summaryEs = '';
    bj.summaryCls = '';

    // Bots post bets (skip if eliminated)
    bj.bots.forEach(bot => {
      bot.cards = [];
      bot.result = '';
      bot.resultCls = '';
      if (bot.chips <= 0) { bot.eliminated = true; bot.done = true; return; }
      bot.eliminated = false;
      bot.done = false;
      bot.bet = Math.min(bot.chips, stake);
      bot.chips -= bot.bet;
      bot.cards.push(drawCard(bj, true), drawCard(bj, true));
      if (calcHandValue(bot.cards).isBlackjack) bot.done = true;
    });

    const p1 = drawCard(bj, true);
    const d1 = drawCard(bj, false); // hole card hidden until Dealer turn
    const p2 = drawCard(bj, true);
    const d2 = drawCard(bj, true);

    bj.dealer = [d1, d2];
    bj.hands = [{ cards: [p1, p2], bet: stake, done: false, result: '', resultCls: '' }];
    bj.activeHandIdx = 0;
    bj.phase = 'playing';

    // If Dealer has natural Blackjack, reveal immediately and resolve everyone
    if (calcHandValue(bj.dealer).isBlackjack) {
      bj.dealerRevealed = true;
      bj.dealer.forEach(c => { c.faceUp = true; });
      bj.bots.forEach(b => { b.done = true; });
      bj.hands[0].done = true;
      resolveRound(bj, true);
      return;
    }

    // Turn order: Luna -> Iris -> You -> Dealer
    if (!bj.bots[0].eliminated && !bj.bots[0].done) bj.turnOwner = 'luna';
    else if (!bj.bots[1].eliminated && !bj.bots[1].done) bj.turnOwner = 'iris';
    else bj.turnOwner = 'you';

    if (bj.turnOwner === 'luna' || bj.turnOwner === 'iris') {
      if (callbacks) scheduleBotSequence(bj, callbacks);
    } else if (calcHandValue(bj.hands[0].cards).isBlackjack) {
      bj.hands[0].done = true;
      advanceAfterHand(bj);
    }
  }

  function canDouble(bj) {
    if (bj.phase !== 'playing' || bj.turnOwner !== 'you') return false;
    const h = bj.hands[bj.activeHandIdx];
    return Boolean(h && !h.done && h.cards.length === 2 && bj.chips >= h.bet);
  }

  function canSplit(bj) {
    if (bj.phase !== 'playing' || bj.turnOwner !== 'you' || bj.hands.length >= 2) return false;
    const h = bj.hands[bj.activeHandIdx];
    if (!h || h.done || h.cards.length !== 2) return false;
    if (bj.chips < h.bet) return false;
    return cardBaseVal(h.cards[0].rank) === cardBaseVal(h.cards[1].rank);
  }

  function hit(bj) {
    if (bj.phase !== 'playing' || bj.turnOwner !== 'you') return;
    const h = bj.hands[bj.activeHandIdx];
    if (!h || h.done) return;
    h.cards.push(drawCard(bj, true));
    const v = calcHandValue(h.cards);
    if (v.isBust || v.total === 21) {
      h.done = true;
      advanceAfterHand(bj);
    }
  }

  function stand(bj) {
    if (bj.phase !== 'playing' || bj.turnOwner !== 'you') return;
    const h = bj.hands[bj.activeHandIdx];
    if (!h) return;
    h.done = true;
    advanceAfterHand(bj);
  }

  function doubleDown(bj) {
    if (!canDouble(bj)) return;
    const h = bj.hands[bj.activeHandIdx];
    bj.chips -= h.bet;
    h.bet *= 2;
    h.cards.push(drawCard(bj, true));
    h.done = true;
    advanceAfterHand(bj);
  }

  function split(bj) {
    if (!canSplit(bj)) return;
    const h = bj.hands[0];
    bj.chips -= h.bet;
    const c1 = h.cards[0];
    const c2 = h.cards[1];
    bj.hands = [
      { cards: [c1, drawCard(bj, true)], bet: h.bet, done: false, result: '', resultCls: '' },
      { cards: [c2, drawCard(bj, true)], bet: h.bet, done: false, result: '', resultCls: '' }
    ];
    bj.activeHandIdx = 0;
  }

  function advanceAfterHand(bj) {
    const nextIdx = bj.hands.findIndex((h, i) => i > bj.activeHandIdx && !h.done);
    if (nextIdx !== -1) {
      bj.activeHandIdx = nextIdx;
      return;
    }
    bj.turnOwner = 'dealer';
    bj.dealerRevealed = true;
    bj.dealer.forEach(c => { c.faceUp = true; });
    const anyAlive = bj.hands.some(h => !calcHandValue(h.cards).isBust) ||
                     bj.bots.some(b => !b.eliminated && !calcHandValue(b.cards).isBust);
    if (anyAlive) {
      while (calcHandValue(bj.dealer).total < 17) {
        bj.dealer.push(drawCard(bj, true));
      }
    }
    resolveRound(bj, false);
  }

  function evaluateOutcomeAgainstDealer(cards, bet, dVal, dealerNat) {
    const v = calcHandValue(cards);
    if (v.isBust) return { payout: 0, delta: -bet, result: 'BUST', cls: 'win-max' };
    if (v.isBlackjack && !dealerNat) {
      const bonus = Math.floor(bet * 1.5);
      return { payout: bet + bonus, delta: bonus, result: 'BJ 3:2', cls: 'win-you' };
    }
    if (dealerNat && !v.isBlackjack) return { payout: 0, delta: -bet, result: 'LOSE', cls: 'win-max' };
    if (dVal.isBust || v.total > dVal.total) return { payout: bet * 2, delta: bet, result: 'WIN', cls: 'win-you' };
    if (v.total === dVal.total) return { payout: bet, delta: 0, result: 'PUSH', cls: 'win-tie' };
    return { payout: 0, delta: -bet, result: 'LOSE', cls: 'win-max' };
  }

  function resolveRound(bj, dealerNat) {
    clearBjTimer(bj);
    bj.phase = 'done';
    bj.turnOwner = 'done';
    bj.dealerRevealed = true;
    bj.dealer.forEach(c => { c.faceUp = true; });
    const dVal = calcHandValue(bj.dealer);

    // Resolve bots independently vs Dealer
    bj.bots.forEach(bot => {
      if (bot.eliminated || bot.cards.length === 0) return;
      const res = evaluateOutcomeAgainstDealer(bot.cards, bot.bet, dVal, dealerNat);
      bot.chips += res.payout;
      bot.result = res.result;
      bot.resultCls = res.cls;
      if (bot.chips <= 0) { bot.chips = 0; bot.eliminated = true; }
    });

    // Resolve hero hand(s) independently vs Dealer
    let totalDelta = 0;
    let wins = 0;
    let losses = 0;
    let pushes = 0;
    bj.hands.forEach(h => {
      const res = evaluateOutcomeAgainstDealer(h.cards, h.bet, dVal, dealerNat);
      bj.chips += res.payout;
      h.result = res.result;
      h.resultCls = res.cls;
      totalDelta += res.delta;
      if (res.cls === 'win-you') wins++;
      else if (res.cls === 'win-max') losses++;
      else pushes++;
    });

    if (bj.chips <= 0) {
      bj.chips = 0;
      bj.bankrupt = true;
    }

    const pBestVal = calcHandValue(bj.hands[0]?.cards || []).total;
    if (wins > 0 && losses === 0) {
      bj.summaryCls = 'win-you';
      if (bj.hands.some(h => h.result === 'BJ 3:2')) {
        bj.summaryEn = `Blackjack! You Win +${totalDelta} (3:2)`;
        bj.summaryEs = `¡Blackjack! Ganaste +${totalDelta} (3:2)`;
      } else if (dVal.isBust) {
        bj.summaryEn = `You Win! +${totalDelta} · Dealer Busts (${dVal.total})!`;
        bj.summaryEs = `¡Ganaste! +${totalDelta} · El Dealer se pasó (${dVal.total})`;
      } else {
        bj.summaryEn = `You Win! +${totalDelta} · Your ${pBestVal} beats Dealer's ${dVal.total}`;
        bj.summaryEs = `¡Ganaste! +${totalDelta} (${pBestVal} vs ${dVal.total})`;
      }
    } else if (losses > 0 && wins === 0) {
      bj.summaryCls = 'win-max';
      const anyBust = bj.hands.every(h => calcHandValue(h.cards).isBust);
      if (anyBust) {
        bj.summaryEn = `Bust (${pBestVal})! You Lose -${Math.abs(totalDelta)}`;
        bj.summaryEs = `Te pasaste (${pBestVal}). Pierdes -${Math.abs(totalDelta)}`;
      } else {
        bj.summaryEn = `Dealer Wins (${dVal.total} vs ${pBestVal}) · -${Math.abs(totalDelta)}`;
        bj.summaryEs = `Gana el Dealer (${dVal.total} vs ${pBestVal}) · -${Math.abs(totalDelta)}`;
      }
    } else if (totalDelta === 0 && pushes > 0 && wins === 0 && losses === 0) {
      bj.summaryCls = 'win-tie';
      bj.summaryEn = `Push! Tie at ${dVal.total} · Bet returned`;
      bj.summaryEs = `Empate (${pBestVal} vs ${dVal.total}) · Apuesta devuelta`;
    } else {
      bj.summaryCls = totalDelta > 0 ? 'win-you' : (totalDelta < 0 ? 'win-max' : 'win-tie');
      bj.summaryEn = `Split result: ${totalDelta >= 0 ? '+' : ''}${totalDelta}`;
      bj.summaryEs = `Resultado dividido: ${totalDelta >= 0 ? '+' : ''}${totalDelta}`;
    }
  }

  function renderBotSeat(bot, activeTheme, bj, isEs) {
    const isTurn = (bj.phase === 'playing' && bj.turnOwner === bot.id);
    const cls = ['pk-seat', `pk-seat-${bot.pos}`];
    if (isTurn) cls.push('active-turn');
    if (bot.eliminated) cls.push('eliminated', 'folded');
    if (bj.phase === 'done' && bot.resultCls) cls.push('winner', bot.resultCls);

    const v = calcHandValue(bot.cards);
    const badge = bot.eliminated
      ? `<span class="pk-seat-badge pk-out-badge">OUT</span>`
      : (bj.phase === 'done' && bot.result
        ? `<span class="pk-seat-badge">${bot.result} (${v.total})</span>`
        : (bot.cards.length ? `<span class="pk-seat-badge">${v.total}${v.isSoft ? '*' : ''}</span>` : ''));

    const cardsHtml = bot.eliminated
      ? `<div class="pk-out-tag">${isEs ? '❌ OUT' : '❌ OUT'}</div>`
      : bot.cards.map(c => `<div class="pk-card-rot-slot">${pkNS.renderer.renderCardHtml(c, activeTheme)}</div>`).join('');

    return `
      <div class="pk-seat-slot pk-slot-${bot.pos}">
        <div class="${cls.join(' ')}" style="--n-cards:${Math.max(1, bot.cards.length || 2)};">
          <div class="pk-seat-head">
            <span>${isEs ? bot.nameEs : bot.nameEn} · 🪙${bot.chips}</span>
            ${badge}
          </div>
          <div class="pk-cards-row">${cardsHtml}</div>
        </div>
      </div>
    `;
  }

  function render(stageEl, bj, activeTheme, callbacks) {
    if (!stageEl) return;
    const isEs = (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
    const R = pkNS.renderer;

    // Update topbar pills
    const pPot = qs('valPokerPot');
    const pChips = qs('valPokerChips');
    const pHand = qs('valPokerHand');
    const totalBet = bj.phase === 'betting' ? bj.bet : bj.hands.reduce((s, h) => s + h.bet, 0);
    if (pPot) pPot.textContent = `💰 ${isEs ? 'Apuesta' : 'Bet'}: ${totalBet}`;
    if (pChips) pChips.textContent = `🪙 ${isEs ? 'Fichas' : 'Chips'}: ${bj.chips}`;
    if (pHand) pHand.textContent = `# ${isEs ? 'Juego' : 'Game'} #${bj.handNum || 1}`;

    // Top: Dealer / Max
    const dCards = bj.dealer.map(c => R.renderCardHtml(c, activeTheme, { forceHidden: !c.faceUp })).join('');
    const dScoreText = bj.dealer.length === 0
      ? '—'
      : (bj.dealerRevealed
          ? `${calcHandValue(bj.dealer).total}`
          : `${cardBaseVal(bj.dealer[1]?.rank || '0')} + ?`);

    const dealerHtml = `
      <div class="pk-seat-slot pk-slot-top">
        <div class="pk-seat pk-seat-top ${bj.phase === 'done' && bj.summaryCls === 'win-max' ? 'winner win-max' : ''}">
          <div class="pk-seat-head">
            <span title="${isEs ? 'El Dealer se planta en 17' : 'Dealer stands on 17'}">👨 ${isEs ? 'Max (Dealer)' : 'Max (Dealer)'}</span>
            <span class="pk-seat-badge">${isEs ? 'Puntos' : 'Score'}: ${dScoreText}</span>
          </div>
          <div class="pk-cards-row">${dCards || `<div style="opacity:.65;padding:18px 14px;font-weight:700;">${isEs ? 'Elige apuesta y pulsa Repartir' : 'Pick a bet and press Deal'}</div>`}</div>
        </div>
      </div>
    `;

    // Left: Luna & Right: Iris
    const lunaHtml = renderBotSeat(bj.bots[0], activeTheme, bj, isEs);
    const irisHtml = renderBotSeat(bj.bots[1], activeTheme, bj, isEs);

    // Center: live turn indicator (only while playing) or round result banner (when done)
    const turnNote = bj.phase === 'playing'
      ? (bj.turnOwner === 'luna' ? (isEs ? '⏳ Turno de Luna…' : '⏳ Luna\'s turn…')
        : (bj.turnOwner === 'iris' ? (isEs ? '⏳ Turno de Iris…' : '⏳ Iris\'s turn…')
          : (isEs ? '🟢 Tu turno' : '🟢 Your turn')))
      : '';

    const centerBanner = (bj.phase === 'done' && (bj.summaryEn || bj.summaryEs))
      ? `<div class="pk-winner-banner ${bj.summaryCls}">${isEs ? bj.summaryEs : bj.summaryEn}</div>`
      : '';
    const centerHtml = `
      <div class="pk-center pk-slot-center">
        ${turnNote ? `<div class="pk-pot-display">${turnNote}</div>` : ''}
        ${centerBanner}
      </div>
    `;

    // Bottom: You + vertical buttons
    const handsHtml = bj.hands.map((h, idx) => {
      const hv = calcHandValue(h.cards);
      const isAct = (bj.phase === 'playing' && bj.turnOwner === 'you' && idx === bj.activeHandIdx && bj.hands.length > 1);
      const cls = ['pk-seat', 'pk-hero-seat', 'bj-player-you'];
      if (isAct || (bj.phase === 'playing' && bj.turnOwner === 'you' && bj.hands.length === 1)) cls.push('active-turn');
      if (bj.phase === 'done' && h.resultCls) cls.push('winner', h.resultCls);
      const scoreLabel = h.cards.length === 0
        ? '—'
        : `${hv.total}${hv.isBlackjack ? ' BJ!' : (hv.isBust ? ' BUST' : (hv.isSoft ? (isEs ? ' suave' : ' soft') : ''))}`;
      const cardsHtml = h.cards.map(c => R.renderCardHtml(c, activeTheme)).join('');
      return `
        <div class="${cls.join(' ')}">
          <div class="pk-seat-head">
            <span>🧑 ${isEs ? 'Tú' : 'You'}${bj.hands.length > 1 ? ` #${idx + 1}` : ''} · 🪙${bj.chips}</span>
            <span class="pk-seat-badge">${isEs ? 'Puntos' : 'Score'}: ${scoreLabel}</span>
          </div>
          <div class="pk-cards-row">${cardsHtml || `<div style="opacity:.75;padding:18px 14px;font-weight:700;text-align:center;">${isEs ? 'Elige apuesta y pulsa Repartir' : 'Pick a bet and press Deal'}</div>`}</div>
        </div>
      `;
    }).join('');

    let actionsHtml = '';
    if (bj.phase === 'betting') {
      const chipsOpts = [50, 100, 250, 500, 1000];
      actionsHtml = `
        <div class="pk-hero-actions bj-bet-panel">
          <div class="bj-bet-grid">
            ${chipsOpts.map(v => `<button type="button" class="bj-bet-btn ${bj.bet === v ? 'active' : ''}" data-bj-bet="${v}" ${v > bj.chips ? 'disabled' : ''}>${v}</button>`).join('')}
            <button type="button" class="bj-bet-btn ${bj.bet === bj.chips ? 'active' : ''}" data-bj-bet="${bj.chips}">All-In</button>
          </div>
          <button type="button" class="pk-action-btn pk-next bj-deal-btn" id="bjDealBtn">▶ ${isEs ? `Repartir (${bj.bet})` : `Deal (${bj.bet})`}</button>
        </div>
      `;
    } else if (bj.phase === 'playing') {
      const myTurn = bj.turnOwner === 'you';
      actionsHtml = `
        <div class="pk-hero-actions">
          <button type="button" class="pk-action-btn pk-call" id="bjHitBtn" ${myTurn ? '' : 'disabled'}>➕ ${isEs ? 'Pedir (Hit)' : 'Hit'}</button>
          <button type="button" class="pk-action-btn pk-check" id="bjStandBtn" ${myTurn ? '' : 'disabled'}>✋ ${isEs ? 'Plantarse (Stand)' : 'Stand'}</button>
          <button type="button" class="pk-action-btn pk-raise" id="bjDoubleBtn" ${canDouble(bj) ? '' : 'disabled'}>2× ${isEs ? 'Doblar' : 'Double Down'}</button>
          <button type="button" class="pk-action-btn pk-fold" id="bjSplitBtn" ${canSplit(bj) ? '' : 'disabled'}>✂ ${isEs ? 'Dividir' : 'Split'}</button>
        </div>
      `;
    } else {
      actionsHtml = `
        <div class="pk-hero-actions">
          <button type="button" class="pk-action-btn pk-next" id="bjNextBtn">${bj.bankrupt ? (isEs ? '↻ Nuevo juego' : '↻ New Game') : (isEs ? '► Siguiente mano' : '► Next Hand')}</button>
        </div>
      `;
    }

    const bankruptModalHtml = bj.bankrupt ? `
      <div class="pk-bankrupt-backdrop" id="pkBankruptModal">
        <div class="pk-bankrupt-card">
          <div style="font-size:44px;line-height:1;">💸</div>
          <h3>${isEs ? '¡Sin fichas!' : 'Out of Chips!'}</h3>
          <p>${isEs
            ? `Te quedaste sin fichas tras <strong>${bj.handNum}</strong> mano(s).`
            : `You ran out of chips after <strong>${bj.handNum}</strong> hand(s).`}</p>
          <div class="pk-btn-row">
            <button type="button" class="pk-action-btn pk-next" id="bjModalPlayAgainBtn">↺ ${isEs ? 'Jugar de nuevo' : 'Play Again'}</button>
            <button type="button" class="pk-action-btn pk-call" id="bjNewSessionBtn">✨ ${isEs ? 'Nueva sesión' : 'New Session'}</button>
          </div>
        </div>
      </div>
    ` : '';

    stageEl.innerHTML = `
      <div class="pk-table pk-table-square">
        ${dealerHtml}
        ${lunaHtml}
        ${irisHtml}
        ${centerHtml}
        <div class="pk-seat-slot pk-slot-bottom">
          <div class="pk-hero-row">
            <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:stretch;">${handsHtml}</div>
            ${actionsHtml}
          </div>
        </div>
      </div>
      ${bankruptModalHtml}
    `;

    stageEl.querySelectorAll('[data-bj-bet]').forEach(btn => {
      btn.addEventListener('click', () => {
        bj.bet = Math.min(bj.chips, Math.max(10, Number(btn.dataset.bjBet) || 100));
        callbacks.onUpdate();
      });
    });
    stageEl.querySelector('#bjDealBtn')?.addEventListener('click', () => { dealRound(bj, callbacks); callbacks.onUpdate(); });
    stageEl.querySelector('#bjHitBtn')?.addEventListener('click', () => { hit(bj); callbacks.onUpdate(); });
    stageEl.querySelector('#bjStandBtn')?.addEventListener('click', () => { stand(bj); callbacks.onUpdate(); });
    stageEl.querySelector('#bjDoubleBtn')?.addEventListener('click', () => { doubleDown(bj); callbacks.onUpdate(); });
    stageEl.querySelector('#bjSplitBtn')?.addEventListener('click', () => { split(bj); callbacks.onUpdate(); });
    stageEl.querySelector('#bjNextBtn')?.addEventListener('click', () => {
      clearBjTimer(bj);
      if (bj.bankrupt) callbacks.onRestart();
      else {
        bj.phase = 'betting';
        bj.turnOwner = 'none';
        bj.dealer = [];
        bj.dealerRevealed = false;
        bj.bots.forEach(b => { b.cards = []; b.result = ''; b.resultCls = ''; });
        bj.hands = [{ cards: [], bet: 0, done: false, result: '', resultCls: '' }];
        callbacks.onUpdate();
      }
    });
    stageEl.querySelector('#bjModalPlayAgainBtn')?.addEventListener('click', () => { clearBjTimer(bj); callbacks.onRestart(); });
    stageEl.querySelector('#bjNewSessionBtn')?.addEventListener('click', () => { clearBjTimer(bj); callbacks.onNewSession(); });
  }

  pkNS.blackjack = {
    createState,
    calcHandValue,
    decideBotAction,
    dealRound,
    hit,
    stand,
    doubleDown,
    split,
    canDouble,
    canSplit,
    clearBjTimer,
    render
  };
})(window.GamesApp);
