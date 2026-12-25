/* ============================================================================
   GamesApp — Poker Module: AI Decision Engine & Strategic Assist Advisor
   Uses hand strength, pot odds, difficulty level (1..5), and occasional bluff.
   ============================================================================ */
((App) => {
  'use strict';

  const pkNS = App.games.poker = App.games.poker || {};

  function decideBetAction(ctx) {
    const {
      variant,
      holeCards,
      boardCards,
      toCall,
      pot,
      chips,
      minRaise,
      difficulty = 3,
      allowBluff = true
    } = ctx;

    const E = pkNS.evaluator;
    const strength = E.getNormalizedStrength(variant, holeCards, boardCards);
    const potOdds = toCall > 0 ? toCall / Math.max(1, pot + toCall) : 0;
    const aggFactor = 0.06 + (difficulty - 1) * 0.03;
    const bluffChance = allowBluff ? (0.04 + difficulty * 0.025) : 0;
    const r = Math.random();

    if (chips <= 0) return { action: 'check', amount: 0, reasonEn: 'All-in.', reasonEs: 'Todo adentro.' };

    // Facing no bet
    if (toCall <= 0) {
      if (strength >= 0.72 || (r < bluffChance && difficulty >= 2)) {
        const amt = Math.min(chips, Math.max(minRaise, Math.round(pot * (0.45 + aggFactor))));
        return {
          action: 'raise',
          amount: amt,
          reasonEn: strength >= 0.72 ? 'Strong hand — bet for value.' : 'Semi-bluff bet to apply pressure.',
          reasonEs: strength >= 0.72 ? 'Mano fuerte — apuesta por valor.' : 'Farol controlado para presionar.'
        };
      }
      return {
        action: 'check',
        amount: 0,
        reasonEn: 'Check to see the next card safely.',
        reasonEs: 'Pasar para ver la siguiente carta sin riesgo.'
      };
    }

    // Facing a bet
    if (strength >= 0.78 && chips > toCall + minRaise * 0.5) {
      const raiseAmt = Math.min(chips, Math.max(toCall + minRaise, Math.round(pot * 0.65)));
      return {
        action: 'raise',
        amount: raiseAmt,
        reasonEn: 'Very strong hand — raise for value.',
        reasonEs: 'Mano muy fuerte — subir por valor.'
      };
    }

    if (strength >= potOdds + 0.06 || toCall <= chips * 0.08 || (r < bluffChance * 0.6)) {
      return {
        action: 'call',
        amount: Math.min(chips, toCall),
        reasonEn: 'Favorable pot odds — call to continue.',
        reasonEs: 'Buenas probabilidades del bote — igualar.'
      };
    }

    return {
      action: 'fold',
      amount: 0,
      reasonEn: 'Hand too weak for this bet size.',
      reasonEs: 'Mano débil frente a la apuesta actual.'
    };
  }

  function decideDiscards(variant, holeCards) {
    const E = pkNS.evaluator;
    if (variant === 'badugi') {
      const best = E.evalBadugi(holeCards);
      const keepIds = new Set((best && best.cards ? best.cards : []).map(c => c.id));
      const disc = [];
      holeCards.forEach((c, idx) => {
        if (!keepIds.has(c.id)) disc.push(idx);
      });
      return disc;
    }
    if (variant === 'five-card-draw') {
      const counts = new Map();
      holeCards.forEach(c => counts.set(c.rank, (counts.get(c.rank) || 0) + 1));
      const disc = [];
      holeCards.forEach((c, idx) => {
        if ((counts.get(c.rank) || 0) < 2 && E.rankValHigh(c.rank) < 13) disc.push(idx);
      });
      // Keep at least 2 high cards if no pair
      if (disc.length === holeCards.length) {
        const sortedIdx = holeCards.map((c, idx) => ({ idx, v: E.rankValHigh(c.rank) })).sort((a, b) => b.v - a.v);
        const keep = sortedIdx[0].idx;
        return disc.filter(i => i !== keep);
      }
      return disc;
    }
    return [];
  }

  function getStrengthDescriptor(variant, holeCards, boardCards) {
    const E = pkNS.evaluator;
    const all = (holeCards || []).concat(boardCards || []);
    const pct = Math.round(E.getNormalizedStrength(variant, holeCards, boardCards) * 100);
    const tier = pct >= 66 ? 'strong' : (pct >= 40 ? 'medium' : 'weak');

    let labelEn = 'High Card';
    let labelEs = 'Carta Alta';

    if (variant === 'badugi') {
      const ev = E.evalBadugi(holeCards);
      if (ev) { labelEn = ev.nameEn; labelEs = ev.nameEs; }
    } else if (variant === 'three-card-poker') {
      const ev = E.eval3Card(holeCards);
      if (ev) { labelEn = ev.nameEn; labelEs = ev.nameEs; }
    } else if (variant === 'razz') {
      if (all.length >= 5) {
        const ev = E.bestRazzFromCards(all);
        if (ev) { labelEn = ev.nameEn; labelEs = ev.nameEs; }
      } else {
        labelEn = pct >= 65 ? 'Strong Low Draw' : (pct >= 40 ? 'Medium Low' : 'High Cards (Weak)');
        labelEs = pct >= 65 ? 'Baja fuerte' : (pct >= 40 ? 'Baja media' : 'Cartas altas (débil)');
      }
    } else if (all.length >= 5) {
      let ev = null;
      if (variant === 'omaha' || variant === 'omaha-hilo') ev = E.bestOmahaHigh(holeCards, boardCards);
      else if (variant === 'short-deck') ev = E.bestHighFromCards(all, true);
      else ev = E.bestHighFromCards(all, false);
      if (ev) { labelEn = ev.nameEn; labelEs = ev.nameEs; }
    } else if (holeCards && holeCards.length >= 2) {
      const vals = holeCards.map(c => E.rankValHigh(c.rank)).sort((a, b) => b - a);
      const paired = vals[0] === vals[1];
      const suited = holeCards.some((c, i) => holeCards.some((d, j) => i !== j && c.suit === d.suit));
      const connected = Math.abs(vals[0] - vals[1]) <= 2;
      if (paired) {
        labelEn = `Pocket Pair (${holeCards[0].rank})`;
        labelEs = `Par en mano (${holeCards[0].rank})`;
      } else if (vals[0] >= 13 && vals[1] >= 11) {
        labelEn = suited ? 'Strong Suited High' : 'Strong High Cards';
        labelEs = suited ? 'Altas fuertes (mismo palo)' : 'Cartas altas fuertes';
      } else if (suited && connected) {
        labelEn = 'Suited Connectors';
        labelEs = 'Conectadas del mismo palo';
      } else {
        const fmt = (v) => v === 14 ? 'A' : (v === 13 ? 'K' : (v === 12 ? 'Q' : (v === 11 ? 'J' : String(v))));
        labelEn = `${fmt(vals[0])} High`;
        labelEs = `Carta alta (${fmt(vals[0])})`;
      }
    }

    return { pct, tier, labelEn, labelEs };
  }

  function getHandAdvice(state) {
    const E = pkNS.evaluator;
    const v = state.activeVariant;
    const hero = state.players[0];
    if (!hero || hero.folded) return null;

    const desc = getStrengthDescriptor(v, hero.hole, state.board);
    const activeOpps = state.players.slice(1).filter(p => !p.eliminated && !p.folded).length;

    if (state.isHouseGame) {
      if (state.phase === 'betting') {
        const ev = v === 'three-card-poker'
          ? E.eval3Card(hero.hole)
          : E.bestHighFromCards(hero.hole, false);
        const strong = v === 'three-card-poker'
          ? (ev && (ev.category >= 1 || ev.score[1] >= 12))
          : (ev && (ev.category >= 1 || (ev.score[1] === 14 && ev.score[2] >= 11)));
        const action = strong ? 'play' : 'fold';
        return {
          recommendedAction: action,
          action: action.toUpperCase(),
          strengthLabelEn: desc.labelEn,
          strengthLabelEs: desc.labelEs,
          winChancePct: desc.pct,
          tier: strong ? (ev && ev.category >= 1 ? 'strong' : 'medium') : 'weak',
          highlightCards: hero.hole.map(c => c.id),
          msgEn: strong
            ? `Play/Call recommended — ${desc.labelEn} qualifies well.`
            : `Fold recommended — ${desc.labelEn} is below dealer qualification.`,
          msgEs: strong
            ? `Conviene Jugar/Igualar — ${desc.labelEs} tiene buen valor.`
            : `Conviene Retirarse — ${desc.labelEs} por debajo de la calificación.`
        };
      }
      return null;
    }

    if (state.phase === 'draw') {
      const discIdx = decideDiscards(v, hero.hole);
      const discIds = discIdx.map(i => hero.hole[i]?.id).filter(Boolean);
      const act = discIdx.length === 0 ? 'standpat' : 'draw';
      return {
        recommendedAction: act,
        action: act === 'standpat' ? 'STAND PAT' : 'DRAW',
        strengthLabelEn: desc.labelEn,
        strengthLabelEs: desc.labelEs,
        winChancePct: desc.pct,
        tier: desc.tier,
        highlightCards: discIds.length ? discIds : hero.hole.map(c => c.id),
        discardIndices: discIdx,
        msgEn: discIdx.length === 0
          ? `Stand Pat! Keep your ${desc.labelEn} (~${desc.pct}%).`
          : `Discard ${discIdx.length} highlighted card(s) to improve ${desc.labelEn}.`,
        msgEs: discIdx.length === 0
          ? `¡Servido! Conserva ${desc.labelEs} (~${desc.pct}%).`
          : `Descarta ${discIdx.length} carta(s) resaltada(s) para mejorar ${desc.labelEs}.`
      };
    }

    const toCall = Math.max(0, state.currentBet - hero.bet);
    const dec = decideBetAction({
      variant: v,
      holeCards: hero.hole,
      boardCards: state.board,
      toCall,
      pot: state.pot,
      chips: hero.chips,
      minRaise: state.bigBlind,
      difficulty: state.difficulty,
      allowBluff: false
    });

    const actEsMap = { fold: 'RETIRARSE', check: 'PASAR', call: 'IGUALAR', raise: 'SUBIR' };
    const reasonEn = dec.action === 'fold'
      ? `Weak hand (${desc.labelEn}); paying ${toCall} vs ${activeOpps} rival(s) is unfavorable.`
      : (dec.action === 'check'
        ? `${desc.labelEn} — check to see the next card free.`
        : (dec.action === 'call'
          ? `${desc.labelEn} — good pot odds to call ${toCall}.`
          : `${desc.labelEn} — strong spot to bet/raise for value.`));
    const reasonEs = dec.action === 'fold'
      ? `Mano débil (${desc.labelEs}); pagar ${toCall} con ${activeOpps} rival(es) no conviene.`
      : (dec.action === 'check'
        ? `${desc.labelEs} — pasar para ver la siguiente carta gratis.`
        : (dec.action === 'call'
          ? `${desc.labelEs} — buena relación bote-costo para igualar ${toCall}.`
          : `${desc.labelEs} — posición fuerte para apostar o subir por valor.`));

    return {
      recommendedAction: dec.action,
      action: dec.action.toUpperCase(),
      actionEs: actEsMap[dec.action] || dec.action.toUpperCase(),
      strengthLabelEn: desc.labelEn,
      strengthLabelEs: desc.labelEs,
      winChancePct: desc.pct,
      tier: desc.tier,
      highlightCards: hero.hole.map(c => c.id),
      msgEn: reasonEn,
      msgEs: reasonEs
    };
  }

  function getAssistAdvice(state) {
    return getHandAdvice(state);
  }

  pkNS.ai = {
    decideBetAction,
    decideDiscards,
    getHandAdvice,
    getAssistAdvice
  };
})(window.GamesApp);
