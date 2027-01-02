/* ============================================================================
   GamesApp — Core Router & Multi-Game Lifecycle Orchestrator
   - Exclusive CSSOM stylesheet toggling (<link data-game-css>.disabled)
   - Clean mount() / unmount() without stopImmediatePropagation hacks
   - Explicit restoreStandardThemeSelectOptions() when leaving Sliding -> Rubik/Sudoku
   - Integrated Random Game non-repeating bags (fixes original Script #3 closure bug)
   ============================================================================ */
((App) => {
  'use strict';

  const { qs, nextFromBag, dispatchSelect } = App.utils;

  const DIFFICULTY_VALUES = ['10', '15', '20', '25', '30', '35', '40', '45', '50'];
  const POKER_CHIP_OPTIONS = [1000, 2000, 5000, 10000, 20000];
  const INITIAL_SEQUENCE = [
    { game: 'rubik',     mode: 'matrix4',      theme: 'frutas',  difficulty: '30' }, // 1.ª: Rubik Matrix 4x4 · Fruits · Dificultad 5
    { game: 'sudoku',    mode: '3',            theme: 'numeros', difficulty: '20' }, // 2.ª: Sudoku 3x3 (9x9) · Numbers · Dificultad 3
    { game: 'sliding',   mode: '4',            theme: 'numbers', difficulty: '20' }, // 3.ª: Sliding 15-Puzzle (4x4) · Numbers
    { game: 'solitaire', mode: 'klondike',     theme: 'royal',   difficulty: '20' }, // 4.ª: Solitaire Klondike · Royal Fantasy
    { game: 'poker',     mode: 'texas-holdem', theme: 'royal',   difficulty: '20', startingChips: 5000 }, // 5.ª: Poker Texas Hold'em · Royal Fantasy · 5000 chips
    { game: 'nanograms', mode: '5',            theme: 'numeros', difficulty: '20' }                        // 6.ª: Nanograms Easy 5×5
  ];
  let sessionSeqIndex = 0;
  const playedRandomSignatures = new Set();

  const difficultyBagState = { bag: [] };
  let lastPickedDifficulty = '30';

  function recordPlayedSignature(game, mode, theme, difficulty = 'default') {
    if (!game) return;
    const sig = `${game}|${mode || 'default'}|${theme || 'default'}|${difficulty || 'default'}`;
    playedRandomSignatures.add(sig);
    lastComboSigByGame[game] = sig;
  }

  function resetInitialSequence() {
    sessionSeqIndex = 0;
    playedRandomSignatures.clear();
  }

  function consumeNextInitialStep() {
    if (sessionSeqIndex < INITIAL_SEQUENCE.length) {
      const step = INITIAL_SEQUENCE[sessionSeqIndex];
      sessionSeqIndex++;
      recordPlayedSignature(step.game, step.mode, step.theme, step.difficulty);
      return step;
    }
    return null;
  }

  function getCatalogForRandomGame(gameId) {
    const entry = getEntry(gameId);
    const modes = (entry && Array.isArray(entry.modes) ? entry.modes : []).filter(m => m !== 'random');
    let themes = [];
    if (gameId === 'sliding') {
      themes = (App.games.sliding && Array.isArray(App.games.sliding.SLIDING_THEMES_LIST))
        ? App.games.sliding.SLIDING_THEMES_LIST.slice()
        : ['numbers'];
    } else if (gameId === 'solitaire' || gameId === 'poker') {
      themes = (App.games.solitaire && Array.isArray(App.games.solitaire.SOLITAIRE_THEMES_LIST))
        ? App.games.solitaire.SOLITAIRE_THEMES_LIST.slice()
        : ['royal'];
    } else if (App.core.themes && App.core.themes.THEMES) {
      themes = Object.keys(App.core.themes.THEMES);
    } else {
      themes = ['frutas'];
    }
    return { modes, themes };
  }

  const lastComboSigByGame = {};

  function getNextCyclicGameId() {
    const order = getRegistry().map(g => g.id);
    if (!order.length) return 'rubik';
    return order[sessionSeqIndex % order.length];
  }

  function pickUniqueRandomCombo(targetGameId = null) {
    const order = getRegistry().map(g => g.id);
    const chosenGame = targetGameId || getNextCyclicGameId();
    const { modes, themes } = getCatalogForRandomGame(chosenGame);
    const diffs = DIFFICULTY_VALUES.slice();

    const buildAll = () => {
      const all = [];
      for (const m of modes) {
        for (const t of themes) {
          for (const d of diffs) {
            all.push({ game: chosenGame, mode: m, theme: t, difficulty: d });
          }
        }
      }
      return all;
    };

    const sigOf = (c) => `${c.game}|${c.mode}|${c.theme}|${c.difficulty}`;

    let unplayed = buildAll().filter(c => !playedRandomSignatures.has(sigOf(c)));

    // Solo si se agotaron TODAS las combinaciones posibles de este juego, limpiar su historial
    if (unplayed.length === 0) {
      for (const sig of Array.from(playedRandomSignatures)) {
        if (sig.startsWith(`${chosenGame}|`)) playedRandomSignatures.delete(sig);
      }
      const prevSig = lastComboSigByGame[chosenGame] || null;
      const fresh = buildAll();
      unplayed = (fresh.length > 1 && prevSig)
        ? fresh.filter(c => sigOf(c) !== prevSig)
        : fresh;
    }

    const picked = unplayed[Math.floor(Math.random() * unplayed.length)];
    if (!picked) return null;
    const pSig = sigOf(picked);
    playedRandomSignatures.add(pSig);
    lastComboSigByGame[chosenGame] = pSig;
    sessionSeqIndex++;
    lastPickedRandomGame = picked.game;
    return picked;
  }

  function syncSelectorsForStep(step) {
    if (!step) return;
    const gameSel = qs('gameSelect');
    if (gameSel) gameSel.value = step.game;
    const scrSel = qs('scrambleCount');
    if (scrSel && step.difficulty) scrSel.value = step.difficulty;
    const winScrSel = qs('winScrambleSelect');
    if (winScrSel && step.difficulty) winScrSel.value = step.difficulty;
    if (step.game === 'rubik' && qs('gameModeSelect')) qs('gameModeSelect').value = step.mode;
    if (step.game === 'sudoku' && qs('sudokuModeSelect')) qs('sudokuModeSelect').value = step.mode;
    if (step.game === 'sliding' && qs('slidingModeSelect')) qs('slidingModeSelect').value = step.mode;
    if (step.game === 'solitaire' && qs('solitaireModeSelect')) qs('solitaireModeSelect').value = step.mode;
    if (step.game === 'poker' && qs('pokerModeSelect')) qs('pokerModeSelect').value = step.mode;
    if (step.game === 'poker' && qs('pokerStartingChipsSelect') && step.startingChips) {
      qs('pokerStartingChipsSelect').value = String(step.startingChips);
    }
    if (step.game === 'nanograms' && qs('nanogramsModeSelect')) qs('nanogramsModeSelect').value = step.mode;
    if (step.game === 'rummy' && qs('rummyModeSelect')) qs('rummyModeSelect').value = step.mode;
    if (step.game === 'domino') {
      if (qs('dominoModeSelect') && step.mode) qs('dominoModeSelect').value = step.mode;
      if (qs('dominoOpponentsSelect') && (step.opponents || step.difficulty)) {
        const opp = String(step.opponents || step.difficulty);
        if (opp === 'random' || /^[1-5]$/.test(opp)) qs('dominoOpponentsSelect').value = opp;
      }
    }
    if (step.game === 'rayas') {
      if (qs('rayasModeSelect') && step.mode) qs('rayasModeSelect').value = step.mode;
      if (qs('rayasThemeSelect') && step.theme) qs('rayasThemeSelect').value = step.theme;
      if (qs('rayasDiffSelect') && step.difficulty) {
        const diff = String(step.difficulty);
        if (diff === 'random' || /^[1-5]$/.test(diff)) qs('rayasDiffSelect').value = diff;
      }
    }
    if (step.game === 'chess') {
      if (qs('chessModeSelect') && step.mode) qs('chessModeSelect').value = step.mode;
      if (qs('chessThemeSelect') && step.theme) qs('chessThemeSelect').value = step.theme;
      if (qs('chessPiecesSelect') && step.pieces) qs('chessPiecesSelect').value = step.pieces;
      if (qs('chessDiffSelect') && step.difficulty) {
        const diff = String(step.difficulty);
        if (diff === 'random' || /^[1-5]$/.test(diff)) qs('chessDiffSelect').value = diff;
      }
    }
    if (step.game === 'tetris') {
      if (qs('tetrisModeSelect') && (step.mode === 'supertetris' || step.mode === 'tetris')) {
        qs('tetrisModeSelect').value = step.mode;
      }
      if (qs('tetrisRaritySelect') && step.difficulty && /^[1-7]$/.test(String(step.difficulty))) {
        qs('tetrisRaritySelect').value = String(step.difficulty);
      }
    }
    const themeSel = qs('themeSelect');
    if (themeSel && step.theme) themeSel.value = step.theme;
  }

  const randomGameBags = {
    game: [],
    rubik: [],
    sudoku: [],
    sliding: [],
    slidingTheme: [],
    theme: [],
    diff: []
  };
  const randomLastVal = {
    game: null,
    rubik: null,
    sudoku: null,
    sliding: null,
    slidingTheme: null,
    theme: null,
    diff: null
  };

  let randomGameTurnCounter = 0;
  let lastPickedRandomGame = null;
  let activeGameId = null;
  let activeInstance = null;
  let mountedGameCssLinks = new Map();

  function getRegistry() {
    return Array.isArray(App.registry) ? App.registry : [];
  }

  function getEntry(gameId) {
    return getRegistry().find(g => g.id === gameId) || null;
  }

  function ensureGameStylesheet(entry) {
    if (!entry || !entry.styleHref) return null;
    if (mountedGameCssLinks.has(entry.id)) {
      return mountedGameCssLinks.get(entry.id);
    }
    let link = document.querySelector(`link[data-game-css="${entry.id}"]`);
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = entry.styleHref;
      link.dataset.gameCss = entry.id;
      document.head.appendChild(link);
    }
    mountedGameCssLinks.set(entry.id, link);
    return link;
  }

  function activateExclusiveStylesheet(targetGameId, onTargetReady) {
    getRegistry().forEach(entry => {
      const link = ensureGameStylesheet(entry);
      if (!link) return;
      const isTarget = (entry.id === targetGameId);
      link.disabled = !isTarget;
      if (isTarget && typeof onTargetReady === 'function') {
        if (link.sheet) {
          onTargetReady();
        } else {
          link.addEventListener('load', onTargetReady, { once: true });
        }
      }
    });
  }

  function syncTopbarVisibilityForGame(entry) {
    const allGameControlIds = [
      'btnToggleViews', 'btnToggleSideCubes', 'btnToggleRubikSliceGuides', 'btnToggleTileCounts', 'btnToggleControls', 'btnUndo',
      'btnToggleRubikSolutionPause', 'btnSudokuRadar', 'btnPokerRadar', 'btnSudokuUndo', 'btnSudokuControls',
      'btnSlidingGuide', 'btnSlidingNumbers', 'btnSlidingArrows', 'btnSlidingUndo', 'btnSlidingControls',
      'btnSolitaireAuto', 'btnSolitaireUndo', 'btnNanoUndo', 'btnRummyUndo', 'btnRummyHighlight', 'btnRummyControls', 'btnDominoRadar', 'btnDominoSpots', 'btnRayasUndo', 'btnRayasHint', 'btnRayasSwapSide', 'btnChessUndo', 'btnChessHints', 'btnChessDanger', 'btnChessLastMove', 'btnChessCodes', 'btnChessFlip',
      'btnTetrisAutoSuper', 'btnTetrisExtraControls', 'btnTetrisNextHint', 'btnTetrisGhost', 'btnTetrisAidCredits', 'btnTetrisCodesHint', 'btnTetrisSfx', 'sfxVolumeGroup', 'btnTetrisLeftPanel', 'btnTetrisShopPanel',
      'gameModeSelect', 'sudokuModeSelect', 'slidingModeSelect', 'solitaireModeSelect', 'pokerModeSelect', 'pokerChipsGroup', 'nanogramsModeSelect', 'rummyModeSelect', 'rummyDiffSelect', 'tetrisModeSelect', 'tetrisRaritySelect', 'tetrisSizeGroup', 'tetrisThemeGroup', 'dominoModeSelect', 'dominoOpponentsSelect', 'rayasModeSelect', 'rayasDiffSelect', 'rayasThemeGroup', 'rayasSideGroup', 'rayasEndModeGroup', 'chessModeSelect', 'chessDiffSelect', 'chessThemeGroup', 'chessPiecesGroup', 'chessReViewGroup', 'chessSideGroup', 'chBotPill', 'btnChessReView'
    ];
    const allowedControls = new Set((entry && entry.topbarControls) || []);
    const defaultOnControls = new Set([
      'btnSlidingControls', 'btnSudokuControls', 'btnRummyControls',
      'btnTetrisLeftPanel', 'btnTetrisShopPanel', 'btnTetrisSfx'
    ]);
    const defaultOnLabels = {
      btnSlidingControls: '🎛 Controls: ON',
      btnSudokuControls: '🎛 Controls: ON',
      btnRummyControls: '🎛 Controls: ON',
      btnTetrisLeftPanel: '📊 Left Menu Bar: ON',
      btnTetrisShopPanel: '🛒 Shop Bar: ON',
      btnTetrisSfx: '🔊 SFX: ON'
    };
    allGameControlIds.forEach(id => {
      const el = qs(id);
      if (!el) return;
      if (defaultOnControls.has(id)) {
        const isSfxOff = id === 'btnTetrisSfx' && App.state.sfxEnabled === false;
        const on = !isSfxOff;
        el.classList.toggle('active', on);
        if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(on));
        if (id === 'btnTetrisSfx') el.textContent = on ? '🔊 SFX: ON' : '🔇 SFX: OFF';
        else if (defaultOnLabels[id]) el.textContent = defaultOnLabels[id];
      } else {
        el.classList.remove('active');
        if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', 'false');
      }
      if (id === 'btnToggleRubikSolutionPause') {
        if (!allowedControls.has(id)) el.style.display = 'none';
        return;
      }
      el.style.display = allowedControls.has(id) ? '' : 'none';
    });
    const assistBtn = qs('btnAssist');
    if (assistBtn) {
      assistBtn.classList.remove('active');
      assistBtn.setAttribute('aria-pressed', 'false');
      const hasAssist = new Set(['rubik', 'sudoku', 'sliding', 'solitaire', 'poker', 'nanograms', 'rummy', 'tetris']);
      assistBtn.disabled = !(entry && hasAssist.has(entry.id));
    }

    const allValidationPillIds = [
      'valColors', 'valFruits', 'valRings',
      'valSudokuRegions', 'valSudokuConflicts', 'valSudokuRemaining', 'valSudokuHelpPlays',
      'valSlidingMoves', 'valSlidingCorrect',
      'valSolitaireMoves', 'valSolitairePasses',
      'valPokerPot', 'valPokerChips', 'valPokerHand',
      'valNanoRemaining', 'valNanoLives'
    ];
    const allowedPills = new Set((entry && entry.validationPills) || []);
    allValidationPillIds.forEach(id => {
      const el = qs(id);
      if (!el) return;
      el.style.display = allowedPills.has(id) ? '' : 'none';
    });

    // En el topbar con popovers, #btnStart y #scrambleCount permanecen en sus contenedores
    const btnScramble = qs('btnScramble');
    const scrambleGroup = document.querySelector('.scramble-group');
    const scrambleCount = qs('scrambleCount');
    const themeGroup = qs('themeGroup');
    const btnReset = qs('btnReset');
    if (entry && entry.id === 'tetris') {
      if (btnScramble) btnScramble.style.display = 'none';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = 'none';
      if (themeGroup) themeGroup.style.display = 'none';
    } else if (entry && entry.id === 'domino') {
      if (btnScramble) btnScramble.style.display = 'none';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = 'none';
      if (themeGroup) themeGroup.style.display = 'none';
    } else if (entry && entry.id === 'rayas') {
      if (btnScramble) btnScramble.style.display = 'none';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = 'none';
      if (themeGroup) themeGroup.style.display = 'none';
    } else if (entry && entry.id === 'chess') {
      if (btnScramble) btnScramble.style.display = 'none';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = 'none';
      if (themeGroup) themeGroup.style.display = 'none';
    } else if (entry && entry.id === 'rummy') {
      if (btnScramble) btnScramble.style.display = 'none';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = 'none';
      if (themeGroup) themeGroup.style.display = '';
    } else if (entry && entry.id === 'sudoku') {
      if (btnScramble) btnScramble.style.display = 'none';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = '';
      if (themeGroup) themeGroup.style.display = '';
    } else if (entry && entry.id === 'sliding') {
      if (btnScramble) btnScramble.style.display = 'none';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = '';
      if (themeGroup) themeGroup.style.display = '';
    } else {
      if (btnScramble) btnScramble.style.display = '';
      if (scrambleGroup) scrambleGroup.style.display = '';
      if (scrambleCount) scrambleCount.style.display = '';
      if (themeGroup) themeGroup.style.display = '';
    }

    const diffLabel = qs('difficultyLabel');
    if (diffLabel) {
      const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
      if (entry && entry.id === 'domino') {
        diffLabel.textContent = isEs ? 'Oponentes:' : 'Opponents:';
      } else {
        diffLabel.textContent = isEs ? 'Dificultad:' : 'Difficulty:';
      }
    }

    if (btnReset) {
      const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
      btnReset.textContent = isEs ? '💡 Mostrar Solución' : '💡 Show Solution';
      btnReset.disabled = false;
      if (entry && entry.id === 'tetris') {
        btnReset.title = isEs ? 'Resuelve todos los niveles hasta el 731' : 'Solves all levels up to 731';
        const dupAuto = qs('btnTetrisAutoSuper');
        if (dupAuto) dupAuto.style.display = 'none';
      } else {
        btnReset.title = '';
      }
    }
    if (App.core.timer) App.core.timer.enforceNewGameBesideNewSession();
  }

  function restoreStandardThemesIfNeeded(leavingGameId, targetGameId) {
    if ((leavingGameId === 'solitaire' || leavingGameId === 'poker') && targetGameId !== 'solitaire' && targetGameId !== 'poker') {
      Array.from(document.body.classList).forEach(cls => {
        if (cls.startsWith('theme-')) document.body.classList.remove(cls);
      });
    }
    if ((leavingGameId === 'sliding' || leavingGameId === 'solitaire' || leavingGameId === 'poker') && targetGameId !== 'sliding' && targetGameId !== 'solitaire' && targetGameId !== 'poker') {
      const mainThemeSel = qs('themeSelect');
      const winThemeSel = qs('winThemeSelect');
      const preferred = App.core.themes ? App.core.themes.getThemeMode() : App.state.themeMode;
      if (App.core.themes && typeof App.core.themes.restoreStandardThemeSelectOptions === 'function') {
        if (mainThemeSel) {
          delete mainThemeSel.dataset.isSolitaireThemes;
          App.core.themes.restoreStandardThemeSelectOptions(mainThemeSel, preferred || 'random');
        }
        if (winThemeSel && (winThemeSel.dataset.isSlidingThemes || winThemeSel.dataset.isSolitaireThemes)) {
          delete winThemeSel.dataset.isSolitaireThemes;
          App.core.themes.restoreStandardThemeSelectOptions(winThemeSel, preferred || 'random');
        }
      }
    }
  }

  function switchGame(targetGameId, opts = {}) {
    const entry = getEntry(targetGameId);
    if (!entry) return null;
    closeAllTopbarMenus();

    const prevGameId = activeGameId;
    if (activeInstance && typeof activeInstance.unmount === 'function') {
      try { activeInstance.unmount(); } catch (err) { console.error('unmount error:', err); }
    }
    activeInstance = null;

    // Decisión confirmada #3: al salir de Sliding hacia Rubik/Sudoku restaurar temas estándar
    restoreStandardThemesIfNeeded(prevGameId, targetGameId);

    activeGameId = targetGameId;
    App.state.activeGame = targetGameId;
    document.body.dataset.game = targetGameId;

    activateExclusiveStylesheet(targetGameId, () => {
      if (activeGameId === targetGameId && activeInstance && typeof activeInstance.onResize === 'function') {
        requestAnimationFrame(() => activeInstance && activeInstance.onResize());
      }
    });
    syncTopbarVisibilityForGame(entry);

    const viewsHost = qs('game-views-host');
    const stageHost = qs('game-stage-host');
    const modalsHost = qs('game-modals-host');
    if (viewsHost) viewsHost.innerHTML = '';
    if (stageHost) stageHost.innerHTML = '';
    if (modalsHost) modalsHost.innerHTML = '';

    const gameDef = App.games[targetGameId];
    if (gameDef && typeof gameDef.create === 'function') {
      activeInstance = gameDef.create({ App, entry, viewsHost, stageHost, modalsHost });
      if (activeInstance && typeof activeInstance.mount === 'function') {
        activeInstance.mount(stageHost, modalsHost, viewsHost);
      }
    }

    if (!opts.skipLanguageSync && App.core.i18n) {
      App.core.i18n.applyLanguage();
    }
    if (!opts.skipInitialLaunch && activeInstance && typeof activeInstance.startInitial === 'function') {
      activeInstance.startInitial(opts);
    }

    App.utils.emit('gamechange', { from: prevGameId, to: targetGameId, instance: activeInstance });
    return activeInstance;
  }

  function pickNextAlternatingGame(isInitialSessionStart = false) {
    const order = getRegistry().map(g => g.id);
    if (!order.length) return 'rubik';
    if (isInitialSessionStart && randomGameTurnCounter === 0) {
      randomGameTurnCounter = 1;
      lastPickedRandomGame = order[0];
      return lastPickedRandomGame;
    }
    randomGameTurnCounter++;
    const idx = (randomGameTurnCounter - 1) % order.length;
    lastPickedRandomGame = order[idx];
    return lastPickedRandomGame;
  }

  function nextRandomFromNamedBag(key, items) {
    const ref = { bag: randomGameBags[key] };
    const pick = nextFromBag(ref, items, randomLastVal[key]);
    randomGameBags[key] = ref.bag;
    randomLastVal[key] = pick;
    return pick;
  }

  function pickNextNonRandomDifficulty(rawScrVal = null, forceRotate = false) {
    const scrSel = qs('scrambleCount');
    const winScrSel = qs('winScrambleSelect');
    let chosen;
    if (!forceRotate && rawScrVal && DIFFICULTY_VALUES.includes(String(rawScrVal))) {
      chosen = String(rawScrVal);
    } else if (!forceRotate && scrSel && DIFFICULTY_VALUES.includes(String(scrSel.value)) && randomGameTurnCounter <= 2) {
      chosen = String(scrSel.value);
    } else {
      chosen = nextFromBag(difficultyBagState, DIFFICULTY_VALUES, lastPickedDifficulty);
    }
    lastPickedDifficulty = chosen;
    if (scrSel) scrSel.value = chosen;
    if (winScrSel) winScrSel.value = chosen;
    return chosen;
  }

  function applyFixedDifficultyForAnyGame(rawScrVal = null) {
    const scrSel = qs('scrambleCount');
    const winScrSel = qs('winScrambleSelect');
    const chosen = (rawScrVal && DIFFICULTY_VALUES.includes(String(rawScrVal)))
      ? String(rawScrVal)
      : ((scrSel && DIFFICULTY_VALUES.includes(String(scrSel.value))) ? String(scrSel.value) : '20');
    lastPickedDifficulty = chosen;
    if (scrSel) scrSel.value = chosen;
    if (winScrSel) winScrSel.value = chosen;
    return chosen;
  }

  function launchGameBySpec(targetGame, opts = {}) {
    closeAllTopbarMenus();
    if (App.core.fireworks) App.core.fireworks.stopCelebration();
    if (App.core.audio) {
      if (App.core.audio.getMusicMode() === 'random') App.core.audio.pickRandomMusicTrack(true);
      if (App.core.audio.getMelodyMode() === 'random') App.core.audio.pickRandomMelodyPart(true);
      if (App.core.audio.getBgMusicEnabled()) App.core.audio.restartBgMusicLoop();
    }
    App.state.usedShowSolution = false;
    const inst = switchGame(targetGame, { skipInitialLaunch: true });
    if (inst && typeof inst.startNew === 'function') {
      inst.startNew(opts);
    }
    return inst;
  }

  function handleRandomGameClick() {
    if (App.core.modals) App.core.modals.closeWinCelebration();

    // 1) Secuencia obligatoria 1.ª -> 2.ª -> 3.ª (no se reinicia en New Session)
    const seqStep = consumeNextInitialStep();
    if (seqStep) {
      App.state.initialSessionStarted = true;
      App.state.gameSelectorMode = seqStep.game;
      lastPickedRandomGame = seqStep.game;
      randomGameTurnCounter = sessionSeqIndex;
      syncSelectorsForStep(seqStep);
      launchGameBySpec(seqStep.game, {
        mode: seqStep.mode,
        theme: seqStep.theme,
        difficulty: seqStep.difficulty,
        startingChips: seqStep.startingChips
      });
      syncSelectorsForStep(seqStep);
      return;
    }

    // 2) A partir de la 4.ª partida: combinación única garantizada sin repetición
    const combo = pickUniqueRandomCombo(null);
    if (!combo) return;

    const fullStep = combo.game === 'poker'
      ? { ...combo, startingChips: POKER_CHIP_OPTIONS[Math.floor(Math.random() * POKER_CHIP_OPTIONS.length)] }
      : combo;
    App.state.gameSelectorMode = fullStep.game;
    randomGameTurnCounter = sessionSeqIndex;
    syncSelectorsForStep(fullStep);
    launchGameBySpec(fullStep.game, {
      mode: fullStep.mode,
      theme: fullStep.theme,
      difficulty: fullStep.difficulty,
      startingChips: fullStep.startingChips
    });
    syncSelectorsForStep(fullStep);
  }

  function handleWinPlayAgain() {
    const isWelcome = Boolean(App.state.isWelcomeModalOpen);
    const wGameSel = qs('winGameSelect');
    const wModeSel = qs('winModeSelect');
    const wThemeSel = qs('winThemeSelect');
    const wScrSel = qs('winScrambleSelect');
    const wMusSel = qs('winMusicSelect');
    const wMelSel = qs('winMelodySelect');

    if (wMusSel && App.core.audio) {
      const mainMus = qs('musicTrackSelect');
      if (mainMus) mainMus.value = wMusSel.value;
      if (wMusSel.value === 'random') {
        App.core.audio.setMusicMode('random');
        App.core.audio.pickRandomMusicTrack(true);
      } else {
        App.core.audio.setMusicMode('fixed');
        App.core.audio.setCurrentTrackIndex(parseInt(wMusSel.value, 10) || 0);
      }
    }
    if (wMelSel && App.core.audio) {
      const mainMel = qs('melodyVarSelect');
      if (mainMel) mainMel.value = wMelSel.value;
      App.core.audio.setSelectedMelodyPart(wMelSel.value || 'all');
    }

    const chosenGameRaw = wGameSel ? wGameSel.value : (App.state.gameSelectorMode || 'rubik');
    App.state.gameSelectorMode = chosenGameRaw;
    const mainGameSel = qs('gameSelect');
    if (mainGameSel) mainGameSel.value = chosenGameRaw;

    // Si el usuario dejó Game en '? Random', usar secuencia obligatoria -> ciclo estricto 1 -> 2 -> 3
    if (chosenGameRaw === 'random') {
      const seqStep = consumeNextInitialStep();
      if (seqStep) {
        const finalStep = {
          game: seqStep.game,
          mode: (wModeSel && wModeSel.value !== 'random') ? wModeSel.value : seqStep.mode,
          theme: (wThemeSel && wThemeSel.value !== 'random') ? wThemeSel.value : seqStep.theme,
          difficulty: (wScrSel && wScrSel.value !== 'random') ? wScrSel.value : seqStep.difficulty
        };
        App.state.initialSessionStarted = true;
        App.state.isWelcomeModalOpen = false;
        if (App.core.modals) App.core.modals.closeWinCelebration();
        if (App.core.audio) App.core.audio.startMusicOnGameplayStart();
        syncSelectorsForStep(finalStep);
        launchGameBySpec(finalStep.game, { ...finalStep, fromWelcome: isWelcome });
        syncSelectorsForStep(finalStep);
        return;
      }

      const combo = pickUniqueRandomCombo(null);
      if (combo) {
        const finalStep = {
          game: combo.game,
          mode: (wModeSel && wModeSel.value !== 'random') ? wModeSel.value : combo.mode,
          theme: (wThemeSel && wThemeSel.value !== 'random') ? wThemeSel.value : combo.theme,
          difficulty: (wScrSel && wScrSel.value !== 'random') ? wScrSel.value : combo.difficulty
        };
        App.state.initialSessionStarted = true;
        App.state.isWelcomeModalOpen = false;
        if (App.core.modals) App.core.modals.closeWinCelebration();
        if (App.core.audio) App.core.audio.startMusicOnGameplayStart();
        syncSelectorsForStep(finalStep);
        launchGameBySpec(finalStep.game, { ...finalStep, fromWelcome: isWelcome });
        syncSelectorsForStep(finalStep);
        return;
      }
    }

    // Selección manual explícita: RESPETAR el juego elegido y rellenar solo los campos en 'random'
    const targetGame = chosenGameRaw;
    const order = getRegistry().map(g => g.id);
    const chosenIdx = order.indexOf(targetGame);
    if (chosenIdx >= 0) {
      sessionSeqIndex = Math.max(INITIAL_SEQUENCE.length, sessionSeqIndex);
      const nextAfter = (chosenIdx + 1) % order.length;
      while (sessionSeqIndex % order.length !== nextAfter) sessionSeqIndex++;
    }
    const fallbackCombo = pickUniqueRandomCombo(targetGame) || {};
    // pickUniqueRandomCombo incrementó sessionSeqIndex; restaurarlo al siguiente juego tras el elegido
    if (chosenIdx >= 0) {
      const nextAfter = (chosenIdx + 1) % order.length;
      while (sessionSeqIndex % order.length !== nextAfter) sessionSeqIndex++;
    }

    const wTetrisSizeSel = qs('winTetrisSizeSelect');
    const wChessSideSel = qs('winChessSideSelect');
    const manualStep = {
      game: targetGame,
      mode: ((targetGame === 'tetris' || targetGame === 'rummy' || targetGame === 'domino' || targetGame === 'rayas' || targetGame === 'chess') && wModeSel)
        ? (wModeSel.value || 'random')
        : ((wModeSel && wModeSel.value !== 'random') ? wModeSel.value : (fallbackCombo.mode || 'random')),
      theme: ((targetGame === 'tetris' || targetGame === 'rummy' || targetGame === 'rayas' || targetGame === 'chess') && wThemeSel)
        ? (wThemeSel.value || 'random')
        : ((wThemeSel && wThemeSel.value !== 'random') ? wThemeSel.value : (fallbackCombo.theme || 'random')),
      difficulty: ((targetGame === 'tetris' || targetGame === 'rummy' || targetGame === 'domino' || targetGame === 'rayas' || targetGame === 'chess') && wScrSel)
        ? (wScrSel.value || 'random')
        : ((wScrSel && wScrSel.value !== 'random') ? wScrSel.value : (fallbackCombo.difficulty || '20')),
      ...(targetGame === 'domino' && wScrSel ? { opponents: wScrSel.value || 'random' } : {}),
      ...(targetGame === 'chess' && wTetrisSizeSel ? { pieces: wTetrisSizeSel.value || 'random' } : {}),
      ...(targetGame === 'chess' && wChessSideSel ? { side: wChessSideSel.value || 'random' } : {}),
      ...(targetGame === 'rayas' && wChessSideSel ? { side: wChessSideSel.value || 'random' } : {}),
      ...(targetGame === 'tetris' && wTetrisSizeSel ? { size: wTetrisSizeSel.value || 'random' } : {})
    };
    recordPlayedSignature(manualStep.game, manualStep.mode, manualStep.theme, manualStep.difficulty);
    App.state.initialSessionStarted = true;
    App.state.isWelcomeModalOpen = false;

    if (App.core.modals) App.core.modals.closeWinCelebration();
    if (App.core.audio) App.core.audio.startMusicOnGameplayStart();

    syncSelectorsForStep(manualStep);
    launchGameBySpec(manualStep.game, { ...manualStep, fromWelcome: isWelcome });
    syncSelectorsForStep(manualStep);
  }

  function closeAllTopbarMenus() {
    document.querySelectorAll('.menu-dropdown.open').forEach(dd => {
      dd.classList.remove('open');
      const trig = dd.querySelector('.menu-trigger');
      if (trig) trig.setAttribute('aria-expanded', 'false');
    });
  }

  function bindTopbarMenus() {
    const dropdowns = Array.from(document.querySelectorAll('.menu-dropdown'));
    dropdowns.forEach(dd => {
      const trig = dd.querySelector('.menu-trigger');
      if (!trig) return;
      trig.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !dd.classList.contains('open');
        closeAllTopbarMenus();
        if (willOpen) {
          dd.classList.add('open');
          trig.setAttribute('aria-expanded', 'true');
        }
      });
      dd.addEventListener('click', (e) => {
        e.stopPropagation();
      });
    });
    document.addEventListener('click', closeAllTopbarMenus);
    document.addEventListener('keydown', (e) => {
      const assistModal = qs('assistModal');
      if (assistModal && assistModal.classList.contains('open')) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          qs('btnAssistYes')?.click();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          qs('btnAssistNo')?.click();
          return;
        }
      }
      if (e.key === 'Escape') closeAllTopbarMenus();
    });
  }

  function bindGlobalTopbarEvents() {
    bindTopbarMenus();
    qs('gameSelect')?.addEventListener('change', (e) => {
      const val = e.target.value;
      App.state.gameSelectorMode = val;
      const wGame = qs('winGameSelect');
      if (wGame) wGame.value = val;
      const target = val === 'random' ? pickNextAlternatingGame(false) : val;
      launchGameBySpec(target, { isResetAction: false });
    });

    const openNewSession = () => {
      // NO reinicia sessionSeqIndex ni playedRandomSignatures: la progresión continúa
      closeAllTopbarMenus();
      if (App.core.modals) App.core.modals.openWelcomeSetupModal();
    };
    qs('btnNewSession')?.addEventListener('click', openNewSession);
    qs('btnNewSessionTop')?.addEventListener('click', openNewSession);

    qs('btnStart')?.addEventListener('click', () => {
      if (App.core.modals) App.core.modals.openNewGameSetupPopup(activeGameId);
    });

    qs('btnResetGame')?.addEventListener('click', () => {
      if (activeInstance && typeof activeInstance.resetCurrent === 'function') {
        activeInstance.resetCurrent();
      } else if (activeInstance && typeof activeInstance.reset === 'function') {
        activeInstance.reset();
      }
    });

    qs('btnScramble')?.addEventListener('click', () => {
      if (activeInstance && typeof activeInstance.scramble === 'function') {
        activeInstance.scramble();
      } else if (activeInstance && typeof activeInstance.startNew === 'function') {
        activeInstance.startNew({ fromScramble: true });
      }
    });

    qs('btnReset')?.addEventListener('click', () => {
      if (activeInstance && typeof activeInstance.showSolution === 'function') {
        activeInstance.showSolution();
      } else if (activeInstance && typeof activeInstance.reset === 'function') {
        activeInstance.reset();
      }
    });

    qs('btnAssist')?.addEventListener('click', () => {
      if (activeInstance && typeof activeInstance.requestAssist === 'function') {
        activeInstance.requestAssist();
      }
    });

    qs('btnPauseGame')?.addEventListener('click', () => {
      if (App.core.timer) App.core.timer.togglePauseContinueGame();
      if (activeInstance && typeof activeInstance.onPauseToggle === 'function') {
        activeInstance.onPauseToggle(App.core.timer ? App.core.timer.isPaused() : false);
      }
    });

    qs('btnRandomGame')?.addEventListener('click', handleRandomGameClick);

    qs('themeSelect')?.addEventListener('change', (e) => {
      const val = e.target.value;
      if (activeGameId !== 'sliding' && activeGameId !== 'solitaire' && activeGameId !== 'poker' && activeGameId !== 'rummy' && App.core.themes) {
        if (val === 'random') {
          App.core.themes.setThemeMode('random');
          App.core.themes.pickRandomTheme(true);
        } else if (App.core.themes.THEMES[val]) {
          App.core.themes.setThemeMode('fixed');
          App.core.themes.setCurrentTheme(val);
        }
        App.core.themes.buildSprites();
      }
      if (activeInstance && typeof activeInstance.onThemeChange === 'function') {
        activeInstance.onThemeChange(val);
      }
    });

    qs('btnRandomTheme')?.addEventListener('click', () => {
      const sel = qs('themeSelect');
      if (sel) sel.value = 'random';
      if (activeGameId !== 'sliding' && activeGameId !== 'rummy' && App.core.themes) {
        App.core.themes.setThemeMode('random');
        App.core.themes.pickRandomTheme(true);
        App.core.themes.buildSprites();
      }
      if (activeInstance && typeof activeInstance.onThemeChange === 'function') {
        activeInstance.onThemeChange('random');
      }
    });

    qs('langSelect')?.addEventListener('change', (e) => {
      if (App.core.i18n) {
        App.core.i18n.setLang(e.target.value || 'en');
        App.core.i18n.applyLanguage();
      }
    });

    qs('btnSlidingControls')?.addEventListener('click', () => {
      const btn = qs('btnSlidingControls');
      const dpad = document.querySelector('#slidingStageArea .sliding-dpad-side');
      if (!btn) return;
      const nextOn = dpad ? dpad.classList.contains('panel-hidden') : (btn.getAttribute('aria-pressed') !== 'true');
      btn.setAttribute('aria-pressed', String(nextOn));
      btn.classList.toggle('active', nextOn);
      btn.textContent = nextOn ? '🎛 Controls: ON' : '🎛 Controls: OFF';
      if (dpad) dpad.classList.toggle('panel-hidden', !nextOn);
      if (activeInstance && typeof activeInstance.onResize === 'function') requestAnimationFrame(() => activeInstance.onResize());
    });

    qs('btnSudokuControls')?.addEventListener('click', () => {
      const btn = qs('btnSudokuControls');
      const pad = qs('sudokuBottomPadBar');
      if (!btn) return;
      const nextOn = pad ? pad.classList.contains('panel-hidden') : (btn.getAttribute('aria-pressed') !== 'true');
      btn.setAttribute('aria-pressed', String(nextOn));
      btn.classList.toggle('active', nextOn);
      btn.textContent = nextOn ? '🎛 Controls: ON' : '🎛 Controls: OFF';
      if (pad) pad.classList.toggle('panel-hidden', !nextOn);
      if (activeInstance && typeof activeInstance.onResize === 'function') requestAnimationFrame(() => activeInstance.onResize());
    });

    qs('btnTetrisLeftPanel')?.addEventListener('click', () => {
      const btn = qs('btnTetrisLeftPanel');
      const panel = qs('tetrisNextPanel');
      if (!btn) return;
      const nextOn = panel ? panel.classList.contains('panel-hidden') : (btn.getAttribute('aria-pressed') !== 'true');
      btn.setAttribute('aria-pressed', String(nextOn));
      btn.classList.toggle('active', nextOn);
      btn.textContent = nextOn ? '📊 Left Menu Bar: ON' : '📊 Left Menu Bar: OFF';
      if (panel) panel.classList.toggle('panel-hidden', !nextOn);
      if (activeInstance && typeof activeInstance.onResize === 'function') requestAnimationFrame(() => activeInstance.onResize());
    });

    qs('btnTetrisShopPanel')?.addEventListener('click', () => {
      const btn = qs('btnTetrisShopPanel');
      const panel = qs('tetrisShopPanel');
      if (!btn) return;
      const nextOn = panel ? panel.classList.contains('panel-hidden') : (btn.getAttribute('aria-pressed') !== 'true');
      btn.setAttribute('aria-pressed', String(nextOn));
      btn.classList.toggle('active', nextOn);
      btn.textContent = nextOn ? '🛒 Shop Bar: ON' : '🛒 Shop Bar: OFF';
      if (panel) panel.classList.toggle('panel-hidden', !nextOn);
      if (activeInstance && typeof activeInstance.onResize === 'function') requestAnimationFrame(() => activeInstance.onResize());
    });

    qs('btnMusic')?.addEventListener('click', () => {
      if (App.core.audio) App.core.audio.setBgMusic(!App.core.audio.getBgMusicEnabled());
    });

    qs('musicTrackSelect')?.addEventListener('change', (e) => {
      if (!App.core.audio) return;
      const val = e.target.value;
      if (val === 'random') {
        App.core.audio.setMusicMode('random');
        App.core.audio.pickRandomMusicTrack(true);
      } else {
        App.core.audio.setMusicMode('fixed');
        App.core.audio.setCurrentTrackIndex(parseInt(val, 10) || 0);
      }
      if (App.core.audio.getBgMusicEnabled()) App.core.audio.restartBgMusicLoop();
    });

    qs('btnRandomMusic')?.addEventListener('click', () => {
      if (!App.core.audio) return;
      const sel = qs('musicTrackSelect');
      if (sel) sel.value = 'random';
      App.core.audio.setMusicMode('random');
      App.core.audio.pickRandomMusicTrack(true);
      if (App.core.audio.getBgMusicEnabled()) App.core.audio.restartBgMusicLoop();
    });

    qs('melodyVarSelect')?.addEventListener('change', (e) => {
      if (!App.core.audio) return;
      App.core.audio.setSelectedMelodyPart(e.target.value || 'all');
      if (App.core.audio.getBgMusicEnabled()) App.core.audio.restartBgMusicLoop();
    });

    qs('musicVolume')?.addEventListener('input', (e) => {
      if (App.core.audio) App.core.audio.setMasterGain((parseInt(e.target.value, 10) || 0) / 100);
    });

    qs('selSolutionSpeed')?.addEventListener('change', (e) => {
      const level = parseInt(e.target.value, 10) || 5;
      if (App.core.timer) App.core.timer.setSolutionSpeedLevel(level);
      if (activeInstance && typeof activeInstance.onSolutionSpeedChange === 'function') {
        activeInstance.onSolutionSpeedChange(level);
      }
    });

    qs('btnToggleRubikSolutionPause')?.addEventListener('click', () => {
      const nextPaused = !Boolean(App.state.solutionPlaybackPaused);
      App.state.solutionPlaybackPaused = nextPaused;
      if (App.core.timer && typeof App.core.timer.setSolutionPlaybackPaused === 'function') {
        App.core.timer.setSolutionPlaybackPaused(nextPaused);
      }
      if (App.core.timer && typeof App.core.timer.updateSolutionPauseButtonsUI === 'function') {
        App.core.timer.updateSolutionPauseButtonsUI();
      }
      if (activeInstance && typeof activeInstance.onSolutionPauseToggle === 'function') {
        activeInstance.onSolutionPauseToggle(nextPaused);
      }
    });

    qs('chkShowSolutionComments')?.addEventListener('change', (e) => {
      App.state.showSolutionCommentsEnabled = Boolean(e.target.checked);
      if (activeInstance && typeof activeInstance.onSolutionCommentsToggle === 'function') {
        activeInstance.onSolutionCommentsToggle(App.state.showSolutionCommentsEnabled);
      }
    });

    qs('btnFullscreen')?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    window.addEventListener('resize', () => {
      if (activeInstance && typeof activeInstance.onResize === 'function') {
        activeInstance.onResize();
      }
    });
  }

  App.core.router = {
    DIFFICULTY_VALUES,
    INITIAL_SEQUENCE,
    resetInitialSequence,
    consumeNextInitialStep,
    syncSelectorsForStep,
    switchGame,
    launchGameBySpec,
    pickNextAlternatingGame,
    pickNextNonRandomDifficulty,
    applyFixedDifficultyForAnyGame,
    handleRandomGameClick,
    handleWinPlayAgain,
    bindGlobalTopbarEvents,
    restoreStandardThemesIfNeeded,
    getActiveGameId: () => activeGameId,
    getActiveInstance: () => activeInstance
  };
})(window.GamesApp);
