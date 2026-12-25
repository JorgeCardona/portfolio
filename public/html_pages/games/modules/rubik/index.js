/* ============================================================================
   GamesApp — Rubik Module Adapter (App.games.rubik.create)
   - Full lifecycle isolation via AbortController + cancelable RAF loop
   - Zero window.__* globals, zero capture/stopImmediatePropagation hacks
   ============================================================================ */
((App) => {
  'use strict';

  const rubikNS = App.games.rubik;
  const { pointInQuad } = rubikNS.math3d;
  const qs = (id) => document.getElementById(id);

  function create() {
    const S = rubikNS.createState();
    let abortCtrl = null;
    let engine = null;
    let solver = null;
    let renderer = null;

    const callbacks = {
      recordMoveForSolver: (def) => solver?.recordExecutedMoveForSolver(def),
      onMoveCommitted: () => {
        renderer?.updateMiniViews();
        renderer?.updateUndoUI();
        renderer?.updateSelectionUI();
        solver?.updateAssistButtonState();
      },
      onAfterStateChange: () => {
        renderer?.updateMiniViews();
        renderer?.updateUndoUI();
        renderer?.updateSelectionUI();
        solver?.updateAssistButtonState();
      },
      onUndoUI: () => renderer?.updateUndoUI(),
      onAssistUI: () => solver?.updateAssistButtonState(),
      onViewLabelsUpdate: () => {
        renderer?.updateCenterModeCardsUI();
        renderer?.renderViewsOrder();
      }
    };

    const solverApi = {
      isCubeCurrentlySolved: () => engine.isCubeCurrentlySolved(),
      getSelectedSlicesInfo: (c, f, m) => engine.getSelectedSlicesInfo(c, f, m),
      getCurrentViewMat: () => engine.getCurrentViewMat(),
      updateSelectionUI: () => renderer?.updateSelectionUI()
    };

    engine = rubikNS.createEngine(S, callbacks);
    solver = rubikNS.createSolver(S, solverApi);
    renderer = rubikNS.createRenderer(S, engine, solver);

    function selectOrToggleTileAtClientPos(canvas, getOrientForCanvas, clientX, clientY, forceSelectOnly = false) {
      const rect = canvas.getBoundingClientRect();
      const rawDpr = window.devicePixelRatio || 1;
      const dpr = Math.min(2, rawDpr);
      const x = (clientX - rect.left) * dpr;
      const y = (clientY - rect.top) * dpr;
      const polys = S.renderedPolysByCanvas.get(canvas) || [];
      for (let i = polys.length - 1; i >= 0; i--) {
        const poly = polys[i];
        if (pointInQuad(x, y, poly.pts)) {
          if (!forceSelectOnly && S.selectedTile && S.selectedTile.cubie === poly.cubie && S.selectedTile.face === poly.face) {
            S.selectedTile = null;
          } else {
            S.selectedTile = { cubie: poly.cubie, face: poly.face };
            S.activeControlOrientMat = getOrientForCanvas();
          }
          renderer.updateSelectionUI();
          return true;
        }
      }
      if (!forceSelectOnly) {
        S.selectedTile = null;
        renderer.updateSelectionUI();
      }
      return false;
    }

    function bindCubeCanvasEvents(canvas, getOrientForCanvas, signal) {
      if (!canvas) return;
      let touchGesture = null;

      canvas.addEventListener('touchstart', (e) => {
        if (S.layerAnim || S.solutionSequenceLocked || e.touches.length !== 1) return;
        const t0 = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const x = (t0.clientX - rect.left) * dpr;
        const y = (t0.clientY - rect.top) * dpr;
        const polys = S.renderedPolysByCanvas.get(canvas) || [];
        let hitTile = null;
        for (let i = polys.length - 1; i >= 0; i--) {
          if (pointInQuad(x, y, polys[i].pts)) {
            hitTile = { cubie: polys[i].cubie, face: polys[i].face };
            break;
          }
        }
        touchGesture = { startX: t0.clientX, startY: t0.clientY, hitTile, moved: false };
      }, { passive: true, signal });

      canvas.addEventListener('touchmove', (e) => {
        if (!touchGesture || touchGesture.moved || e.touches.length !== 1) return;
        const t0 = e.touches[0];
        const dx = t0.clientX - touchGesture.startX;
        const dy = t0.clientY - touchGesture.startY;
        if (Math.hypot(dx, dy) < 26) return;
        touchGesture.moved = true;
        if (e.cancelable) e.preventDefault();
        const dir = Math.abs(dx) >= Math.abs(dy)
          ? (dx > 0 ? 'right' : 'left')
          : (dy > 0 ? 'down' : 'up');
        if (touchGesture.hitTile) {
          S.selectedTile = touchGesture.hitTile;
          S.activeControlOrientMat = getOrientForCanvas();
          renderer.updateSelectionUI();
          engine.moveSelectedSlice(dir);
        } else {
          if (dir === 'up') engine.viewUp();
          else if (dir === 'down') engine.viewDown();
          else if (dir === 'left') engine.viewLeft();
          else engine.viewRight();
        }
      }, { passive: false, signal });

      canvas.addEventListener('touchend', (e) => {
        if (!touchGesture) return;
        const { moved, startX, startY } = touchGesture;
        touchGesture = null;
        if (!moved) {
          if (e.cancelable) e.preventDefault();
          selectOrToggleTileAtClientPos(canvas, getOrientForCanvas, startX, startY, false);
        }
      }, { passive: false, signal });

      canvas.addEventListener('click', (e) => {
        if (S.layerAnim || S.solutionSequenceLocked) return;
        selectOrToggleTileAtClientPos(canvas, getOrientForCanvas, e.clientX, e.clientY, false);
      }, { signal });
    }

    function syncControlsToggleUI() {
      const btn = qs('btnToggleControls');
      const bottombar = document.querySelector('#rubikPlayArea .bottombar');
      if (!btn || !bottombar) return;
      bottombar.classList.toggle('hidden-controls', !S.controlsVisible);
      btn.classList.toggle('is-off', !S.controlsVisible);
      btn.textContent = S.controlsVisible ? '🎛️ Controls: ON' : '🎛️ Controls: OFF';
    }

    function enforceViewsAndHelperHidden() {
      qs('viewsPanel')?.classList.add('hidden');
      qs('paneLeft')?.classList.add('hidden');
      qs('paneRight')?.classList.add('hidden');
      const st = document.querySelector('#rubikPlayArea .stage');
      if (st) {
        st.classList.add('helpers-off', 'rubik-layout--helpers-off');
        st.classList.remove('rubik-layout--helpers-on');
      }
      const tr = App.core.i18n ? App.core.i18n.t() : {};
      const btnViews = qs('btnToggleViews');
      const btnSide = qs('btnToggleSideCubes');
      if (btnViews) {
        btnViews.classList.remove('active');
        btnViews.setAttribute('aria-pressed', 'false');
        if (tr.showViews) btnViews.textContent = tr.showViews;
      }
      if (btnSide) {
        btnSide.classList.remove('active');
        btnSide.setAttribute('aria-pressed', 'false');
        if (tr.showHelper) btnSide.textContent = tr.showHelper;
      }
      S.showSliceGuides = false;
      S.showTileCounts = false;
      const btnGuides = qs('btnToggleRubikSliceGuides');
      if (btnGuides) {
        const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
        btnGuides.classList.remove('active');
        btnGuides.setAttribute('aria-pressed', 'false');
        btnGuides.textContent = isEs ? '📐 Guías de capa: OFF' : '📐 Slice Guides: OFF';
      }
      const btnCounts = qs('btnToggleTileCounts');
      if (btnCounts) {
        const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
        btnCounts.classList.remove('active');
        btnCounts.setAttribute('aria-pressed', 'false');
        btnCounts.textContent = isEs ? '🔢 Contadores: OFF' : '🔢 Tile Counts: OFF';
      }
      solver?.disableAssistMode();
    }

    function showSolution() {
      if (S.isShowingSolutionSequence) return;
      if (engine.isCubeCurrentlySolved() || S.solutionStack.length === 0) return;

      solver.disableAssistMode();
      App.state.usedShowSolution = true;
      const steps = S.solutionStack.slice().reverse().map(m => {
        const rep = solver.pickRepresentativeTileForLayerMove(m);
        const speed = App.core.timer ? App.core.timer.getRubikSolutionFrameSpeed() : 0.025;
        return {
          axis: m.axis,
          layers: m.layers.slice(),
          dir: m.dir,
          speed,
          isAutoSolve: true,
          repCubie: rep ? rep.cubie : null,
          repFace: rep ? rep.face : 0
        };
      });

      S.sol.totalSteps = steps.length;
      S.sol.stepIndex = 1;
      const first = steps.shift();
      S.sol.pendingSteps = steps;
      S.sol.currentStep = first;
      S.sol.stage = 'select_tile';
      S.sol.stageUntil = performance.now() + 1000;
      S.isShowingSolutionSequence = true;
      S.solutionSequenceLocked = true;
      S.solutionPlaybackPaused = false;
      App.state.isShowingSolutionSequence = true;
      App.state.solutionSequenceLocked = true;
      App.state.solutionPlaybackPaused = false;

      if (App.core.timer) {
        App.core.timer.setSolutionBarsVisibility(true, false);
        App.core.timer.renderSolutionBannerMessage('rubik', solver.buildRubikTurnReason(first));
      }
      renderer.updateUndoUI();
      solver.updateAssistButtonState();
    }

    function mount(stageHost, modalsHost, viewsHost) {
      if (abortCtrl) abortCtrl.abort();
      abortCtrl = new AbortController();
      const { signal } = abortCtrl;

      if (viewsHost) viewsHost.innerHTML = rubikNS.template.viewsHtml;
      if (stageHost) stageHost.innerHTML = rubikNS.template.stageHtml;

      renderer.buildMiniViewsDOM();
      engine.initSolved(false);
      engine.captureInitialRubikSnapshot();
      enforceViewsAndHelperHidden();
      syncControlsToggleUI();

      // Eventos sobre los 3 canvas (central + 2 ayudantes)
      const { mulMat } = rubikNS.math3d;
      bindCubeCanvasEvents(qs('cvCenter'), () => engine.getCurrentViewMat(), signal);
      bindCubeCanvasEvents(qs('cvLeft'), () => mulMat(renderer.LEFT_REL, engine.getCurrentViewMat()), signal);
      bindCubeCanvasEvents(qs('cvRight'), () => mulMat(renderer.RIGHT_REL, engine.getCurrentViewMat()), signal);

      // D-pads y Undo
      qs('btnViewUp')?.addEventListener('click', () => engine.viewUp(), { signal });
      qs('btnViewDown')?.addEventListener('click', () => engine.viewDown(), { signal });
      qs('btnViewLeft')?.addEventListener('click', () => engine.viewLeft(), { signal });
      qs('btnViewRight')?.addEventListener('click', () => engine.viewRight(), { signal });
      qs('btnSliceUp')?.addEventListener('click', () => engine.moveSelectedSlice('up'), { signal });
      qs('btnSliceDown')?.addEventListener('click', () => engine.moveSelectedSlice('down'), { signal });
      qs('btnSliceLeft')?.addEventListener('click', () => engine.moveSelectedSlice('left'), { signal });
      qs('btnSliceRight')?.addEventListener('click', () => engine.moveSelectedSlice('right'), { signal });
      qs('btnUndo')?.addEventListener('click', () => engine.undoMoves(), { signal });

      // Botones de la barra superior exclusivos de Rubik
      qs('btnToggleViews')?.addEventListener('click', (e) => {
        const panel = qs('viewsPanel');
        if (!panel) return;
        const isHidden = panel.classList.toggle('hidden');
        const tr = App.core.i18n ? App.core.i18n.t() : {};
        e.currentTarget.classList.toggle('active', !isHidden);
        e.currentTarget.setAttribute('aria-pressed', String(!isHidden));
        e.currentTarget.textContent = isHidden ? (tr.showViews || '👁 Views') : (tr.hideViews || '👁 Views');
        if (!isHidden) renderer.renderViewsPreviewCubes();
      }, { signal });

      qs('btnToggleSideCubes')?.addEventListener('click', (e) => {
        const pL = qs('paneLeft');
        const pR = qs('paneRight');
        if (!pL || !pR) return;
        const isHidden = pL.classList.toggle('hidden');
        pR.classList.toggle('hidden', isHidden);
        const st = document.querySelector('#rubikPlayArea .stage');
        if (st) {
          st.classList.toggle('helpers-off', isHidden);
          st.classList.toggle('rubik-layout--helpers-off', isHidden);
          st.classList.toggle('rubik-layout--helpers-on', !isHidden);
        }
        const tr = App.core.i18n ? App.core.i18n.t() : {};
        e.currentTarget.classList.toggle('active', !isHidden);
        e.currentTarget.setAttribute('aria-pressed', String(!isHidden));
        e.currentTarget.textContent = isHidden ? (tr.showHelper || '🧊 Helpers Cubes') : (tr.hideHelper || '🧊 Helpers Cubes');
        if (isHidden && typeof renderer.validateSelectedTileVisibility === 'function') {
          renderer.validateSelectedTileVisibility();
        }
        requestAnimationFrame(() => renderer.renderFrameNow());
      }, { signal });

      qs('btnToggleRubikSliceGuides')?.addEventListener('click', (e) => {
        S.showSliceGuides = !S.showSliceGuides;
        const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
        e.currentTarget.classList.toggle('active', S.showSliceGuides);
        e.currentTarget.setAttribute('aria-pressed', String(S.showSliceGuides));
        e.currentTarget.textContent = isEs
          ? (S.showSliceGuides ? '📐 Guías de capa: ON' : '📐 Guías de capa: OFF')
          : (S.showSliceGuides ? '📐 Slice Guides: ON' : '📐 Slice Guides: OFF');
        renderer.renderFrameNow();
      }, { signal });

      qs('btnToggleTileCounts')?.addEventListener('click', (e) => {
        if (App.state.activeGame !== 'rubik') return;
        S.showTileCounts = !S.showTileCounts;
        const isEs = (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang) === 'es';
        e.currentTarget.classList.toggle('active', S.showTileCounts);
        e.currentTarget.setAttribute('aria-pressed', String(S.showTileCounts));
        e.currentTarget.textContent = isEs
          ? (S.showTileCounts ? '🔢 Contadores: ON' : '🔢 Contadores: OFF')
          : (S.showTileCounts ? '🔢 Tile Counts: ON' : '🔢 Tile Counts: OFF');
        renderer.updateMiniViews();
      }, { signal });

      qs('btnToggleControls')?.addEventListener('click', () => {
        S.controlsVisible = !S.controlsVisible;
        syncControlsToggleUI();
        window.dispatchEvent(new Event('resize'));
      }, { signal });

      // #btnToggleRubikSolutionPause gestionado centralmente por router.js (Rubik/Sudoku/Sliding)

      qs('gameModeSelect')?.addEventListener('change', (e) => {
        const nextMode = e.target.value || 'random';
        S.rubikModeSelectorState = nextMode;
        App.state.rubikModeSelectorState = nextMode;
        if (nextMode === 'random') engine.pickRandomRubikMode(true);
        else S.cubeMode = nextMode;
        engine.clearSolutionPlaybackState();
        engine.initSolved(false);
        renderer.buildMiniViewsDOM();
        renderer.updateMiniViews();
        if (App.core.i18n) App.core.i18n.applyLanguage();
      }, { signal });

      // Modal de asistencia
      qs('btnAssistYes')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rubik') return;
        solver.closeAssistModal();
        solver.activateSuggestedMove();
      }, { signal });

      qs('btnAssistNo')?.addEventListener('click', () => {
        if (App.state.activeGame !== 'rubik') return;
        solver.disableAssistMode();
      }, { signal });

      // Teclado (limpiado automáticamente por AbortController en unmount)
      window.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'rubik' || S.solutionSequenceLocked) return;
        const tag = e.target && e.target.tagName;
        if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
        const hasTile = Boolean(S.selectedTile && S.selectedTile.cubie && S.selectedTile.cubie.stickers[S.selectedTile.face]);
        if (hasTile) {
          if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { e.preventDefault(); engine.moveSelectedSlice('up'); }
          else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { e.preventDefault(); engine.moveSelectedSlice('down'); }
          else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') { e.preventDefault(); engine.moveSelectedSlice('left'); }
          else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') { e.preventDefault(); engine.moveSelectedSlice('right'); }
        } else {
          if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); engine.viewUp(); }
          else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); engine.viewDown(); }
          else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); engine.viewLeft(); }
          else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); engine.viewRight(); }
        }
      }, { signal });

      renderer.startLoop();
      requestAnimationFrame(() => {
        if (!abortCtrl || signal.aborted) return;
        renderer.updateMiniViews();
        renderer.renderViewsOrder();
        renderer.updateSelectionUI();
        renderer.updateUndoUI();
        renderer.renderFrameNow();
      });
    }

    function unmount() {
      renderer.stopLoop();
      engine.clearSolutionPlaybackState();
      if (abortCtrl) {
        abortCtrl.abort();
        abortCtrl = null;
      }
      S.renderedPolysByCanvas.clear();
    }

    function startNew(opts = {}) {
      engine.clearSolutionPlaybackState();
      enforceViewsAndHelperHidden();
      if (App.core.timer) App.core.timer.setSolutionBarsVisibility(false, false);

      if (opts.mode === 'random' || (!opts.mode && S.rubikModeSelectorState === 'random')) {
        engine.pickRandomRubikMode(true);
      } else if (opts.mode && rubikNS.RUBIK_MODE_LIST.includes(opts.mode)) {
        S.cubeMode = opts.mode;
        S.rubikModeSelectorState = opts.mode;
      }
      const modeSel = qs('gameModeSelect');
      if (modeSel && opts.mode) modeSel.value = opts.mode;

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

      S.activeTopFace = 0;
      S.flipState = 0;
      engine.animateViewTo([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
      if (App.core.audio) App.core.audio.resetFanfare();
      engine.initSolved(false);
      renderer.buildMiniViewsDOM();
      renderer.renderViewsOrder();
      if (App.core.timer) App.core.timer.resetTimer();
      if (App.core.i18n) App.core.i18n.applyLanguage();
      if (!opts.isResetAction) engine.scrambleRandomly();
    }

    function startRandom({ nextRandomFromNamedBag, dispatchSelect }) {
      const gmSel = qs('gameModeSelect');
      if (gmSel) {
        const vals = Array.from(gmSel.options).map(o => o.value).filter(v => v !== 'random');
        const pick = nextRandomFromNamedBag('rubik', vals);
        if (pick) dispatchSelect(gmSel, pick);
      }
      const themeSel = qs('themeSelect');
      if (themeSel && !themeSel.dataset.isSlidingThemes) {
        const tVals = Array.from(themeSel.options).map(o => o.value).filter(v => v !== 'random');
        const tPick = nextRandomFromNamedBag('theme', tVals);
        if (tPick) dispatchSelect(themeSel, tPick);
      }
      engine.scrambleRandomly();
    }

    function resetCurrent() {
      if (!S.initialRubikSnapshot) {
        startNew({ isResetAction: true });
        return;
      }
      engine.clearSolutionPlaybackState();
      if (App.core.timer) App.core.timer.setSolutionBarsVisibility(false, false);
      S.cubies = engine.cloneRubikCubies(S.initialRubikSnapshot.cubies);
      S.solutionStack = (S.initialRubikSnapshot.solutionStack || []).map(m => ({ ...m, layers: m.layers.slice() }));
      S.activeTopFace = S.initialRubikSnapshot.activeTopFace || 0;
      S.flipState = S.initialRubikSnapshot.flipState || 0;
      S.viewMat = S.initialRubikSnapshot.viewMat.map(r => r.slice());
      S.moveHistory = [];
      S.moveQueue = [];
      S.layerAnim = null;
      S.selectedTile = null;
      S.playerMoveCount = 0;
      S.assistedMoveCount = 0;
      S.canTriggerVictory = true;
      App.state.playerMoveCount = 0;
      App.state.assistedMoveCount = 0;
      if (App.core.timer) App.core.timer.resetTimer();
      renderer.updateMiniViews();
      renderer.renderViewsOrder();
      renderer.updateSelectionUI();
      renderer.updateUndoUI();
      solver.updateAssistButtonState();
    }

    const instance = {
      id: 'rubik',
      mount,
      unmount,
      startNew,
      startRandom,
      scramble: () => engine.scrambleRandomly(),
      resetCurrent,
      reset: () => startNew({ isResetAction: true }),
      undo: () => engine.undoMoves(),
      showSolution,
      requestAssist: () => {
        if (!solver.hasPendingMovesToSolve() || S.layerAnim || S.moveQueue.length > 0) return;
        solver.openAssistModal(Boolean(S.assistSuggestionActive));
      },
      onThemeChange: () => {
        renderer.updateMiniViews();
        renderer.updateSelectionUI();
        renderer.renderViewsPreviewCubes();
      },
      onLanguageChange: (lang, tr) => {
        const setTxt = (id, v) => { const el = qs(id); if (el && v) el.textContent = v; };
        setTxt('leftLegendTitle', tr.leftTitle);
        setTxt('leftLegendSub', tr.leftSub);
        setTxt('rightLegendTitle', tr.rightTitle);
        setTxt('rightLegendSub', tr.rightSub);
        setTxt('centerViewLabel', tr.centerView);
        setTxt('selTileLabel', tr.selectedTile);
        setTxt('moveSliceLabel', tr.moveSlice);
        setTxt('btnUndo', tr.undo);
        const btnGuides = qs('btnToggleRubikSliceGuides');
        if (btnGuides) {
          const isEs = lang === 'es';
          btnGuides.textContent = isEs
            ? (S.showSliceGuides ? '📐 Guías de capa: ON' : '📐 Guías de capa: OFF')
            : (S.showSliceGuides ? '📐 Slice Guides: ON' : '📐 Slice Guides: OFF');
        }
        setTxt('movesWordLabel', tr.moves);
        if (qs('btnViewUp')) qs('btnViewUp').title = tr.up || 'Up';
        if (qs('btnViewDown')) qs('btnViewDown').title = tr.down || 'Down';
        if (qs('btnViewLeft')) qs('btnViewLeft').title = tr.left || 'Left';
        if (qs('btnViewRight')) qs('btnViewRight').title = tr.right || 'Right';
        renderer.updateCenterModeCardsUI();
        renderer.renderViewsOrder();
        renderer.updateValidationBar();
        renderer.updateSelectionUI();
        solver.updateAssistButtonState();
      },
      onSolutionPauseToggle: (paused) => {
        S.solutionPlaybackPaused = Boolean(paused);
      },
      onSolutionSpeedChange: () => {
        const newSpeed = App.core.timer ? App.core.timer.getRubikSolutionFrameSpeed() : 0.025;
        if (Array.isArray(S.sol.pendingSteps)) {
          S.sol.pendingSteps.forEach(st => { st.speed = newSpeed; });
        }
      },
      onResize: () => {
        renderer.updateCenterModeCardsUI();
        renderer.renderFrameNow();
      },
      getTitle: (tr) => (App.core.i18n ? App.core.i18n.getActiveModeTitle(tr, S.cubeMode) : tr.title),
      serializeState: () => engine.serializeState(),
      deserializeState: (data) => engine.deserializeState(data)
    };

    rubikNS.instance = instance;
    return instance;
  }

  rubikNS.create = create;
})(window.GamesApp);
