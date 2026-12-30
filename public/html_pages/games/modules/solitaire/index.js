/* ============================================================================
   GamesApp — Solitaire Collection (5 Modes) Module Entry Point
   Modes: klondike | spider | freecell | tripeaks | pyramid
   Full integration with shared .topbar, Hints menu, Tile Counts, and DFS Solver.
   ============================================================================ */
((App) => {
  'use strict';

  const { qs } = App.utils;
  const solNS = App.games.solitaire = App.games.solitaire || {};

  const SUITS = ['♠', '♥', '♦', '♣'];
  const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const DIFF_TO_LEVEL = { '10': 1, '15': 2, '20': 3, '25': 4, '30': 5 };

  function create() {
    const state = {
      mode: 'klondike',
      themeMode: 'royal',
      activeTheme: 'royal',
      level: 1,
      moves: 0,
      seconds: 0,
      speed: 300,
      stock: [],
      waste: [],
      foundations: [[], [], [], []],
      freecells: [null, null, null, null],
      tableau: [],
      pyramid: [],
      selected: null,
      history: [],
      hint: null,
      cardStep: 24,
      showTileCounts: false,
      passesUsed: 0,
      maxPasses: Infinity,
      drawCount: 1,
      spiderSuits: 1,
      autoWorking: false,
      won: false
    };

    let abortCtrl = null;
    let solveRunning = false;
    let solveTimer = null;
    let solvePaused = false;
    let solvePath = [];
    let solveIdx = 0;
    let activePlayStep = null;
    let activeStepPhase = 'highlight';
    let focusedEl = null;
    let draggingSource = null;
    let boardEl = null;
    let stageEl = null;
    let suppressClickUntil = 0;

    const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en'));
    const isEs = () => getLang() === 'es';
    const isRed = solNS.isRed;
    const getRoyalCardCenter = solNS.getRoyalCardCenter;
    const getAnimalCardCenter = solNS.getAnimalCardCenter;
    const getFruitCardCenter = solNS.getFruitCardCenter;

    function getActiveTheme() {
      return state.activeTheme || 'royal';
    }

    function syncHeaderTitle() {
      const el = qs('appTitle');
      if (!el) return;
      const langKey = isEs() ? 'es' : 'en';
      const entry = solNS.MODE_LABELS && solNS.MODE_LABELS[state.mode];
      el.textContent = (entry && entry[langKey]) || (isEs() ? '♠ Solitario' : '♠ Solitaire');
    }

    const SOLITAIRE_THEME_CLASSES = [
      'theme-classic', 'theme-alt', 'theme-pastel',
      'theme-pastel-pink', 'theme-pastel-blue', 'theme-pastel-mint',
      'theme-pastel-lavender', 'theme-pastel-peach', 'theme-pastel-cream',
      'theme-royal', 'theme-animals', 'theme-fruits'
    ];

    function clearBodyThemeClasses() {
      SOLITAIRE_THEME_CLASSES.forEach(c => document.body.classList.remove(c));
    }

    function applyThemeClass() {
      const theme = getActiveTheme();
      if (stageEl) {
        SOLITAIRE_THEME_CLASSES.forEach(c => stageEl.classList.remove(c));
        if (theme && theme.startsWith('pastel-')) {
          stageEl.classList.add('theme-pastel', 'theme-' + theme);
        } else if (theme && theme !== 'classic') {
          stageEl.classList.add('theme-' + theme);
        }
        stageEl.classList.toggle('show-tile-counts', Boolean(state.showTileCounts));
      }
      clearBodyThemeClasses();
      if (App.state.activeGame === 'solitaire') {
        if (theme && theme.startsWith('pastel-')) {
          document.body.classList.add('theme-pastel', 'theme-' + theme);
        } else if (theme && theme !== 'classic') {
          document.body.classList.add('theme-' + theme);
        }
      }
    }

    function showSolverBanner(msg, type = 'info') {
      const el = qs('solitaireSolverNote');
      if (!el) return;
      if (!App.state.showSolutionCommentsEnabled && type === 'info') {
        el.textContent = isEs() ? '⚙️ Reproduciendo solución...' : '⚙️ Playing solution...';
      } else {
        el.textContent = msg;
      }
      el.className = 'solitaire-solver-note ' + type;
      el.style.display = 'block';
    }

    function hideSolverBanner() {
      const el = qs('solitaireSolverNote');
      if (el) el.style.display = 'none';
    }

    function setSolutionControlsVisible(visible) {
      const solBar = qs('solutionControlsBar');
      const pBtn = qs('btnToggleRubikSolutionPause');
      const solOpts = qs('solutionOptsGroup');
      if (solBar) solBar.style.display = visible ? 'flex' : 'none';
      if (pBtn) pBtn.style.display = visible ? 'inline-flex' : 'none';
      if (solOpts) solOpts.style.display = visible ? 'inline-flex' : 'none';
      if (App.core.timer && typeof App.core.timer.updateSolutionPauseButtonsUI === 'function') {
        App.core.timer.updateSolutionPauseButtonsUI();
      }
    }

    function adjustScale() {
      if (!stageEl) return;
      const vw = Math.min(window.innerWidth || 1024, stageEl.clientWidth || window.innerWidth || 1024);
      const isCompact = vw <= 900;
      const cols = (state.mode === 'spider') ? 10 : (state.mode === 'freecell' ? 8 : (state.mode === 'tripeaks' ? 10 : 7));
      const pad = isCompact ? 12 : 32;
      const gap = isCompact ? (cols >= 10 ? 3 : 5) : (cols >= 10 ? 6 : 10);
      const avail = Math.max(240, vw - pad - (gap * (cols - 1)));
      const rawCardW = Math.floor(avail / cols);
      const cardW = Math.max(isCompact ? 28 : 44, Math.min(isCompact ? 68 : 96, rawCardW));
      const cardH = Math.round(cardW * 1.42);
      const cardStep = Math.max(12, Math.round(cardH * (state.mode === 'spider' ? 0.21 : 0.24)));
      state.cardStep = cardStep;
      stageEl.style.setProperty('--card-w', cardW + 'px');
      stageEl.style.setProperty('--card-h', cardH + 'px');
      stageEl.style.setProperty('--card-step', cardStep + 'px');
      stageEl.style.setProperty('--gap', gap + 'px');
    }

    function startTimer() {
      if (App.core.timer && !App.core.timer.isRunning() && !App.core.timer.isFinished()) {
        App.core.timer.startTimerNow();
      }
    }

    function updateStats() {
      const mEl = qs('valSolitaireMoves');
      const pEl = qs('valSolitairePasses');
      const uEl = qs('btnSolitaireUndo');
      const aEl = qs('btnSolitaireAuto');
      if (mEl) {
        mEl.textContent = isEs() ? `👣 Mov: ${state.moves}` : `👣 Moves: ${state.moves}`;
        mEl.className = 'val-pill ok';
      }
      if (pEl) {
        if (state.mode === 'klondike') {
          const rem = state.maxPasses === Infinity ? '∞' : Math.max(0, state.maxPasses - (state.passesUsed || 0));
          pEl.textContent = isEs() ? `🔄 Vueltas: ${rem}` : `🔄 Passes: ${rem}`;
        } else if (state.mode === 'pyramid' || state.mode === 'tripeaks') {
          const left = state.pyramid ? state.pyramid.flat().filter(Boolean).length : 0;
          pEl.textContent = isEs() ? `🃏 Cartas: ${left}` : `🃏 Left: ${left}`;
        } else if (state.mode === 'spider') {
          const done = state.foundations.filter(f => f.length === 13).length;
          pEl.textContent = isEs ? `🏆 Palos: ${done}/8` : `🏆 Suits: ${done}/8`;
        } else {
          const done = state.foundations.reduce((a, f) => a + f.length, 0);
          pEl.textContent = isEs ? `🏆 Base: ${done}/52` : `🏆 Home: ${done}/52`;
        }
        pEl.className = 'val-pill warn';
      }
      if (uEl) {
        uEl.disabled = state.history.length === 0 || state.won;
        uEl.textContent = isEs() ? '↩ Deshacer' : '↩ Undo';
      }
      if (aEl) {
        const canAuto = (state.mode === 'klondike' || state.mode === 'freecell');
        aEl.style.display = canAuto ? '' : 'none';
        aEl.textContent = isEs() ? '⚡ Auto' : '⚡ Auto';
      }
    }

    function syncHintButtonsOff() {
      state.showTileCounts = false;
      state.hint = null;
      if (stageEl) stageEl.classList.remove('show-tile-counts');
      const bCounts = qs('btnToggleTileCounts');
      if (bCounts) {
        bCounts.classList.remove('active');
        bCounts.setAttribute('aria-pressed', 'false');
        bCounts.textContent = isEs() ? '🔢 Contadores: OFF' : '🔢 Tile Counts: OFF';
      }
    }

    function triggerWin() {
      if (state.won) return;
      state.won = true;
      stopSolver();
      if (App.core.timer) App.core.timer.completeTimerIfRunning();
      if (App.core.audio) {
        App.core.audio.stopBgMusicOnWin();
        App.core.audio.playVictoryFanfare();
      }
      if (App.core.fireworks) App.core.fireworks.startCelebration();
      if (App.core.modals) {
        const badgeRaw = (solNS.MODE_LABELS[state.mode]?.[getLang()] || '♠ SOLITAIRE').toUpperCase();
        App.core.modals.openWinCelebration({
          celebrate: !App.state.usedShowSolution,
          moves: state.moves,
          assistedMoves: App.state.assistedMoveCount || 0,
          gameBadgeText: badgeRaw
        });
      }
    }

    function rankVal(r) { return RANKS.indexOf(r) + 1; }

    const usedSeedsByMode = { klondike: new Set(), spider: new Set(), freecell: new Set(), tripeaks: new Set(), pyramid: new Set() };
    let nextCardId = 1;

    function createDeck(suits = SUITS) {
      const deck = [];
      for (const s of suits) {
        for (const r of RANKS) {
          deck.push({ id: nextCardId++, suit: s, rank: r, val: rankVal(r), color: isRed(s) ? 'red' : 'black', faceUp: false });
        }
      }
      return deck;
    }

    function pickSeedForMode(mode) {
      const pool = (solNS.SOLVABLE_DEALS && Array.isArray(solNS.SOLVABLE_DEALS[mode]))
        ? solNS.SOLVABLE_DEALS[mode]
        : [];
      if (!pool.length) return Math.floor(Math.random() * 1000000) + 1;
      const used = usedSeedsByMode[mode] || (usedSeedsByMode[mode] = new Set());
      let avail = pool.filter(s => !used.has(s));
      if (avail.length === 0) {
        used.clear();
        avail = pool.slice();
      }
      const picked = avail[Math.floor(Math.random() * avail.length)];
      used.add(picked);
      return picked;
    }

    function shuffle(arr, rng = Math.random) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    function saveHistory() {
      state.history.push(JSON.stringify({
        stock: state.stock,
        waste: state.waste,
        foundations: state.foundations,
        freecells: state.freecells,
        tableau: state.tableau,
        pyramid: state.pyramid,
        moves: state.moves,
        passesUsed: state.passesUsed
      }));
      if (state.history.length > 200) state.history.shift();
    }

    function undoMove() {
      if (state.history.length === 0 || state.won) return;
      stopSolver();
      clearHint();
      const prev = JSON.parse(state.history.pop());
      Object.assign(state, prev);
      state.selected = null;
      App.state.assistedMoveCount = (App.state.assistedMoveCount || 0) + 1;
      render();
      updateStats();
    }

    function closeTopbarMenus() {
      document.querySelectorAll('.menu-dropdown.open').forEach(dd => {
        dd.classList.remove('open');
        const trig = dd.querySelector('.menu-trigger');
        if (trig) trig.setAttribute('aria-expanded', 'false');
      });
    }

    function showHintBanner(msg) {
      const el = qs('solitaireSolverNote');
      if (!el) return;
      el.className = 'solitaire-solver-note hint-banner';
      el.style.display = 'flex';
      el.innerHTML = `<span class="hint-banner-text">${msg}</span><button type="button" class="hint-banner-close" id="solitaireHintClose" title="${isEs() ? 'Cerrar pista' : 'Close hint'}">✕</button>`;
      const closeBtn = qs('solitaireHintClose');
      if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          clearHint();
          render();
        }, { once: true });
      }
    }

    function describeTransition(prev, next) {
      if (!prev || !next) return null;
      const lbl = (c) => (c ? `${c.rank}${c.suit}` : '');
      const fDiff = next.foundations.findIndex((f, i) => f.length > ((prev.foundations[i] && prev.foundations[i].length) || 0));

      // 1) Move to foundation
      if (fDiff >= 0 && (next.mode === 'klondike' || next.mode === 'freecell')) {
        const movedCard = next.foundations[fDiff][next.foundations[fDiff].length - 1];
        const prevTopF = prev.foundations[fDiff].length > 0 ? prev.foundations[fDiff][prev.foundations[fDiff].length - 1] : null;
        const targetId = prevTopF ? prevTopF.id : `slot-found-${fDiff}`;
        return {
          sources: movedCard ? [movedCard.id] : [],
          targets: [targetId],
          msgEs: `Mover ${lbl(movedCard)} a la fundación ${movedCard ? movedCard.suit : ''} (inicia/avanza la pila del palo).`,
          msgEn: `Move ${lbl(movedCard)} to ${movedCard ? movedCard.suit : ''} foundation (starts/advances suit pile).`
        };
      }

      // 2) Draw stock -> waste
      if (next.stock.length !== prev.stock.length && (next.mode === 'klondike' || next.mode === 'tripeaks' || next.mode === 'pyramid')) {
        const src = prev.stock.length > 0 ? prev.stock[prev.stock.length - 1].id : 'slot-stock';
        const tgt = (next.mode === 'tripeaks' && prev.waste.length > 0) ? prev.waste[prev.waste.length - 1].id : 'slot-waste';
        return {
          sources: [src],
          targets: [tgt],
          msgEs: 'Robar carta del mazo al descarte (buscar nuevas jugadas).',
          msgEn: 'Draw card from stock to waste (find new moves).'
        };
      }

      // 3) TriPeaks / Pyramid card removal
      if (next.mode === 'tripeaks' || next.mode === 'pyramid') {
        const removed = [];
        for (let r = 0; r < prev.pyramid.length; r++) {
          for (let c = 0; c < prev.pyramid[r].length; c++) {
            if (prev.pyramid[r][c] && (!next.pyramid[r] || !next.pyramid[r][c])) {
              removed.push(prev.pyramid[r][c]);
            }
          }
        }
        if (next.mode === 'tripeaks' && removed.length === 1) {
          const wTop = prev.waste[prev.waste.length - 1];
          return {
            sources: [removed[0].id],
            targets: wTop ? [wTop.id] : ['slot-waste'],
            msgEs: `Jugar ${lbl(removed[0])} sobre ${lbl(wTop)} (diferencia ±1).`,
            msgEn: `Play ${lbl(removed[0])} onto ${lbl(wTop)} (±1 step).`
          };
        }
        if (next.mode === 'pyramid') {
          if (removed.length === 2) {
            return {
              sources: [removed[0].id],
              targets: [removed[1].id],
              msgEs: `Emparejar ${lbl(removed[0])} + ${lbl(removed[1])} = 13.`,
              msgEn: `Pair ${lbl(removed[0])} + ${lbl(removed[1])} = 13.`
            };
          }
          if (removed.length === 1) {
            const wTop = prev.waste.length > 0 ? prev.waste[prev.waste.length - 1] : null;
            if (removed[0].val === 13) {
              return {
                sources: [removed[0].id],
                targets: [removed[0].id],
                msgEs: `Retirar el Rey ${lbl(removed[0])} (vale 13).`,
                msgEn: `Remove King ${lbl(removed[0])} (value 13).`
              };
            }
            return {
              sources: [removed[0].id],
              targets: wTop ? [wTop.id] : [removed[0].id],
              msgEs: `Emparejar ${lbl(removed[0])} + ${lbl(wTop)} = 13.`,
              msgEn: `Pair ${lbl(removed[0])} + ${lbl(wTop)} = 13.`
            };
          }
        }
      }

      // 4) Spider stock deal
      if (next.mode === 'spider' && next.stock.length < prev.stock.length) {
        const src = prev.stock.length > 0 ? prev.stock[prev.stock.length - 1].id : 'slot-stock';
        return {
          sources: [src],
          targets: ['slot-col-0'],
          msgEs: 'Repartir una nueva fila desde el mazo.',
          msgEn: 'Deal a new row from the stock.'
        };
      }

      // 5) Tableau / freecell / waste moves
      const srcCol = prev.tableau.findIndex((col, i) => col.length > next.tableau[i].length);
      const dstCol = next.tableau.findIndex((col, i) => col.length > prev.tableau[i].length);
      if (dstCol >= 0) {
        const movedCount = next.tableau[dstCol].length - prev.tableau[dstCol].length;
        const movingCard = next.tableau[dstCol][prev.tableau[dstCol].length];
        const prevDstTop = prev.tableau[dstCol].length > 0 ? prev.tableau[dstCol][prev.tableau[dstCol].length - 1] : null;
        const targetId = prevDstTop ? prevDstTop.id : `slot-col-${dstCol}`;
        const uncovered = srcCol >= 0 && prev.tableau[srcCol].length > movedCount &&
          !prev.tableau[srcCol][prev.tableau[srcCol].length - movedCount - 1].faceUp;
        if (!prevDstTop) {
          return {
            sources: movingCard ? [movingCard.id] : [],
            targets: [targetId],
            msgEs: `Mover ${lbl(movingCard)} a la columna vacía (libera espacio).`,
            msgEn: `Move ${lbl(movingCard)} to the empty column (frees space).`
          };
        }
        return {
          sources: movingCard ? [movingCard.id] : [],
          targets: [targetId],
          msgEs: uncovered
            ? `Mover ${lbl(movingCard)} sobre ${lbl(prevDstTop)} (descubre una carta boca abajo).`
            : `Mover ${lbl(movingCard)} sobre ${lbl(prevDstTop)}.`,
          msgEn: uncovered
            ? `Move ${lbl(movingCard)} onto ${lbl(prevDstTop)} (uncovers a face-down card).`
            : `Move ${lbl(movingCard)} onto ${lbl(prevDstTop)}.`
        };
      }

      const dstFc = next.freecells.findIndex((c, i) => c && !prev.freecells[i]);
      if (dstFc >= 0 && srcCol >= 0) {
        const movedCard = next.freecells[dstFc];
        return {
          sources: movedCard ? [movedCard.id] : [],
          targets: [`slot-fc-${dstFc}`],
          msgEs: `Mover ${lbl(movedCard)} a la celda libre (despeja la columna).`,
          msgEn: `Move ${lbl(movedCard)} to a free cell (clears column).`
        };
      }

      return {
        sources: [],
        targets: [],
        msgEs: 'Siguiente paso óptimo hacia la solución.',
        msgEn: 'Next optimal step toward solved.'
      };
    }

    function clearHint() {
      state.hint = null;
      if (boardEl) {
        boardEl.classList.remove('focus-active', 'hint-active');
        boardEl.querySelectorAll('.hint-source, .hint-target, .hint-active').forEach(el => {
          el.classList.remove('hint-source', 'hint-target', 'hint-active');
        });
        boardEl.querySelectorAll('.hint-arrow-badge').forEach(el => el.remove());
      }
      const el = qs('solitaireSolverNote');
      if (el && el.classList.contains('hint-banner')) {
        el.style.display = 'none';
        el.innerHTML = '';
        el.classList.remove('hint-banner');
      }
    }

    function getSolutionDelayMs() {
      const sel = qs('selSolutionSpeed');
      if (sel && sel.value) {
        const lvl = Math.min(9, Math.max(1, Number(sel.value) || 5));
        return 1000 + (lvl - 1) * 500;
      }
      if (App.core.timer && typeof App.core.timer.getSolutionIntervalMs === 'function') {
        return App.core.timer.getSolutionIntervalMs();
      }
      return 3000;
    }

    function stopSolver() {
      solveRunning = false;
      solvePaused = false;
      solvePath = [];
      solveIdx = 0;
      activePlayStep = null;
      activeStepPhase = 'highlight';
      if (solveTimer) {
        clearTimeout(solveTimer);
        solveTimer = null;
      }
      App.state.solutionPlaybackPaused = false;
      setSolutionControlsVisible(false);
      hideSolverBanner();
    }

    // Translate wrapSlotWithCounter labels dynamically to ES/EN
    function localizeCounter(text) {
      if (!isEs()) {
        return String(text)
          .replace('Mazo', 'Stock')
          .replace('Desc.', 'Waste')
          .replace('Libre', 'Free');
      }
      return String(text);
    }

    function wrapSlotWithCounter(slotEl, text, isDone = false) {
      const wrap = document.createElement('div');
      wrap.className = 'slot-wrap';
      wrap.appendChild(slotEl);
      const badge = document.createElement('div');
      badge.className = 'slot-counter' + (isDone ? ' done' : '');
      badge.textContent = localizeCounter(text);
      wrap.appendChild(badge);
      return wrap;
    }

    function attachDrag(el, selObj) {
      el.draggable = true;
      el.addEventListener('dragstart', (e) => {
        draggingSource = selObj;
        state.selected = selObj;
        try { e.dataTransfer.setData('text/plain', 'card'); } catch (_) {}
        setTimeout(() => el.classList.add('selected'), 0);
      });
      el.addEventListener('dragend', () => {
        draggingSource = null;
        el.classList.remove('selected');
      });
    }

    function attachDrop(el, targetObj) {
      el.addEventListener('dragover', (e) => {
        if (!draggingSource) return;
        e.preventDefault();
      });
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        if (!draggingSource) return;
        state.selected = draggingSource;
        draggingSource = null;
        handleTargetClick(targetObj);
      });
    }

    // ---- Extracted Card Rendering, Hint & DFS Solver ----
  function makeCardEl(card, extraAttrs = {}) {
    const el = document.createElement('div');
    el.className = 'card' + (isRed(card.suit) ? ' red' : '') + (!card.faceUp ? ' back' : '');
    el.dataset.cardId = card.id;
    el.dataset.suit = card.suit;
    for (let k in extraAttrs) el.dataset[k] = extraAttrs[k];

    if (state.selected && state.selected.cardId === card.id) el.classList.add('selected');
    if (state.hint) {
      if (state.hint.sources.includes(card.id)) el.classList.add('hint-source');
      if (state.hint.targets.includes(card.id)) el.classList.add('hint-target');
    }

    const isRoyal = (getActiveTheme() === 'royal');
    const isAnimals = (getActiveTheme() === 'animals');
    const isFruits = (getActiveTheme() === 'fruits');
    const centerHtml = isRoyal
      ? getRoyalCardCenter(card)
      : isAnimals
        ? getAnimalCardCenter(card)
        : isFruits
          ? getFruitCardCenter(card)
          : card.suit;
    el.innerHTML = `
      <div class="card-top">${card.rank}${card.suit}</div>
      <div class="card-center">${centerHtml}</div>
      <div class="card-bot">${card.rank}${card.suit}</div>
    `;

    el.addEventListener('click', (e) => {
      if (state.hint && state.hint.targets.includes(card.id)) {
        e.stopPropagation();
        executeHintMove();
      }
    }, true);
    el.addEventListener('dblclick', (e) => {
      if (state.hint && (state.hint.sources.includes(card.id) || state.hint.targets.includes(card.id))) {
        e.stopPropagation();
        executeHintMove();
      }
    });

    return el;
  }

  function isPyramidCardFree(r, c) {
    if (state.mode === 'pyramid') {
      if (r === state.pyramid.length - 1) return true;
      return !state.pyramid[r + 1][c] && !state.pyramid[r + 1][c + 1];
    }
    if (state.mode === 'tripeaks') {
      if (r === 3) return true;
      if (r === 2) return !state.pyramid[3][c] && !state.pyramid[3][c + 1];
      if (r === 1) {
        let base = Math.floor(c / 2) * 3 + (c % 2);
        return !state.pyramid[2][base] && !state.pyramid[2][base + 1];
      }
      if (r === 0) {
        let base = c * 2;
        return !state.pyramid[1][base] && !state.pyramid[1][base + 1];
      }
    }
    return false;
  }

  function updateTriPeaksVisibility() {
    if (state.mode !== 'tripeaks') return;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < state.pyramid[r].length; c++) {
        if (state.pyramid[r][c] && isPyramidCardFree(r, c)) {
          state.pyramid[r][c].faceUp = true;
        }
      }
    }
  }

  function wrapSlotWithCounter(slotEl, text, isDone = false) {
    const wrap = document.createElement('div');
    wrap.className = 'slot-wrap';
    const badge = document.createElement('div');
    badge.className = 'slot-counter' + (isDone ? ' done' : '');
    badge.textContent = text;
    wrap.appendChild(badge);
    wrap.appendChild(slotEl);
    return wrap;
  }

  function render() {
    updateStats();
    boardEl.innerHTML = '';
    boardEl.classList.toggle('hint-active', !!state.hint);

    if (state.mode === 'klondike') {
      const topRow = document.createElement('div');
      topRow.className = 'row';

      const stockSlot = document.createElement('div');
      stockSlot.className = 'slot';
      stockSlot.id = 'slot-stock';
      stockSlot.textContent = '↺';
      if (state.hint && state.hint.sources.includes('slot-stock')) stockSlot.classList.add('hint-source');
      if (state.stock.length > 0) {
        const topCard = state.stock[state.stock.length - 1];
        if (state.hint && state.hint.sources.includes(topCard.id)) stockSlot.classList.add('hint-source');
        const cEl = makeCardEl(topCard);
        cEl.style.top = '0';
        stockSlot.appendChild(cEl);
      }
      stockSlot.onclick = () => drawStock();
      stockSlot.ondblclick = (e) => {
        if (state.hint && (state.hint.sources.includes('slot-stock') || (state.stock.length > 0 && state.hint.sources.includes(state.stock[state.stock.length - 1].id)))) {
          e.stopPropagation();
          executeHintMove();
        }
      };
      topRow.appendChild(wrapSlotWithCounter(stockSlot, `Mazo ${state.stock.length}`));

      const wasteSlot = document.createElement('div');
      wasteSlot.className = 'slot';
      wasteSlot.id = 'slot-waste';
      if (state.hint && state.hint.targets.includes('slot-waste')) wasteSlot.classList.add('hint-target');
      if (state.waste.length > 0) {
        const wCard = state.waste[state.waste.length - 1];
        const selObj = { zone: 'waste', cardId: wCard.id, card: wCard };
        const cEl = makeCardEl(wCard, { zone: 'waste' });
        cEl.style.top = '0';
        attachDrag(cEl, selObj);
        cEl.onclick = (e) => { e.stopPropagation(); handleSelect(selObj); };
        cEl.ondblclick = (e) => {
          e.stopPropagation();
          if (state.hint) executeHintMove();
          else tryAutoFoundation({ zone: 'waste', card: wCard });
        };
        wasteSlot.appendChild(cEl);
      }
      topRow.appendChild(wrapSlotWithCounter(wasteSlot, `Desc. ${state.waste.length}`));

      const spacer = document.createElement('div');
      spacer.style.width = 'calc(var(--card-w) * 0.35)';
      topRow.appendChild(spacer);

      for (let f = 0; f < 4; f++) {
        const fSlot = document.createElement('div');
        fSlot.className = 'slot';
        fSlot.id = `slot-found-${f}`;
        fSlot.textContent = SUITS[f];
        if (state.hint && state.hint.targets.includes(`slot-found-${f}`)) fSlot.classList.add('hint-target');
        if (state.foundations[f].length > 0) {
          const fCard = state.foundations[f][state.foundations[f].length - 1];
          const cEl = makeCardEl(fCard);
          cEl.style.top = '0';
          fSlot.appendChild(cEl);
        }
        fSlot.onclick = () => handleTargetClick({ zone: 'foundation', index: f });
        attachDrop(fSlot, { zone: 'foundation', index: f });
        const fLen = state.foundations[f].length;
        topRow.appendChild(wrapSlotWithCounter(fSlot, `${SUITS[f]} ${fLen} / 13`, fLen === 13));
      }
      boardEl.appendChild(topRow);
      renderTableau();
    } else if (state.mode === 'spider') {
      const topRow = document.createElement('div');
      topRow.className = 'row';
      const stockSlot = document.createElement('div');
      stockSlot.className = 'slot';
      stockSlot.id = 'slot-stock';
      stockSlot.textContent = state.stock.length ? `🕷 (${Math.floor(state.stock.length/10)})` : '✓';
      if (state.hint && state.hint.sources.includes('slot-stock')) stockSlot.classList.add('hint-source');
      if (state.stock.length > 0) {
        if (state.hint && state.hint.sources.includes(state.stock[state.stock.length - 1].id)) stockSlot.classList.add('hint-source');
        const cEl = makeCardEl(state.stock[state.stock.length - 1]);
        cEl.style.top = '0';
        stockSlot.appendChild(cEl);
      }
      stockSlot.onclick = () => drawStock();
      const spDeals = Math.floor(state.stock.length / 10);
      topRow.appendChild(wrapSlotWithCounter(stockSlot, `Mazo ${state.stock.length} (${spDeals} repartos)`, state.stock.length === 0));
      boardEl.appendChild(topRow);
      renderTableau();
    } else if (state.mode === 'freecell') {
      const topRow = document.createElement('div');
      topRow.className = 'row';
      for (let i = 0; i < 4; i++) {
        const fcSlot = document.createElement('div');
        fcSlot.className = 'slot';
        fcSlot.id = `slot-fc-${i}`;
        fcSlot.textContent = '⬜';
        if (state.hint && state.hint.targets.includes(`slot-fc-${i}`)) fcSlot.classList.add('hint-target');
        if (state.freecells[i]) {
          const card = state.freecells[i];
          const selObj = { zone: 'freecell', index: i, cardId: card.id, card };
          const cEl = makeCardEl(card, { zone: 'freecell', index: i });
          cEl.style.top = '0';
          attachDrag(cEl, selObj);
          cEl.onclick = (e) => {
            e.stopPropagation();
            if (state.selected && state.selected.cardId !== card.id) {
              handleTargetClick({ zone: 'freecell', index: i });
            } else {
              handleSelect(selObj);
            }
          };
          cEl.ondblclick = (e) => {
            e.stopPropagation();
            if (state.hint) executeHintMove();
            else tryAutoFoundation({ zone: 'freecell', index: i, card });
          };
          fcSlot.appendChild(cEl);
        }
        fcSlot.onclick = () => handleTargetClick({ zone: 'freecell', index: i });
        attachDrop(fcSlot, { zone: 'freecell', index: i });
        const occ = state.freecells[i] ? 1 : 0;
        topRow.appendChild(wrapSlotWithCounter(fcSlot, `Libre ${occ} / 1`));
      }
      for (let f = 0; f < 4; f++) {
        const fSlot = document.createElement('div');
        fSlot.className = 'slot';
        fSlot.id = `slot-found-${f}`;
        fSlot.textContent = SUITS[f];
        if (state.hint && state.hint.targets.includes(`slot-found-${f}`)) fSlot.classList.add('hint-target');
        if (state.foundations[f].length > 0) {
          const fCard = state.foundations[f][state.foundations[f].length - 1];
          const cEl = makeCardEl(fCard);
          cEl.style.top = '0';
          fSlot.appendChild(cEl);
        }
        fSlot.onclick = () => handleTargetClick({ zone: 'foundation', index: f });
        attachDrop(fSlot, { zone: 'foundation', index: f });
        const fLen = state.foundations[f].length;
        topRow.appendChild(wrapSlotWithCounter(fSlot, `${SUITS[f]} ${fLen} / 13`, fLen === 13));
      }
      boardEl.appendChild(topRow);
      renderTableau();
    } else if (state.mode === 'tripeaks' || state.mode === 'pyramid') {
      updateTriPeaksVisibility();
      const pyrWrap = document.createElement('div');
      pyrWrap.className = 'pyramid-wrap';
      state.pyramid.forEach((row, r) => {
        const rEl = document.createElement('div');
        rEl.className = 'pyr-row';
        row.forEach((card, c) => {
          const slotBox = document.createElement('div');
          slotBox.className = 'pyr-slot';
          if (card) {
            const cEl = makeCardEl(card);
            cEl.onclick = () => handlePyramidClick(r, c);
            slotBox.appendChild(cEl);
          }
          rEl.appendChild(slotBox);
        });
        pyrWrap.appendChild(rEl);
      });
      boardEl.appendChild(pyrWrap);

      const botRow = document.createElement('div');
      botRow.className = 'row';
      botRow.style.marginTop = '16px';

      const stockSlot = document.createElement('div');
      stockSlot.className = 'slot';
      stockSlot.id = 'slot-stock';
      stockSlot.textContent = '↺';
      if (state.hint && state.hint.sources.includes('slot-stock')) stockSlot.classList.add('hint-source');
      if (state.stock.length > 0) {
        if (state.hint && state.hint.sources.includes(state.stock[state.stock.length - 1].id)) stockSlot.classList.add('hint-source');
        const cEl = makeCardEl(state.stock[state.stock.length - 1]);
        cEl.style.top = '0';
        stockSlot.appendChild(cEl);
      }
      stockSlot.onclick = () => drawStock();
      botRow.appendChild(wrapSlotWithCounter(stockSlot, `Mazo ${state.stock.length}`));

      const wasteSlot = document.createElement('div');
      wasteSlot.className = 'slot';
      wasteSlot.id = 'slot-waste';
      if (state.hint && state.hint.targets.includes('slot-waste')) wasteSlot.classList.add('hint-target');
      if (state.waste.length > 0) {
        const wCard = state.waste[state.waste.length - 1];
        const cEl = makeCardEl(wCard);
        cEl.style.top = '0';
        cEl.onclick = (e) => {
          e.stopPropagation();
          if (state.mode === 'pyramid') handlePyramidWasteClick();
        };
        wasteSlot.appendChild(cEl);
      }
      botRow.appendChild(wrapSlotWithCounter(wasteSlot, `Desc. ${state.waste.length}`));
      boardEl.appendChild(botRow);
    }

    if (focusedEl && !document.body.contains(focusedEl)) focusedEl = null;
    if (state.hint) renderHintArrow();
  }

  function renderHintArrow() {
    if (boardEl) {
      const active = Boolean(state.hint);
      boardEl.classList.toggle('focus-active', active);
      boardEl.classList.toggle('hint-active', active);
    }
    const oldArrow = document.getElementById('hintArrowBadge');
    if (oldArrow) oldArrow.remove();
    if (!state.hint) return;
    const h = state.hint;
    const srcEl = document.querySelector(`[data-card-id="${h.sources[0]}"]`) || document.getElementById(h.sources[0]);
    const tgtEl = document.querySelector(`[data-card-id="${h.targets[0]}"]`) || document.getElementById(h.targets[0]);
    if (!srcEl || !tgtEl || srcEl === tgtEl) {
      h.expectedKey = null;
      return;
    }
    const bRect = boardEl.getBoundingClientRect();
    const sRect = srcEl.getBoundingClientRect();
    const tRect = tgtEl.getBoundingClientRect();

    const sx = sRect.left + sRect.width / 2;
    const sy = sRect.top + sRect.height / 2;
    const tx = tRect.left + tRect.width / 2;
    const ty = tRect.top + tRect.height / 2;
    const dx = tx - sx;
    const dy = ty - sy;

    let rotDeg = 0;
    let expectedKey = 'ArrowRight';
    const isFoundationMove = (h.action && (h.action.type === 'toFoundation' || h.action.to === 'foundation' || h.action.type === 'foundation'))
      || (Array.isArray(h.targets) && h.targets.some(t => String(t).startsWith('slot-found-')));
    if (isFoundationMove) {
      rotDeg = -90;
      expectedKey = 'ArrowUp';
    } else if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx >= 0) { rotDeg = 0; expectedKey = 'ArrowRight'; }
      else { rotDeg = 180; expectedKey = 'ArrowLeft'; }
    } else {
      if (dy >= 0) { rotDeg = 90; expectedKey = 'ArrowDown'; }
      else { rotDeg = -90; expectedKey = 'ArrowUp'; }
    }
    h.expectedKey = expectedKey;

    const badge = document.createElement('div');
    badge.id = 'hintArrowBadge';
    badge.className = 'hint-arrow-badge';
    badge.innerHTML = `<svg viewBox="0 0 24 24" style="transform: rotate(${rotDeg}deg);" aria-hidden="true">
      <path d="M3 9h9V5l9 7-9 7v-4H3z" fill="#111111"/>
    </svg>`;
    badge.title = 'Haz clic o pulsa ' + expectedKey.replace('Arrow', '');
    badge.style.left = ((sx + tx) / 2 - bRect.left) + 'px';
    badge.style.top = ((sy + ty) / 2 - bRect.top) + 'px';
    badge.onclick = (e) => {
      e.stopPropagation();
      executeHintMove();
    };
    boardEl.appendChild(badge);
  }

  function renderTableau() {
    const tabEl = document.createElement('div');
    tabEl.className = 'tableau';
    const step = state.cardStep;
    const cardH = Math.round((parseInt(getComputedStyle(document.documentElement).getPropertyValue('--card-h')) || 108));

    state.tableau.forEach((col, cIdx) => {
      const colEl = document.createElement('div');
      colEl.className = 'col';
      colEl.id = `slot-col-${cIdx}`;
      if (state.hint && state.hint.targets.includes(`slot-col-${cIdx}`)) colEl.classList.add('hint-target');
      colEl.style.height = Math.max(cardH + 10, (col.length - 1) * step + cardH + 8) + 'px';
      colEl.onclick = () => handleTargetClick({ zone: 'tableau', col: cIdx });
      colEl.ondblclick = (e) => {
        if (state.hint && state.hint.targets.includes(`slot-col-${cIdx}`)) {
          e.stopPropagation();
          executeHintMove();
        }
      };
      attachDrop(colEl, { zone: 'tableau', col: cIdx });

      const baseBox = document.createElement('div');
      baseBox.className = 'col-base';
      baseBox.textContent = state.mode === 'klondike' ? 'K' : '';
      colEl.appendChild(baseBox);

      col.forEach((card, rIdx) => {
        const cEl = makeCardEl(card);
        if (state.selected && state.selected.zone === 'tableau' && state.selected.col === cIdx && rIdx >= state.selected.row) {
          cEl.classList.add('selected');
        }
        cEl.style.top = (rIdx * step) + 'px';
        cEl.style.zIndex = rIdx + 1;
        if (card.faceUp) {
          const selObj = { zone: 'tableau', col: cIdx, row: rIdx, cardId: card.id, card };
          attachDrag(cEl, selObj);
          attachDrop(cEl, { zone: 'tableau', col: cIdx });
          cEl.onclick = (e) => {
            e.stopPropagation();
            if (state.selected && state.selected.col !== cIdx) {
              handleTargetClick({ zone: 'tableau', col: cIdx });
            } else {
              handleSelect(selObj);
            }
          };
          cEl.ondblclick = (e) => {
            e.stopPropagation();
            if (state.hint) {
              executeHintMove();
            } else if (rIdx === col.length - 1) {
              tryAutoFoundation({ zone: 'tableau', col: cIdx, row: rIdx, card });
            }
          };
        }
        colEl.appendChild(cEl);
      });
      tabEl.appendChild(colEl);
    });
    boardEl.appendChild(tabEl);
  }

  function drawStock() {
    clearHint();
    saveHistory();
    if (state.mode === 'klondike') {
      if (state.stock.length === 0) {
        if (state.waste.length === 0) return;
        state.stock = state.waste.reverse().map(c => ({ ...c, faceUp: false }));
        state.waste = [];
      } else {
        const count = state.level >= 4 ? 3 : 1;
        for (let i = 0; i < count && state.stock.length > 0; i++) {
          let c = state.stock.pop();
          c.faceUp = true;
          state.waste.push(c);
        }
      }
      state.moves++;
    } else if (state.mode === 'spider') {
      if (state.stock.length === 0) return;
      for (let c = 0; c < 10 && state.stock.length > 0; c++) {
        let card = state.stock.pop();
        card.faceUp = true;
        state.tableau[c].push(card);
        checkSpiderComplete(c);
      }
      state.moves++;
    } else if (state.mode === 'tripeaks') {
      if (state.stock.length === 0) return;
      let c = state.stock.pop();
      c.faceUp = true;
      state.waste.push(c);
      state.moves++;
    } else if (state.mode === 'pyramid') {
      if (state.stock.length === 0) {
        state.stock = state.waste.reverse().map(c => ({ ...c, faceUp: false }));
        state.waste = [];
      } else {
        let c = state.stock.pop();
        c.faceUp = true;
        state.waste.push(c);
      }
      state.moves++;
    }
    state.selected = null;
    render();
  }

  function canMoveToTableau(movingCards, targetCol) {
    if (!movingCards || movingCards.length === 0) return false;
    const lead = movingCards[0];
    if (state.mode === 'freecell' && movingCards.length > 1) {
      for (let i = 0; i < movingCards.length - 1; i++) {
        const a = movingCards[i], b = movingCards[i + 1];
        if (!a.faceUp || !b.faceUp || isRed(a.suit) === isRed(b.suit) || a.val !== b.val + 1) {
          return false;
        }
      }
      const freeFc = state.freecells.filter(x => x === null).length;
      const emptyCols = state.tableau.filter(col => col.length === 0 && col !== targetCol).length;
      const maxMove = (freeFc + 1) * Math.pow(2, emptyCols);
      if (movingCards.length > maxMove) return false;
    }
    if (targetCol.length === 0) {
      if (state.mode === 'klondike') return lead.val === 13;
      return true;
    }
    const top = targetCol[targetCol.length - 1];
    if (!top.faceUp) return false;
    if (state.mode === 'klondike' || state.mode === 'freecell') {
      return isRed(lead.suit) !== isRed(top.suit) && lead.val === top.val - 1;
    }
    if (state.mode === 'spider') {
      return lead.val === top.val - 1;
    }
    return false;
  }

  function canMoveToFoundation(card, fIdx) {
    const pile = state.foundations[fIdx];
    if (pile.length === 0) return card.val === 1;
    const top = pile[pile.length - 1];
    return top.suit === card.suit && card.val === top.val + 1;
  }

  function handleSelect(sel) {
    clearHint();
    if (state.selected && state.selected.cardId === sel.cardId) {
      state.selected = null;
    } else {
      state.selected = sel;
    }
    render();
  }

  function handleTargetClick(target) {
    if (!state.selected) return;
    clearHint();
    const sel = state.selected;
    let movingCards = [];

    if (sel.zone === 'waste') movingCards = [sel.card];
    else if (sel.zone === 'freecell') movingCards = [sel.card];
    else if (sel.zone === 'tableau') movingCards = state.tableau[sel.col].slice(sel.row);

    if (target.zone === 'tableau') {
      if (sel.zone === 'tableau' && sel.col === target.col) {
        state.selected = null;
        render();
        return;
      }
      if (state.mode === 'spider' && movingCards.length > 1) {
        for (let i = 0; i < movingCards.length - 1; i++) {
          if (movingCards[i].suit !== movingCards[i+1].suit || movingCards[i].val !== movingCards[i+1].val + 1) {
            state.selected = null;
            render();
            return;
          }
        }
      }
      if (canMoveToTableau(movingCards, state.tableau[target.col])) {
        saveHistory();
        removeSource(sel);
        state.tableau[target.col].push(...movingCards);
        flipTopTableau();
        if (state.mode === 'spider') checkSpiderComplete(target.col);
        state.moves++;
      }
    } else if (target.zone === 'foundation' && movingCards.length === 1) {
      if (canMoveToFoundation(movingCards[0], target.index)) {
        saveHistory();
        removeSource(sel);
        state.foundations[target.index].push(movingCards[0]);
        flipTopTableau();
        state.moves++;
      }
    } else if (target.zone === 'freecell' && movingCards.length === 1 && state.mode === 'freecell') {
      if (!state.freecells[target.index]) {
        saveHistory();
        removeSource(sel);
        state.freecells[target.index] = movingCards[0];
        state.moves++;
      }
    }

    state.selected = null;
    render();
    checkWin();
  }

  function removeSource(sel) {
    if (sel.zone === 'waste') state.waste.pop();
    else if (sel.zone === 'freecell') state.freecells[sel.index] = null;
    else if (sel.zone === 'tableau') state.tableau[sel.col].splice(sel.row);
  }

  function flipTopTableau() {
    state.tableau.forEach(col => {
      if (col.length > 0 && !col[col.length - 1].faceUp) {
        col[col.length - 1].faceUp = true;
      }
    });
  }

  function checkSpiderComplete(colIdx) {
    const col = state.tableau[colIdx];
    if (col.length < 13) return;
    const slice = col.slice(-13);
    const suit = slice[0].suit;
    for (let i = 0; i < 13; i++) {
      if (!slice[i].faceUp || slice[i].suit !== suit || slice[i].val !== 13 - i) return;
    }
    col.splice(-13);
    flipTopTableau();
    checkWin();
  }

  function tryAutoFoundation(sel) {
    if (state.mode !== 'klondike' && state.mode !== 'freecell') return;
    for (let f = 0; f < 4; f++) {
      if (canMoveToFoundation(sel.card, f)) {
        state.selected = sel;
        handleTargetClick({ zone: 'foundation', index: f });
        return;
      }
    }
  }

  function handlePyramidClick(r, c) {
    clearHint();
    const card = state.pyramid[r][c];
    if (!card || !isPyramidCardFree(r, c)) return;

    if (state.mode === 'tripeaks') {
      const topWaste = state.waste[state.waste.length - 1];
      const diff = Math.abs(card.val - topWaste.val);
      if (diff === 1 || diff === 12) {
        saveHistory();
        state.pyramid[r][c] = null;
        state.waste.push(card);
        state.moves++;
        render();
        checkWin();
      }
    } else if (state.mode === 'pyramid') {
      if (card.val === 13) {
        saveHistory();
        state.pyramid[r][c] = null;
        state.selected = null;
        state.moves++;
        render();
        checkWin();
        return;
      }
      if (!state.selected) {
        state.selected = { zone: 'pyramid', r, c, cardId: card.id, card };
        render();
      } else {
        if (state.selected.cardId === card.id) {
          state.selected = null;
          render();
          return;
        }
        if (state.selected.card.val + card.val === 13) {
          saveHistory();
          if (state.selected.zone === 'pyramid') {
            state.pyramid[state.selected.r][state.selected.c] = null;
          } else if (state.selected.zone === 'waste') {
            state.waste.pop();
          }
          state.pyramid[r][c] = null;
          state.moves++;
        }
        state.selected = null;
        render();
        checkWin();
      }
    }
  }

  function handlePyramidWasteClick() {
    clearHint();
    if (state.waste.length === 0) return;
    const card = state.waste[state.waste.length - 1];
    if (card.val === 13) {
      saveHistory();
      state.waste.pop();
      state.selected = null;
      state.moves++;
      render();
      return;
    }
    if (!state.selected) {
      state.selected = { zone: 'waste', cardId: card.id, card };
    } else if (state.selected.zone === 'pyramid' && state.selected.card.val + card.val === 13) {
      saveHistory();
      state.pyramid[state.selected.r][state.selected.c] = null;
      state.waste.pop();
      state.selected = null;
      state.moves++;
    } else {
      state.selected = { zone: 'waste', cardId: card.id, card };
    }
    render();
    checkWin();
  }

  function cardLabel(c) {
    return c ? `${c.rank}${c.suit}` : '';
  }

  function computeHint() {
    if (state.mode === 'klondike' || state.mode === 'freecell') {
      for (let c = 0; c < state.tableau.length; c++) {
        const col = state.tableau[c];
        if (col.length === 0) continue;
        const card = col[col.length - 1];
        for (let f = 0; f < 4; f++) {
          if (canMoveToFoundation(card, f)) {
            const targetId = state.foundations[f].length > 0
              ? state.foundations[f][state.foundations[f].length - 1].id
              : `slot-found-${f}`;
            return {
              sources: [card.id],
              targets: [targetId],
              action: { type: 'move', sel: { source: 'tableau', col: c, idx: col.length - 1, cards: [card] }, target: { type: 'foundation', idx: f } },
              msgEs: `💡 Pista: Mueve ${cardLabel(card)} a la base.`,
              msgEn: `💡 Hint: Move ${cardLabel(card)} to the foundation.`
            };
          }
        }
      }
      if (state.mode === 'klondike' && state.waste.length > 0) {
        const wCard = state.waste[state.waste.length - 1];
        for (let f = 0; f < 4; f++) {
          if (canMoveToFoundation(wCard, f)) {
            const targetId = state.foundations[f].length > 0
              ? state.foundations[f][state.foundations[f].length - 1].id
              : `slot-found-${f}`;
            return {
              sources: [wCard.id],
              targets: [targetId],
              action: { type: 'move', sel: { source: 'waste', cards: [wCard] }, target: { type: 'foundation', idx: f } },
              msgEs: `💡 Pista: Mueve ${cardLabel(wCard)} del descarte a la base.`,
              msgEn: `💡 Hint: Move ${cardLabel(wCard)} from waste to the foundation.`
            };
          }
        }
      }
      if (state.mode === 'freecell') {
        for (let i = 0; i < 4; i++) {
          const fc = state.freecells[i];
          if (!fc) continue;
          for (let f = 0; f < 4; f++) {
            if (canMoveToFoundation(fc, f)) {
              const targetId = state.foundations[f].length > 0
                ? state.foundations[f][state.foundations[f].length - 1].id
                : `slot-found-${f}`;
              return {
                sources: [fc.id],
                targets: [targetId],
                action: { type: 'move', sel: { source: 'freecell', idx: i, cards: [fc] }, target: { type: 'foundation', idx: f } },
                msgEs: `💡 Pista: Mueve ${cardLabel(fc)} de la celda libre a la base.`,
                msgEn: `💡 Hint: Move ${cardLabel(fc)} from free cell to the foundation.`
              };
            }
          }
        }
      }
      if (state.mode === 'klondike' && state.waste.length > 0) {
        const wCard = state.waste[state.waste.length - 1];
        for (let c = 0; c < state.tableau.length; c++) {
          if (canMoveToTableau([wCard], state.tableau[c])) {
            const top = state.tableau[c].length > 0 ? state.tableau[c][state.tableau[c].length - 1] : null;
            const targetId = top ? top.id : `slot-col-${c}`;
            return {
              sources: [wCard.id],
              targets: [targetId],
              action: { type: 'move', sel: { source: 'waste', cards: [wCard] }, target: { type: 'tableau', col: c } },
              msgEs: top ? `💡 Pista: Mueve ${cardLabel(wCard)} sobre ${cardLabel(top)}.` : `💡 Pista: Mueve ${cardLabel(wCard)} a la columna vacía.`,
              msgEn: top ? `💡 Hint: Move ${cardLabel(wCard)} onto ${cardLabel(top)}.` : `💡 Hint: Move ${cardLabel(wCard)} to the empty column.`
            };
          }
        }
      }
      if (state.mode === 'freecell') {
        for (let i = 0; i < 4; i++) {
          const fc = state.freecells[i];
          if (!fc) continue;
          for (let c = 0; c < state.tableau.length; c++) {
            if (canMoveToTableau([fc], state.tableau[c])) {
              const top = state.tableau[c].length > 0 ? state.tableau[c][state.tableau[c].length - 1] : null;
              const targetId = top ? top.id : `slot-col-${c}`;
              return {
                sources: [fc.id],
                targets: [targetId],
                action: { type: 'move', sel: { source: 'freecell', idx: i, cards: [fc] }, target: { type: 'tableau', col: c } },
                msgEs: top ? `💡 Pista: Mueve ${cardLabel(fc)} sobre ${cardLabel(top)}.` : `💡 Pista: Mueve ${cardLabel(fc)} a la columna vacía.`,
                msgEn: top ? `💡 Hint: Move ${cardLabel(fc)} onto ${cardLabel(top)}.` : `💡 Hint: Move ${cardLabel(fc)} to the empty column.`
              };
            }
          }
        }
        // En FreeCell, SOLO sugerir movimientos de 1 carta (la carta superior) -> 100% legal siempre
        for (let c = 0; c < state.tableau.length; c++) {
          const col = state.tableau[c];
          if (col.length === 0) continue;
          const card = col[col.length - 1];
          for (let tc = 0; tc < state.tableau.length; tc++) {
            if (tc === c) continue;
            if (col.length === 1 && state.tableau[tc].length === 0) continue;
            if (canMoveToTableau([card], state.tableau[tc])) {
              const top = state.tableau[tc].length > 0 ? state.tableau[tc][state.tableau[tc].length - 1] : null;
              const targetId = top ? top.id : `slot-col-${tc}`;
              return {
                sources: [card.id],
                targets: [targetId],
                action: { type: 'move', sel: { source: 'tableau', col: c, idx: col.length - 1, cards: [card] }, target: { type: 'tableau', col: tc } },
                msgEs: top ? `💡 Pista: Mueve ${cardLabel(card)} sobre ${cardLabel(top)}.` : `💡 Pista: Mueve ${cardLabel(card)} a la columna vacía.`,
                msgEn: top ? `💡 Hint: Move ${cardLabel(card)} onto ${cardLabel(top)}.` : `💡 Hint: Move ${cardLabel(card)} to the empty column.`
              };
            }
          }
        }
        const emptyFc = state.freecells.findIndex(x => x === null);
        if (emptyFc !== -1) {
          for (let c = 0; c < state.tableau.length; c++) {
            if (state.tableau[c].length > 1) {
              const top = state.tableau[c][state.tableau[c].length - 1];
              return {
                sources: [top.id],
                targets: [`slot-fc-${emptyFc}`],
                action: { type: 'move', sel: { source: 'tableau', col: c, idx: state.tableau[c].length - 1, cards: [top] }, target: { type: 'freecell', idx: emptyFc } },
                msgEs: `💡 Pista: Mueve ${cardLabel(top)} a una celda libre.`,
                msgEn: `💡 Hint: Move ${cardLabel(top)} to a free cell.`
              };
            }
          }
        }
        return null;
      }
      // Klondike tableau -> tableau
      for (let c = 0; c < state.tableau.length; c++) {
        const col = state.tableau[c];
        for (let r = 0; r < col.length; r++) {
          if (!col[r].faceUp) continue;
          if (r === 0 && col[r].val === 13) continue;
          if (r > 0 && col[r - 1].faceUp && isRed(col[r].suit) !== isRed(col[r - 1].suit) && col[r].val === col[r - 1].val - 1) continue;
          const moving = col.slice(r);
          for (let tc = 0; tc < state.tableau.length; tc++) {
            if (tc === c) continue;
            if (canMoveToTableau(moving, state.tableau[tc])) {
              const top = state.tableau[tc].length > 0 ? state.tableau[tc][state.tableau[tc].length - 1] : null;
              const targetId = top ? top.id : `slot-col-${tc}`;
              return {
                sources: moving.map(x => x.id),
                targets: [targetId],
                action: { type: 'move', sel: { source: 'tableau', col: c, idx: r, cards: moving }, target: { type: 'tableau', col: tc } },
                msgEs: top ? `💡 Pista: Mueve ${cardLabel(moving[0])} sobre ${cardLabel(top)}.` : `💡 Pista: Mueve ${cardLabel(moving[0])} a la columna vacía.`,
                msgEn: top ? `💡 Hint: Move ${cardLabel(moving[0])} onto ${cardLabel(top)}.` : `💡 Hint: Move ${cardLabel(moving[0])} to the empty column.`
              };
            }
          }
        }
      }
      if (state.mode === 'klondike' && (state.stock.length > 0 || state.waste.length > 0)) {
        const src = state.stock.length > 0 ? state.stock[state.stock.length - 1].id : 'slot-stock';
        return {
          sources: [src],
          targets: ['slot-waste'],
          action: { type: 'draw' },
          msgEs: '💡 Pista: Roba una carta del mazo al descarte.',
          msgEn: '💡 Hint: Draw a card from the stock to waste.'
        };
      }
    } else if (state.mode === 'spider') {
      for (let c = 0; c < state.tableau.length; c++) {
        const col = state.tableau[c];
        for (let r = 0; r < col.length; r++) {
          if (!col[r].faceUp) continue;
          const moving = col.slice(r);
          let validSeq = true;
          for (let i = 0; i < moving.length - 1; i++) {
            if (moving[i].suit !== moving[i+1].suit || moving[i].val !== moving[i+1].val + 1) {
              validSeq = false;
              break;
            }
          }
          if (!validSeq) continue;
          if (r > 0 && col[r - 1].faceUp && col[r - 1].suit === col[r].suit && col[r - 1].val === col[r].val + 1) continue;

          for (let tc = 0; tc < state.tableau.length; tc++) {
            if (tc === c) continue;
            if (canMoveToTableau(moving, state.tableau[tc])) {
              if (state.tableau[tc].length === 0 && r === 0) continue;
              const top = state.tableau[tc].length > 0 ? state.tableau[tc][state.tableau[tc].length - 1] : null;
              const targetId = top ? top.id : `slot-col-${tc}`;
              return {
                sources: moving.map(x => x.id),
                targets: [targetId],
                action: { type: 'move', sel: { source: 'tableau', col: c, idx: r, cards: moving }, target: { type: 'tableau', col: tc } },
                msgEs: top ? `💡 Pista: Mueve ${cardLabel(moving[0])} sobre ${cardLabel(top)}.` : `💡 Pista: Mueve ${cardLabel(moving[0])} a la columna vacía.`,
                msgEn: top ? `💡 Hint: Move ${cardLabel(moving[0])} onto ${cardLabel(top)}.` : `💡 Hint: Move ${cardLabel(moving[0])} to the empty column.`
              };
            }
          }
        }
      }
      if (state.stock.length > 0) {
        return {
          sources: [state.stock[state.stock.length - 1].id],
          targets: ['slot-col-0'],
          action: { type: 'draw' },
          msgEs: '💡 Pista: Reparte una nueva fila desde el mazo.',
          msgEn: '💡 Hint: Deal a new row from the stock.'
        };
      }
    } else if (state.mode === 'tripeaks') {
      const topWaste = state.waste[state.waste.length - 1];
      for (let r = 3; r >= 0; r--) {
        for (let c = 0; c < state.pyramid[r].length; c++) {
          const card = state.pyramid[r][c];
          if (card && isPyramidCardFree(r, c)) {
            const diff = Math.abs(card.val - topWaste.val);
            if (diff === 1 || diff === 12) {
              return {
                sources: [card.id],
                targets: [topWaste.id],
                action: { type: 'pyr', r, c },
                msgEs: `💡 Pista: Quita ${cardLabel(card)} sobre ${cardLabel(topWaste)}.`,
                msgEn: `💡 Hint: Play ${cardLabel(card)} onto ${cardLabel(topWaste)}.`
              };
            }
          }
        }
      }
      if (state.stock.length > 0) {
        return {
          sources: [state.stock[state.stock.length - 1].id],
          targets: [topWaste.id],
          action: { type: 'draw' },
          msgEs: '💡 Pista: Roba una carta del mazo.',
          msgEn: '💡 Hint: Draw a card from the stock.'
        };
      }
    } else if (state.mode === 'pyramid') {
      let freeCards = [];
      for (let r = 0; r < state.pyramid.length; r++) {
        for (let c = 0; c < state.pyramid[r].length; c++) {
          const card = state.pyramid[r][c];
          if (card && isPyramidCardFree(r, c)) freeCards.push({ card, r, c });
        }
      }
      const wCard = state.waste.length > 0 ? state.waste[state.waste.length - 1] : null;
      for (const it of freeCards) {
        if (it.card.val === 13) {
          return {
            sources: [it.card.id],
            targets: [it.card.id],
            action: { type: 'pyr', r: it.r, c: it.c },
            msgEs: `💡 Pista: Retira el Rey ${cardLabel(it.card)}.`,
            msgEn: `💡 Hint: Remove King ${cardLabel(it.card)}.`
          };
        }
      }
      if (wCard && wCard.val === 13) {
        return {
          sources: [wCard.id],
          targets: [wCard.id],
          action: { type: 'pyrWaste' },
          msgEs: `💡 Pista: Retira el Rey ${cardLabel(wCard)} del descarte.`,
          msgEn: `💡 Hint: Remove King ${cardLabel(wCard)} from waste.`
        };
      }
      for (let i = 0; i < freeCards.length; i++) {
        for (let j = i + 1; j < freeCards.length; j++) {
          if (freeCards[i].card.val + freeCards[j].card.val === 13) {
            return {
              sources: [freeCards[i].card.id],
              targets: [freeCards[j].card.id],
              action: { type: 'pyrPair', a: freeCards[i], b: freeCards[j] },
              msgEs: `💡 Pista: Empareja ${cardLabel(freeCards[i].card)} + ${cardLabel(freeCards[j].card)} = 13.`,
              msgEn: `💡 Hint: Pair ${cardLabel(freeCards[i].card)} + ${cardLabel(freeCards[j].card)} = 13.`
            };
          }
        }
      }
      if (wCard) {
        for (const it of freeCards) {
          if (it.card.val + wCard.val === 13) {
            return {
              sources: [it.card.id],
              targets: [wCard.id],
              action: { type: 'pyrWastePair', r: it.r, c: it.c },
              msgEs: `💡 Pista: Empareja ${cardLabel(it.card)} + ${cardLabel(wCard)} = 13.`,
              msgEn: `💡 Hint: Pair ${cardLabel(it.card)} + ${cardLabel(wCard)} = 13.`
            };
          }
        }
      }
      if (state.stock.length > 0 || state.waste.length > 0) {
        const src = state.stock.length > 0 ? state.stock[state.stock.length - 1].id : 'slot-stock';
        return {
          sources: [src],
          targets: ['slot-waste'],
          action: { type: 'draw' },
          msgEs: '💡 Pista: Roba una carta del mazo al descarte.',
          msgEn: '💡 Hint: Draw a card from the stock to waste.'
        };
      }
    }
    return null;
  }

  function closeAssistModal() {
    const m = qs('assistModal');
    if (m) m.classList.remove('open');
  }

  function requestHintConfirm() {
    closeTopbarMenus();
    if (state.won) return;
    const modal = qs('assistModal');
    if (!modal) { showHint(); return; }
    const titleEl = qs('assistModalTitle');
    const subEl = qs('assistModalSub');
    const yesBtn = qs('btnAssistYes');
    const noBtn = qs('btnAssistNo');
    if (titleEl) titleEl.textContent = isEs() ? '¿Mostrar el movimiento óptimo?' : 'Show optimal move?';
    if (subEl) {
      subEl.textContent = isEs()
        ? 'Solo se resaltará el próximo movimiento óptimo de cartas.'
        : 'Only the optimal next card move will be highlighted.';
    }
    if (yesBtn) yesBtn.textContent = isEs() ? 'Sí' : 'Yes';
    if (noBtn) noBtn.textContent = isEs() ? 'No' : 'No';
    modal.classList.add('open');
    if (yesBtn) {
      yesBtn.onclick = () => {
        if (App.state.activeGame !== 'solitaire') return;
        closeAssistModal();
        showHint();
      };
    }
    if (noBtn) {
      noBtn.onclick = () => {
        if (App.state.activeGame !== 'solitaire') return;
        closeAssistModal();
      };
    }
  }

  function showHint() {
    closeTopbarMenus();
    stopSolver();
    clearHint();
    state.selected = null;
    const h = computeHint();
    if (!h) {
      showHintBanner(isEs() ? '💡 No hay pistas obvias disponibles.' : '💡 No obvious hints available.');
      render();
      return;
    }
    state.hint = h;
    App.state.assistedMoveCount = (App.state.assistedMoveCount || 0) + 1;
    showHintBanner(isEs() ? h.msgEs : h.msgEn);
    render();
  }

  function executeHintMove() {
    if (!state.hint) return;
    const act = state.hint.action;
    clearHint();
    if (!act) { render(); return; }
    if (act.type === 'draw') {
      drawStock();
    } else if (act.type === 'move') {
      const s = act.sel || {};
      const t = act.target || {};
      const selZone = s.zone || s.source;
      const selRow = (s.row !== undefined) ? s.row : s.idx;
      const selCard = s.card || (Array.isArray(s.cards) ? s.cards[0] : null);
      state.selected = {
        zone: selZone,
        col: s.col,
        row: selRow,
        index: (s.index !== undefined) ? s.index : s.idx,
        card: selCard,
        cardId: s.cardId || (selCard ? selCard.id : undefined)
      };
      const tgtNorm = {
        zone: t.zone || t.type,
        col: t.col,
        index: (t.index !== undefined) ? t.index : t.idx
      };
      handleTargetClick(tgtNorm);
    } else if (act.type === 'pyr') {
      handlePyramidClick(act.r, act.c);
    } else if (act.type === 'pyrWaste') {
      handlePyramidWasteClick();
    } else if (act.type === 'pyrPair') {
      handlePyramidClick(act.a.r, act.a.c);
      handlePyramidClick(act.b.r, act.b.c);
    } else if (act.type === 'pyrWastePair') {
      handlePyramidWasteClick();
      handlePyramidClick(act.r, act.c);
    }
    clearHint();
    render();
    updateStats();
  }

  function checkWin() {
    let won = false;
    if (state.mode === 'klondike' || state.mode === 'freecell') {
      won = state.foundations.every(f => f.length === 13);
    } else if (state.mode === 'spider') {
      won = state.tableau.every(col => col.length === 0) && state.stock.length === 0;
    } else if (state.mode === 'tripeaks' || state.mode === 'pyramid') {
      won = state.pyramid.every(row => row.every(c => c === null));
    }
    if (won && !solveRunning) {
      triggerWin();
    }
  }

  function getFocusableElements() {
    const items = [];
    boardEl.querySelectorAll('.slot, .card:not(.back), .col').forEach(el => {
      if (state.hint) {
        if (el.classList.contains('hint-source') || el.classList.contains('hint-target')) {
          items.push(el);
        }
      } else {
        if (el.classList.contains('slot') || el.classList.contains('card')) {
          items.push(el);
        } else if (el.classList.contains('col') && el.querySelectorAll('.card').length === 0) {
          items.push(el);
        }
      }
    });
    return items;
  }

  function moveFocus(dir) {
    const items = getFocusableElements();
    if (!items.length) return;
    if (!focusedEl || !items.includes(focusedEl)) {
      focusedEl = items[0];
      boardEl.querySelectorAll('.kb-focus').forEach(e => e.classList.remove('kb-focus'));
      focusedEl.classList.add('kb-focus');
      return;
    }
    const r0 = focusedEl.getBoundingClientRect();
    const cx0 = r0.left + r0.width / 2;
    const cy0 = r0.top + r0.height / 2;
    let best = null, bestScore = Infinity;
    for (const el of items) {
      if (el === focusedEl) continue;
      const r = el.getBoundingClientRect();
      const dx = (r.left + r.width / 2) - cx0;
      const dy = (r.top + r.height / 2) - cy0;
      if (dir === 'ArrowRight' && dx <= 6) continue;
      if (dir === 'ArrowLeft' && dx >= -6) continue;
      if (dir === 'ArrowDown' && dy <= 6) continue;
      if (dir === 'ArrowUp' && dy >= -6) continue;
      const score = (dir === 'ArrowLeft' || dir === 'ArrowRight')
        ? Math.abs(dx) + Math.abs(dy) * 1.8
        : Math.abs(dy) + Math.abs(dx) * 1.8;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) {
      boardEl.querySelectorAll('.kb-focus').forEach(e => e.classList.remove('kb-focus'));
      focusedEl = best;
      focusedEl.classList.add('kb-focus');
    }
  }


  function cloneGameData(s) {
    return {
      mode: s.mode,
      level: s.level,
      stock: s.stock.map(c => ({ ...c })),
      waste: s.waste.map(c => ({ ...c })),
      foundations: s.foundations.map(p => p.map(c => ({ ...c }))),
      freecells: s.freecells.map(c => c ? { ...c } : null),
      tableau: s.tableau.map(col => col.map(c => ({ ...c }))),
      pyramid: s.pyramid.map(row => row.map(c => c ? { ...c } : null))
    };
  }

  function isSimWon(d) {
    if (d.mode === 'klondike' || d.mode === 'freecell') {
      return d.foundations.every(f => f.length === 13);
    }
    if (d.mode === 'spider') {
      return d.tableau.every(col => col.length === 0) && d.stock.length === 0;
    }
    if (d.mode === 'tripeaks' || d.mode === 'pyramid') {
      return d.pyramid.every(row => row.every(c => c === null));
    }
    return false;
  }

  function simSig(d) {
    if (d.mode === 'klondike' || d.mode === 'freecell' || d.mode === 'spider') {
      return [
        d.stock.length,
        d.waste.map(c => c.id).join(','),
        d.foundations.map(f => f.length).join(','),
        d.freecells.map(c => c ? c.id : '_').join(','),
        d.tableau.map(col => col.map(c => c.id + (c.faceUp ? 'U' : 'D')).join(',')).join('|')
      ].join(';');
    }
    return [
      d.stock.length,
      d.waste.map(c => c.id).join(','),
      d.pyramid.map(row => row.map(c => c ? c.id : '_').join(',')).join('|')
    ].join(';');
  }

  function isSimPyrFree(d, r, c) {
    if (d.mode === 'pyramid') {
      if (r === d.pyramid.length - 1) return true;
      return !d.pyramid[r + 1][c] && !d.pyramid[r + 1][c + 1];
    }
    if (d.mode === 'tripeaks') {
      if (r === 3) return true;
      if (r === 2) return !d.pyramid[3][c] && !d.pyramid[3][c + 1];
      if (r === 1) {
        const base = Math.floor(c / 2) * 3 + (c % 2);
        return !d.pyramid[2][base] && !d.pyramid[2][base + 1];
      }
      if (r === 0) {
        const base = c * 2;
        return !d.pyramid[1][base] && !d.pyramid[1][base + 1];
      }
    }
    return false;
  }

  function getSimMoves(d) {
    const moves = [];
    const canFound = (card, f) => {
      const pile = d.foundations[f];
      if (pile.length === 0) return card.val === 1;
      const top = pile[pile.length - 1];
      return top.suit === card.suit && card.val === top.val + 1;
    };
    const canTab = (moving, targetCol) => {
      const lead = moving[0];
      if (targetCol.length === 0) {
        return d.mode === 'klondike' ? lead.val === 13 : true;
      }
      const top = targetCol[targetCol.length - 1];
      if (!top.faceUp) return false;
      if (d.mode === 'klondike' || d.mode === 'freecell') {
        return isRed(lead.suit) !== isRed(top.suit) && lead.val === top.val - 1;
      }
      if (d.mode === 'spider') return lead.val === top.val - 1;
      return false;
    };

    if (d.mode === 'klondike' || d.mode === 'freecell') {
      // Priority 1: To foundation
      for (let c = 0; c < d.tableau.length; c++) {
        const col = d.tableau[c];
        if (!col.length) continue;
        const card = col[col.length - 1];
        for (let f = 0; f < 4; f++) {
          if (canFound(card, f)) {
            moves.push({ type: 'toFound', from: 'tableau', col: c, f, score: 100 });
          }
        }
      }
      if (d.mode === 'klondike' && d.waste.length > 0) {
        const wCard = d.waste[d.waste.length - 1];
        for (let f = 0; f < 4; f++) {
          if (canFound(wCard, f)) {
            moves.push({ type: 'toFound', from: 'waste', f, score: 98 });
          }
        }
      }
      if (d.mode === 'freecell') {
        for (let i = 0; i < 4; i++) {
          const fc = d.freecells[i];
          if (!fc) continue;
          for (let f = 0; f < 4; f++) {
            if (canFound(fc, f)) {
              moves.push({ type: 'toFound', from: 'freecell', index: i, f, score: 99 });
            }
          }
        }
      }
      // Priority 2: Tableau -> Tableau (revealing face-down or clearing column)
      for (let c = 0; c < d.tableau.length; c++) {
        const col = d.tableau[c];
        for (let r = 0; r < col.length; r++) {
          if (!col[r].faceUp) continue;
          if (r === 0 && col[r].val === 13) continue;
          if (d.mode === 'klondike' && r > 0 && col[r - 1].faceUp && isRed(col[r].suit) !== isRed(col[r - 1].suit) && col[r].val === col[r - 1].val - 1) continue;
          if (d.mode === 'freecell' && r < col.length - 1) continue;
          const moving = col.slice(r);
          for (let tc = 0; tc < d.tableau.length; tc++) {
            if (tc === c) continue;
            if (canTab(moving, d.tableau[tc])) {
              if (d.tableau[tc].length === 0 && r === 0) continue;
              const reveals = (r > 0 && !col[r - 1].faceUp) ? 40 : 0;
              moves.push({ type: 'tabToTab', col: c, row: r, toCol: tc, score: 50 + reveals });
            }
          }
        }
      }
      // Priority 3: Waste / Freecell -> Tableau
      if (d.mode === 'klondike' && d.waste.length > 0) {
        const wCard = d.waste[d.waste.length - 1];
        for (let tc = 0; tc < d.tableau.length; tc++) {
          if (canTab([wCard], d.tableau[tc])) {
            moves.push({ type: 'wasteToTab', toCol: tc, score: 45 });
          }
        }
      }
      if (d.mode === 'freecell') {
        for (let i = 0; i < 4; i++) {
          const fc = d.freecells[i];
          if (!fc) continue;
          for (let tc = 0; tc < d.tableau.length; tc++) {
            if (canTab([fc], d.tableau[tc])) {
              moves.push({ type: 'fcToTab', index: i, toCol: tc, score: 42 });
            }
          }
        }
        const emptyFc = d.freecells.findIndex(x => x === null);
        if (emptyFc !== -1) {
          for (let c = 0; c < d.tableau.length; c++) {
            if (d.tableau[c].length > 1) {
              moves.push({ type: 'tabToFc', col: c, index: emptyFc, score: 15 });
            }
          }
        }
      }
      // Priority 4: Draw stock
      if (d.mode === 'klondike' && (d.stock.length > 0 || d.waste.length > 0)) {
        moves.push({ type: 'draw', score: 10 });
      }
    } else if (d.mode === 'spider') {
      for (let c = 0; c < d.tableau.length; c++) {
        const col = d.tableau[c];
        for (let r = 0; r < col.length; r++) {
          if (!col[r].faceUp) continue;
          const moving = col.slice(r);
          let ok = true;
          for (let i = 0; i < moving.length - 1; i++) {
            if (moving[i].suit !== moving[i + 1].suit || moving[i].val !== moving[i + 1].val + 1) { ok = false; break; }
          }
          if (!ok) continue;
          if (r > 0 && col[r - 1].faceUp && col[r - 1].suit === col[r].suit && col[r - 1].val === col[r].val + 1) continue;
          for (let tc = 0; tc < d.tableau.length; tc++) {
            if (tc === c) continue;
            if (canTab(moving, d.tableau[tc])) {
              if (d.tableau[tc].length === 0 && r === 0) continue;
              const sameSuit = d.tableau[tc].length > 0 && d.tableau[tc][d.tableau[tc].length - 1].suit === moving[0].suit ? 60 : 0;
              const reveals = (r > 0 && !col[r - 1].faceUp) ? 30 : 0;
              moves.push({ type: 'tabToTab', col: c, row: r, toCol: tc, score: 20 + sameSuit + reveals });
            }
          }
        }
      }
      if (d.stock.length > 0) moves.push({ type: 'draw', score: 5 });
    } else if (d.mode === 'tripeaks') {
      const topW = d.waste[d.waste.length - 1];
      for (let r = 3; r >= 0; r--) {
        for (let c = 0; c < d.pyramid[r].length; c++) {
          const card = d.pyramid[r][c];
          if (card && isSimPyrFree(d, r, c)) {
            const diff = Math.abs(card.val - topW.val);
            if (diff === 1 || diff === 12) {
              moves.push({ type: 'tpTake', r, c, score: 80 + (3 - r) * 5 });
            }
          }
        }
      }
      if (d.stock.length > 0) moves.push({ type: 'draw', score: 10 });
    } else if (d.mode === 'pyramid') {
      const free = [];
      for (let r = 0; r < d.pyramid.length; r++) {
        for (let c = 0; c < d.pyramid[r].length; c++) {
          const card = d.pyramid[r][c];
          if (card && isSimPyrFree(d, r, c)) free.push({ r, c, card });
        }
      }
      const wCard = d.waste.length > 0 ? d.waste[d.waste.length - 1] : null;
      for (const item of free) {
        if (item.card.val === 13) moves.push({ type: 'pyrSingle', r: item.r, c: item.c, score: 100 });
      }
      if (wCard && wCard.val === 13) moves.push({ type: 'pyrWasteSingle', score: 95 });
      for (let i = 0; i < free.length; i++) {
        for (let j = i + 1; j < free.length; j++) {
          if (free[i].card.val + free[j].card.val === 13) {
            moves.push({ type: 'pyrPair', r1: free[i].r, c1: free[i].c, r2: free[j].r, c2: free[j].c, score: 85 });
          }
        }
      }
      if (wCard) {
        for (const item of free) {
          if (item.card.val + wCard.val === 13) {
            moves.push({ type: 'pyrWastePair', r: item.r, c: item.c, score: 75 });
          }
        }
      }
      if (d.stock.length > 0 || d.waste.length > 0) moves.push({ type: 'draw', score: 10 });
    }

    moves.sort((a, b) => b.score - a.score);
    return moves;
  }

  function applySimMove(d, m) {
    const next = cloneGameData(d);
    const flip = () => {
      next.tableau.forEach(col => {
        if (col.length > 0 && !col[col.length - 1].faceUp) col[col.length - 1].faceUp = true;
      });
    };
    const checkSp = (colIdx) => {
      const col = next.tableau[colIdx];
      if (col.length < 13) return;
      const sl = col.slice(-13);
      const s = sl[0].suit;
      for (let i = 0; i < 13; i++) {
        if (!sl[i].faceUp || sl[i].suit !== s || sl[i].val !== 13 - i) return;
      }
      col.splice(-13);
      flip();
    };

    if (m.type === 'toFound') {
      let card;
      if (m.from === 'tableau') card = next.tableau[m.col].pop();
      else if (m.from === 'waste') card = next.waste.pop();
      else if (m.from === 'freecell') { card = next.freecells[m.index]; next.freecells[m.index] = null; }
      next.foundations[m.f].push(card);
      flip();
    } else if (m.type === 'tabToTab') {
      const slice = next.tableau[m.col].splice(m.row);
      next.tableau[m.toCol].push(...slice);
      flip();
      if (next.mode === 'spider') checkSp(m.toCol);
    } else if (m.type === 'wasteToTab') {
      next.tableau[m.toCol].push(next.waste.pop());
    } else if (m.type === 'fcToTab') {
      next.tableau[m.toCol].push(next.freecells[m.index]);
      next.freecells[m.index] = null;
    } else if (m.type === 'tabToFc') {
      next.freecells[m.index] = next.tableau[m.col].pop();
      flip();
    } else if (m.type === 'tpTake') {
      next.waste.push(next.pyramid[m.r][m.c]);
      next.pyramid[m.r][m.c] = null;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < next.pyramid[r].length; c++) {
          if (next.pyramid[r][c] && isSimPyrFree(next, r, c)) next.pyramid[r][c].faceUp = true;
        }
      }
    } else if (m.type === 'pyrSingle') {
      next.pyramid[m.r][m.c] = null;
    } else if (m.type === 'pyrWasteSingle') {
      next.waste.pop();
    } else if (m.type === 'pyrPair') {
      next.pyramid[m.r1][m.c1] = null;
      next.pyramid[m.r2][m.c2] = null;
    } else if (m.type === 'pyrWastePair') {
      next.pyramid[m.r][m.c] = null;
      next.waste.pop();
    } else if (m.type === 'draw') {
      if (next.mode === 'klondike') {
        if (next.stock.length === 0) {
          next.stock = next.waste.reverse().map(c => ({ ...c, faceUp: false }));
          next.waste = [];
        } else {
          const cnt = next.level >= 4 ? 3 : 1;
          for (let i = 0; i < cnt && next.stock.length > 0; i++) {
            const c = next.stock.pop(); c.faceUp = true; next.waste.push(c);
          }
        }
      } else if (next.mode === 'spider') {
        for (let c = 0; c < 10 && next.stock.length > 0; c++) {
          const card = next.stock.pop(); card.faceUp = true;
          next.tableau[c].push(card);
          checkSp(c);
        }
      } else if (next.mode === 'tripeaks') {
        if (next.stock.length > 0) {
          const c = next.stock.pop(); c.faceUp = true; next.waste.push(c);
        }
      } else if (next.mode === 'pyramid') {
        if (next.stock.length === 0) {
          next.stock = next.waste.reverse().map(c => ({ ...c, faceUp: false }));
          next.waste = [];
        } else {
          const c = next.stock.pop(); c.faceUp = true; next.waste.push(c);
        }
      }
    }
    return next;
  }

  function findSolutionDFS(startData, maxNodes = 6000, maxDepth = 180) {
    const visited = new Set();
    let nodes = 0;
    const path = [];
    let truncated = false;

    function dfs(d, depth) {
      if (isSimWon(d)) return true;
      if (depth >= maxDepth) { truncated = true; return false; }
      if (++nodes > maxNodes) { truncated = true; return false; }
      const sig = simSig(d);
      if (visited.has(sig)) return false;
      visited.add(sig);

      const moves = getSimMoves(d);
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const next = applySimMove(d, m);
        path.push(next);
        if (dfs(next, depth + 1)) return true;
        path.pop();
        if (nodes > maxNodes) { truncated = true; return false; }
      }
      return false;
    }

    const found = dfs(startData, 0);
    return { found, path, nodes, truncated };
  }

    function autoMoveFoundations() {
      if (state.mode !== 'klondike' && state.mode !== 'freecell') return;
      if (state.won) return;
      let moved = true;
      let safety = 60;
      while (moved && safety-- > 0) {
        moved = false;
        if (state.waste.length) {
          const wc = state.waste[state.waste.length - 1];
          for (let f = 0; f < 4; f++) {
            if (canMoveToFoundation(wc, f)) {
              saveHistory();
              state.waste.pop();
              state.foundations[f].push(wc);
              state.moves++;
              moved = true;
              break;
            }
          }
        }
        if (moved) continue;
        for (let c = 0; c < state.tableau.length && !moved; c++) {
          const col = state.tableau[c];
          if (!col.length) continue;
          const card = col[col.length - 1];
          if (!card.faceUp) continue;
          for (let f = 0; f < 4; f++) {
            if (canMoveToFoundation(card, f)) {
              saveHistory();
              col.pop();
              state.foundations[f].push(card);
              flipTopTableau();
              state.moves++;
              moved = true;
              break;
            }
          }
        }
      }
      state.selected = null;
      clearHint();
      render();
      updateStats();
      checkWin();
    }

    function startSolveDFS() {
      if (solveRunning) { stopSolver(); return; }
      if (state.won) return;
      App.state.usedShowSolution = true;
      solveRunning = true;
      solvePaused = false;
      App.state.solutionPlaybackPaused = false;
      setSolutionControlsVisible(true);
      showSolverBanner(isEs() ? '🤖 Buscando solución...' : '🤖 Searching for solution...', 'info');

      setTimeout(() => {
        if (!solveRunning) return;
        const startSnap = cloneGameData(state);
        const maxNodes = state.moves === 0 ? 15000 : 25000;
        const maxDepth = state.moves === 0 ? 240 : 240;
        let pathToPlay = null;
        let restoredFromStart = false;
        if (state.moves === 0 && Array.isArray(state.initialSolutionPath) && state.initialSolutionPath.length > 0) {
          pathToPlay = state.initialSolutionPath.slice();
        } else {
          const res = findSolutionDFS(startSnap, maxNodes, maxDepth);
          if (res && res.found && Array.isArray(res.path) && res.path.length > 0) {
            pathToPlay = res.path;
            if (state.moves === 0) state.initialSolutionPath = res.path.slice();
          }
        }
        // Si no encontró salida desde el movimiento actual, restaurar al inicio de la semilla y reproducir la solución completa
        if ((!pathToPlay || pathToPlay.length === 0) && state.initialBoardSnapshot) {
          Object.assign(state, cloneGameData(state.initialBoardSnapshot));
          state.moves = 0;
          state.selected = null;
          clearHint();
          render();
          updateStats();
          restoredFromStart = true;
          if (Array.isArray(state.initialSolutionPath) && state.initialSolutionPath.length > 0) {
            pathToPlay = state.initialSolutionPath.slice();
          } else {
            const initRes = findSolutionDFS(cloneGameData(state.initialBoardSnapshot), 15000, 240);
            if (initRes && initRes.found && Array.isArray(initRes.path) && initRes.path.length > 0) {
              state.initialSolutionPath = initRes.path.slice();
              pathToPlay = initRes.path;
            }
          }
        }
        if (!pathToPlay || pathToPlay.length === 0) {
          solveRunning = false;
          setSolutionControlsVisible(false);
          return;
        }
        solvePath = pathToPlay;
        solveIdx = 0;
        showSolverBanner(
          restoredFromStart
            ? (isEs()
                ? `Mostrando solución completa desde el inicio… (${solvePath.length} pasos)`
                : `Showing full solution from deal start… (${solvePath.length} steps)`)
            : (isEs()
                ? `✅ Solución encontrada (${solvePath.length} pasos)`
                : `✅ Solution found (${solvePath.length} steps)`),
          'info'
        );

        activeStepPhase = 'highlight';
        const playStep = () => {
          solveTimer = null;
          if (!solveRunning) return;
          if (solvePaused || App.state.solutionPlaybackPaused) {
            return;
          }
          if (solveIdx >= solvePath.length) {
            solveRunning = false;
            activePlayStep = null;
            state.won = true;
            clearHint();
            setSolutionControlsVisible(false);
            hideSolverBanner();
            if (App.core.timer) App.core.timer.completeTimerIfRunning();
            if (App.core.audio) App.core.audio.stopBgMusicOnWin();
            render();
            updateStats();
            if (App.core.modals && typeof App.core.modals.showMotivatingSolutionToast === 'function') {
              App.core.modals.showMotivatingSolutionToast();
            }
            return;
          }

          const nextSnap = solvePath[solveIdx];
          const delayMs = getSolutionDelayMs();
          const highlightMs = Math.round(delayMs * 0.72);
          const applyMs = Math.max(0, delayMs - highlightMs);

          if (activeStepPhase === 'highlight') {
            const tr = describeTransition(state, nextSnap);
            state.hint = tr;
            if (boardEl && tr) {
              boardEl.classList.add('focus-active', 'hint-active');
            }
            render();
            const stepNum = solveIdx + 1;
            const total = solvePath.length;
            const reason = tr ? (isEs() ? tr.msgEs : tr.msgEn) : '';
            if (App.state.showSolutionCommentsEnabled) {
              showSolverBanner(
                isEs()
                  ? `Paso ${stepNum} / ${total} · ${reason}`
                  : `Step ${stepNum} / ${total} · ${reason}`,
                'info'
              );
            } else {
              showSolverBanner('', 'info');
            }
            activeStepPhase = 'apply';
            solveTimer = setTimeout(playStep, highlightMs);
          } else {
            Object.assign(state, cloneGameData(nextSnap));
            solveIdx++;
            state.moves++;
            state.hint = null;
            render();
            updateStats();
            activeStepPhase = 'highlight';
            solveTimer = setTimeout(playStep, applyMs);
          }
        };
        activePlayStep = playStep;
        playStep();
      }, 40);
    }

    function dealNewGame(opts = {}) {
      stopSolver();
      clearHint();
      syncHintButtonsOff();
      App.state.usedShowSolution = false;
      state.won = false;
      state.selected = null;
      state.history = [];
      state.moves = 0;
      state.seconds = 0;
      state.passesUsed = 0;
      App.state.playerMoveCount = 0;
      App.state.assistedMoveCount = 0;

      if (opts.mode && solNS.SOLITAIRE_MODES.includes(opts.mode)) {
        state.mode = opts.mode;
      }
      if (opts.theme) {
        if (opts.theme === 'random') {
          state.themeMode = 'random';
          state.activeTheme = solNS.SOLITAIRE_THEMES_LIST[Math.floor(Math.random() * solNS.SOLITAIRE_THEMES_LIST.length)];
        } else if (solNS.SOLITAIRE_THEMES_LIST.includes(opts.theme)) {
          state.themeMode = opts.theme;
          state.activeTheme = opts.theme;
        }
      }
      if (opts.difficulty === 'random') {
        const pool = [1, 2, 3, 4, 5].filter(l => l !== state.level);
        state.level = pool[Math.floor(Math.random() * pool.length)] || 3;
      } else if (opts.difficulty && DIFF_TO_LEVEL[String(opts.difficulty)]) {
        state.level = DIFF_TO_LEVEL[String(opts.difficulty)];
      } else if (opts.difficulty && Number(opts.difficulty) >= 1 && Number(opts.difficulty) <= 5) {
        state.level = Number(opts.difficulty);
      } else {
        const scrSel = qs('scrambleCount');
        if (scrSel && scrSel.value && scrSel.value !== 'random' && DIFF_TO_LEVEL[String(scrSel.value)]) {
          state.level = DIFF_TO_LEVEL[String(scrSel.value)];
        }
      }

      // Configure difficulty parameters (matching original coleccion_solitarios.html)
      state.drawCount = (state.level >= 3) ? 3 : 1;
      state.maxPasses = state.level === 1 ? Infinity : (state.level === 2 ? 5 : (state.level === 3 ? 3 : (state.level === 4 ? 2 : 1)));
      state.spiderSuits = state.level <= 2 ? 1 : (state.level <= 4 ? 2 : 4);

      state.stock = [];
      state.waste = [];
      state.foundations = [[], [], [], []];
      state.freecells = [null, null, null, null];
      state.tableau = [];
      state.pyramid = [];
      nextCardId = 1;

      const seed = (typeof opts.seed === 'number') ? opts.seed : pickSeedForMode(state.mode);
      state.initialSeed = seed;
      state.initialSolutionPath = null;
      const rng = (solNS.mulberry32) ? solNS.mulberry32(seed) : Math.random;

      if (state.mode === 'klondike') {
        const deck = shuffle(createDeck(), rng);
        for (let c = 0; c < 7; c++) {
          const col = [];
          for (let r = 0; r <= c; r++) {
            const card = deck.pop();
            card.faceUp = (r === c);
            col.push(card);
          }
          state.tableau.push(col);
        }
        state.stock = deck;
      } else if (state.mode === 'spider') {
        const suits = state.spiderSuits === 1 ? ['♠','♠','♠','♠']
          : (state.spiderSuits === 2 ? ['♠','♥','♠','♥'] : SUITS);
        let deck = [];
        for (let i = 0; i < 2; i++) deck = deck.concat(createDeck(suits));
        shuffle(deck, rng);
        state.foundations = [];
        for (let c = 0; c < 10; c++) {
          const count = c < 4 ? 6 : 5;
          const col = [];
          for (let r = 0; r < count; r++) {
            const card = deck.pop();
            card.faceUp = (r === count - 1);
            col.push(card);
          }
          state.tableau.push(col);
        }
        state.stock = deck;
      } else if (state.mode === 'freecell') {
        const deck = shuffle(createDeck(), rng);
        for (let c = 0; c < 8; c++) state.tableau.push([]);
        deck.forEach((card, i) => {
          card.faceUp = true;
          state.tableau[i % 8].push(card);
        });
      } else if (state.mode === 'tripeaks') {
        const deck = shuffle(createDeck(), rng);
        const rows = [3, 6, 9, 10];
        for (let r = 0; r < rows.length; r++) {
          const row = [];
          for (let c = 0; c < rows[r]; c++) {
            const card = deck.pop();
            card.faceUp = (r === 3);
            row.push(card);
          }
          state.pyramid.push(row);
        }
        const first = deck.pop();
        first.faceUp = true;
        state.waste = [first];
        state.stock = deck;
      } else if (state.mode === 'pyramid') {
        const deck = shuffle(createDeck(), rng);
        for (let r = 0; r < 7; r++) {
          const row = [];
          for (let c = 0; c <= r; c++) {
            const card = deck.pop();
            card.faceUp = true;
            row.push(card);
          }
          state.pyramid.push(row);
        }
        state.stock = deck;
      }

      state.initialBoardSnapshot = cloneGameData(state);
      applyThemeClass();
      adjustScale();
      solNS.populateSolitaireThemeSelects(state);
      const mSel = qs('solitaireModeSelect');
      if (mSel) mSel.value = state.mode;
      syncHeaderTitle();
      if (App.core.timer) App.core.timer.resetTimer();
      render();
      updateStats();
      if (App.state.activeGame === 'solitaire' && App.core.modals && typeof App.core.modals.showScrambleGoToast === 'function') {
        App.core.modals.showScrambleGoToast();
      }
    }

    function bindEvents(signal) {
      const on = (id, evt, fn) => {
        const el = qs(id);
        if (el) el.addEventListener(evt, fn, { signal });
      };

      on('btnSolitaireUndo', 'click', () => {
        if (App.state.activeGame !== 'solitaire') return;
        undoMove();
      });
      on('btnSolitaireAuto', 'click', () => {
        if (App.state.activeGame !== 'solitaire') return;
        autoMoveFoundations();
      });
      on('btnToggleTileCounts', 'click', (e) => {
        if (App.state.activeGame !== 'solitaire') return;
        state.showTileCounts = !state.showTileCounts;
        e.currentTarget.classList.toggle('active', state.showTileCounts);
        e.currentTarget.setAttribute('aria-pressed', String(state.showTileCounts));
        e.currentTarget.textContent = isEs()
          ? (state.showTileCounts ? '🔢 Contadores: ON' : '🔢 Contadores: OFF')
          : (state.showTileCounts ? '🔢 Tile Counts: ON' : '🔢 Tile Counts: OFF');
        applyThemeClass();
      });

      const modeSel = qs('solitaireModeSelect');
      if (modeSel) {
        modeSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'solitaire') return;
          const v = e.target.value;
          const nextMode = v === 'random'
            ? solNS.SOLITAIRE_MODES[Math.floor(Math.random() * solNS.SOLITAIRE_MODES.length)]
            : v;
          dealNewGame({ mode: nextMode });
        }, { signal });
      }

      const diffSel = qs('scrambleCount');
      if (diffSel) {
        diffSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'solitaire') return;
          dealNewGame({ mode: state.mode, difficulty: e.target.value, theme: state.activeTheme });
        }, { signal });
      }

      const themeSel = qs('themeSelect');
      if (themeSel) {
        themeSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'solitaire') return;
          const v = e.target.value || 'royal';
          state.themeMode = v;
          state.activeTheme = v === 'random'
            ? solNS.SOLITAIRE_THEMES_LIST[Math.floor(Math.random() * solNS.SOLITAIRE_THEMES_LIST.length)]
            : v;
          applyThemeClass();
          render();
        }, { signal });
      }

      document.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'solitaire') return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        const k = e.key.toLowerCase();
        if (k === 'h') { e.preventDefault(); requestHintConfirm(); }
        else if (k === 'z') { e.preventDefault(); undoMove(); }
        else if (k === 'escape' && state.hint) { e.preventDefault(); clearHint(); render(); }
        else if (state.hint && ((state.hint.expectedKey && e.key === state.hint.expectedKey) || e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          executeHintMove();
        }
      }, { signal });

      // Pointer drag/swipe safety (prevents phantom click)
      if (boardEl) {
        boardEl.addEventListener('click', (e) => {
          if (performance.now() < suppressClickUntil) {
            e.preventDefault();
            e.stopPropagation();
          }
        }, { capture: true, signal });
      }
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = solNS.stageHtml || '';
      stageEl = qs('solitaireStageArea');
      boardEl = qs('solitaireBoard');
      abortCtrl = new AbortController();
      bindEvents(abortCtrl.signal);
      syncHintButtonsOff();
      applyThemeClass();
      adjustScale();
    }

    function unmount() {
      stopSolver();
      clearHint();
      clearBodyThemeClasses();
      const yesBtn = qs('btnAssistYes');
      const noBtn = qs('btnAssistNo');
      if (yesBtn) yesBtn.onclick = null;
      if (noBtn) noBtn.onclick = null;
      if (abortCtrl) {
        abortCtrl.abort();
        abortCtrl = null;
      }
      boardEl = null;
      stageEl = null;
    }

    const instance = {
      id: 'solitaire',
      mount,
      unmount,
      startInitial: (opts) => dealNewGame(opts || {}),
      startNew: (opts) => dealNewGame(opts || {}),
      reset: () => dealNewGame({ mode: state.mode, theme: state.activeTheme, difficulty: state.level }),
      resetCurrent: () => dealNewGame({ mode: state.mode, theme: state.activeTheme, difficulty: state.level }),
      undo: () => undoMove(),
      showSolution: () => startSolveDFS(),
      requestAssist: () => requestHintConfirm(),
      onThemeChange: (val) => {
        const v = val || (qs('themeSelect') && qs('themeSelect').value) || 'royal';
        state.themeMode = v;
        state.activeTheme = v === 'random'
          ? solNS.SOLITAIRE_THEMES_LIST[Math.floor(Math.random() * solNS.SOLITAIRE_THEMES_LIST.length)]
          : v;
        applyThemeClass();
        render();
      },
      onSolutionPauseToggle: (paused) => {
        solvePaused = Boolean(paused);
        if (solvePaused) {
          if (solveTimer) {
            clearTimeout(solveTimer);
            solveTimer = null;
          }
        } else if (solveRunning && typeof activePlayStep === 'function') {
          if (solveTimer) {
            clearTimeout(solveTimer);
            solveTimer = null;
          }
          solveTimer = setTimeout(activePlayStep, Math.round(getSolutionDelayMs() * (activeStepPhase === 'apply' ? 0.72 : 0.28)));
        }
      },
      onSolutionSpeedChange: () => {
        if (solveRunning && !solvePaused && !App.state.solutionPlaybackPaused && typeof activePlayStep === 'function') {
          if (solveTimer) {
            clearTimeout(solveTimer);
            solveTimer = null;
          }
          const delayMs = getSolutionDelayMs();
          solveTimer = setTimeout(activePlayStep, activeStepPhase === 'apply' ? Math.round(delayMs * 0.72) : delayMs);
        }
      },
      onLanguageChange: () => {
        solNS.populateSolitaireThemeSelects(state);
        syncHeaderTitle();
        render();
        updateStats();
        const bCounts = qs('btnToggleTileCounts');
        if (bCounts) {
          bCounts.textContent = isEs()
            ? (state.showTileCounts ? '🔢 Contadores: ON' : '🔢 Contadores: OFF')
            : (state.showTileCounts ? '🔢 Tile Counts: ON' : '🔢 Tile Counts: OFF');
        }
      },
      onResize: () => {
        adjustScale();
      },
      getTitle: () => {
        const langKey = isEs() ? 'es' : 'en';
        const entry = solNS.MODE_LABELS && solNS.MODE_LABELS[state.mode];
        return (entry && entry[langKey]) || (isEs() ? '♠ Solitario' : '♠ Solitaire');
      }
    };

    solNS.instance = instance;
    return instance;
  }

  solNS.create = create;
})(window.GamesApp);
