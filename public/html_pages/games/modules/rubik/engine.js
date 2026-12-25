/* ============================================================================
   GamesApp — Rubik Engine (2x2 / 3x3 / 4x4 + Matrix 4x4)
   All runtime & solution state is encapsulated inside `createEngine()` (zero window.__*).
   ============================================================================ */
((App) => {
  'use strict';

  const RUBIK_MODE_LIST = ['matrix4', 'classic2', 'classic3', 'classic4'];
  const SCRAMBLE_PRESETS = [10, 15, 20, 25, 30];

  const SOLVED_SUDOKU = [
    [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15],
    [11, 2, 13, 10, 7, 12, 0, 3, 15, 8, 5, 9, 4, 1, 14, 6],
    [5, 15, 0, 12, 9, 11, 4, 2, 1, 14, 7, 13, 6, 10, 3, 8],
    [3, 4, 11, 9, 7, 6, 13, 5, 15, 8, 12, 10, 14, 2, 1, 0],
    [10, 14, 1, 2, 8, 15, 12, 0, 5, 3, 6, 11, 13, 9, 4, 7],
    [6, 13, 7, 8, 14, 10, 3, 1, 9, 0, 2, 4, 12, 11, 15, 5],
  ];

  function createState() {
    return {
      rubikModeSelectorState: 'matrix4',
      cubeMode: 'matrix4',
      gridN: 4,
      COORDS: [-1.5, -0.5, 0.5, 1.5],
      cubies: [],
      viewMat: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      viewRotAnim: null,
      viewRotQueue: [],
      layerAnim: null,
      moveQueue: [],
      moveHistory: [],
      solutionStack: [],
      assistModeActive: false,
      assistSuggestionActive: false,
      suggestedMove: null,
      assistedMoveCount: 0,
      assistedStateSignatures: new Set(),
      currentPromptIsRepeat: false,
      playerMoveCount: 0,
      selectedTile: null,
      renderedPolysByCanvas: new Map(),
      activeControlOrientMat: null,
      flipState: 0,
      activeTopFace: 0,
      verticalPreviewDir: 'down',
      horizontalPreviewDir: 'right',
      activePreviewSelection: { kind: 'down', step: 1 },
      canTriggerVictory: false,
      pendingScrambleStartTimer: false,
      isShowingSolutionSequence: false,
      solutionSequenceLocked: false,
      solutionPlaybackPaused: false,
      initialRubikSnapshot: null,
      scrambleBagState: { bag: [] },
      lastScrambleTurns: null,
      controlsVisible: true,
      showSliceGuides: false,
      showTileCounts: false,
      // Estado encapsulado de reproducción paso a paso (antes window.__*)
      sol: {
        pendingSteps: null,
        currentStep: null,
        stage: null,
        stageUntil: 0,
        pauseUntil: 0,
        stepIndex: 1,
        totalSteps: 1
      }
    };
  }

  function createEngine(S, callbacks) {
    const math = App.games.rubik.math3d;
    const {
      ISO_COS, ISO_SIN, DIAG_H, FACE_NORMALS,
      mulMat, rotAxisMat, applyMatVec, orthonormalizeMat, snapMat,
      matToAxisAngle, rotateVec90, normalToFaceId
    } = math;
    const { nextFromBag } = App.utils;

    function getCoordsForN(n) {
      if (n === 2) return [-0.5, 0.5];
      if (n === 3) return [-1, 0, 1];
      return [-1.5, -0.5, 0.5, 1.5];
    }

    function randomPermutation(n) {
      const arr = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    function pickRandomRubikMode(avoidSame = true) {
      const candidates = avoidSame ? RUBIK_MODE_LIST.filter(m => m !== S.cubeMode) : RUBIK_MODE_LIST;
      S.cubeMode = candidates[Math.floor(Math.random() * candidates.length)] || 'matrix4';
      App.state.cubeMode = S.cubeMode;
      return S.cubeMode;
    }

    function clearSolutionPlaybackState() {
      S.sol.pendingSteps = null;
      S.sol.currentStep = null;
      S.sol.stage = null;
      S.sol.stageUntil = 0;
      S.sol.pauseUntil = 0;
      S.sol.stepIndex = 1;
      S.sol.totalSteps = 1;
      S.isShowingSolutionSequence = false;
      S.solutionSequenceLocked = false;
      S.solutionPlaybackPaused = false;
      App.state.isShowingSolutionSequence = false;
      App.state.solutionSequenceLocked = false;
      App.state.solutionPlaybackPaused = false;
    }

    function cloneRubikCubies(src) {
      return (src || []).map(c => ({
        pos: [c.pos[0], c.pos[1], c.pos[2]],
        stickers: Object.fromEntries(
          Object.entries(c.stickers || {}).map(([f, st]) => [f, { ...st }])
        )
      }));
    }

    function captureInitialRubikSnapshot() {
      S.initialRubikSnapshot = {
        cubies: cloneRubikCubies(S.cubies),
        solutionStack: (S.solutionStack || []).map(m => ({
          axis: m.axis,
          layers: m.layers.slice(),
          dir: m.dir
        })),
        activeTopFace: S.activeTopFace,
        flipState: S.flipState,
        viewMat: S.viewMat.map(r => r.slice())
      };
    }

    function getDominantColorOnFace(targetFace) {
      const counts = {};
      let bestColor = targetFace;
      let bestCount = -1;
      for (const c of S.cubies) {
        const st = c.stickers[targetFace];
        if (!st) continue;
        counts[st.face] = (counts[st.face] || 0) + 1;
        if (counts[st.face] > bestCount) {
          bestCount = counts[st.face];
          bestColor = st.face;
        }
      }
      return bestColor;
    }

    function initSolved(preserveCurrentFace = false) {
      if (S.cubeMode === 'classic2') S.gridN = 2;
      else if (S.cubeMode === 'classic3') S.gridN = 3;
      else S.gridN = 4;

      if (App.core.themes) {
        App.core.themes.setFaceInfo(
          S.cubeMode === 'matrix4'
            ? App.core.themes.MATRIX_FACE_INFO
            : App.core.themes.CLASSIC_FACE_INFO
        );
      }
      App.state.cubeMode = S.cubeMode;
      S.COORDS = getCoordsForN(S.gridN);
      const maxC = S.COORDS[S.COORDS.length - 1];

      S.cubies = [];
      S.moveQueue = [];
      S.moveHistory = [];
      S.solutionStack = [];
      S.layerAnim = null;
      S.selectedTile = null;
      S.playerMoveCount = 0;
      S.assistedMoveCount = 0;
      S.assistedStateSignatures = new Set();
      S.assistModeActive = false;
      S.assistSuggestionActive = false;
      S.suggestedMove = null;
      S.canTriggerVictory = false;
      App.state.playerMoveCount = 0;
      App.state.assistedMoveCount = 0;

      const isClassic = (S.cubeMode !== 'matrix4');
      const fruitPerm = randomPermutation(16);
      const rowPerm = randomPermutation(4);
      const colPerm = randomPermutation(4);

      let faceColorMap = [0, 1, 2, 3, 4, 5];
      if (!preserveCurrentFace && S.cubeMode === 'matrix4') {
        faceColorMap = [0, 1, 2, 3, 4, 5];
      }

      for (let ix = 0; ix < S.gridN; ix++) {
        for (let iy = 0; iy < S.gridN; iy++) {
          for (let iz = 0; iz < S.gridN; iz++) {
            const x = S.COORDS[ix], y = S.COORDS[iy], z = S.COORDS[iz];
            const isOuter = (Math.abs(x) === maxC || Math.abs(y) === maxC || Math.abs(z) === maxC);
            if (!isOuter) continue;
            const stickers = {};

            if (y === maxC) {
              const idx = isClassic ? 0 : fruitPerm[SOLVED_SUDOKU[0][colPerm[ix] * 4 + rowPerm[iz]]];
              stickers[0] = { face: faceColorMap[0], fruit: idx };
            }
            if (y === -maxC) {
              const idx = isClassic ? 0 : fruitPerm[SOLVED_SUDOKU[1][colPerm[ix] * 4 + rowPerm[S.gridN - 1 - iz]]];
              stickers[1] = { face: faceColorMap[1], fruit: idx };
            }
            if (x === -maxC) {
              const idx = isClassic ? 0 : fruitPerm[SOLVED_SUDOKU[2][rowPerm[S.gridN - 1 - iy] * 4 + colPerm[iz]]];
              stickers[2] = { face: faceColorMap[2], fruit: idx };
            }
            if (x === maxC) {
              const idx = isClassic ? 0 : fruitPerm[SOLVED_SUDOKU[3][rowPerm[S.gridN - 1 - iy] * 4 + colPerm[S.gridN - 1 - iz]]];
              stickers[3] = { face: faceColorMap[3], fruit: idx };
            }
            if (z === maxC) {
              const idx = isClassic ? 0 : fruitPerm[SOLVED_SUDOKU[4][rowPerm[S.gridN - 1 - iy] * 4 + colPerm[ix]]];
              stickers[4] = { face: faceColorMap[4], fruit: idx };
            }
            if (z === -maxC) {
              const idx = isClassic ? 0 : fruitPerm[SOLVED_SUDOKU[5][rowPerm[S.gridN - 1 - iy] * 4 + colPerm[S.gridN - 1 - ix]]];
              stickers[5] = { face: faceColorMap[5], fruit: idx };
            }

            S.cubies.push({ pos: [x, y, z], stickers });
          }
        }
      }

      callbacks.onAfterStateChange?.();
    }

    function getActiveMoveDefs() {
      const defs = {};
      const cs = S.COORDS;
      const n = cs.length;
      const maxC = cs[n - 1];
      defs['U'] = { axis: 1, layers: [maxC], dir: -1 };
      defs["U'"] = { axis: 1, layers: [maxC], dir: 1 };
      defs['D'] = { axis: 1, layers: [-maxC], dir: 1 };
      defs["D'"] = { axis: 1, layers: [-maxC], dir: -1 };
      defs['L'] = { axis: 0, layers: [-maxC], dir: 1 };
      defs["L'"] = { axis: 0, layers: [-maxC], dir: -1 };
      defs['R'] = { axis: 0, layers: [maxC], dir: -1 };
      defs["R'"] = { axis: 0, layers: [maxC], dir: 1 };
      defs['F'] = { axis: 2, layers: [maxC], dir: -1 };
      defs["F'"] = { axis: 2, layers: [maxC], dir: 1 };
      defs['B'] = { axis: 2, layers: [-maxC], dir: 1 };
      defs["B'"] = { axis: 2, layers: [-maxC], dir: -1 };
      if (n === 3) {
        defs['M'] = { axis: 0, layers: [0], dir: 1 };
        defs["M'"] = { axis: 0, layers: [0], dir: -1 };
        defs['E'] = { axis: 1, layers: [0], dir: 1 };
        defs["E'"] = { axis: 1, layers: [0], dir: -1 };
        defs['S'] = { axis: 2, layers: [0], dir: -1 };
        defs["S'"] = { axis: 2, layers: [0], dir: 1 };
      } else if (n === 4) {
        defs['Uw'] = { axis: 1, layers: [0.5], dir: -1 };
        defs["Uw'"] = { axis: 1, layers: [0.5], dir: 1 };
        defs['Dw'] = { axis: 1, layers: [-0.5], dir: 1 };
        defs["Dw'"] = { axis: 1, layers: [-0.5], dir: -1 };
        defs['Lw'] = { axis: 0, layers: [-0.5], dir: 1 };
        defs["Lw'"] = { axis: 0, layers: [-0.5], dir: -1 };
        defs['Rw'] = { axis: 0, layers: [0.5], dir: -1 };
        defs["Rw'"] = { axis: 0, layers: [0.5], dir: 1 };
        defs['Fw'] = { axis: 2, layers: [0.5], dir: -1 };
        defs["Fw'"] = { axis: 2, layers: [0.5], dir: 1 };
        defs['Bw'] = { axis: 2, layers: [-0.5], dir: 1 };
        defs["Bw'"] = { axis: 2, layers: [-0.5], dir: -1 };
      }
      return defs;
    }

    function commitLayerMove(def) {
      const prevSelected = S.selectedTile ? { cubie: S.selectedTile.cubie, face: S.selectedTile.face } : null;
      let nextSelectedFace = prevSelected ? prevSelected.face : null;

      for (const c of S.cubies) {
        if (!def.layers.some(l => Math.abs(c.pos[def.axis] - l) < 0.01)) continue;
        c.pos = rotateVec90(c.pos, def.axis, def.dir);
        const newStickers = {};
        for (const fStr in c.stickers) {
          const f = Number(fStr);
          const rn = rotateVec90(FACE_NORMALS[f], def.axis, def.dir);
          const nf = normalToFaceId(rn);
          newStickers[nf] = c.stickers[f];
          if (prevSelected && prevSelected.cubie === c && prevSelected.face === f) {
            nextSelectedFace = nf;
          }
        }
        c.stickers = newStickers;
      }

      if (prevSelected) {
        S.selectedTile = { cubie: prevSelected.cubie, face: nextSelectedFace };
      }

      if (!def.isScramble && !def.isUndo && !def.isAutoSolve) {
        S.playerMoveCount++;
        App.state.playerMoveCount = S.playerMoveCount;
        S.moveHistory.push({ axis: def.axis, layers: def.layers.slice(), dir: def.dir });
      }
      if (!def.isUndo) {
        callbacks.recordMoveForSolver?.(def);
      }
      callbacks.onMoveCommitted?.(def);
    }

    function undoMoves() {
      if (S.layerAnim || S.moveQueue.length > 0 || S.moveHistory.length === 0) return;
      if (S.solutionSequenceLocked) return;
      const sel = document.getElementById('undoCount');
      const count = Math.min(S.moveHistory.length, Math.max(1, parseInt(sel ? sel.value : '1', 10) || 1));
      for (let i = 0; i < count; i++) {
        const last = S.moveHistory.pop();
        if (!last) break;
        const inverse = { axis: last.axis, layers: last.layers.slice(), dir: -last.dir, speed: 0.075, isUndo: true };
        S.moveQueue.push(inverse);
        callbacks.recordMoveForSolver?.(inverse);
      }
      S.assistedMoveCount = (S.assistedMoveCount || 0) + count;
      App.state.assistedMoveCount = S.assistedMoveCount;
      callbacks.onUndoUI?.();
    }

    function enqueueMove(code, fast = false) {
      const defs = getActiveMoveDefs();
      const def = defs[code];
      if (!def) return;
      S.moveQueue.push({ ...def, speed: fast ? 0.08 : 0.042 });
    }

    function isCubeCurrentlySolved() {
      const expectedPerFace = S.gridN * S.gridN;
      const isClassic = (S.cubeMode !== 'matrix4');
      for (let f = 0; f < 6; f++) {
        const faceStickers = [];
        for (const c of S.cubies) {
          if (c.stickers[f]) faceStickers.push(c.stickers[f]);
        }
        if (faceStickers.length !== expectedPerFace) return false;
        const uniqueColors = new Set(faceStickers.map(s => s.face));
        if (uniqueColors.size !== 1) return false;
        if (!isClassic) {
          const uniqueFruits = new Set(faceStickers.map(s => s.fruit));
          if (uniqueFruits.size !== 16) return false;
        }
      }
      if (!isClassic) {
        for (let axis = 0; axis < 3; axis++) {
          for (const coord of S.COORDS) {
            const ring = [];
            for (const c of S.cubies) {
              if (Math.abs(c.pos[axis] - coord) > 0.01) continue;
              for (const fStr in c.stickers) {
                const f = Number(fStr);
                if (FACE_NORMALS[f][axis] === 0) ring.push(c.stickers[f].fruit);
              }
            }
            if (new Set(ring).size !== 16) return false;
          }
        }
      }
      return true;
    }

    function startViewStep(step) {
      const fromMat = orthonormalizeMat(S.viewMat);
      const R = rotAxisMat(step.axis[0], step.axis[1], step.axis[2], step.angle);
      const toMat = orthonormalizeMat(mulMat(R, fromMat));
      S.viewRotAnim = {
        fromMat,
        toMat,
        axis: step.axis,
        angle: step.angle,
        progress: 0
      };
    }

    function enqueueViewTurn(axis, angle) {
      if (!S.viewRotAnim) {
        startViewStep({ axis, angle });
      } else {
        S.viewRotQueue.push({ axis, angle });
      }
    }

    function animateViewTo(nextMat) {
      const targetMat = orthonormalizeMat(nextMat);
      const curMat = orthonormalizeMat(getCurrentViewMat());
      const curT = [
        [curMat[0][0], curMat[1][0], curMat[2][0]],
        [curMat[0][1], curMat[1][1], curMat[2][1]],
        [curMat[0][2], curMat[1][2], curMat[2][2]]
      ];
      const deltaR = mulMat(targetMat, curT);
      const { axis, angle } = matToAxisAngle(deltaR);
      S.viewRotQueue = [];
      if (angle < 0.001) {
        S.viewMat = targetMat;
        S.viewRotAnim = null;
      } else {
        S.viewRotAnim = { fromMat: curMat, toMat: targetMat, axis, angle, progress: 0 };
      }
      callbacks.onViewLabelsUpdate?.(targetMat);
    }

    function getCurrentViewMat() {
      if (!S.viewRotAnim) return S.viewMat;
      const p = S.viewRotAnim.progress;
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const R = rotAxisMat(S.viewRotAnim.axis[0], S.viewRotAnim.axis[1], S.viewRotAnim.axis[2], S.viewRotAnim.angle * ease);
      return orthonormalizeMat(mulMat(R, S.viewRotAnim.fromMat));
    }

    function viewDown() {
      S.verticalPreviewDir = 'down';
      enqueueViewTurn(DIAG_H, Math.PI / 2);
      callbacks.onViewLabelsUpdate?.();
    }
    function viewUp() {
      S.verticalPreviewDir = 'up';
      enqueueViewTurn(DIAG_H, -Math.PI / 2);
      callbacks.onViewLabelsUpdate?.();
    }
    function viewLeft() {
      S.horizontalPreviewDir = 'left';
      enqueueViewTurn([0, 1, 0], Math.PI / 2);
      callbacks.onViewLabelsUpdate?.();
    }
    function viewRight() {
      S.horizontalPreviewDir = 'right';
      enqueueViewTurn([0, 1, 0], -Math.PI / 2);
      callbacks.onViewLabelsUpdate?.();
    }

    function getSelectedSlicesInfo(c, f, customOrientMat = null) {
      const n = FACE_NORMALS[f];
      const orientMat = customOrientMat || S.activeControlOrientMat || getCurrentViewMat();
      const pLocal = [c.pos[0] + 0.5 * n[0], c.pos[1] + 0.5 * n[1], c.pos[2] + 0.5 * n[2]];
      const candidates = [];
      for (let axis = 0; axis < 3; axis++) {
        if (Math.abs(n[axis]) > 0.5) continue;
        let tLocal;
        if (axis === 0) tLocal = [0, -pLocal[2], pLocal[1]];
        else if (axis === 1) tLocal = [pLocal[2], 0, -pLocal[0]];
        else tLocal = [-pLocal[1], pLocal[0], 0];
        const tView = applyMatVec(orientMat, tLocal);
        const screenDx = (tView[0] - tView[2]) * ISO_COS;
        const screenDy = (tView[0] + tView[2]) * ISO_SIN - tView[1];
        candidates.push({ axis, screenDx, screenDy });
      }
      if (candidates.length < 2) return null;
      const colCand = Math.abs(candidates[0].screenDy) >= Math.abs(candidates[1].screenDy) ? candidates[0] : candidates[1];
      const rowCand = (colCand === candidates[0]) ? candidates[1] : candidates[0];
      return {
        colAxis: colCand.axis,
        colCoord: Math.round(c.pos[colCand.axis] * 2) / 2,
        colScreenDy: colCand.screenDy,
        rowAxis: rowCand.axis,
        rowCoord: Math.round(c.pos[rowCand.axis] * 2) / 2,
        rowScreenDx: rowCand.screenDx
      };
    }

    function moveSelectedSlice(direction) {
      if (S.solutionSequenceLocked) return;
      if (!S.selectedTile || !S.selectedTile.cubie.stickers[S.selectedTile.face]) return;
      if (S.layerAnim || S.moveQueue.length > 0) return;

      const info = getSelectedSlicesInfo(S.selectedTile.cubie, S.selectedTile.face);
      if (!info) return;

      let axis, layerCoord, dir;
      if (direction === 'up' || direction === 'down') {
        axis = info.colAxis;
        layerCoord = info.colCoord;
        dir = (direction === 'up')
          ? (info.colScreenDy < 0 ? 1 : -1)
          : (info.colScreenDy > 0 ? 1 : -1);
      } else {
        axis = info.rowAxis;
        layerCoord = info.rowCoord;
        dir = (direction === 'right')
          ? (info.rowScreenDx > 0 ? 1 : -1)
          : (info.rowScreenDx < 0 ? 1 : -1);
      }

      if (S.assistSuggestionActive && S.suggestedMove) {
        const matches = (axis === S.suggestedMove.axis &&
          Math.abs(layerCoord - S.suggestedMove.layerCoord) < 0.01 &&
          dir === S.suggestedMove.dir);
        if (!matches) return;
        S.assistSuggestionActive = false;
        S.suggestedMove = null;
      }

      if (App.core.timer && !App.core.timer.isRunning() && !App.core.timer.isPaused()) {
        App.core.timer.setFinished(false);
        App.core.timer.startTimerNow();
      }
      S.canTriggerVictory = true;
      S.moveQueue.push({ axis, layers: [layerCoord], dir, speed: 0.042 });
    }

    function scrambleRandomly() {
      clearSolutionPlaybackState();
      if (App.core.timer) App.core.timer.setSolutionBarsVisibility(false, false);
      if (App.core.modals) App.core.modals.clearScrambleToast();
      S.moveHistory = [];
      S.solutionStack = [];
      S.playerMoveCount = 0;
      S.assistedMoveCount = 0;
      S.assistedStateSignatures = new Set();
      S.assistModeActive = false;
      S.assistSuggestionActive = false;
      S.suggestedMove = null;
      S.canTriggerVictory = true;
      App.state.playerMoveCount = 0;
      App.state.assistedMoveCount = 0;
      App.state.usedShowSolution = false;

      const defs = getActiveMoveDefs();
      const keys = Object.keys(defs);
      const sel = document.getElementById('scrambleCount');
      const rawVal = sel ? sel.value : '20';
      const turns = (rawVal === 'random')
        ? (S.lastScrambleTurns = nextFromBag(S.scrambleBagState, SCRAMBLE_PRESETS, S.lastScrambleTurns))
        : (parseInt(rawVal, 10) || 20);

      let lastAxis = -1;
      for (let i = 0; i < turns; i++) {
        let pick;
        do {
          pick = keys[Math.floor(Math.random() * keys.length)];
        } while (defs[pick].axis === lastAxis);
        lastAxis = defs[pick].axis;
        const def = defs[pick];
        if (App.core.timer) App.core.timer.setFinished(false);
        S.pendingScrambleStartTimer = true;
        S.moveQueue.push({ ...def, speed: 0.08, isScramble: true });
      }
      callbacks.onUndoUI?.();
      callbacks.onAssistUI?.();
    }

    function serializeState() {
      return {
        cubeMode: S.cubeMode,
        gridN: S.gridN,
        activeTopFace: S.activeTopFace,
        flipState: S.flipState,
        viewMat: S.viewMat.map(r => r.slice()),
        cubies: cloneRubikCubies(S.cubies),
        solutionStack: (S.solutionStack || []).map(m => ({
          axis: m.axis,
          layers: m.layers.slice(),
          dir: m.dir
        })),
        moveHistory: (S.moveHistory || []).map(m => ({
          axis: m.axis,
          layers: m.layers.slice(),
          dir: m.dir
        })),
        initialSnapshot: S.initialRubikSnapshot ? {
          cubies: cloneRubikCubies(S.initialRubikSnapshot.cubies),
          solutionStack: (S.initialRubikSnapshot.solutionStack || []).map(m => ({
            axis: m.axis,
            layers: m.layers.slice(),
            dir: m.dir
          })),
          activeTopFace: S.initialRubikSnapshot.activeTopFace,
          flipState: S.initialRubikSnapshot.flipState,
          viewMat: S.initialRubikSnapshot.viewMat.map(r => r.slice())
        } : null,
        playerMoveCount: Number(S.playerMoveCount) || 0,
        assistedMoveCount: Number(S.assistedMoveCount) || 0
      };
    }

    function deserializeState(r) {
      if (!r || typeof r !== 'object') return;
      clearSolutionPlaybackState();
      S.cubeMode = r.cubeMode || 'matrix4';
      S.rubikModeSelectorState = S.cubeMode;
      S.gridN = Number(r.gridN) || (S.cubeMode === 'classic2' ? 2 : (S.cubeMode === 'classic3' ? 3 : 4));
      S.COORDS = getCoordsForN(S.gridN);
      S.activeTopFace = Number(r.activeTopFace) || 0;
      S.flipState = Number(r.flipState) || 0;
      S.viewMat = Array.isArray(r.viewMat) ? r.viewMat.map(row => row.slice()) : [[1,0,0],[0,1,0],[0,0,1]];
      S.cubies = cloneRubikCubies(r.cubies || []);
      S.solutionStack = (r.solutionStack || []).map(m => ({ axis: m.axis, layers: m.layers.slice(), dir: m.dir }));
      S.moveHistory = (r.moveHistory || []).map(m => ({ axis: m.axis, layers: m.layers.slice(), dir: m.dir }));
      S.initialRubikSnapshot = r.initialSnapshot ? {
        cubies: cloneRubikCubies(r.initialSnapshot.cubies),
        solutionStack: (r.initialSnapshot.solutionStack || []).map(m => ({ axis: m.axis, layers: m.layers.slice(), dir: m.dir })),
        activeTopFace: r.initialSnapshot.activeTopFace,
        flipState: r.initialSnapshot.flipState,
        viewMat: r.initialSnapshot.viewMat.map(row => row.slice())
      } : null;
      S.playerMoveCount = Number(r.playerMoveCount) || 0;
      S.assistedMoveCount = Number(r.assistedMoveCount) || 0;
      S.selectedTile = null;
      S.layerAnim = null;
      S.moveQueue = [];
      App.state.cubeMode = S.cubeMode;
      App.state.playerMoveCount = S.playerMoveCount;
      App.state.assistedMoveCount = S.assistedMoveCount;

      if (App.core.themes) {
        App.core.themes.setFaceInfo(
          S.cubeMode === 'matrix4'
            ? App.core.themes.MATRIX_FACE_INFO
            : App.core.themes.CLASSIC_FACE_INFO
        );
        App.core.themes.buildSprites();
      }
      const modeSel = document.getElementById('gameModeSelect');
      if (modeSel) modeSel.value = S.cubeMode;
      callbacks.onAfterStateChange?.();
    }

    return {
      getCoordsForN,
      randomPermutation,
      pickRandomRubikMode,
      clearSolutionPlaybackState,
      cloneRubikCubies,
      captureInitialRubikSnapshot,
      getDominantColorOnFace,
      initSolved,
      getActiveMoveDefs,
      commitLayerMove,
      undoMoves,
      enqueueMove,
      isCubeCurrentlySolved,
      startViewStep,
      enqueueViewTurn,
      animateViewTo,
      getCurrentViewMat,
      viewDown,
      viewUp,
      viewLeft,
      viewRight,
      getSelectedSlicesInfo,
      moveSelectedSlice,
      scrambleRandomly,
      serializeState,
      deserializeState
    };
  }

  App.games.rubik = App.games.rubik || {};
  App.games.rubik.RUBIK_MODE_LIST = RUBIK_MODE_LIST;
  App.games.rubik.SOLVED_SUDOKU = SOLVED_SUDOKU;
  App.games.rubik.createState = createState;
  App.games.rubik.createEngine = createEngine;
})(window.GamesApp);
