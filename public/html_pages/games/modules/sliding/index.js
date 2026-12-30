/* ============================================================================
   GamesApp — Sliding Puzzle Module Entry Point & Lifecycle Controller
   - Full isolation via AbortController + timer cleanup in unmount()
   - Zero window.__* globals, zero stopImmediatePropagation() hacks
   - Theme options restored automatically by router.js on exit
   ============================================================================ */
((App) => {
  'use strict';

  const { qs, nextFromBag } = App.utils;
  const slidingNS = App.games.sliding = App.games.sliding || {};

  function create() {
    const S = {
      modeSelectorState: 'random',
      n: 4,
      board: [],
      emptyIdx: 15,
      initialBoard: [],
      initialEmptyIdx: 15,
      initialInverseMoves: [],
      moveHistory: [],
      solutionStack: [],
      movesCount: 0,
      assistTileIdx: -1,
      solvingTimer: null,
      isSolving: false,
      completed: false,
      themeMode: 'random',
      activeTheme: 'numbers',
      forceSelectTheme: null,
      lastTheme: null,
      themeBag: { bag: [] },
      showGuide: false,
      guideOpen: false,
      showNumbers: false,
      showArrows: false,
      solutionModeActive: false,
      solMoveTileIdx: -1,
      solTargetEmptyIdx: -1,
      solTotalSteps: 0,
      solCurrentStep: 0,
      solArrowText: '',
      lastMovedIdx: -1,
      firstOpened: false,
      toastTimer: null
    };

    let abortCtrl = null;
    let renderer = null;
    let engine = null;

    function pickRandomThemeFromBag(avoidSame = true) {
      const pool = Array.isArray(slidingNS.SLIDING_THEMES_LIST) ? slidingNS.SLIDING_THEMES_LIST : ['numbers'];
      const chosen = nextFromBag(S.themeBag, pool, avoidSame ? S.lastTheme : null) || 'numbers';
      S.lastTheme = chosen;
      return chosen;
    }

    engine = slidingNS.createEngine({
      S,
      getRenderer: () => renderer,
      pickRandomThemeFromBag
    });

    renderer = slidingNS.createRenderer({
      S,
      engine,
      onTileClick: (idx) => engine.handleSlidingTileClick(idx)
    });

    function bindTouchGestures(signal) {
      const grid = qs('slidingGrid');
      if (!grid) return;
      let touchState = null;
      let suppressClickUntil = 0;

      grid.addEventListener('pointerdown', (e) => {
        if (App.state.activeGame !== 'sliding' || App.state.isGamePaused || S.isSolving || S.completed) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const tileEl = e.target && e.target.closest ? e.target.closest('.sliding-tile') : null;
        const tileIdx = tileEl && tileEl.dataset && tileEl.dataset.idx !== undefined
          ? Number(tileEl.dataset.idx)
          : -1;
        touchState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          tileIdx,
          moved: false
        };
      }, { passive: true, signal });

      grid.addEventListener('pointermove', (e) => {
        if (!touchState || touchState.pointerId !== e.pointerId) return;
        const dx = e.clientX - touchState.startX;
        const dy = e.clientY - touchState.startY;
        if (Math.hypot(dx, dy) >= 22) {
          touchState.moved = true;
          suppressClickUntil = performance.now() + 280;
          const dir = Math.abs(dx) > Math.abs(dy)
            ? (dx > 0 ? 'right' : 'left')
            : (dy > 0 ? 'down' : 'up');
          const adjDir = touchState.tileIdx >= 0
            ? engine.getAdjacentMoveDir(touchState.tileIdx, S.emptyIdx, S.n)
            : null;
          const capIdx = touchState.tileIdx;
          touchState = null;
          if (adjDir && adjDir.key === dir) {
            engine.handleSlidingTileClick(capIdx);
          } else {
            engine.moveSlidingByDirection(dir);
          }
        }
      }, { passive: true, signal });

      const finishPointer = (e) => {
        if (!touchState || touchState.pointerId !== e.pointerId) return;
        const st = touchState;
        touchState = null;
        if (!st.moved && st.tileIdx >= 0) {
          const n = S.n;
          const tr = Math.floor(st.tileIdx / n), tc = st.tileIdx % n;
          const er = Math.floor(S.emptyIdx / n), ec = S.emptyIdx % n;
          if (Math.abs(tr - er) + Math.abs(tc - ec) === 1) {
            suppressClickUntil = performance.now() + 220;
            engine.handleSlidingTileClick(st.tileIdx);
          }
        }
      };

      grid.addEventListener('pointerup', finishPointer, { passive: true, signal });
      grid.addEventListener('pointercancel', () => { touchState = null; }, { passive: true, signal });
      grid.addEventListener('click', (e) => {
        if (performance.now() < suppressClickUntil) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, { capture: true, signal });
    }

    function bindEvents(signal) {
      const on = (id, evt, fn) => {
        const el = qs(id);
        if (el) el.addEventListener(evt, fn, { signal });
      };

      on('btnSlidingUp', 'click', () => engine.moveSlidingByDirection('up'));
      on('btnSlidingDown', 'click', () => engine.moveSlidingByDirection('down'));
      on('btnSlidingLeft', 'click', () => engine.moveSlidingByDirection('left'));
      on('btnSlidingRight', 'click', () => engine.moveSlidingByDirection('right'));
      on('btnSlidingUndo', 'click', () => engine.undoSlidingMove());

      on('btnSlidingGuide', 'click', () => {
        S.guideOpen = !S.guideOpen;
        S.showGuide = S.guideOpen;
        renderer.updateSlidingToggleButtonLabels();
        renderer.renderSlidingGuide();
      });

      on('btnSlidingNumbers', 'click', () => {
        S.showNumbers = !S.showNumbers;
        renderer.updateSlidingNumbersButtons();
        renderer.renderSlidingBoard();
      });

      on('btnSlidingArrows', 'click', () => {
        S.showArrows = !S.showArrows;
        renderer.updateSlidingToggleButtonLabels();
        renderer.renderSlidingBoard();
      });

      const modeSel = qs('slidingModeSelect');
      if (modeSel) {
        modeSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'sliding') return;
          S.modeSelectorState = e.target.value;
          const forceSz = (e.target.value !== 'random') ? Number(e.target.value) : null;
          engine.initSlidingGame(forceSz, null);
        }, { signal });
      }

      const themeSel = qs('themeSelect');
      if (themeSel) {
        themeSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'sliding') return;
          S.themeMode = e.target.value || 'random';
          if (S.themeMode === 'random') {
            S.activeTheme = pickRandomThemeFromBag(true);
          } else if (slidingNS.SLIDING_THEMES_LIST.includes(S.themeMode)) {
            S.activeTheme = S.themeMode;
            S.lastTheme = S.activeTheme;
          }
          renderer.renderSlidingGuide();
          renderer.renderSlidingBoard();
          renderer.updateSlidingNumbersButtons();
          renderer.updateSlidingValidationBar();
        }, { signal });
      }

      document.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'sliding' || App.state.isGamePaused || S.isSolving || S.completed) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        const k = e.key.toLowerCase();
        if (k === 'arrowup' || k === 'w') { e.preventDefault(); engine.moveSlidingByDirection('up'); }
        else if (k === 'arrowdown' || k === 's') { e.preventDefault(); engine.moveSlidingByDirection('down'); }
        else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); engine.moveSlidingByDirection('left'); }
        else if (k === 'arrowright' || k === 'd') { e.preventDefault(); engine.moveSlidingByDirection('right'); }
        else if (k === 'z') { e.preventDefault(); engine.undoSlidingMove(); }
      }, { signal });

      bindTouchGestures(signal);
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = slidingNS.stageHtml || '';
      const area = qs('slidingStageArea');
      if (area) area.classList.add('active');

      abortCtrl = new AbortController();
      bindEvents(abortCtrl.signal);
      S.guideOpen = false;
      S.showGuide = false;
      S.showArrows = false;
      S.showNumbers = false;
      S.assistTileIdx = -1;
      slidingNS.populateSlidingThemeSelects(S);
      renderer.updateSlidingToggleButtonLabels();
      renderer.updateSlidingNumbersButtons();
    }

    function unmount() {
      engine.stopSlidingAutoSolve();
      renderer.clearToastTimer();
      renderer.applySlidingSolutionTopBar(false);
      const area = qs('slidingStageArea');
      if (area) area.classList.remove('active');
      if (abortCtrl) {
        abortCtrl.abort();
        abortCtrl = null;
      }
    }

    function startNew(opts = {}) {
      const forceSize = (opts.mode && opts.mode !== 'random') ? Number(opts.mode) : null;
      const forceTheme = opts.theme || null;
      if (opts.mode) S.modeSelectorState = String(opts.mode);
      const modeSel = qs('slidingModeSelect');
      if (modeSel && opts.mode) modeSel.value = String(opts.mode);
      engine.initSlidingGame(forceSize, forceTheme);
    }

    function startRandom({ nextRandomFromNamedBag, dispatchSelect }) {
      const modeVals = engine.SLIDING_SIZES.map(String);
      const mPick = nextRandomFromNamedBag('sliding', modeVals);
      const tPick = pickRandomThemeFromBag(true);
      S.forceSelectTheme = tPick;
      const modeSel = qs('slidingModeSelect');
      if (modeSel && mPick) dispatchSelect(modeSel, mPick);
      S.themeMode = tPick;
      slidingNS.populateSlidingThemeSelects(S);
      engine.initSlidingGame(Number(mPick) || null, tPick);
    }

    function serializeState() {
      return {
        n: S.n,
        board: S.board.slice(),
        emptyIdx: S.emptyIdx,
        initialBoard: S.initialBoard.slice(),
        initialEmptyIdx: S.initialEmptyIdx,
        initialInverseMoves: S.initialInverseMoves.slice(),
        moveHistory: S.moveHistory.slice(),
        solutionStack: S.solutionStack.slice(),
        movesCount: S.movesCount,
        completed: S.completed,
        activeTheme: S.activeTheme,
        themeMode: S.themeMode,
        showNumbers: S.showNumbers,
        showArrows: S.showArrows
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.board)) return;
      engine.stopSlidingAutoSolve();
      S.n = Number(d.n) || 4;
      S.board = d.board.slice();
      S.emptyIdx = Number(d.emptyIdx) || 0;
      S.initialBoard = Array.isArray(d.initialBoard) ? d.initialBoard.slice() : S.board.slice();
      S.initialEmptyIdx = Number(d.initialEmptyIdx) || S.emptyIdx;
      S.initialInverseMoves = Array.isArray(d.initialInverseMoves) ? d.initialInverseMoves.slice() : [];
      S.moveHistory = Array.isArray(d.moveHistory) ? d.moveHistory.slice() : [];
      S.solutionStack = Array.isArray(d.solutionStack) ? d.solutionStack.slice() : [];
      S.movesCount = Number(d.movesCount) || 0;
      S.completed = Boolean(d.completed);
      if (d.activeTheme) S.activeTheme = d.activeTheme;
      if (d.themeMode) S.themeMode = d.themeMode;
      S.showNumbers = Boolean(d.showNumbers);
      S.showArrows = Boolean(d.showArrows);
      S.assistTileIdx = -1;
      const modeSel = qs('slidingModeSelect');
      if (modeSel) modeSel.value = String(S.n);
      slidingNS.populateSlidingThemeSelects(S);
      renderer.updateSlidingToggleButtonLabels();
      renderer.updateSlidingNumbersButtons();
      renderer.renderSlidingGuide();
      renderer.renderSlidingBoard();
      renderer.updateSlidingValidationBar();
    }

    const instance = {
      id: 'sliding',
      mount,
      unmount,
      startInitial: (opts) => startNew(opts),
      startNew,
      startRandom,
      serializeState,
      deserializeState,
      reset: () => startNew({}),
      resetCurrent: () => engine.resetSlidingCurrentGame(),
      undo: () => engine.undoSlidingMove(),
      showSolution: () => engine.showSlidingSolution(),
      requestAssist: () => engine.triggerSlidingAssist(),
      onThemeChange: () => {
        renderer.renderSlidingGuide();
        renderer.renderSlidingBoard();
      },
      onLanguageChange: () => {
        slidingNS.populateSlidingThemeSelects(S);
        renderer.updateSlidingToggleButtonLabels();
        renderer.updateSlidingNumbersButtons();
        renderer.renderSlidingGuide();
        renderer.updateSlidingValidationBar();
      },
      onPauseToggle: (paused) => {
        const ov = qs('slidingPauseOverlay');
        if (ov) ov.classList.toggle('active', Boolean(paused));
      },
      onResize: () => {
        renderer.renderSlidingBoard();
      },
      getTitle: () => engine.getSlidingModeName(S.n)
    };

    slidingNS.instance = instance;
    return instance;
  }

  slidingNS.create = create;
})(window.GamesApp);
