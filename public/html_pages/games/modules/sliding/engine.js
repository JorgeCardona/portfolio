/* ============================================================================
   GamesApp — Sliding Puzzle Module: Engine
   2x2 (3-Puzzle) to 7x7 (48-Puzzle), solvable scramble, Undo, Assist & Auto-Solve.
   Zero window.__* globals.
   ============================================================================ */
((App) => {
  'use strict';

  const slidingNS = App.games.sliding = App.games.sliding || {};
  const SLIDING_SIZES = [2, 3, 4, 5, 6, 7];

  function createEngine(ctx) {
    const { S, getRenderer, pickRandomThemeFromBag } = ctx;
    const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en'));
    const pickSlidingRandomTheme = (avoidSame = true) => pickRandomThemeFromBag(avoidSame);

    const renderSlidingBoard = () => getRenderer().renderSlidingBoard();
    const renderSlidingGuide = () => getRenderer().renderSlidingGuide();
    const updateSlidingValidationBar = () => getRenderer().updateSlidingValidationBar();
    const updateSlidingToggleButtonLabels = () => getRenderer().updateSlidingToggleButtonLabels();
    const updateSlidingNumbersButtons = () => getRenderer().updateSlidingNumbersButtons();
    const applySlidingSolutionTopBar = (inSol) => getRenderer().applySlidingSolutionTopBar(inSol);
    const showSlidingStartToast = () => getRenderer().showSlidingStartToast();
    const formatSlidingSolutionArrowHtml = (txt) => getRenderer().formatSlidingSolutionArrowHtml(txt);
    const buildRubikStyleArrowHtml = (...args) => getRenderer().buildRubikStyleArrowHtml(...args);
    const setSolutionBarsVisibility = (a, b) => { if (App.core.timer) App.core.timer.setSolutionBarsVisibility(a, b); };

    function playSlidingTone(freq, dur = 0.06, gain = 0.05, type = 'triangle') {
      if (App.core.audio && typeof App.core.audio.playTone === 'function') {
        App.core.audio.playTone(freq, 0, dur, gain, type);
      }
    }

  function getAdjacentMoveDir(tileIdx, emptyIdx, n) {
    const tr = Math.floor(tileIdx / n), tc = tileIdx % n;
    const er = Math.floor(emptyIdx / n), ec = emptyIdx % n;
    const dist = Math.abs(tr - er) + Math.abs(tc - ec);
    if (dist !== 1) return null;
    if (tc === ec && tr > er) return { key: 'up', arrow: '↑' };
    if (tc === ec && tr < er) return { key: 'down', arrow: '↓' };
    if (tr === er && tc > ec) return { key: 'left', arrow: '←' };
    if (tr === er && tc < ec) return { key: 'right', arrow: '→' };
    return null;
  }

  function getTileMoveDir(tileIdx, emptyIdx, n) {
    const tr = Math.floor(tileIdx / n), tc = tileIdx % n;
    const er = Math.floor(emptyIdx / n), ec = emptyIdx % n;
    if (tc === ec && tr > er) return { key: 'up', arrow: '↑' };
    if (tc === ec && tr < er) return { key: 'down', arrow: '↓' };
    if (tr === er && tc > ec) return { key: 'left', arrow: '←' };
    if (tr === er && tc < ec) return { key: 'right', arrow: '→' };
    return null;
  }

  function getSlidingModeName(n) {
    const isEs = (getLang() === 'es');
    const count = n * n - 1;
    return isEs ? `Juego del ${count} · ${n}×${n}` : `${count}-Puzzle · ${n}×${n}`;
  }

  function isSlidingSolved() {
    const total = S.n * S.n;
    for (let i = 0; i < total - 1; i++) {
      if (S.board[i] !== i + 1) return false;
    }
    return S.board[total - 1] === 0;
  }

  function countSlidingCorrect() {
    const total = S.n * S.n - 1;
    let ok = 0;
    for (let i = 0; i < total; i++) {
      if (S.board[i] === i + 1) ok++;
    }
    return { ok, total };
  }

  function getSlidingScrambleSteps(n) {
    const raw = (document.getElementById('scrambleCount') && document.getElementById('scrambleCount').value) || 'random';
    const levelMap = { '10': 1, '15': 2, '20': 3, '25': 4, '30': 5 };
    const lvl = levelMap[raw] || (Math.floor(Math.random() * 5) + 1);
    // Escalado por nivel y tamaño del tablero
    const base = Math.max(6, n * n * 2);
    return base + lvl * (n * 3);
  }

  function getValidEmptyNeighbors(emptyIdx, n) {
    const r = Math.floor(emptyIdx / n);
    const c = emptyIdx % n;
    const out = [];
    if (r > 0) out.push((r - 1) * n + c);
    if (r < n - 1) out.push((r + 1) * n + c);
    if (c > 0) out.push(r * n + (c - 1));
    if (c < n - 1) out.push(r * n + (c + 1));
    return out;
  }

  function stopSlidingAutoSolve() {
    if (S.solvingTimer) {
      clearTimeout(S.solvingTimer);
      clearInterval(S.solvingTimer);
      S.solvingTimer = null;
    }
    S.isSolving = false;
  }

  function pushSlidingSolutionInverse(prevEmptyIdx) {
    // Mantiene la pila de solución simplificada
    if (S.solutionStack.length > 0 && S.solutionStack[S.solutionStack.length - 1] === S.emptyIdx) {
      S.solutionStack.pop();
    } else {
      S.solutionStack.push(prevEmptyIdx);
    }
  }

  function moveSlidingSingleStep(tileIdx, isPlayerMove = true) {
    if (isPlayerMove && S.assistTileIdx >= 0 && tileIdx !== S.assistTileIdx) return;
    const prevEmpty = S.emptyIdx;
    const tileVal = S.board[tileIdx];
    S.board[prevEmpty] = tileVal;
    S.board[tileIdx] = 0;
    S.lastMovedIdx = prevEmpty;
    S.emptyIdx = tileIdx;
    S.assistTileIdx = -1;

    if (isPlayerMove) {
      S.moveHistory.push(prevEmpty);
      pushSlidingSolutionInverse(prevEmpty);
      S.movesCount++;
      App.state.playerMoveCount = S.movesCount;
      if (
        (typeof S.showGuide !== 'undefined' && S.showGuide) ||
        (typeof S.showArrows !== 'undefined' && S.showArrows) ||
        (typeof S.showNumbers !== 'undefined' && S.showNumbers) ||
        Boolean(document.getElementById('slidingGuidePanel')?.classList.contains('open')) ||
        Boolean(document.getElementById('btnSlidingArrows')?.classList.contains('active')) ||
        Boolean(document.getElementById('btnSlidingNumbers')?.classList.contains('active'))
      ) {
        App.state.assistedMoveCount++;
      }
      if (App.core.timer && !App.core.timer.isRunning() && !App.core.timer.isFinished()) {
        App.core.timer.startTimerNow();
      }
    }
  }

  function checkSlidingWin() {
    if (isSlidingSolved() && !S.completed) {
      S.completed = true;
      stopSlidingAutoSolve();
      if (App.core.timer) App.core.timer.completeTimerIfRunning();
      if (App.core.audio) App.core.audio.stopBgMusicOnWin();
      renderSlidingBoard();
    renderSlidingGuide();
      if (App.core.audio) App.core.audio.playVictoryFanfare();
      if (App.core.fireworks) App.core.fireworks.startCelebration();
      if (App.core.modals) {
        App.core.modals.openWinCelebration({
          celebrate: !App.state.usedShowSolution,
          moves: S.movesCount,
          assistedMoves: App.state.assistedMoveCount || 0,
          gameBadgeText: `🔢 SLIDING ${S.n}×${S.n}`
        });
      }
    }
  }

  let slidingTouchState = null;
  let slidingSuppressClickUntil = 0;

  function handleSlidingTileClick(tileIdx) {
    if (performance.now() < slidingSuppressClickUntil) return;
    if (App.state.activeGame !== 'sliding' || App.state.isGamePaused || S.isSolving || S.completed) return;
    const n = S.n;
    const tr = Math.floor(tileIdx / n), tc = tileIdx % n;
    const er = Math.floor(S.emptyIdx / n), ec = S.emptyIdx % n;

    if (tr === er && tc !== ec) {
      // Mover toda la fila hacia el espacio vacío
      const step = (tc > ec) ? 1 : -1;
      for (let c = ec + step; c !== tc + step; c += step) {
        moveSlidingSingleStep(er * n + c, true);
      }
      renderSlidingBoard();
    renderSlidingGuide();
      checkSlidingWin();
    } else if (tc === ec && tr !== er) {
      // Mover toda la columna hacia el espacio vacío
      const step = (tr > er) ? 1 : -1;
      for (let r = er + step; r !== tr + step; r += step) {
        moveSlidingSingleStep(r * n + ec, true);
      }
      renderSlidingBoard();
    renderSlidingGuide();
      checkSlidingWin();
    }
  }

  function moveSlidingByDirection(dir) {
    // dir: 'up' | 'down' | 'left' | 'right' (dirección en la que se mueve la ficha hacia el hueco)
    if (App.state.activeGame !== 'sliding' || App.state.isGamePaused || S.isSolving || S.completed) return;
    const n = S.n;
    const er = Math.floor(S.emptyIdx / n), ec = S.emptyIdx % n;
    let targetR = er, targetC = ec;
    if (dir === 'up') targetR = er + 1;
    else if (dir === 'down') targetR = er - 1;
    else if (dir === 'left') targetC = ec + 1;
    else if (dir === 'right') targetC = ec - 1;

    if (targetR >= 0 && targetR < n && targetC >= 0 && targetC < n) {
      moveSlidingSingleStep(targetR * n + targetC, true);
      renderSlidingBoard();
    renderSlidingGuide();
      checkSlidingWin();
    }
  }


function initSlidingGame(forceSize = null, forceTheme = null) {
    stopSlidingAutoSolve();
    S.guideOpen = false;
    S.showGuide = false;
    S.showArrows = false;
    S.showNumbers = false;
    S.assistTileIdx = -1;
    const guidePanelReset = document.getElementById('slidingGuidePanel');
    if (guidePanelReset) guidePanelReset.classList.remove('open');
    updateSlidingToggleButtonLabels();
    updateSlidingNumbersButtons();
    const rawTheme = forceTheme || S.themeMode || 'random';
    S.themeMode = String(rawTheme);
    if (S.themeMode === 'random') {
      if (typeof pickSlidingRandomTheme === 'function') {
        S.activeTheme = pickSlidingRandomTheme(true);
      } else {
        S.activeTheme = slidingNS.SLIDING_THEMES_LIST[Math.floor(Math.random() * slidingNS.SLIDING_THEMES_LIST.length)];
      }
    } else if (slidingNS.SLIDING_THEMES_LIST.includes(S.themeMode)) {
      S.activeTheme = S.themeMode;
      S.lastTheme = S.activeTheme;
    } else {
      S.activeTheme = 'numbers';
      S.lastTheme = S.activeTheme;
    }
    const rawMode = forceSize || (document.getElementById('slidingModeSelect') ? document.getElementById('slidingModeSelect').value : S.modeSelectorState) || 'random';
    S.modeSelectorState = String(rawMode);
    if (S.modeSelectorState === 'random') {
      S.n = SLIDING_SIZES[Math.floor(Math.random() * SLIDING_SIZES.length)];
    } else {
      S.n = Math.max(2, Math.min(7, parseInt(S.modeSelectorState, 10) || 4));
    }

    const total = S.n * S.n;
    S.board = [];
    for (let i = 1; i < total; i++) S.board.push(i);
    S.board.push(0);
    S.emptyIdx = total - 1;
    S.solutionStack = [];

    // Mezclar mediante movimientos válidos desde el estado resuelto (100% resoluble)
    const steps = getSlidingScrambleSteps(S.n);
    let lastEmpty = -1;
    for (let s = 0; s < steps; s++) {
      const neighbors = getValidEmptyNeighbors(S.emptyIdx, S.n).filter(idx => idx !== lastEmpty);
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      const prevEmpty = S.emptyIdx;
      S.board[prevEmpty] = S.board[pick];
      S.board[pick] = 0;
      S.emptyIdx = pick;
      lastEmpty = prevEmpty;
      S.solutionStack.push(prevEmpty);
    }

    S.initialBoard = S.board.slice();
    S.initialEmptyIdx = S.emptyIdx;
    S.initialInverseMoves = S.solutionStack.slice();
    S.moveHistory = [];
    S.movesCount = 0;
    App.state.playerMoveCount = 0;
    App.state.assistedMoveCount = 0;
    App.state.usedShowSolution = false;
    S.assistTileIdx = -1;
    S.completed = false;
    S.solTotalSteps = 0;
    S.solCurrentStep = 0;
    S.solArrowText = '';
    if (App.core.audio && typeof App.core.audio.resetFanfare === 'function') App.core.audio.resetFanfare();
    if (App.core.timer) App.core.timer.resetTimer();
    if (App.core.timer) App.core.timer.armTimerForFirstMove();
    renderSlidingBoard();
    renderSlidingGuide();
    showSlidingStartToast();
  }

  function resetSlidingCurrentGame() {
    stopSlidingAutoSolve();
    if (!S.initialBoard.length) {
      initSlidingGame();
      return;
    }
    S.board = S.initialBoard.slice();
    S.emptyIdx = S.initialEmptyIdx;
    S.solutionStack = S.initialInverseMoves.slice();
    S.moveHistory = [];
    S.movesCount = 0;
    App.state.playerMoveCount = 0;
    S.assistTileIdx = -1;
    S.completed = false;
    S.solTotalSteps = 0;
    S.solCurrentStep = 0;
    S.solArrowText = '';
    if (App.core.audio && typeof App.core.audio.resetFanfare === 'function') App.core.audio.resetFanfare();
    if (App.core.timer) App.core.timer.resetTimer();
    if (App.core.timer) App.core.timer.armTimerForFirstMove();
    renderSlidingBoard();
    renderSlidingGuide();
  }

  function undoSlidingMove() {
    if (App.state.activeGame !== 'sliding' || App.state.isGamePaused || S.isSolving || S.moveHistory.length === 0) return;
    const prevEmpty = S.moveHistory.pop();
    const curEmpty = S.emptyIdx;
    S.board[curEmpty] = S.board[prevEmpty];
    S.board[prevEmpty] = 0;
    S.emptyIdx = prevEmpty;
    if (S.movesCount > 0) S.movesCount--;
    App.state.playerMoveCount = S.movesCount;
    App.state.assistedMoveCount = (App.state.assistedMoveCount || 0) + 1;
    // Ajustar pila de solución
    if (S.solutionStack.length > 0 && S.solutionStack[S.solutionStack.length - 1] === curEmpty) {
      S.solutionStack.pop();
    } else {
      S.solutionStack.push(curEmpty);
    }
    S.assistTileIdx = -1;
    S.completed = false;
    S.solTotalSteps = 0;
    S.solCurrentStep = 0;
    S.solArrowText = '';
    renderSlidingBoard();
    renderSlidingGuide();
  }

  let pendingSlidingAssistConfirm = false;

  function applySlidingAssistNow() {
    if (App.state.activeGame !== 'sliding' || App.state.isGamePaused || S.isSolving || isSlidingSolved()) return;
    if (S.solutionStack.length === 0) return;
    const nextIdx = S.solutionStack[S.solutionStack.length - 1];
    S.assistTileIdx = nextIdx;
    App.state.assistedMoveCount++;
    renderSlidingBoard();
    renderSlidingGuide();
  }

  function showSlidingAssist() {
    if (App.state.activeGame !== 'sliding' || App.state.isGamePaused || S.isSolving || isSlidingSolved()) return;
    if (S.solutionStack.length === 0) return;
    pendingSlidingAssistConfirm = true;
    const modal = document.getElementById('assistModal');
    const titleEl = document.getElementById('assistModalTitle');
    const subEl = document.getElementById('assistModalSub');
    const yesBtn = document.getElementById('btnAssistYes');
    const noBtn = document.getElementById('btnAssistNo');
    const isEs = (getLang() === 'es');
    if (titleEl) {
      titleEl.textContent = isEs ? '¿Mostrar movimiento?' : 'Show move?';
    }
    if (subEl) {
      subEl.textContent = isEs
        ? 'Se destacará la casilla a mover y la flecha con su dirección en el cuadro vacío.'
        : 'Only the optimal move layer will stay highlighted and other controls will lock until you complete it.';
    }
    if (yesBtn) yesBtn.textContent = isEs ? 'Sí' : 'Yes';
    if (noBtn) noBtn.textContent = isEs ? 'No' : 'No';
    if (modal) {
      modal.classList.add('open');
      if (yesBtn) {
        yesBtn.classList.add('is-focused');
        requestAnimationFrame(() => yesBtn.focus());
      }
    }
  }


  // Listener de #btnSlidingArrows movido exclusivamente a index.js (con AbortController)


  function triggerSlidingAssist() {
    if (App.state.activeGame !== 'sliding' || S.isSolving || isSlidingSolved()) return;
    let nextIdx = -1;
    if (Array.isArray(S.solutionStack) && S.solutionStack.length > 0) {
      nextIdx = S.solutionStack[S.solutionStack.length - 1];
    } else {
      // Fallback: pick adjacent tile that reduces Manhattan distance the most
      const n = S.n;
      const er = Math.floor(S.emptyIdx / n), ec = S.emptyIdx % n;
      let bestScore = -1e9;
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = er + dr, nc = ec + dc;
        if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
        const candIdx = nr * n + nc;
        const val = S.board[candIdx];
        if (!val) continue;
        const target = val - 1;
        const tr = Math.floor(target / n), tc = target % n;
        const curDist = Math.abs(nr - tr) + Math.abs(nc - tc);
        const newDist = Math.abs(er - tr) + Math.abs(ec - tc);
        const delta = curDist - newDist;
        if (delta > bestScore) { bestScore = delta; nextIdx = candIdx; }
      }
    }
    if (nextIdx >= 0) {
      S.assistTileIdx = nextIdx;
      const val = S.board[nextIdx];
      const moveDir = getAdjacentMoveDir(nextIdx, S.emptyIdx, S.n);
      const isEs = (typeof getLang() !== 'undefined' && getLang() === 'es');
      const dirLabel = moveDir
        ? (isEs ? { up: 'arriba', down: 'abajo', left: 'izquierda', right: 'derecha' }[moveDir.key] : moveDir.key)
        : '';
      const statusEl = document.getElementById('timerStatus');
      if (statusEl) {
        statusEl.textContent = isEs
          ? '🧭 Asistencia: mueve la ficha #' + val + ' hacia ' + dirLabel + ' ' + (moveDir ? moveDir.arrow : '')
          : '🧭 Assist: move tile #' + val + ' ' + dirLabel + ' ' + (moveDir ? moveDir.arrow : '');
      }
      if (typeof renderSlidingBoard === 'function') renderSlidingBoard();
    }
  }

  function showSlidingSolution() {
    if (App.state.activeGame !== 'sliding' || S.isSolving || isSlidingSolved()) return;
    App.state.usedShowSolution = true;
    S.isSolving = true;
    S.solutionModeActive = true;
    S.showArrows = false;
    S.guideOpen = true;
    S.showGuide = true;
    const gPanelSol = document.getElementById('slidingGuidePanel');
    if (gPanelSol) gPanelSol.classList.add('open');
    if (typeof renderSlidingGuide === 'function') renderSlidingGuide();
    updateSlidingToggleButtonLabels();
    if (S.activeTheme !== 'numbers') {
      S.showNumbers = true;
      ['btnSlidingNumbers', 'btnSlidingSolNumbers'].forEach(id => {
        const bn = document.getElementById(id);
        if (bn) {
          bn.classList.add('active');
          bn.textContent = (typeof getLang() !== 'undefined' && getLang() === 'es') ? '🔢 Ocultar Números' : '🔢 Hide Numbers';
        }
      });
    }
    App.state.solutionPlaybackPaused = false;
    S.assistTileIdx = -1;
    S.solTotalSteps = S.solutionStack.length;
    S.solCurrentStep = 0;
    applySlidingSolutionTopBar(true);

    const stepBanner = document.getElementById('slidingSolutionStep');
    const reasonBanner = document.getElementById('slidingSolutionReason');
    const isEs = (getLang() === 'es');

    const updateBannerForNext = () => {
      if (S.solutionStack.length === 0) return;
      const nextIdx = S.solutionStack[S.solutionStack.length - 1];
      const tileVal = S.board[nextIdx];
      const n = S.n;
      const tr = Math.floor(nextIdx / n), tc = nextIdx % n;
      const er = Math.floor(S.emptyIdx / n), ec = S.emptyIdx % n;
      let dirKey = 'up';
      let dirWord = '';
      if (tr > er) { dirKey = 'up'; dirWord = isEs ? 'arriba' : 'up'; }
      else if (tr < er) { dirKey = 'down'; dirWord = isEs ? 'abajo' : 'down'; }
      else if (tc > ec) { dirKey = 'left'; dirWord = isEs ? 'izquierda' : 'left'; }
      else { dirKey = 'right'; dirWord = isEs ? 'derecha' : 'right'; }
      S.solArrowText = dirKey;
      S.solMoveTileIdx = nextIdx;
      S.solTargetEmptyIdx = S.emptyIdx;
      S.solCurrentStep++;
      if (stepBanner) {
        stepBanner.textContent = isEs
          ? `🧩 Paso ${S.solCurrentStep} / ${S.solTotalSteps}`
          : `🧩 Step ${S.solCurrentStep} / ${S.solTotalSteps}`;
      }
      if (reasonBanner) {
        if (!App.state.showSolutionCommentsEnabled) {
          reasonBanner.textContent = isEs ? '⚙️ Reproduciendo solución...' : '⚙️ Playing solution...';
        } else {
          const arrowHtml = buildRubikStyleArrowHtml(dirKey, 28, false);
          reasonBanner.innerHTML = isEs
            ? `Mueve la ficha ${tileVal} hacia ${dirWord} ${arrowHtml} para ocupar el hueco y acercar el tablero a la secuencia resuelta.`
            : `Move tile ${tileVal} ${dirWord} ${arrowHtml} into the empty slot to advance toward the solved state.`;
        }
      }
    };

    updateBannerForNext();
    renderSlidingBoard();
    renderSlidingGuide();

    const scheduleNextSlidingStep = () => {
      const stepMs = Math.max(220, (App.core.timer ? App.core.timer.getSolutionIntervalMs() : 500));
      S.solvingTimer = setTimeout(() => {
        if (App.state.isGamePaused || App.state.solutionPlaybackPaused) {
          scheduleNextSlidingStep();
          return;
        }
        if (S.solutionStack.length === 0 || isSlidingSolved()) {
          stopSlidingAutoSolve();
          S.completed = true;
          S.solMoveTileIdx = -1;
          S.solTargetEmptyIdx = -1;
          if (App.core.timer) App.core.timer.completeTimerIfRunning();
          if (App.core.audio) App.core.audio.stopBgMusicOnWin();
          if (stepBanner) stepBanner.textContent = isEs ? '✅ ¡Solución completada!' : '✅ Solution completed!';
          if (reasonBanner) reasonBanner.textContent = isEs ? 'El rompecabezas está ordenado.' : 'The puzzle is now solved.';
          renderSlidingBoard();
          renderSlidingGuide();
          return;
        }
        const nextIdx = S.solutionStack.pop();
        const prevEmpty = S.emptyIdx;
        S.board[prevEmpty] = S.board[nextIdx];
        S.board[nextIdx] = 0;
        S.emptyIdx = nextIdx;
        S.movesCount++;
        App.state.playerMoveCount = S.movesCount;
        updateBannerForNext();
        renderSlidingBoard();
        renderSlidingGuide();
        scheduleNextSlidingStep();
      }, stepMs);
    };
    scheduleNextSlidingStep();
  }

    return {
      SLIDING_SIZES,
      getAdjacentMoveDir,
      getTileMoveDir,
      getSlidingModeName,
      isSlidingSolved,
      countSlidingCorrect,
      getSlidingScrambleSteps,
      getValidEmptyNeighbors,
      stopSlidingAutoSolve,
      pushSlidingSolutionInverse,
      moveSlidingSingleStep,
      checkSlidingWin,
      handleSlidingTileClick,
      moveSlidingByDirection,
      initSlidingGame,
      resetSlidingCurrentGame,
      undoSlidingMove,
      applySlidingAssistNow,
      showSlidingAssist,
      triggerSlidingAssist,
      showSlidingSolution
    };
  }

  slidingNS.SLIDING_SIZES = SLIDING_SIZES;
  slidingNS.createEngine = createEngine;
})(window.GamesApp);
