/* ============================================================================
   GamesApp — Sudoku Module: Solver, Conflict Radar, Hints & Solution Playback
   All playback timers/state are encapsulated inside createSolver() (zero window.__*).
   ============================================================================ */
((App) => {
  'use strict';

  const sudokuNS = App.games.sudoku = App.games.sudoku || {};

  function createSolver(ctx) {
    const { S, gen, getRenderer, playTone } = ctx;

    const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en'));
    const sdkGetSymbol = (val) => gen.sdkGetSymbol(val);
    const sdkColLetter = (c) => gen.sdkColLetter(c);

    function buildSudokuLogicalReason(r, c, val) {
      const sdkGridSize = S.gridSize;
      const sdkBoxSize = S.boxSize;
      const sdkCurrentBoard = S.currentBoard;
      const sym = sdkGetSymbol(val);
      const isEs = getLang() === 'es';
      const rowVals = new Set();
      const colVals = new Set();
      const boxVals = new Set();

      for (let i = 0; i < sdkGridSize; i++) {
        if (i !== c && sdkCurrentBoard[r][i]) rowVals.add(sdkCurrentBoard[r][i]);
        if (i !== r && sdkCurrentBoard[i][c]) colVals.add(sdkCurrentBoard[i][c]);
      }
      const br0 = Math.floor(r / sdkBoxSize) * sdkBoxSize;
      const bc0 = Math.floor(c / sdkBoxSize) * sdkBoxSize;
      for (let dr = 0; dr < sdkBoxSize; dr++) {
        for (let dc = 0; dc < sdkBoxSize; dc++) {
          const rr = br0 + dr;
          const cc = bc0 + dc;
          if ((rr !== r || cc !== c) && sdkCurrentBoard[rr][cc]) {
            boxVals.add(sdkCurrentBoard[rr][cc]);
          }
        }
      }

      const rowDone = rowVals.size === sdkGridSize - 1;
      const colDone = colVals.size === sdkGridSize - 1;
      const boxDone = boxVals.size === sdkGridSize - 1;

      const colChar = sdkColLetter(c);
      const rowNum = r + 1;
      if (isEs) {
        if (rowDone) return `🧩 Fila ${rowNum} (${colChar}${rowNum}): falta solo ${sym} para completar los ${sdkGridSize} valores sin repetir.`;
        if (colDone) return `🧩 Columna ${colChar} (${colChar}${rowNum}): falta solo ${sym} para completar los ${sdkGridSize} valores sin repetir.`;
        if (boxDone) return `🧩 Bloque (${Math.floor(r / sdkBoxSize) + 1},${Math.floor(c / sdkBoxSize) + 1}) en ${colChar}${rowNum}: queda libre solo para ${sym}.`;
        return `🧩 ${colChar}${rowNum} (Fila ${rowNum}, Col ${colChar}) → ${sym}: encaja aquí sin repetir en fila, columna ni bloque.`;
      }
      if (rowDone) return `🧩 Row ${rowNum} (${colChar}${rowNum}): only ${sym} is missing to complete all ${sdkGridSize} unique values.`;
      if (colDone) return `🧩 Column ${colChar} (${colChar}${rowNum}): only ${sym} is missing to complete all ${sdkGridSize} unique values.`;
      if (boxDone) return `🧩 Box (${Math.floor(r / sdkBoxSize) + 1},${Math.floor(c / sdkBoxSize) + 1}) at ${colChar}${rowNum}: only ${sym} fits without repeating.`;
      return `🧩 ${colChar}${rowNum} (Row ${rowNum}, Col ${colChar}) → ${sym}: placed where row, column, and region stay free of duplicates.`;
    }

    function sdkFindConflicts() {
      const sdkGridSize = S.gridSize;
      const sdkBoxSize = S.boxSize;
      const sdkCurrentBoard = S.currentBoard;
      const conflicts = new Set();
      if (!Array.isArray(sdkCurrentBoard) || sdkCurrentBoard.length !== sdkGridSize) return conflicts;

      for (let r = 0; r < sdkGridSize; r++) {
        const map = new Map();
        for (let c = 0; c < sdkGridSize; c++) {
          const v = sdkCurrentBoard[r][c];
          if (!v) continue;
          if (map.has(v)) { conflicts.add(`${r},${c}`); conflicts.add(`${r},${map.get(v)}`); }
          else map.set(v, c);
        }
      }
      for (let c = 0; c < sdkGridSize; c++) {
        const map = new Map();
        for (let r = 0; r < sdkGridSize; r++) {
          const v = sdkCurrentBoard[r][c];
          if (!v) continue;
          if (map.has(v)) { conflicts.add(`${r},${c}`); conflicts.add(`${map.get(v)},${c}`); }
          else map.set(v, r);
        }
      }
      for (let br = 0; br < sdkBoxSize; br++) {
        for (let bc = 0; bc < sdkBoxSize; bc++) {
          const map = new Map();
          for (let dr = 0; dr < sdkBoxSize; dr++) {
            for (let dc = 0; dc < sdkBoxSize; dc++) {
              const r = br * sdkBoxSize + dr;
              const c = bc * sdkBoxSize + dc;
              const v = sdkCurrentBoard[r][c];
              if (!v) continue;
              if (map.has(v)) { conflicts.add(`${r},${c}`); conflicts.add(map.get(v)); }
              else map.set(v, `${r},${c}`);
            }
          }
        }
      }
      return conflicts;
    }

    function sdkGetCandidatesAt(board, r, c) {
      const sdkGridSize = S.gridSize;
      const sdkBoxSize = S.boxSize;
      const used = new Set();
      for (let i = 0; i < sdkGridSize; i++) {
        if (board[r][i]) used.add(board[r][i]);
        if (board[i][c]) used.add(board[i][c]);
      }
      const br0 = Math.floor(r / sdkBoxSize) * sdkBoxSize;
      const bc0 = Math.floor(c / sdkBoxSize) * sdkBoxSize;
      for (let dr = 0; dr < sdkBoxSize; dr++) {
        for (let dc = 0; dc < sdkBoxSize; dc++) {
          const v = board[br0 + dr][bc0 + dc];
          if (v) used.add(v);
        }
      }
      const cands = [];
      for (let v = 1; v <= sdkGridSize; v++) {
        if (!used.has(v)) cands.push(v);
      }
      return cands;
    }

    function sdkGetNextHintTarget() {
      const sdkGridSize = S.gridSize;
      const sdkCurrentBoard = S.currentBoard;
      const sdkInitialBoard = S.initialBoard;
      const sdkSolutionBoard = S.solutionBoard;
      if (S.selectedCell) {
        const { r, c } = S.selectedCell;
        if (sdkInitialBoard[r][c] === 0 && sdkCurrentBoard[r][c] !== sdkSolutionBoard[r][c]) {
          return { r, c, val: sdkSolutionBoard[r][c] };
        }
      }
      for (let r = 0; r < sdkGridSize; r++) {
        for (let c = 0; c < sdkGridSize; c++) {
          if (sdkInitialBoard[r][c] === 0 && sdkCurrentBoard[r][c] !== sdkSolutionBoard[r][c]) {
            return { r, c, val: sdkSolutionBoard[r][c] };
          }
        }
      }
      return null;
    }

    function sdkCloseHintConfirmModal(clearPreview = true) {
      const modal = document.getElementById('sudokuHintConfirmModal');
      if (modal) modal.classList.remove('open');
      S.pendingHintTarget = null;
      if (clearPreview) {
        S.assistCell = null;
        getRenderer().sdkRefreshUI();
      }
    }

    function sdkRequestSmartAssist() {
      if (S.gameCompleted) return;
      const target = sdkGetNextHintTarget();
      if (!target) return;
      S.pendingHintTarget = target;
      S.assistCell = { r: target.r, c: target.c };
      S.selectedCell = { r: target.r, c: target.c };
      getRenderer().sdkCloseCellPickerSheet();
      getRenderer().sdkRefreshUI();

      const modal = document.getElementById('sudokuHintConfirmModal');
      const titleEl = document.getElementById('sudokuHintConfirmTitle');
      const bodyEl = document.getElementById('sudokuHintConfirmBody');
      const yesBtn = document.getElementById('btnSudokuAcceptHint');
      const noBtn = document.getElementById('btnSudokuCancelHint');
      const isEs = getLang() === 'es';
      if (titleEl) titleEl.textContent = isEs ? '💡 ¿Usar asistencia en esta casilla?' : '💡 Use Assist on this cell?';
      if (bodyEl) {
        bodyEl.textContent = isEs
          ? `Se resaltará la casilla Fila ${target.r + 1}, Columna ${target.c + 1} y se revelará su ficha correcta.`
          : `Row ${target.r + 1}, Column ${target.c + 1} will light up and reveal its correct tile.`;
      }
      if (yesBtn) yesBtn.textContent = isEs ? '✨ Sí, revelar ficha' : '✨ Yes, reveal tile';
      if (noBtn) noBtn.textContent = isEs ? 'Cancelar' : 'Cancel';
      if (modal) modal.classList.add('open');
    }

    function sdkExecuteSmartAssist(target) {
      if (!target || S.gameCompleted) return;
      const { r, c, val } = target;
      S.undoStack.push({
        r, c,
        prevVal: S.currentBoard[r][c],
        prevNotes: Array.from(S.notesBoard[r][c])
      });
      S.currentBoard[r][c] = val;
      S.notesBoard[r][c].clear();
      S.moveCount++;
      S.assistedMoveCount++;
      App.state.playerMoveCount = S.moveCount;
      App.state.assistedMoveCount = S.assistedMoveCount;
      S.assistCell = { r, c };
      S.selectedCell = { r, c };
      playTone(620, 0, 0.08, 0.07, 'triangle');
      playTone(840, 0.07, 0.12, 0.07, 'sine');
      getRenderer().sdkRefreshUI();

      // Verificar si el puzzle quedó completo
      let filledAndValid = true;
      for (let rr = 0; rr < S.gridSize; rr++) {
        for (let cc = 0; cc < S.gridSize; cc++) {
          if (S.currentBoard[rr][cc] !== S.solutionBoard[rr][cc]) { filledAndValid = false; break; }
        }
        if (!filledAndValid) break;
      }
      if (filledAndValid) {
        S.gameCompleted = true;
        if (App.core.timer) App.core.timer.completeTimerIfRunning();
        if (App.core.audio) App.core.audio.playVictoryFanfare();
        if (App.core.fireworks) App.core.fireworks.startCelebration();
        if (App.core.modals) {
          App.core.modals.openWinCelebration({
            celebrate: !App.state.usedShowSolution,
            moves: S.moveCount,
            assistedMoves: S.assistedMoveCount,
            gameBadgeText: `🧩 SUDOKU ${S.gridSize}×${S.gridSize}`
          });
        }
      }
    }

    function clearSolutionPlayback() {
      if (S.sol.timer) {
        clearTimeout(S.sol.timer);
        S.sol.timer = null;
      }
      S.sol.queue = [];
      S.sol.stepStartPerf = null;
      S.sol.currentDelayMs = null;
      App.state.isShowingSolutionSequence = false;
      App.state.solutionSequenceLocked = false;
      App.state.solutionPlaybackPaused = false;
      if (App.core.timer) {
        App.core.timer.setSolutionBarsVisibility(false, false);
        App.core.timer.updateSolutionPauseButtonsUI();
      }
    }

    function finishSolutionSequence() {
      if (S.sol.timer) {
        clearTimeout(S.sol.timer);
        S.sol.timer = null;
      }
      S.sol.stepStartPerf = null;
      S.sol.currentDelayMs = null;
      App.state.isShowingSolutionSequence = false;
      App.state.solutionSequenceLocked = true;
      S.assistCell = null;
      S.selectedCell = null;
      S.undoStack = [];
      S.gameCompleted = true;
      if (App.core.timer) App.core.timer.completeTimerIfRunning();
      if (App.core.audio) App.core.audio.stopBgMusicOnWin();
      getRenderer().sdkRefreshUI();
      if (App.core.modals) App.core.modals.showMotivatingSolutionToast();
    }

    function getSolutionIntervalMs() {
      return App.core.timer ? App.core.timer.getSolutionIntervalMs() : 700;
    }

    function scheduleNextSudokuSolutionStep(delayMs = null) {
      if (S.sol.timer) {
        clearTimeout(S.sol.timer);
        S.sol.timer = null;
      }
      if (App.state.solutionPlaybackPaused || !App.state.isShowingSolutionSequence) return;
      if (S.sol.queue.length === 0) {
        finishSolutionSequence();
        return;
      }
      const stepDelayMs = (typeof delayMs === 'number' && delayMs > 0) ? delayMs : getSolutionIntervalMs();
      S.sol.stepStartPerf = performance.now();
      S.sol.currentDelayMs = stepDelayMs;
      S.sol.timer = setTimeout(() => {
        S.sol.timer = null;
        if (App.state.solutionPlaybackPaused || !App.state.isShowingSolutionSequence) return;
        if (S.sol.queue.length === 0) {
          finishSolutionSequence();
          return;
        }
        const nextStep = S.sol.queue.shift();
        const reasonMsg = buildSudokuLogicalReason(nextStep.r, nextStep.c, nextStep.val);
        if (App.core.timer) App.core.timer.renderSolutionBannerMessage('sudoku', reasonMsg);
        S.currentBoard[nextStep.r][nextStep.c] = nextStep.val;
        S.notesBoard[nextStep.r][nextStep.c].clear();
        S.selectedCell = { r: nextStep.r, c: nextStep.c };
        S.assistCell = { r: nextStep.r, c: nextStep.c };
        playTone(520 + ((nextStep.val * 24) % 420), 0, 0.05, 0.05, 'triangle');
        getRenderer().sdkRefreshUI();

        if (S.sol.queue.length === 0) {
          finishSolutionSequence();
        } else {
          scheduleNextSudokuSolutionStep(getSolutionIntervalMs());
        }
      }, stepDelayMs);
    }

    function pauseSolutionPlayback() {
      if (S.sol.timer) {
        clearTimeout(S.sol.timer);
        S.sol.timer = null;
      }
      S.sol.stepStartPerf = null;
    }

    function resumeSolutionPlayback() {
      if (App.state.isShowingSolutionSequence && S.sol.queue.length > 0 && !App.state.solutionPlaybackPaused) {
        scheduleNextSudokuSolutionStep(getSolutionIntervalMs());
      }
    }

    function startSolutionPlayback() {
      if (!Array.isArray(S.solutionBoard) || S.solutionBoard.length !== S.gridSize) return;
      clearSolutionPlayback();
      App.state.usedShowSolution = true;
      if (App.core.audio) App.core.audio.markFanfarePlayed();
      S.gameCompleted = false;
      getRenderer().sdkCloseCellPickerSheet();

      const simBoard = S.currentBoard.map(row => row.slice());
      const steps = [];
      let guard = S.gridSize * S.gridSize * 2;

      while (guard-- > 0) {
        const forcedSteps = [];
        const openSteps = [];
        for (let r = 0; r < S.gridSize; r++) {
          for (let c = 0; c < S.gridSize; c++) {
            const solVal = S.solutionBoard[r][c];
            if (simBoard[r][c] === solVal) continue;
            const cands = sdkGetCandidatesAt(simBoard, r, c);
            const item = { r, c, val: solVal };
            if (cands.length === 1 && cands[0] === solVal) forcedSteps.push(item);
            else openSteps.push(item);
          }
        }
        if (forcedSteps.length === 0 && openSteps.length === 0) break;
        const pool = forcedSteps.length > 0 ? forcedSteps : openSteps;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        steps.push(chosen);
        simBoard[chosen.r][chosen.c] = chosen.val;
      }

      if (steps.length === 0) {
        S.gameCompleted = true;
        if (App.core.timer) App.core.timer.completeTimerIfRunning();
        if (App.core.audio) App.core.audio.stopBgMusicOnWin();
        getRenderer().sdkRefreshUI();
        return;
      }

      const solOptsGrp = document.getElementById('solutionOptsGroup');
      if (solOptsGrp) solOptsGrp.style.display = 'inline-flex';
      S.radarEnabled = true;
      App.state.isShowingSolutionSequence = true;
      App.state.solutionSequenceLocked = false;
      App.state.solutionPlaybackPaused = false;
      if (App.core.timer) {
        App.core.timer.setSolutionBarsVisibility(false, true);
        App.core.timer.renderSolutionBannerMessage('sudoku', (getLang() === 'es')
          ? '🧩 Calculando pasos lógicos...'
          : '🧩 Computing logical steps...');
      }
      S.sol.queue = steps;
      scheduleNextSudokuSolutionStep(getSolutionIntervalMs());
    }

    return {
      buildSudokuLogicalReason,
      sdkFindConflicts,
      sdkGetCandidatesAt,
      sdkGetNextHintTarget,
      sdkRequestSmartAssist,
      sdkCloseHintConfirmModal,
      sdkExecuteSmartAssist,
      clearSolutionPlayback,
      pauseSolutionPlayback,
      resumeSolutionPlayback,
      scheduleNextSudokuSolutionStep,
      startSolutionPlayback
    };
  }

  sudokuNS.createSolver = createSolver;
})(window.GamesApp);
