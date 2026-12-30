/* ============================================================================
   GamesApp — Sudoku Module Entry Point & Lifecycle Controller
   - Full isolation via AbortController + timer/RAF cleanup in unmount()
   - Zero window.__* globals, zero stopImmediatePropagation() hacks
   ============================================================================ */
((App) => {
  'use strict';

  const { qs } = App.utils;
  const sudokuNS = App.games.sudoku = App.games.sudoku || {};

  function create() {
    const S = {
      boxSize: 3,
      gridSize: 9,
      notesMode: false,
      radarEnabled: false,
      showTileCounts: false,
      solutionBoard: [],
      initialBoard: [],
      currentBoard: [],
      notesBoard: [],
      regionColorMap: [],
      undoStack: [],
      selectedCell: null,
      assistCell: null,
      pendingHintTarget: null,
      moveCount: 0,
      assistedMoveCount: 0,
      gameCompleted: false,
      firstTimeOpened: false,
      modeSelectorState: 'random',
      digitBuffer: '',
      digitBufferTimer: null,
      sol: {
        queue: [],
        timer: null,
        stepStartPerf: null,
        currentDelayMs: null
      }
    };

    let abortCtrl = null;
    let renderer = null;
    let solver = null;

    function playTone(freq, delay = 0, duration = 0.08, gainVal = 0.07, type = 'triangle') {
      if (App.core.audio && typeof App.core.audio.playTone === 'function') {
        App.core.audio.playTone(freq, delay, duration, gainVal, type);
      }
    }

    function resetDigitBuffer() {
      S.digitBuffer = '';
      if (S.digitBufferTimer) {
        clearTimeout(S.digitBufferTimer);
        S.digitBufferTimer = null;
      }
    }

    function bufferMultiDigitInput(digit) {
      const maxVal = S.gridSize;
      if (maxVal <= 9) {
        const d = parseInt(digit, 10);
        if (d >= 1 && d <= maxVal) actions.handleValueInput(d);
        return;
      }
      if (S.digitBufferTimer) {
        clearTimeout(S.digitBufferTimer);
        S.digitBufferTimer = null;
      }
      const candidate = S.digitBuffer + String(digit);
      const val = parseInt(candidate, 10);

      if (val >= 1 && val <= maxVal) {
        S.digitBuffer = candidate;
        const canExtend = (val * 10) <= maxVal;
        if (!canExtend) {
          const finalVal = val;
          resetDigitBuffer();
          actions.handleValueInput(finalVal);
          return;
        }
        S.digitBufferTimer = setTimeout(() => {
          const committed = parseInt(S.digitBuffer, 10);
          resetDigitBuffer();
          if (committed >= 1 && committed <= maxVal) {
            actions.handleValueInput(committed);
          }
        }, 420);
      } else {
        const single = parseInt(digit, 10);
        resetDigitBuffer();
        if (single >= 1 && single <= maxVal) {
          if (single * 10 <= maxVal) {
            S.digitBuffer = String(single);
            S.digitBufferTimer = setTimeout(() => {
              const committed = parseInt(S.digitBuffer, 10);
              resetDigitBuffer();
              if (committed >= 1 && committed <= maxVal) {
                actions.handleValueInput(committed);
              }
            }, 420);
          } else {
            actions.handleValueInput(single);
          }
        }
      }
    }

    function checkWin() {
      let filled = 0;
      const total = S.gridSize * S.gridSize;
      for (let r = 0; r < S.gridSize; r++) {
        for (let c = 0; c < S.gridSize; c++) {
          if (S.currentBoard[r][c] !== 0) filled++;
        }
      }
      if (filled !== total) return false;
      const conflicts = solver.sdkFindConflicts();
      if (conflicts.size > 0) return false;

      S.gameCompleted = true;
      if (App.core.timer) App.core.timer.completeTimerIfRunning();
      if (App.core.audio) {
        App.core.audio.stopBgMusicOnWin();
        App.core.audio.playVictoryFanfare();
      }
      if (App.core.fireworks) App.core.fireworks.startCelebration();
      if (App.core.modals) {
        App.core.modals.openWinCelebration({
          celebrate: !App.state.usedShowSolution,
          moves: S.moveCount,
          assistedMoves: S.assistedMoveCount,
          gameBadgeText: `🧩 SUDOKU ${S.gridSize}×${S.gridSize}`
        });
      }
      return true;
    }

    const actions = {
      selectCell(r, c, openPicker = true) {
        if (App.state.isShowingSolutionSequence) return;
        S.assistCell = null;
        S.selectedCell = { r, c };
        const padBar = qs('sudokuBottomPadBar');
        if (padBar) padBar.classList.add('active');
        resetDigitBuffer();
        renderer.sdkRefreshUI();
        if (openPicker && S.initialBoard[r] && S.initialBoard[r][c] === 0 && !S.gameCompleted) {
          renderer.sdkOpenCellPickerSheet();
        } else {
          renderer.sdkCloseCellPickerSheet();
        }
      },

      handleValueInput(val) {
        if (S.gameCompleted || App.state.isShowingSolutionSequence) return;
        if (!S.selectedCell) return;
        const { r, c } = S.selectedCell;
        if (S.initialBoard[r][c] !== 0) return;

        if (val === 0) {
          if (S.currentBoard[r][c] === 0 && S.notesBoard[r][c].size === 0) return;
          S.undoStack.push({ r, c, prevVal: S.currentBoard[r][c], prevNotes: Array.from(S.notesBoard[r][c]) });
          S.currentBoard[r][c] = 0;
          S.notesBoard[r][c].clear();
          S.moveCount++;
          App.state.playerMoveCount = S.moveCount;
          playTone(260, 0, 0.05, 0.04, 'sine');
          renderer.sdkRefreshUI();
          return;
        }

        if (S.notesMode) {
          S.undoStack.push({ r, c, prevVal: S.currentBoard[r][c], prevNotes: Array.from(S.notesBoard[r][c]) });
          S.currentBoard[r][c] = 0;
          if (S.notesBoard[r][c].has(val)) S.notesBoard[r][c].delete(val);
          else S.notesBoard[r][c].add(val);
          playTone(440 + val * 10, 0, 0.04, 0.03, 'triangle');
          renderer.sdkRefreshUI();
          return;
        }

        if (S.currentBoard[r][c] === val) return;
        S.undoStack.push({ r, c, prevVal: S.currentBoard[r][c], prevNotes: Array.from(S.notesBoard[r][c]) });
        S.currentBoard[r][c] = val;
        S.notesBoard[r][c].clear();
        S.moveCount++;
        App.state.playerMoveCount = S.moveCount;
        if (S.assistCell && S.assistCell.r === r && S.assistCell.c === c) S.assistCell = null;
        playTone(460 + ((val * 22) % 360), 0, 0.06, 0.06, 'triangle');
        renderer.sdkRefreshUI();
        checkWin();
      },

      undoLastMove() {
        if (S.undoStack.length === 0 || S.gameCompleted || App.state.isShowingSolutionSequence) return;
        const last = S.undoStack.pop();
        S.currentBoard[last.r][last.c] = last.prevVal;
        S.notesBoard[last.r][last.c] = new Set(last.prevNotes || []);
        S.selectedCell = { r: last.r, c: last.c };
        S.assistedMoveCount++;
        App.state.assistedMoveCount = S.assistedMoveCount;
        playTone(320, 0, 0.05, 0.04, 'sine');
        renderer.sdkRefreshUI();
      }
    };

    const gen = sudokuNS.createGenerator(() => (App.core.themes ? App.core.themes.getCurrentTheme() : (App.state.currentTheme || 'numeros')));
    solver = sudokuNS.createSolver({ S, gen, getRenderer: () => renderer, playTone });
    renderer = sudokuNS.createRenderer({ S, gen, solver, actions, playTone });

    function toggleNotes() {
      S.notesMode = !S.notesMode;
      playTone(S.notesMode ? 580 : 380, 0, 0.05, 0.04, 'sine');
      renderer.sdkRefreshUI();
    }

    function toggleRadar() {
      S.radarEnabled = !S.radarEnabled;
      playTone(S.radarEnabled ? 640 : 340, 0, 0.05, 0.05, 'triangle');
      renderer.sdkRefreshUI();
    }

    function syncAidButtonsOff() {
      S.radarEnabled = false;
      S.notesMode = false;
      S.showTileCounts = false;
      S.assistCell = null;
      S.pendingHintTarget = null;
      const padBar = qs('sudokuBottomPadBar');
      if (padBar) {
        padBar.classList.remove('active', 'show-tile-counts');
      }
      const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
      const bCounts = qs('btnToggleTileCounts');
      if (bCounts) {
        bCounts.classList.remove('active');
        bCounts.setAttribute('aria-pressed', 'false');
        bCounts.textContent = isEs ? '🔢 Contadores: OFF' : '🔢 Tile Counts: OFF';
      }
      const bRadar = qs('btnSudokuRadar');
      if (bRadar) {
        bRadar.classList.remove('active');
        bRadar.setAttribute('aria-pressed', 'false');
        bRadar.textContent = isEs ? '📡 Radar: OFF' : '📡 Radar: OFF';
      }
      const bNotes = qs('btnSudokuNotes');
      if (bNotes) {
        bNotes.classList.remove('active');
        bNotes.setAttribute('aria-pressed', 'false');
        bNotes.textContent = isEs ? '✏️ Notas: OFF' : '✏️ Notes: OFF';
      }
      const bAssist = qs('btnAssist');
      if (bAssist) {
        bAssist.classList.remove('active');
        bAssist.setAttribute('aria-pressed', 'false');
      }
    }

    function startNew(opts = {}) {
      solver.clearSolutionPlayback();
      resetDigitBuffer();
      syncAidButtonsOff();
      App.state.usedShowSolution = false;
      App.state.initialSessionStarted = true;
      if (App.core.audio) {
        if (App.core.audio.getMusicMode() === 'random') App.core.audio.pickRandomMusicTrack(true);
        if (App.core.audio.getMelodyMode() === 'random') App.core.audio.pickRandomMelodyPart(true);
        if (App.core.audio.getBgMusicEnabled()) App.core.audio.restartBgMusicLoop();
      }

      const sdkModeSel = qs('sudokuModeSelect');
      const requestedMode = opts.mode || (sdkModeSel ? sdkModeSel.value : S.modeSelectorState) || 'random';
      S.modeSelectorState = String(requestedMode);

      if (opts.theme && App.core.themes) {
        if (opts.theme === 'random') {
          App.core.themes.setThemeMode('random');
          App.core.themes.pickRandomTheme(true);
        } else if (App.core.themes.THEMES[opts.theme]) {
          App.core.themes.setThemeMode('fixed');
          App.core.themes.setCurrentTheme(opts.theme);
        }
        App.core.themes.buildSprites();
      }
      if (opts.difficulty && qs('scrambleCount')) {
        qs('scrambleCount').value = opts.difficulty;
      }

      const isFirstLoad = !S.firstTimeOpened && !opts.mode;
      if (isFirstLoad) {
        S.firstTimeOpened = true;
        S.boxSize = 3;
      } else if (S.modeSelectorState === 'random') {
        S.firstTimeOpened = true;
        const candidates = gen.SUDOKU_SIZE_LIST.filter(sz => Number(sz) !== S.boxSize);
        const pick = candidates[Math.floor(Math.random() * candidates.length)] || '3';
        S.boxSize = Number(pick);
      } else {
        S.firstTimeOpened = true;
        S.boxSize = Number(S.modeSelectorState) || 3;
      }
      if (![2, 3, 4, 5].includes(S.boxSize)) S.boxSize = 3;

      S.gridSize = S.boxSize * S.boxSize;
      S.solutionBoard = gen.sdkGenerateSolved(S.boxSize);
      S.initialBoard = gen.sdkCreatePuzzle(S.solutionBoard, S.boxSize);
      S.currentBoard = S.initialBoard.map(row => row.slice());
      S.notesBoard = Array.from({ length: S.gridSize }, () =>
        Array.from({ length: S.gridSize }, () => new Set())
      );
      S.regionColorMap = gen.sdkGenerateRegionColors(S.boxSize);
      S.undoStack = [];
      S.selectedCell = null;
      S.assistCell = null;
      S.pendingHintTarget = null;
      S.moveCount = 0;
      S.assistedMoveCount = 0;
      App.state.playerMoveCount = 0;
      App.state.assistedMoveCount = 0;
      S.gameCompleted = false;

      renderer.sdkCloseCellPickerSheet();
      if (App.core.timer) App.core.timer.resetTimer();
      renderer.sdkBuildBoardDOM();
      renderer.sdkBuildSymbolPad();
      renderer.sdkRefreshUI();
      if (App.core.modals) App.core.modals.showScrambleGoToast();
    }

    function startRandom({ nextRandomFromNamedBag, dispatchSelect }) {
      const sdkModeSel = qs('sudokuModeSelect');
      const mPick = nextRandomFromNamedBag('sudoku', gen.SUDOKU_SIZE_LIST);
      if (sdkModeSel && mPick) dispatchSelect(sdkModeSel, mPick);
      if (App.core.themes) {
        const themeKeys = Object.keys(App.core.themes.THEMES);
        const tPick = nextRandomFromNamedBag('theme', themeKeys);
        const tSel = qs('themeSelect');
        if (tSel && tPick) dispatchSelect(tSel, tPick);
      }
      startNew({ mode: mPick });
    }

    function resetCurrent() {
      if (!Array.isArray(S.initialBoard) || S.initialBoard.length !== S.gridSize) return;
      solver.clearSolutionPlayback();
      resetDigitBuffer();
      App.state.usedShowSolution = false;
      S.currentBoard = S.initialBoard.map(row => row.slice());
      S.notesBoard = Array.from({ length: S.gridSize }, () =>
        Array.from({ length: S.gridSize }, () => new Set())
      );
      S.undoStack = [];
      S.selectedCell = null;
      S.assistCell = null;
      S.pendingHintTarget = null;
      S.moveCount = 0;
      S.assistedMoveCount = 0;
      App.state.playerMoveCount = 0;
      App.state.assistedMoveCount = 0;
      S.gameCompleted = false;
      renderer.sdkCloseCellPickerSheet();
      if (App.core.timer) App.core.timer.resetTimer();
      renderer.sdkRefreshUI();
    }

    function bindEvents(signal) {
      const on = (id, evt, fn) => {
        const el = qs(id);
        if (el) el.addEventListener(evt, fn, { signal });
      };

      on('btnSudokuNotes', 'click', toggleNotes);
      on('btnSudokuErase', 'click', () => actions.handleValueInput(0));
      on('btnSudokuUndo', 'click', () => actions.undoLastMove());
      on('btnSudokuRadar', 'click', toggleRadar);
      on('btnToggleTileCounts', 'click', (e) => {
        if (App.state.activeGame !== 'sudoku') return;
        S.showTileCounts = !S.showTileCounts;
        const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
        e.currentTarget.classList.toggle('active', S.showTileCounts);
        e.currentTarget.setAttribute('aria-pressed', String(S.showTileCounts));
        e.currentTarget.textContent = isEs
          ? (S.showTileCounts ? '🔢 Contadores: ON' : '🔢 Contadores: OFF')
          : (S.showTileCounts ? '🔢 Tile Counts: ON' : '🔢 Tile Counts: OFF');
        renderer.sdkRefreshUI();
      });

      on('btnSudokuSheetClose', 'click', () => renderer.sdkCloseCellPickerSheet());
      on('btnSudokuSheetNotes', 'click', toggleNotes);
      on('btnSudokuSheetErase', 'click', () => actions.handleValueInput(0));
      on('btnSudokuSheetHint', 'click', () => solver.sdkRequestSmartAssist());
      on('btnSudokuSheetUndo', 'click', () => actions.undoLastMove());

      on('btnSudokuAcceptHint', 'click', () => {
        const target = S.pendingHintTarget;
        solver.sdkCloseHintConfirmModal(false);
        solver.sdkExecuteSmartAssist(target);
      });
      on('btnSudokuCancelHint', 'click', () => solver.sdkCloseHintConfirmModal(true));

      const sdkModeSel = qs('sudokuModeSelect');
      if (sdkModeSel) {
        sdkModeSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'sudoku') return;
          startNew({ mode: e.target.value });
        }, { signal });
      }

      const stageArea = qs('sudokuStageArea');
      if (stageArea) {
        stageArea.addEventListener('click', (e) => {
          if (e.target.id === 'sudokuStageArea' || e.target.id === 'sudokuBoardContainer') {
            renderer.sdkCloseCellPickerSheet();
          }
        }, { signal });
      }

      document.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'sudoku') return;
        const hintModal = qs('sudokuHintConfirmModal');
        if (hintModal && hintModal.classList.contains('open')) {
          if (e.key === 'Escape') { e.preventDefault(); solver.sdkCloseHintConfirmModal(true); }
          if (e.key === 'Enter') {
            e.preventDefault();
            const target = S.pendingHintTarget;
            solver.sdkCloseHintConfirmModal(false);
            solver.sdkExecuteSmartAssist(target);
          }
          return;
        }
        if (e.key === 'Escape') {
          renderer.sdkCloseCellPickerSheet();
          return;
        }
        if (App.state.isShowingSolutionSequence || S.gameCompleted) return;
        if (!S.selectedCell) return;

        const { r, c } = S.selectedCell;
        if (e.key === 'ArrowUp') { e.preventDefault(); actions.selectCell((r - 1 + S.gridSize) % S.gridSize, c, false); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); actions.selectCell((r + 1) % S.gridSize, c, false); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); actions.selectCell(r, (c - 1 + S.gridSize) % S.gridSize, false); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); actions.selectCell(r, (c + 1) % S.gridSize, false); return; }
        if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
          e.preventDefault();
          resetDigitBuffer();
          actions.handleValueInput(0);
          return;
        }
        if (e.key >= '1' && e.key <= '9') {
          e.preventDefault();
          bufferMultiDigitInput(e.key);
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          actions.undoLastMove();
        }
      }, { signal });
    }

    function mount(stageHost, modalsHost) {
      if (stageHost) stageHost.innerHTML = sudokuNS.stageHtml || '';
      if (modalsHost) modalsHost.innerHTML = sudokuNS.modalsHtml || '';
      const area = qs('sudokuStageArea');
      if (area) area.classList.add('active');

      abortCtrl = new AbortController();
      bindEvents(abortCtrl.signal);
      syncAidButtonsOff();
    }

    function unmount() {
      solver.clearSolutionPlayback();
      resetDigitBuffer();
      renderer.cancelPendingFrames();
      renderer.clearAllHighlights();
      renderer.sdkCloseCellPickerSheet();
      const hintModal = qs('sudokuHintConfirmModal');
      if (hintModal) hintModal.classList.remove('open');
      if (abortCtrl) {
        abortCtrl.abort();
        abortCtrl = null;
      }
    }

    function serializeState() {
      const notesSerialized = Array.isArray(S.notesBoard)
        ? S.notesBoard.map(row => row.map(cellSet => cellSet ? Array.from(cellSet) : []))
        : [];
      return {
        sudoku: {
          boxSize: S.boxSize,
          gridSize: S.gridSize,
          initialBoard: Array.isArray(S.initialBoard) ? S.initialBoard.map(r => r.slice()) : [],
          currentBoard: Array.isArray(S.currentBoard) ? S.currentBoard.map(r => r.slice()) : [],
          solutionBoard: Array.isArray(S.solutionBoard) ? S.solutionBoard.map(r => r.slice()) : [],
          notes: notesSerialized,
          regionColorMap: Array.isArray(S.regionColorMap) ? S.regionColorMap.map(r => r.slice()) : [],
          moveCount: Number(S.moveCount) || 0,
          assistedMoveCount: Number(S.assistedMoveCount) || 0,
          gameCompleted: Boolean(S.gameCompleted),
          radarEnabled: Boolean(S.radarEnabled)
        }
      };
    }

    function deserializeState(data) {
      const s = (data && data.sudoku) ? data.sudoku : data;
      if (!s || !Array.isArray(s.initialBoard) || !Array.isArray(s.currentBoard) || !Array.isArray(s.regionColorMap)) {
        throw new Error('Incomplete Sudoku data.');
      }
      S.boxSize = Number(s.boxSize) || Math.round(Math.sqrt(s.gridSize));
      S.gridSize = Number(s.gridSize);
      S.initialBoard = s.initialBoard.map(r => r.slice());
      S.currentBoard = s.currentBoard.map(r => r.slice());
      S.solutionBoard = Array.isArray(s.solutionBoard) ? s.solutionBoard.map(r => r.slice()) : [];
      S.notesBoard = Array.from({ length: S.gridSize }, (_, r) =>
        Array.from({ length: S.gridSize }, (_, c) => {
          const arr = s.notes && s.notes[r] && Array.isArray(s.notes[r][c]) ? s.notes[r][c] : [];
          return new Set(arr);
        })
      );
      S.regionColorMap = s.regionColorMap.map(r => r.slice());
      S.moveCount = Number(s.moveCount) || 0;
      S.assistedMoveCount = Number(s.assistedMoveCount) || 0;
      S.gameCompleted = Boolean(s.gameCompleted);
      S.undoStack = [];
      S.selectedCell = null;
      S.assistCell = null;
      S.pendingHintTarget = null;
      if (typeof s.radarEnabled === 'boolean') S.radarEnabled = s.radarEnabled;

      const sdkMSel = qs('sudokuModeSelect');
      if (sdkMSel) {
        sdkMSel.style.display = '';
        sdkMSel.value = String(S.boxSize);
      }
      renderer.sdkBuildBoardDOM();
      renderer.sdkBuildSymbolPad();
      renderer.sdkRefreshUI();
      renderer.scheduleIconResize();
    }

    const instance = {
      id: 'sudoku',
      mount,
      unmount,
      startInitial: (opts) => startNew(opts),
      startNew,
      startRandom,
      reset: () => startNew({}),
      resetCurrent,
      undo: () => actions.undoLastMove(),
      showSolution: () => solver.startSolutionPlayback(),
      requestAssist: () => solver.sdkRequestSmartAssist(),
      toggleRadar,
      onThemeChange: () => {
        renderer.sdkBuildSymbolPad();
        renderer.sdkRefreshUI();
      },
      onLanguageChange: () => {
        renderer.sdkBuildSymbolPad();
        renderer.sdkRefreshUI();
      },
      onSolutionSpeedChange: () => {
        if (App.state.isShowingSolutionSequence && !App.state.solutionPlaybackPaused) {
          solver.scheduleNextSudokuSolutionStep(App.core.timer ? App.core.timer.getSolutionIntervalMs() : 700);
        }
      },
      onSolutionPauseToggle: (paused) => {
        if (paused) solver.pauseSolutionPlayback();
        else solver.resumeSolutionPlayback();
      },
      onResize: () => {
        renderer.scheduleIconResize();
        renderer.sdkRenderSelectionOverlaySVG();
      },
      getTitle: (tr) => `${tr.sudoku || 'Sudoku'} ${S.gridSize}×${S.gridSize}`,
      serializeState,
      deserializeState
    };

    sudokuNS.instance = instance;
    return instance;
  }

  sudokuNS.create = create;
})(window.GamesApp);
