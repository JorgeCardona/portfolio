/* ============================================================================
   GamesApp — Nanograms (Picross) Module: Suite Lifecycle Controller
   Supports: 5×5 Easy, 10×10 Medium, 15×15 Hard, left-click/drag fill,
             right-click mark X, floating tool toggle, auto clue strikethrough,
             hover row/col highlight, 3 lives (toggleable), Hint, Undo, Reset.
   ============================================================================ */
((App) => {
  'use strict';

  const ngNS = App.games.nanograms = App.games.nanograms || {};
  const qs = (id) => document.getElementById(id);

  function getLang() {
    return App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en');
  }
  function isEs() { return getLang() === 'es'; }

  function create() {
    const St = ngNS.state;
    const R = ngNS.renderer;

    let S = St.createState();
    let stageEl = null;
    let abortCtrl = null;
    let dragging = false;
    let dragMode = 'fill';
    let winDismissed = false;

    function syncHeaderTitle() {
      const titleEl = qs('appTitle');
      if (!titleEl || App.state.activeGame !== 'nanograms') return;
      const lbl = S.size === 5 ? (isEs() ? 'Fácil 5×5' : 'Easy 5×5')
        : (S.size === 10 ? (isEs() ? 'Medio 10×10' : 'Medium 10×10') : (isEs() ? 'Difícil 15×15' : 'Hard 15×15'));
      titleEl.textContent = `▦ Nanograms · ${lbl}`;
    }

    function playSound(kind) {
      if (!App.core.audio || typeof App.core.audio.playTone !== 'function') return;
      if (kind === 'hit') App.core.audio.playTone(520, 0.05, 'triangle', 0.08);
      else if (kind === 'mark') App.core.audio.playTone(300, 0.04, 'sine', 0.05);
      else if (kind === 'error') App.core.audio.playTone(150, 0.18, 'sawtooth', 0.12);
    }

    function render() {
      if (!stageEl) return;
      const showWin = S.won && !winDismissed;
      const proxy = showWin ? S : { ...S, won: S.won };
      R.render(stageEl, proxy);
      if (winDismissed) {
        const m = stageEl.querySelector('#ngWinModal');
        if (m) m.remove();
      }
      bindStageEvents();
      syncHeaderTitle();
      const bUndo = qs('btnNanoUndo');
      if (bUndo) bUndo.disabled = !S.history.length || S.won || S.lost;
    }

    function handleWinEffects() {
      if (App.core.timer) App.core.timer.completeTimerIfRunning();
      if (App.core.audio) {
        App.core.audio.stopBgMusicOnWin();
        App.core.audio.playVictoryFanfare();
      }
      if (App.core.fireworks) App.core.fireworks.startCelebration();
    }

    function doCellAction(r, c, mode) {
      if (App.core.timer && typeof App.core.timer.startTimer === 'function') {
        App.core.timer.startTimer();
      }
      const res = St.applyCellAction(S, r, c, mode);
      if (!res.changed) return;
      playSound(res.kind);
      if (res.kind === 'error') {
        setTimeout(() => { S.errorCell = null; if (App.state.activeGame === 'nanograms') render(); }, 320);
      }
      if (res.won) {
        winDismissed = false;
        handleWinEffects();
      }
      render();
    }

    function bindStageEvents() {
      if (!stageEl) return;
      const table = stageEl.querySelector('#ngGridTable');
      if (table) {
        table.addEventListener('contextmenu', (e) => e.preventDefault());
        table.querySelectorAll('.ng-cell').forEach(cell => {
          cell.addEventListener('pointerdown', (e) => {
            if (S.won || S.lost) return;
            e.preventDefault();
            const r = parseInt(cell.dataset.r, 10);
            const c = parseInt(cell.dataset.c, 10);
            dragMode = (e.button === 2) ? 'mark' : S.tool;
            dragging = true;
            doCellAction(r, c, dragMode);
          });
          cell.addEventListener('pointerenter', () => {
            const r = parseInt(cell.dataset.r, 10);
            const c = parseInt(cell.dataset.c, 10);
            if (dragging && !S.won && !S.lost) {
              doCellAction(r, c, dragMode);
            } else if (S.hoverR !== r || S.hoverC !== c) {
              S.hoverR = r;
              S.hoverC = c;
              render();
            }
          });
        });
        table.addEventListener('pointerleave', () => {
          if (S.hoverR !== -1 || S.hoverC !== -1) {
            S.hoverR = -1;
            S.hoverC = -1;
            render();
          }
        });
      }

      stageEl.querySelector('#ngToolFill')?.addEventListener('click', () => { S.tool = 'fill'; render(); });
      stageEl.querySelector('#ngToolMark')?.addEventListener('click', () => { S.tool = 'mark'; render(); });
      stageEl.querySelector('#ngBtnHint')?.addEventListener('click', () => {
        const h = St.applyHint(S);
        if (h) {
          App.state.assistedMoveCount = (App.state.assistedMoveCount || 0) + 1;
          playSound('hit');
          if (h.won) { winDismissed = false; handleWinEffects(); }
          render();
        }
      });
      stageEl.querySelector('#ngBtnUndo')?.addEventListener('click', () => {
        if (St.undo(S)) render();
      });
      stageEl.querySelector('#ngBtnReset')?.addEventListener('click', () => {
        winDismissed = false;
        St.resetBoard(S);
        if (App.core.timer) App.core.timer.resetTimer();
        render();
      });
      stageEl.querySelector('#ngBtnLives')?.addEventListener('click', () => {
        S.livesEnabled = !S.livesEnabled;
        if (S.livesEnabled && S.lives <= 0) S.lives = S.maxLives;
        render();
      });
      stageEl.querySelector('#ngNextPuzzleBtn')?.addEventListener('click', () => {
        winDismissed = false;
        St.loadPuzzle(S, S.size);
        if (App.core.timer) App.core.timer.resetTimer();
        render();
      });
      stageEl.querySelector('#ngCloseWinBtn')?.addEventListener('click', () => {
        winDismissed = true;
        render();
      });
      stageEl.querySelector('#ngRetryBtn')?.addEventListener('click', () => {
        winDismissed = false;
        St.resetBoard(S);
        if (App.core.timer) App.core.timer.resetTimer();
        render();
      });
      stageEl.querySelector('#ngNewPuzzleBtn')?.addEventListener('click', () => {
        winDismissed = false;
        St.loadPuzzle(S, S.size);
        if (App.core.timer) App.core.timer.resetTimer();
        render();
      });
    }

    function startNew(opts = {}) {
      winDismissed = false;
      const raw = opts.mode || (qs('nanogramsModeSelect') && qs('nanogramsModeSelect').value) || '5';
      const targetSize = (raw === 'random') ? [5, 10, 15][Math.floor(Math.random() * 3)] : (Number(raw) || 5);
      St.loadPuzzle(S, targetSize);
      const sel = qs('nanogramsModeSelect');
      if (sel) sel.value = String(S.size);
      if (App.core.timer) App.core.timer.resetTimer();
      render();
      if (App.state.activeGame === 'nanograms' && App.core.modals && typeof App.core.modals.showScrambleGoToast === 'function') {
        App.core.modals.showScrambleGoToast();
      }
    }

    function bindGlobalEvents(signal) {
      window.addEventListener('pointerup', () => { dragging = false; }, { signal });
      const sel = qs('nanogramsModeSelect');
      if (sel) {
        sel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'nanograms') return;
          startNew({ mode: e.target.value });
        }, { signal });
      }
      qs('btnNanoUndo')?.addEventListener('click', () => {
        if (App.state.activeGame === 'nanograms' && St.undo(S)) render();
      }, { signal });
      document.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'nanograms') return;
        const k = e.key.toLowerCase();
        if (k === 'x') { S.tool = S.tool === 'fill' ? 'mark' : 'fill'; render(); }
        else if (k === 'z') { if (St.undo(S)) render(); }
        else if (k === 'h') {
          const h = St.applyHint(S);
          if (h) { if (h.won) { winDismissed = false; handleWinEffects(); } render(); }
        }
      }, { signal });
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="nanogramsStageArea"></div>';
      stageEl = qs('nanogramsStageArea');
      abortCtrl = new AbortController();
      bindGlobalEvents(abortCtrl.signal);
    }

    function unmount() {
      dragging = false;
      if (abortCtrl) { abortCtrl.abort(); abortCtrl = null; }
      stageEl = null;
    }

    function serializeState() {
      return {
        size: S.size,
        puzzle: S.puzzle ? JSON.parse(JSON.stringify(S.puzzle)) : null,
        board: Array.isArray(S.board) ? S.board.map(r => r.slice()) : [],
        lives: S.lives,
        maxLives: S.maxLives,
        livesEnabled: S.livesEnabled,
        won: S.won,
        lost: S.lost,
        tool: S.tool
      };
    }

    function deserializeState(d) {
      if (!d || !Array.isArray(d.board)) return;
      S.size = Number(d.size) || d.board.length;
      if (d.puzzle) S.puzzle = d.puzzle;
      S.board = d.board.map(r => r.slice());
      S.lives = typeof d.lives === 'number' ? d.lives : 3;
      S.maxLives = typeof d.maxLives === 'number' ? d.maxLives : 3;
      S.livesEnabled = Boolean(d.livesEnabled);
      S.won = Boolean(d.won);
      S.lost = Boolean(d.lost);
      S.tool = d.tool || 'fill';
      S.history = [];
      winDismissed = false;
      const sel = qs('nanogramsModeSelect');
      if (sel) sel.value = String(S.size);
      render();
    }

    const instance = {
      id: 'nanograms',
      mount,
      unmount,
      startInitial: (opts) => startNew(opts || { mode: '5' }),
      startNew,
      serializeState,
      deserializeState,
      reset: () => { winDismissed = false; St.resetBoard(S); if (App.core.timer) App.core.timer.resetTimer(); render(); },
      resetCurrent: () => { winDismissed = false; St.resetBoard(S); if (App.core.timer) App.core.timer.resetTimer(); render(); },
      undo: () => { if (St.undo(S)) render(); },
      requestAssist: () => {
        const h = St.applyHint(S);
        if (h) {
          App.state.assistedMoveCount = (App.state.assistedMoveCount || 0) + 1;
          playSound('hit');
          if (h.won) { winDismissed = false; handleWinEffects(); }
          render();
        }
      },
      showSolution: () => {
        if (!S.puzzle) return;
        for (let r = 0; r < S.size; r++) {
          for (let c = 0; c < S.size; c++) {
            S.board[r][c] = S.puzzle.grid[r][c] === 1 ? 1 : 0;
          }
        }
        S.won = true;
        winDismissed = false;
        render();
      },
      onLanguageChange: () => render(),
      onResize: () => render(),
      getTitle: () => {
        const lbl = S.size === 5 ? (isEs() ? 'Fácil 5×5' : 'Easy 5×5')
          : (S.size === 10 ? (isEs() ? 'Medio 10×10' : 'Medium 10×10') : (isEs() ? 'Difícil 15×15' : 'Hard 15×15'));
        return `▦ Nanograms · ${lbl}`;
      }
    };

    ngNS.instance = instance;
    return instance;
  }

  ngNS.create = create;
})(window.GamesApp);
