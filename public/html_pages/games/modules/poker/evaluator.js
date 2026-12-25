/* ============================================================================
   GamesApp — Poker Module: Exact Multi-Variant Hand Evaluator
   Supports: High (Hold'em, Omaha, Stud, 5-Card Draw, Caribbean Stud),
             Low 8-or-Better (Omaha Hi-Lo, Stud Hi-Lo),
             Razz (Ace-low, no straight/flush penalty),
             Short Deck 6+ (Flush > Full House, A-6-7-8-9 straight),
             Badugi (rainbow distinct suit+rank, ace-low),
             Three Card Poker (SF > Trips > Straight > Flush > Pair > High).
   All scores compare lexicographically via compareScores(a, b).
   ============================================================================ */
((App) => {
  'use strict';

  const pkNS = App.games.poker = App.games.poker || {};

  const RANKS_STD = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const RANKS_SHORT = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const SUITS = ['♠', '♥', '♦', '♣'];

  function rankValHigh(rank) {
    return RANKS_STD.indexOf(rank) + 2; // 2..14 (A=14)
  }

  function rankValLow(rank) {
    if (rank === 'A') return 1;
    return rankValHigh(rank); // A=1, 2..13
  }

  function compareScoreVec(a, b) {
    if (!a && !b) return 0;
    if (!a) return -1;
    if (!b) return 1;
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const av = a[i] || 0;
      const bv = b[i] || 0;
      if (av !== bv) return av > bv ? 1 : -1;
    }
    return 0;
  }

  function combinations(arr, k) {
    const out = [];
    const n = arr.length;
    if (k < 0 || k > n) return out;
    const cur = [];
    function bt(start) {
      if (cur.length === k) {
        out.push(cur.slice());
        return;
      }
      const need = k - cur.length;
      for (let i = start; i <= n - need; i++) {
        cur.push(arr[i]);
        bt(i + 1);
        cur.pop();
      }
    }
    bt(0);
    return out;
  }

  function checkStraightHigh(valsDescUnique, isShortDeck) {
    if (valsDescUnique.length < 5) return 0;
    const set = new Set(valsDescUnique);
    for (let i = 0; i <= valsDescUnique.length - 5; i++) {
      if (valsDescUnique[i] - valsDescUnique[i + 4] === 4) {
        return valsDescUnique[i];
      }
    }
    // Wheel straight
    if (isShortDeck) {
      if (set.has(14) && set.has(9) && set.has(8) && set.has(7) && set.has(6)) return 9;
    } else {
      if (set.has(14) && set.has(5) && set.has(4) && set.has(3) && set.has(2)) return 5;
    }
    return 0;
  }

  const HAND_NAMES_HIGH = {
    en: ['High Card', 'One Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush', 'Royal Flush'],
    es: ['Carta Alta', 'Un Par', 'Doble Par', 'Trío', 'Escalera', 'Color', 'Full House', 'Póker', 'Escalera de Color', 'Escalera Real']
  };

  const HAND_NAMES_3CARD = {
    en: ['High Card', 'Pair', 'Flush', 'Straight', 'Three of a Kind', 'Straight Flush'],
    es: ['Carta Alta', 'Par', 'Color', 'Escalera', 'Trío', 'Escalera de Color']
  };

  // Standard 5-card evaluator (or Short Deck 6+ when isShortDeck=true)
  function eval5High(cards, isShortDeck = false) {
    if (!cards || cards.length !== 5) return null;
    const vals = cards.map(c => rankValHigh(c.rank)).sort((a, b) => b - a);
    const unique = [...new Set(vals)];
    const isFlush = cards.every(c => c.suit === cards[0].suit);
    const straightHigh = checkStraightHigh(unique, isShortDeck);

    const counts = new Map();
    for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
    const groups = Array.from(counts.entries()).sort((a, b) => (b[1] - a[1]) || (b[0] - a[0]));

    let cat = 0; // 0..9
    let vec = [];
    let isRoyal = false;

    if (isFlush && straightHigh) {
      cat = 8;
      isRoyal = (straightHigh === 14);
      vec = [cat, straightHigh];
    } else if (groups[0][1] === 4) {
      cat = 7;
      vec = [cat, groups[0][0], groups[1][0]];
    } else if (groups[0][1] === 3 && groups[1][1] === 2) {
      // Short Deck 6+: Flush beats Full House!
      cat = isShortDeck ? 5 : 6;
      vec = [cat, groups[0][0], groups[1][0]];
    } else if (isFlush) {
      cat = isShortDeck ? 6 : 5;
      vec = [cat, ...vals];
    } else if (straightHigh) {
      cat = 4;
      vec = [cat, straightHigh];
    } else if (groups[0][1] === 3) {
      cat = 3;
      const kickers = groups.slice(1).map(g => g[0]);
      vec = [cat, groups[0][0], ...kickers];
    } else if (groups[0][1] === 2 && groups[1][1] === 2) {
      cat = 2;
      const hiP = Math.max(groups[0][0], groups[1][0]);
      const loP = Math.min(groups[0][0], groups[1][0]);
      vec = [cat, hiP, loP, groups[2][0]];
    } else if (groups[0][1] === 2) {
      cat = 1;
      const kickers = groups.slice(1).map(g => g[0]);
      vec = [cat, groups[0][0], ...kickers];
    } else {
      cat = 0;
      vec = [cat, ...vals];
    }

    const labelIdx = isRoyal ? 9 : (isShortDeck && cat === 5 ? 6 : (isShortDeck && cat === 6 ? 5 : cat));
    return {
      score: vec,
      category: labelIdx,
      nameEn: HAND_NAMES_HIGH.en[labelIdx],
      nameEs: HAND_NAMES_HIGH.es[labelIdx],
      cards: cards.slice(),
      isShortDeck
    };
  }

  function bestHighFromCards(cards, isShortDeck = false) {
    if (!cards || cards.length < 5) return null;
    const combos = combinations(cards, 5);
    let best = null;
    for (const c5 of combos) {
      const ev = eval5High(c5, isShortDeck);
      if (!best || compareScoreVec(ev.score, best.score) > 0) best = ev;
    }
    return best;
  }

  function bestOmahaHigh(holeCards, boardCards) {
    if (!holeCards || holeCards.length < 2 || !boardCards || boardCards.length < 3) return null;
    const h2 = combinations(holeCards, 2);
    const b3 = combinations(boardCards, 3);
    let best = null;
    for (const a of h2) {
      for (const b of b3) {
        const ev = eval5High(a.concat(b), false);
        if (!best || compareScoreVec(ev.score, best.score) > 0) best = ev;
      }
    }
    return best;
  }

  // Low 8-or-Better (for Omaha Hi-Lo & Stud Hi-Lo): 5 distinct ranks <= 8, A=1.
  // Returns inverted score vector so HIGHER score = BETTER low hand.
  function eval5Low8(cards) {
    if (!cards || cards.length !== 5) return null;
    const vals = cards.map(c => rankValLow(c.rank));
    const unique = new Set(vals);
    if (unique.size !== 5) return null;
    const sortedDesc = [...unique].sort((a, b) => b - a);
    if (sortedDesc[0] > 8) return null;
    return {
      score: sortedDesc.map(v => -v), // higher is better (e.g. -5,-4,-3,-2,-1 beats -6,-4,-3,-2,-1)
      ranks: sortedDesc,
      nameEn: `Low ${sortedDesc.map(v => v === 1 ? 'A' : v).join('-')}`,
      nameEs: `Baja ${sortedDesc.map(v => v === 1 ? 'A' : v).join('-')}`,
      cards: cards.slice()
    };
  }

  function bestLow8FromCards(cards) {
    if (!cards || cards.length < 5) return null;
    let best = null;
    for (const c5 of combinations(cards, 5)) {
      const ev = eval5Low8(c5);
      if (ev && (!best || compareScoreVec(ev.score, best.score) > 0)) best = ev;
    }
    return best;
  }

  function bestOmahaLow8(holeCards, boardCards) {
    if (!holeCards || holeCards.length < 2 || !boardCards || boardCards.length < 3) return null;
    let best = null;
    for (const a of combinations(holeCards, 2)) {
      for (const b of combinations(boardCards, 3)) {
        const ev = eval5Low8(a.concat(b));
        if (ev && (!best || compareScoreVec(ev.score, best.score) > 0)) best = ev;
      }
    }
    return best;
  }

  // Razz (A-to-5 Lowball): straights & flushes do NOT hurt; pairs hurt; A=1.
  // Returns inverted score vector so HIGHER = BETTER Razz hand.
  function eval5Razz(cards) {
    if (!cards || cards.length !== 5) return null;
    const vals = cards.map(c => rankValLow(c.rank)).sort((a, b) => b - a);
    const counts = new Map();
    for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
    const groups = Array.from(counts.entries()).sort((a, b) => (b[1] - a[1]) || (b[0] - a[0]));

    let badCat = 0; // 0 = no pair (best), 1 = pair, 2 = two pair, 3 = trips, 4 = full house, 5 = quads
    if (groups[0][1] === 4) badCat = 5;
    else if (groups[0][1] === 3 && groups[1][1] === 2) badCat = 4;
    else if (groups[0][1] === 3) badCat = 3;
    else if (groups[0][1] === 2 && groups[1][1] === 2) badCat = 2;
    else if (groups[0][1] === 2) badCat = 1;

    const tie = groups.flatMap(([r, cnt]) => Array(cnt).fill(r));
    const score = [-badCat, ...tie.map(v => -v)];
    const fmt = (v) => v === 1 ? 'A' : (v === 11 ? 'J' : (v === 12 ? 'Q' : (v === 13 ? 'K' : String(v))));
    const rankStr = vals.map(fmt).join('-');
    const tagEn = badCat === 0 ? `Razz ${rankStr}` : `Razz ${HAND_NAMES_HIGH.en[badCat === 1 ? 1 : badCat === 2 ? 2 : badCat === 3 ? 3 : badCat === 4 ? 6 : 7]} (${rankStr})`;
    const tagEs = badCat === 0 ? `Razz ${rankStr}` : `Razz ${HAND_NAMES_HIGH.es[badCat === 1 ? 1 : badCat === 2 ? 2 : badCat === 3 ? 3 : badCat === 4 ? 6 : 7]} (${rankStr})`;
    return {
      score,
      badCat,
      nameEn: tagEn,
      nameEs: tagEs,
      cards: cards.slice()
    };
  }

  function bestRazzFromCards(cards) {
    if (!cards || cards.length < 5) return null;
    let best = null;
    for (const c5 of combinations(cards, 5)) {
      const ev = eval5Razz(c5);
      if (!best || compareScoreVec(ev.score, best.score) > 0) best = ev;
    }
    return best;
  }

  // Badugi: best subset of 1..4 cards with ALL DISTINCT suits and ALL DISTINCT ranks (A=1).
  // Larger count beats smaller count; within same count, lower highest-rank wins.
  function evalBadugi(cards) {
    if (!cards || cards.length === 0) return null;
    const fmt = (v) => v === 1 ? 'A' : (v === 11 ? 'J' : (v === 12 ? 'Q' : (v === 13 ? 'K' : String(v))));
    let best = null;
    for (let k = Math.min(4, cards.length); k >= 1; k--) {
      const subs = combinations(cards, k);
      let foundK = false;
      for (const sub of subs) {
        const suits = new Set(sub.map(c => c.suit));
        const ranks = sub.map(c => rankValLow(c.rank));
        const uniqRanks = new Set(ranks);
        if (suits.size !== k || uniqRanks.size !== k) continue;
        foundK = true;
        const desc = ranks.sort((a, b) => b - a);
        const score = [k, ...desc.map(v => -v)];
        if (!best || compareScoreVec(score, best.score) > 0) {
          const str = desc.slice().reverse().map(fmt).join('-');
          best = {
            score,
            count: k,
            nameEn: k === 4 ? `Badugi ${str}` : `${k}-Card (${str})`,
            nameEs: k === 4 ? `Badugi ${str}` : `${k} Cartas (${str})`,
            cards: sub.slice()
          };
        }
      }
      if (foundK) break;
    }
    return best;
  }

  // Three Card Poker: Straight Flush (5) > Trips (4) > Straight (3) > Flush (2) > Pair (1) > High Card (0)
  function eval3Card(cards) {
    if (!cards || cards.length !== 3) return null;
    const vals = cards.map(c => rankValHigh(c.rank)).sort((a, b) => b - a);
    const isFlush = cards.every(c => c.suit === cards[0].suit);
    let straightHigh = 0;
    if (vals[0] - vals[1] === 1 && vals[1] - vals[2] === 1) straightHigh = vals[0];
    else if (vals[0] === 14 && vals[1] === 3 && vals[2] === 2) straightHigh = 3; // A-2-3

    const isTrips = (vals[0] === vals[1] && vals[1] === vals[2]);
    const isPair = !isTrips && (vals[0] === vals[1] || vals[1] === vals[2] || vals[0] === vals[2]);

    let cat = 0;
    let vec = [];
    if (isFlush && straightHigh) { cat = 5; vec = [5, straightHigh]; }
    else if (isTrips) { cat = 4; vec = [4, vals[0]]; }
    else if (straightHigh) { cat = 3; vec = [3, straightHigh]; }
    else if (isFlush) { cat = 2; vec = [2, ...vals]; }
    else if (isPair) {
      cat = 1;
      const pairVal = (vals[0] === vals[1]) ? vals[0] : vals[2];
      const kicker = (vals[0] === vals[1]) ? vals[2] : (vals[1] === vals[2] ? vals[0] : vals[1]);
      vec = [1, pairVal, kicker];
    } else {
      cat = 0;
      vec = [0, ...vals];
    }

    return {
      score: vec,
      category: cat,
      nameEn: HAND_NAMES_3CARD.en[cat],
      nameEs: HAND_NAMES_3CARD.es[cat],
      cards: cards.slice()
    };
  }

  function dealerQualifiesCaribbean(handEval) {
    if (!handEval) return false;
    if (handEval.score[0] >= 1) return true; // Any pair or better
    // A-K high or better
    return handEval.score[1] === 14 && handEval.score[2] === 13;
  }

  function dealerQualifiesThreeCard(handEval) {
    if (!handEval) return false;
    if (handEval.score[0] >= 1) return true;
    return handEval.score[1] >= 12; // Queen high or better
  }

  function getNormalizedStrength(variant, holeCards, boardCards) {
    const all = (holeCards || []).concat(boardCards || []);
    if (variant === 'badugi') {
      const ev = evalBadugi(holeCards);
      if (!ev) return 0.2;
      const base = (ev.count - 1) * 0.24;
      const top = Math.abs(ev.score[1] || 13);
      return Math.min(0.99, Math.max(0.05, base + (14 - top) / 55));
    }
    if (variant === 'three-card-poker') {
      const ev = eval3Card(holeCards);
      return ev ? Math.min(0.99, 0.12 + ev.category * 0.18 + (ev.score[1] || 2) / 100) : 0.2;
    }
    if (variant === 'razz') {
      if (all.length >= 5) {
        const ev = bestRazzFromCards(all);
        if (!ev) return 0.2;
        if (ev.badCat > 0) return Math.max(0.08, 0.42 - ev.badCat * 0.08);
        const hi = Math.abs(ev.score[1]);
        return Math.min(0.98, Math.max(0.42, (15 - hi) / 11));
      }
      const lo = holeCards.map(c => rankValLow(c.rank)).sort((a, b) => a - b);
      const avg = lo.reduce((s, v) => s + v, 0) / Math.max(1, lo.length);
      return Math.min(0.95, Math.max(0.15, (14 - avg) / 13));
    }
    if (all.length >= 5) {
      let ev = null;
      if (variant === 'omaha' || variant === 'omaha-hilo') ev = bestOmahaHigh(holeCards, boardCards);
      else if (variant === 'short-deck') ev = bestHighFromCards(all, true);
      else ev = bestHighFromCards(all, false);
      if (!ev) return 0.2;
      return Math.min(0.99, 0.14 + ev.category * 0.11 + (ev.score[1] || 2) / 120);
    }
    // Preflop heuristic
    if (holeCards.length >= 2) {
      const vals = holeCards.map(c => rankValHigh(c.rank)).sort((a, b) => b - a);
      const suited = holeCards.some((c, i) => holeCards.some((d, j) => i !== j && c.suit === d.suit));
      const paired = vals[0] === vals[1];
      let s = (vals[0] + vals[1]) / 32;
      if (paired) s += 0.25;
      if (suited) s += 0.08;
      if (Math.abs(vals[0] - vals[1]) <= 2) s += 0.05;
      return Math.min(0.96, Math.max(0.12, s));
    }
    return 0.25;
  }

  pkNS.evaluator = {
    RANKS_STD,
    RANKS_SHORT,
    SUITS,
    rankValHigh,
    rankValLow,
    compareScoreVec,
    eval5High,
    bestHighFromCards,
    bestOmahaHigh,
    eval5Low8,
    bestLow8FromCards,
    bestOmahaLow8,
    eval5Razz,
    bestRazzFromCards,
    evalBadugi,
    eval3Card,
    dealerQualifiesCaribbean,
    dealerQualifiesThreeCard,
    getNormalizedStrength
  };
})(window.GamesApp);
