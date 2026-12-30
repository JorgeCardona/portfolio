/* ============================================================================
   GamesApp — Domino Module (Classic 0–6, Double-9, Triangular 0–5/0–6/0–7)
   1..5 AI opponents, draw from boneyard, pass turn, win/block detection.
   ============================================================================ */
((App) => {
  'use strict';

  const dmNS = App.games.domino = App.games.domino || {};
  const qs = (id) => document.getElementById(id);

  const VARIANTS = {
    'classic6': { labelEn: 'Classic Domino (0–6)', labelEs: 'Dominó Clásico (0–6)', max: 6, tri: false },
    'double9':  { labelEn: 'Double-9 (0–9)',       labelEs: 'Doble-9 (0–9)',        max: 9, tri: false },
    'tri5':     { labelEn: 'Triomino (0–5)',       labelEs: 'Triominó (0–5)',       max: 5, tri: true },
    'tri6':     { labelEn: 'Triomino (0–6)',       labelEs: 'Triominó (0–6)',       max: 6, tri: true },
    'tri7':     { labelEn: 'Triomino (0–7)',       labelEs: 'Triominó (0–7)',       max: 7, tri: true }
  };
  const isEs = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
  const vLabel = (k) => { const v = VARIANTS[k] || VARIANTS.classic6; return isEs() ? v.labelEs : v.labelEn; };

  function makeDeck(variant) {
    const cfg = VARIANTS[variant] || VARIANTS.classic6;
    const deck = [];
    if (cfg.tri) {
      for (let a = 0; a <= cfg.max; a++) {
        for (let b = a; b <= cfg.max; b++) {
          for (let c = b; c <= cfg.max; c++) deck.push({ v: [a, b, c], tri: true });
        }
      }
    } else {
      for (let a = 0; a <= cfg.max; a++) {
        for (let b = a; b <= cfg.max; b++) deck.push({ v: [a, b], tri: false });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function tileMatches(tile, openEnds) {
    if (!openEnds.length) return true;
    return tile.v.some(n => openEnds.includes(n));
  }

  function tileLabel(t) {
    return t.tri ? `▲ ${t.v.join('·')}` : `${t.v[0]} | ${t.v[1]}`;
  }

  function create() {
    let stageEl = null;
    let aiTimer = null;
    const S = {
      variant: 'classic6',
      aiCount: 1,
      boneyard: [],
      board: [],
      openEnds: [],
      players: [],
      turn: 0,
      done: false,
      msg: ''
    };

    function clearAi() { if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; } }

    function startNew(opts) {
      opts = opts || {};
      clearAi();
      const pickVar = opts.variant || opts.mode;
      if (pickVar && VARIANTS[pickVar]) S.variant = pickVar;
      if (opts.aiCount) S.aiCount = Math.min(5, Math.max(1, Number(opts.aiCount)));
      const deck = makeDeck(S.variant);
      const handSize = VARIANTS[S.variant].tri ? 6 : 7;
      S.players = [{ id: 0, name: isEs() ? '🧑 Tú' : '🧑 You', isAI: false, hand: [] }];
      const names = ['👩 Luna', '👨 Max', '👩 Iris', '👨 Leo', '👩 Mia'];
      for (let i = 0; i < S.aiCount; i++) S.players.push({ id: i + 1, name: names[i], isAI: true, hand: [] });
      for (let r = 0; r < handSize; r++) S.players.forEach(p => { if (deck.length) p.hand.push(deck.pop()); });
      S.boneyard = deck;
      S.board = [];
      S.openEnds = [];
      S.turn = 0;
      S.done = false;
      S.msg = isEs() ? 'Tu turno: juega una ficha o roba del pozo.' : 'Your turn: play a tile or draw from the boneyard.';
      render();
    }

    function playTile(pIdx, tIdx) {
      const p = S.players[pIdx];
      const t = p.hand[tIdx];
      if (!t || !tileMatches(t, S.openEnds)) return false;
      p.hand.splice(tIdx, 1);
      if (S.board.length === 0) {
        S.board.push(t);
        S.openEnds = t.v.slice();
      } else {
        S.board.push(t);
        const matchVal = t.v.find(n => S.openEnds.includes(n));
        if (t.tri) {
          S.openEnds = [...new Set([...S.openEnds.slice(-4), ...t.v])].slice(0, 6);
        } else {
          const endIdx = S.openEnds.indexOf(matchVal);
          const other = t.v[0] === matchVal ? t.v[1] : t.v[0];
          if (endIdx >= 0) S.openEnds[endIdx] = other;
        }
      }
      if (p.hand.length === 0) {
        S.done = true;
        S.msg = `🏆 ${p.name} gana la partida!`;
        if (pIdx === 0 && App.core.fireworks) App.core.fireworks.startCelebration();
        render();
        return true;
      }
      S.turn = (S.turn + 1) % S.players.length;
      render();
      if (S.turn !== 0) runAi();
      return true;
    }

    function runAi() {
      clearAi();
      if (S.done || S.turn === 0) return;
      aiTimer = setTimeout(() => {
        const p = S.players[S.turn];
        let idx = p.hand.findIndex(t => tileMatches(t, S.openEnds));
        while (idx === -1 && S.boneyard.length) {
          p.hand.push(S.boneyard.pop());
          idx = p.hand.findIndex(t => tileMatches(t, S.openEnds));
        }
        if (idx >= 0) playTile(S.turn, idx);
        else {
          S.msg = `${p.name} pasa turno.`;
          S.turn = (S.turn + 1) % S.players.length;
          render();
          if (S.turn !== 0) runAi();
        }
      }, 550);
    }

    function render() {
      if (!stageEl || !S.players.length) return;
      const es = isEs();
      const titleEl = qs('appTitle');
      if (titleEl && App.state.activeGame === 'domino') {
        titleEl.textContent = `🁣 ${es ? 'Dominó' : 'Domino'} - ${vLabel(S.variant)}`;
      }
      const hero = S.players[0];
      const hasPlay = hero.hand.some(t => tileMatches(t, S.openEnds));
      stageEl.innerHTML = `
        <div class="dm-hud">
          <select id="dmVarSel" class="dm-btn">
            ${Object.keys(VARIANTS).map(k => `<option value="${k}" ${S.variant === k ? 'selected' : ''}>${vLabel(k)}</option>`).join('')}
          </select>
          <select id="dmAiSel" class="dm-btn">
            ${[1,2,3,4,5].map(n => `<option value="${n}" ${S.aiCount === n ? 'selected' : ''}>${n} ${es ? 'IA' : 'AI'}</option>`).join('')}
          </select>
          <span class="dm-pill">${es ? 'Pozo' : 'Boneyard'}: ${S.boneyard.length}</span>
          <span class="dm-pill">${es ? 'Extremos' : 'Ends'}: ${S.openEnds.length ? S.openEnds.join(' · ') : '—'}</span>
          <button type="button" class="dm-btn green" id="dmNewBtn">↻ ${es ? 'Nuevo' : 'New'}</button>
        </div>
        <div class="dm-hud">
          ${S.players.slice(1).map(p => `<span class="dm-pill" style="${S.turn === p.id ? 'border-color:#38bdf8;' : ''}">${p.name}: ${p.hand.length}</span>`).join('')}
        </div>
        <div class="dm-pill" style="border-color:#facc15;color:#fef08a;">${S.msg}</div>
        <div class="dm-board">
          ${S.board.length ? S.board.map(t => `<span class="dm-tile ${t.tri ? 'tri' : ''}">${tileLabel(t)}</span>`).join('') : `<span style="opacity:.7;">${es ? 'Mesa vacía — coloca tu primera ficha' : 'Empty table — play your first tile'}</span>`}
        </div>
        <div class="dm-hand">
          ${hero.hand.map((t, i) => `<button type="button" class="dm-tile ${t.tri ? 'tri' : ''} ${S.turn === 0 && !S.done && tileMatches(t, S.openEnds) ? 'playable' : ''}" data-dm-i="${i}">${tileLabel(t)}</button>`).join('')}
        </div>
        <div class="dm-hud">
          <button type="button" class="dm-btn amber" id="dmDrawBtn" ${S.turn === 0 && !S.done && S.boneyard.length ? '' : 'disabled'}>🁢 ${es ? 'Robar' : 'Draw'} (${S.boneyard.length})</button>
          <button type="button" class="dm-btn" id="dmPassBtn" ${S.turn === 0 && !S.done && !hasPlay && !S.boneyard.length ? '' : 'disabled'}>⏭ ${es ? 'Pasar' : 'Pass'}</button>
        </div>
      `;
      qs('dmVarSel')?.addEventListener('change', (e) => startNew({ variant: e.target.value }));
      qs('dmAiSel')?.addEventListener('change', (e) => startNew({ aiCount: Number(e.target.value) }));
      qs('dmNewBtn')?.addEventListener('click', () => startNew());
      qs('dmDrawBtn')?.addEventListener('click', () => {
        if (S.turn !== 0 || S.done || !S.boneyard.length) return;
        hero.hand.push(S.boneyard.pop());
        render();
      });
      qs('dmPassBtn')?.addEventListener('click', () => {
        if (S.turn !== 0 || S.done) return;
        S.turn = (S.turn + 1) % S.players.length;
        render();
        runAi();
      });
      stageEl.querySelectorAll('[data-dm-i]').forEach(b => {
        b.addEventListener('click', () => {
          if (S.turn !== 0 || S.done) return;
          playTile(0, parseInt(b.dataset.dmI, 10));
        });
      });
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="dominoStageArea"></div>';
      stageEl = qs('dominoStageArea');
    }
    function unmount() { clearAi(); stageEl = null; }

    function serializeState() {
      return {
        variant: S.variant,
        aiCount: S.aiCount,
        boneyard: S.boneyard.map(t => ({ v: t.v.slice(), tri: Boolean(t.tri) })),
        board: S.board.map(t => ({ v: t.v.slice(), tri: Boolean(t.tri) })),
        openEnds: S.openEnds.slice(),
        players: S.players.map(p => ({
          id: p.id, name: p.name, isAI: Boolean(p.isAI),
          hand: p.hand.map(t => ({ v: t.v.slice(), tri: Boolean(t.tri) }))
        })),
        turn: S.turn,
        done: S.done,
        msg: S.msg
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.players)) return;
      clearAi();
      S.variant = VARIANTS[d.variant] ? d.variant : 'classic6';
      S.aiCount = Number(d.aiCount) || 1;
      S.boneyard = Array.isArray(d.boneyard) ? d.boneyard : [];
      S.board = Array.isArray(d.board) ? d.board : [];
      S.openEnds = Array.isArray(d.openEnds) ? d.openEnds : [];
      S.players = d.players;
      S.turn = Number(d.turn) || 0;
      S.done = Boolean(d.done);
      S.msg = d.msg || '';
      render();
      if (!S.done && S.turn !== 0) runAi();
    }

    return {
      id: 'domino', mount, unmount,
      startInitial: () => startNew(), startNew, reset: () => startNew(), resetCurrent: () => startNew(),
      serializeState, deserializeState,
      onLanguageChange: () => render(), onResize: () => {},
      getTitle: () => `🁣 ${isEs() ? 'Dominó' : 'Domino'} - ${vLabel(S.variant)}`
    };
  }

  dmNS.create = create;
})(window.GamesApp);
