/* ============================================================================
   GamesApp — Rubik Optimal Solver, Strict Assist & Step Explanations
   NOTE: Uses ONLY the prevailing pickRepresentativeTileForLayerMove (L10908).
   All solution step state is encapsulated inside module state `S.sol` (no window.__*).
   ============================================================================ */
((App) => {
  'use strict';

  function createSolver(S, api) {
    const { FACE_NORMALS, FACE_QUADS, CAM_DIR, ISO_COS, ISO_SIN, applyMatVec, rotateVec90, normalToFaceId } = App.games.rubik.math3d;
    const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang);
    const getTheme = () => (App.core.themes ? App.core.themes.getCurrentTheme() : App.state.currentTheme);
    const getItemDisplayName = (...args) => App.core.themes.getItemDisplayName(...args);
    const getSpriteImgHtml = (...args) => App.core.themes.getSpriteImgHtml(...args);
    const getFaceInfo = () => App.core.themes.getFaceInfo();

    function getCubeStateSignature() {
      const parts = [];
      for (const c of S.cubies) {
        const keys = Object.keys(c.stickers).sort();
        const stStr = keys.map(k => `${k}:${c.stickers[k].face}:${c.stickers[k].fruit}`).join(',');
        parts.push(`${c.pos[0]},${c.pos[1]},${c.pos[2]}[${stStr}]`);
      }
      parts.sort();
      return parts.join('|');
    }

    function areMovesOpposite(a, b) {
      if (!a || !b) return false;
      if (a.axis !== b.axis || a.dir !== -b.dir) return false;
      if (!Array.isArray(a.layers) || !Array.isArray(b.layers) || a.layers.length !== b.layers.length) return false;
      return a.layers.every((lv, idx) => Math.abs(lv - b.layers[idx]) < 0.01);
    }

    function areMovesSame(a, b) {
      if (!a || !b) return false;
      if (a.axis !== b.axis || a.dir !== b.dir) return false;
      if (!Array.isArray(a.layers) || !Array.isArray(b.layers) || a.layers.length !== b.layers.length) return false;
      return a.layers.every((lv, idx) => Math.abs(lv - b.layers[idx]) < 0.01);
    }

    function recordExecutedMoveForSolver(def) {
      if (!def || def.isAutoSolve || def.isSkipSolver) return;
      const layerCoord = (def.layers && def.layers.length) ? def.layers[0] : 0;
      const inverse = { axis: def.axis, layers: [layerCoord], dir: -def.dir };
      if (S.solutionStack.length > 0 && areMovesSame(S.solutionStack[S.solutionStack.length - 1], def)) {
        S.solutionStack.pop();
      } else {
        S.solutionStack.push(inverse);
      }
      if (S.solutionStack.length > 6 && S.solutionStack.length >= 2) {
        const n = S.solutionStack.length;
        if (areMovesOpposite(S.solutionStack[n - 1], S.solutionStack[n - 2])) {
          S.solutionStack.pop();
          S.solutionStack.pop();
        }
      }
    }

    function hasPendingMovesToSolve() {
      return !api.isCubeCurrentlySolved() && S.solutionStack.length > 0;
    }

    function updateAssistButtonState() {
      const btn = document.getElementById('btnAssist');
      if (!btn || App.state.activeGame !== 'rubik') return;
      const isEs = getLang() === 'es';
      const canAssist = hasPendingMovesToSolve() && !S.isShowingSolutionSequence;
      btn.disabled = !canAssist;
      btn.classList.toggle('active', Boolean(S.assistSuggestionActive));
      btn.textContent = S.assistSuggestionActive
        ? (isEs ? '🧭 Asistencia: ON' : '🧭 Assist: ON')
        : (isEs ? '🧭 Asistencia' : '🧭 Assist');
    }

    function computeOptimalNextMove() {
      if (!S.solutionStack.length) return null;
      const next = S.solutionStack[S.solutionStack.length - 1];
      const layerCoord = (next.layers && next.layers.length) ? next.layers[0] : 0;
      const rep = pickRepresentativeTileForLayerMove({ axis: next.axis, layers: [layerCoord], dir: next.dir });
      const moveSpec = {
        axis: next.axis,
        layerCoord,
        dir: next.dir,
        repCubie: rep ? rep.cubie : null,
        repFace: rep ? rep.face : 0
      };
      moveSpec.screenDir = resolveSuggestionScreenDirection(moveSpec);
      return moveSpec;
    }

    function resolveSuggestionScreenDirection(moveSpec, customOrientMat = null) {
      if (!moveSpec || !moveSpec.repCubie) return 'right';
      const info = api.getSelectedSlicesInfo(moveSpec.repCubie, moveSpec.repFace, customOrientMat);
      if (!info) return 'right';
      if (moveSpec.axis === info.colAxis) {
        const upDir = info.colScreenDy < 0 ? 1 : -1;
        return moveSpec.dir === upDir ? 'up' : 'down';
      }
      if (moveSpec.axis === info.rowAxis) {
        const rightDir = info.rowScreenDx > 0 ? 1 : -1;
        return moveSpec.dir === rightDir ? 'right' : 'left';
      }
      return 'right';
    }

    function openAssistModal(isRepeat = false) {
      const modal = document.getElementById('assistModal');
      if (!modal) return;
      const isEs = getLang() === 'es';
      S.currentPromptIsRepeat = Boolean(isRepeat);
      const titleEl = document.getElementById('assistModalTitle');
      const subEl = document.getElementById('assistModalSub');
      const yesBtn = document.getElementById('btnAssistYes');
      const noBtn = document.getElementById('btnAssistNo');
      if (titleEl) {
        titleEl.textContent = isRepeat
          ? (isEs ? '¿Repetir guía del movimiento?' : 'Repeat move guide?')
          : (isEs ? '¿Mostrar movimiento óptimo?' : 'Show optimal move?');
      }
      if (subEl) {
        subEl.textContent = isRepeat
          ? (isEs ? 'La capa del siguiente paso volverá a destacarse sin sumar otra asistencia.' : 'The optimal move layer will stay highlighted without counting an extra assist.')
          : (isEs ? 'Se destacará únicamente la fila o columna del siguiente paso óptimo.' : 'Only the optimal next move row or column will be highlighted.');
      }
      if (yesBtn) yesBtn.textContent = isEs ? 'Sí' : 'Yes';
      if (noBtn) noBtn.textContent = 'No';
      modal.classList.add('open');
      requestAnimationFrame(() => { if (yesBtn) yesBtn.focus(); });
    }

    function closeAssistModal() {
      const modal = document.getElementById('assistModal');
      if (modal) modal.classList.remove('open');
    }

    function activateSuggestedMove() {
      const move = computeOptimalNextMove();
      if (!move) {
        disableAssistMode();
        return;
      }
      S.assistModeActive = true;
      S.assistSuggestionActive = true;
      S.suggestedMove = move;
      const sig = getCubeStateSignature();
      if (!S.assistedStateSignatures.has(sig)) {
        S.assistedStateSignatures.add(sig);
        S.assistedMoveCount++;
        App.state.assistedMoveCount = S.assistedMoveCount;
      }
      if (move.repCubie) {
        S.selectedTile = { cubie: move.repCubie, face: move.repFace };
      }
      api.updateSelectionUI();
      updateAssistButtonState();
    }

    function disableAssistMode() {
      S.assistModeActive = false;
      S.assistSuggestionActive = false;
      S.suggestedMove = null;
      closeAssistModal();
      api.updateSelectionUI();
      updateAssistButtonState();
    }

  function computeLayerScreenDirection(def, orientMat, refPos = null) {
    if (!def) return null;
    const m = orientMat || S.activeControlOrientMat || api.getCurrentViewMat();

    const rep = (S.selectedTile && S.selectedTile.cubie && S.selectedTile.cubie.stickers[S.selectedTile.face])
      ? S.selectedTile
      : null;

    if (rep) {
      const info = api.getSelectedSlicesInfo(rep.cubie, rep.face, m);
      if (info) {
        if (info.colAxis === def.axis && Math.abs(info.colCoord - def.layers[0]) < 0.01) {
          const upDir = info.colScreenDy < 0 ? 1 : -1;
          return (def.dir === upDir) ? 'up' : 'down';
        }
        if (info.rowAxis === def.axis && Math.abs(info.rowCoord - def.layers[0]) < 0.01) {
          const rightDir = info.rowScreenDx > 0 ? 1 : -1;
          return (def.dir === rightDir) ? 'right' : 'left';
        }
      }
    }

    // Pick a front-facing sticker on the moving layer so the screen direction matches what the user sees
    let targetCubie = null;
    let targetFace = null;
    let bestDot = -1e9;
    for (const c of S.cubies) {
      if (!def.layers.some(l => Math.abs(c.pos[def.axis] - l) < 0.01)) continue;
      for (const fStr in c.stickers) {
        const f = Number(fStr);
        if (Math.abs(FACE_NORMALS[f][def.axis]) !== 0) continue;
        const vn = applyMatVec(m, FACE_NORMALS[f]);
        const dot = vn[0] * CAM_DIR[0] + vn[1] * CAM_DIR[1] + vn[2] * CAM_DIR[2];
        if (dot > bestDot) {
          bestDot = dot;
          targetCubie = c;
          targetFace = f;
        }
      }
    }

    if (targetCubie && targetFace !== null) {
      const n = FACE_NORMALS[targetFace];
      const pLocal = [
        targetCubie.pos[0] + 0.5 * n[0],
        targetCubie.pos[1] + 0.5 * n[1],
        targetCubie.pos[2] + 0.5 * n[2]
      ];
      let tLocal;
      if (def.axis === 0) tLocal = [0, -pLocal[2], pLocal[1]];
      else if (def.axis === 1) tLocal = [pLocal[2], 0, -pLocal[0]];
      else tLocal = [-pLocal[1], pLocal[0], 0];

      const dispLocal = [def.dir * tLocal[0], def.dir * tLocal[1], def.dir * tLocal[2]];
      const dispView = applyMatVec(m, dispLocal);
      const dx = (dispView[0] - dispView[2]) * ISO_COS;
      const dy = (dispView[0] + dispView[2]) * ISO_SIN - dispView[1];
      if (Math.abs(dy) > Math.abs(dx)) {
        return dy <= 0 ? 'up' : 'down';
      }
      return dx >= 0 ? 'right' : 'left';
    }

    return def.dir > 0 ? 'up' : 'down';
  }

  function getMoveScreenDirectionForTile(def, rep) {
    if (!def) return null;
    const orientMat = S.activeControlOrientMat || api.getCurrentViewMat();
    const refPos = (rep && rep.cubie && Array.isArray(rep.cubie.pos)) ? rep.cubie.pos : null;
    return computeLayerScreenDirection(def, orientMat, refPos);
  }

  function getCenterCubeFaceMap(orientMat) {
    const m = orientMat || api.getCurrentViewMat();
    const normals = [0, 1, 2, 3, 4, 5].map(f => ({
      f,
      vn: applyMatVec(m, FACE_NORMALS[f])
    }));

    // Definición de caras basada estrictamente en el cubo central isométrico:
    // - Superior: mayor componente vertical +Y
    const topObj = normals.slice().sort((a, b) => b.vn[1] - a.vn[1])[0];
    // - Baja: menor componente vertical -Y (opuesta a la superior)
    const bottomObj = normals.slice().sort((a, b) => a.vn[1] - b.vn[1])[0];

    const remaining = normals.filter(x => x.f !== topObj.f && x.f !== bottomObj.f);
    // En proyección isométrica sx = (vx - vz)*cos(30):
    // Las caras visibles en el frente del cubo central tienen proyección hacia la cámara (vn · CAM_DIR > 0):
    // - Izquierda (frontal izquierda): menor proyección horizontal (vx - vz) entre las caras visibles
    // - Derecha (frontal derecha): mayor proyección horizontal (vx - vz) entre las caras visibles
    const visibleSides = remaining.filter(x => {
      const dot = x.vn[0] * CAM_DIR[0] + x.vn[1] * CAM_DIR[1] + x.vn[2] * CAM_DIR[2];
      return dot > 0.02;
    });
    const sortedAllSides = remaining.slice().sort((a, b) => (a.vn[0] - a.vn[2]) - (b.vn[0] - b.vn[2]));
    const leftObj = (visibleSides.length >= 2
      ? visibleSides.slice().sort((a, b) => (a.vn[0] - a.vn[2]) - (b.vn[0] - b.vn[2]))[0]
      : sortedAllSides[0]);
    const rightObj = (visibleSides.length >= 2
      ? visibleSides.slice().sort((a, b) => (a.vn[0] - a.vn[2]) - (b.vn[0] - b.vn[2]))[visibleSides.length - 1]
      : sortedAllSides[sortedAllSides.length - 1]);

    // Las otras 2 caras no visibles al frente en el cubo central:
    const restTwo = remaining.filter(x => (!leftObj || x.f !== leftObj.f) && (!rightObj || x.f !== rightObj.f));
    const backLeftObj = restTwo[0] || sortedAllSides[0];
    const backRightObj = restTwo[1] || restTwo[0] || sortedAllSides[sortedAllSides.length - 1];

    const faceToEs = new Map();
    const faceToEn = new Map();
    if (topObj)       { faceToEs.set(topObj.f, 'cara superior');            faceToEn.set(topObj.f, 'top face'); }
    if (bottomObj)    { faceToEs.set(bottomObj.f, 'cara baja');               faceToEn.set(bottomObj.f, 'bottom face'); }
    if (leftObj)      { faceToEs.set(leftObj.f, 'cara izquierda');          faceToEn.set(leftObj.f, 'left face'); }
    if (rightObj)     { faceToEs.set(rightObj.f, 'cara derecha');            faceToEn.set(rightObj.f, 'right face'); }
    if (backLeftObj)  { faceToEs.set(backLeftObj.f, 'cara trasera izq.');   faceToEn.set(backLeftObj.f, 'back-left face'); }
    if (backRightObj) { faceToEs.set(backRightObj.f, 'cara trasera der.');  faceToEn.set(backRightObj.f, 'back-right face'); }

    return {
      topFace: topObj ? topObj.f : 0,
      bottomFace: bottomObj ? bottomObj.f : 1,
      leftFace: leftObj ? leftObj.f : 2,
      rightFace: rightObj ? rightObj.f : 3,
      backLeftFace: backLeftObj ? backLeftObj.f : 5,
      backRightFace: backRightObj ? backRightObj.f : 2,
      faceToEs,
      faceToEn
    };
  }

  function getFaceViewName(faceId, faceMap, isEs) {
    if (faceMap) {
      if (faceId === faceMap.topFace) return isEs ? 'superior' : 'top';
      if (faceId === faceMap.bottomFace) return isEs ? 'inferior' : 'bottom';
      if (faceId === faceMap.leftFace) return isEs ? 'izquierda' : 'left';
      if (faceId === faceMap.rightFace) return isEs ? 'derecha' : 'right';
    }
    const fallbackEs = ['superior', 'inferior', 'izquierda', 'derecha', 'frontal', 'trasera'];
    const fallbackEn = ['top', 'bottom', 'left', 'right', 'front', 'back'];
    return isEs ? (fallbackEs[faceId] || `cara ${faceId + 1}`) : (fallbackEn[faceId] || `face ${faceId + 1}`);
  }

  function pickRepresentativeTileForLayerMove(def) {
    if (!def || !Array.isArray(S.cubies) || S.cubies.length === 0) return null;
    const orientMat = S.activeControlOrientMat || api.getCurrentViewMat();
    const faceMap = getCenterCubeFaceMap(orientMat);

    // Preferir primero casillas de la capa en movimiento que estén en una cara visible
    // (superior, baja, izquierda o derecha) para que la instrucción siempre nombre una cara visible
    let bestVisible = null;
    let bestVisibleScore = -1e9;
    let bestAny = null;
    let bestAnyScore = -1e9;

    for (const c of S.cubies) {
      if (!def.layers.some(l => Math.abs(c.pos[def.axis] - l) < 0.01)) continue;
      for (const fStr in c.stickers) {
        const f = Number(fStr);
        if (Math.abs(FACE_NORMALS[f][def.axis]) !== 0) continue;
        const vn = applyMatVec(orientMat, FACE_NORMALS[f]);
        const dot = vn[0] * CAM_DIR[0] + vn[1] * CAM_DIR[1] + vn[2] * CAM_DIR[2];

        const quad = FACE_QUADS[f];
        let depthSum = 0;
        for (let k = 0; k < 4; k++) {
          const vp = applyMatVec(orientMat, [
            c.pos[0] + quad[k][0],
            c.pos[1] + quad[k][1],
            c.pos[2] + quad[k][2]
          ]);
          depthSum += vp[0] + vp[1] + vp[2];
        }
        const avgDepth = depthSum / 4;
        const score = dot * 10 + avgDepth;

        if (score > bestAnyScore) {
          bestAnyScore = score;
          bestAny = { cubie: c, face: f };
        }

        const isFrontVisibleFace = (f === faceMap.topFace || f === faceMap.leftFace || f === faceMap.rightFace);
        if (dot > 0.02 && isFrontVisibleFace && score > bestVisibleScore) {
          bestVisibleScore = score;
          bestVisible = { cubie: c, face: f };
        }
      }
    }

    if (bestVisible) return bestVisible;
    if (bestAny) return bestAny;

    for (const c of S.cubies) {
      if (def.layers.some(l => Math.abs(c.pos[def.axis] - l) < 0.01)) {
        const keys = Object.keys(c.stickers);
        if (keys.length > 0) return { cubie: c, face: Number(keys[0]) };
      }
    }
    return null;
  }

  function buildRubikTurnReason(def) {
    const isEs = getLang() === 'es';
    const orientMat = S.activeControlOrientMat || api.getCurrentViewMat();
    const faceMap = getCenterCubeFaceMap(orientMat);
    const rep = (S.selectedTile && S.selectedTile.cubie && S.selectedTile.cubie.stickers[S.selectedTile.face])
      ? S.selectedTile
      : pickRepresentativeTileForLayerMove(def);

    let dirScreen = getMoveScreenDirectionForTile(def, rep);
    if (!dirScreen) {
      const vis = resolveSuggestionScreenDirection({ axis: def.axis, layerCoord: def.layers[0], dir: def.dir }, orientMat);
      dirScreen = vis ? vis.screenDir : (def.dir > 0 ? 'right' : 'left');
    }

    const dirPhraseEs = {
      up: 'posición arriba usando flecha azul [[DIR:up:#0284c7:⬆]]',
      down: 'posición abajo usando flecha morada [[DIR:down:#7c3aed:⬇]]',
      left: 'posición izquierda usando flecha verde [[DIR:left:#059669:⬅]]',
      right: 'posición derecha usando flecha naranja [[DIR:right:#f97316:➡]]'
    }[dirScreen] || 'posición arriba usando flecha azul [[DIR:up:#0284c7:⬆]]';

    const dirPhraseEn = {
      up: 'up position using blue arrow [[DIR:up:#0284c7:⬆]]',
      down: 'down position using purple arrow [[DIR:down:#7c3aed:⬇]]',
      left: 'left position using green arrow [[DIR:left:#059669:⬅]]',
      right: 'right position using orange arrow [[DIR:right:#f97316:➡]]'
    }[dirScreen] || 'up position using blue arrow [[DIR:up:#0284c7:⬆]]';

    const shortColorNamesEs = ['rosa', 'lila', 'verde menta', 'azul', 'amarillo', 'naranja'];
    const shortColorNamesEn = ['pink', 'lavender', 'mint', 'blue', 'yellow', 'orange'];
    const classicNamesEs = ['blanco', 'amarillo', 'naranja', 'rojo', 'verde', 'azul'];
    const classicNamesEn = ['white', 'yellow', 'orange', 'red', 'green', 'blue'];

    const getShortColor = (colorId) => {
      if (S.cubeMode !== 'matrix4') {
        return isEs ? (classicNamesEs[colorId] || '') : (classicNamesEn[colorId] || '');
      }
      return isEs ? (shortColorNamesEs[colorId] || '') : (shortColorNamesEn[colorId] || '');
    };

    const simPos = new Map();
    const simStickers = new Map();
    for (let idx = 0; idx < S.cubies.length; idx++) {
      const c = S.cubies[idx];
      simPos.set(idx, c.pos.slice());
      const copySt = {};
      for (const fStr in c.stickers) {
        copySt[fStr] = { ...c.stickers[fStr] };
      }
      simStickers.set(idx, copySt);
    }

    const beforeFaceStickers = new Map();
    const afterFaceStickers = new Map();

    const gridN = S.gridN;
    const getFaceMatrixArr = (posMap, stMap, f) => {
      const arr = Array(gridN * gridN).fill(null);
      const halfOffset = (gridN - 1) / 2;
      const last = gridN - 1;
      for (let idx = 0; idx < S.cubies.length; idx++) {
        const p = posMap.get(idx);
        const st = stMap.get(idx)[f];
        if (!st) continue;
        const ix = Math.round(p[0] + halfOffset);
        const iy = Math.round(p[1] + halfOffset);
        const iz = Math.round(p[2] + halfOffset);
        if (f === 0) arr[iz * gridN + ix] = st;
        else if (f === 1) arr[(last - iz) * gridN + ix] = st;
        else if (f === 2) arr[(last - iy) * gridN + iz] = st;
        else if (f === 3) arr[(last - iy) * gridN + (last - iz)] = st;
        else if (f === 4) arr[(last - iy) * gridN + ix] = st;
        else if (f === 5) arr[(last - iy) * gridN + (last - ix)] = st;
      }
      return arr;
    };

    const countFaceDuplicates = (arr) => {
      let dupCount = 0;
      const dupFruitSet = new Set();
      for (let r = 0; r < gridN; r++) {
        const counts = new Map();
        for (let c = 0; c < gridN; c++) {
          const st = arr[r * gridN + c];
          if (st && st.fruit !== null && st.fruit !== undefined) {
            counts.set(st.fruit, (counts.get(st.fruit) || 0) + 1);
          }
        }
        for (const [fr, cnt] of counts.entries()) {
          if (cnt > 1) {
            dupCount += (cnt - 1);
            dupFruitSet.add(fr);
          }
        }
      }
      for (let c = 0; c < gridN; c++) {
        const counts = new Map();
        for (let r = 0; r < gridN; r++) {
          const st = arr[r * gridN + c];
          if (st && st.fruit !== null && st.fruit !== undefined) {
            counts.set(st.fruit, (counts.get(st.fruit) || 0) + 1);
          }
        }
        for (const [fr, cnt] of counts.entries()) {
          if (cnt > 1) {
            dupCount += (cnt - 1);
            dupFruitSet.add(fr);
          }
        }
      }
      return { dupCount, dupFruits: Array.from(dupFruitSet) };
    };

    const countSameColorMatches = (arr) => {
      const counts = new Map();
      for (const st of arr) {
        if (!st) continue;
        counts.set(st.face, (counts.get(st.face) || 0) + 1);
      }
      let best = 0;
      for (const v of counts.values()) {
        if (v > best) best = v;
      }
      return best;
    };

    for (let f = 0; f < 6; f++) {
      beforeFaceStickers.set(f, getFaceMatrixArr(simPos, simStickers, f));
    }

    for (let idx = 0; idx < S.cubies.length; idx++) {
      const p = simPos.get(idx);
      if (def.layers.some(l => Math.abs(p[def.axis] - l) < 0.01)) {
        const np = rotateVec90(p, def.axis, def.dir).map(v => Math.round(v * 2) / 2);
        simPos.set(idx, np);
        const curSt = simStickers.get(idx);
        const nextSt = {};
        for (const fStr in curSt) {
          const f = Number(fStr);
          const nn = rotateVec90(FACE_NORMALS[f], def.axis, def.dir);
          nextSt[normalToFaceId(nn)] = curSt[f];
        }
        simStickers.set(idx, nextSt);
      }
    }

    for (let f = 0; f < 6; f++) {
      afterFaceStickers.set(f, getFaceMatrixArr(simPos, simStickers, f));
    }

    const removedDetailsEs = [];
    const removedDetailsEn = [];
    const gainedFacesEs = [];
    const gainedFacesEn = [];

    for (let f = 0; f < 6; f++) {
      const vName = getFaceViewName(f, faceMap, isEs);
      const bArr = beforeFaceStickers.get(f);
      const aArr = afterFaceStickers.get(f);
      if (S.cubeMode === 'matrix4') {
        const bDup = countFaceDuplicates(bArr);
        const aDup = countFaceDuplicates(aArr);
        if (aDup.dupCount < bDup.dupCount) {
          const removedFruits = bDup.dupFruits.filter(fr => !aDup.dupFruits.includes(fr));
          const listToShow = removedFruits.length > 0 ? removedFruits : bDup.dupFruits;
          const itemsTagList = listToShow.map(fr => `[[SPR:${fr}:]]`);
          if (itemsTagList.length > 0) {
            removedDetailsEs.push(`${itemsTagList.join(', ')} en ${vName}`);
            removedDetailsEn.push(`${itemsTagList.join(', ')} on ${vName}`);
          } else {
            removedDetailsEs.push(`repetidos en ${vName}`);
            removedDetailsEn.push(`duplicates on ${vName}`);
          }
        }
      }
      const bCol = countSameColorMatches(bArr);
      const aCol = countSameColorMatches(aArr);
      if (aCol > bCol) {
        gainedFacesEs.push(vName);
        gainedFacesEn.push(vName);
      }
    }

    const reasonEs = removedDetailsEs.length > 0
      ? `porque quita ${removedDetailsEs.join(' y ')}`
      : (gainedFacesEs.length > 0
          ? `porque junta colores en ${gainedFacesEs.join(', ')}`
          : `porque avanza un paso hacia la solución`);

    const reasonEn = removedDetailsEn.length > 0
      ? `because it removes ${removedDetailsEn.join(' and ')}`
      : (gainedFacesEn.length > 0
          ? `because it groups matching colors on ${gainedFacesEn.join(', ')}`
          : `because it moves one step closer to solved`);

    let selFaceView = null;
    let selSymbolTag = '';
    let selColorShort = '';
    if (rep && rep.cubie && rep.cubie.stickers[rep.face]) {
      const st = rep.cubie.stickers[rep.face];
      selFaceView = getFaceViewName(rep.face, faceMap, isEs);
      selColorShort = getShortColor(st.face);
      if (S.cubeMode === 'matrix4' && st.fruit !== null && st.fruit !== undefined) {
        selSymbolTag = `[[SPR:${st.fruit}:]]`;
      } else {
        selSymbolTag = selColorShort;
      }
    }

    const stepNum = Math.max(1, (S.sol.stepIndex || 1));
    const totalSteps = Math.max(stepNum, (S.sol.totalSteps || stepNum));
    const prefix = `${stepNum}/${totalSteps}. `;

    let line1;
    if (S.cubeMode === 'matrix4') {
      line1 = isEs
        ? `${prefix}Selecciona ${selSymbolTag} en la cara ${selFaceView || ''} y gira hacia ${dirPhraseEs} (${reasonEs}).`
        : `${prefix}Select ${selSymbolTag} on the ${selFaceView || ''} face and turn to ${dirPhraseEn} (${reasonEn}).`;
    } else {
      line1 = isEs
        ? `${prefix}Selecciona la ficha ${selColorShort} en la cara ${selFaceView || ''} y gira hacia ${dirPhraseEs} (${reasonEs}).`
        : `${prefix}Select the ${selColorShort} piece on the ${selFaceView || ''} face and turn to ${dirPhraseEn} (${reasonEn}).`;
    }

    const col2Title = isEs ? '2. Junta:' : '2. Joins:';
    const col3Title = isEs ? '3. Sin repetir:' : '3. Unique:';
    const col4Title = isEs ? '4. Repetidos:' : '4. Repeated:';

    const joinedLines = [];
    for (let f = 0; f < 6; f++) {
      const vName = getFaceViewName(f, faceMap, isEs);
      const bArr = beforeFaceStickers.get(f);
      const aArr = afterFaceStickers.get(f);
      const bCol = countSameColorMatches(bArr);
      const aCol = countSameColorMatches(aArr);
      const colName = getShortColor(f);
      if (aCol > bCol) {
        joinedLines.push(isEs ? `- ${vName}: +${aCol - bCol} ${colName} (${aCol}/${gridN * gridN})` : `- ${vName}: +${aCol - bCol} ${colName} (${aCol}/${gridN * gridN})`);
      } else if (aCol < bCol) {
        joinedLines.push(isEs ? `- ${vName}: ${aCol - bCol} ${colName} (${aCol}/${gridN * gridN})` : `- ${vName}: ${aCol - bCol} ${colName} (${aCol}/${gridN * gridN})`);
      }
    }
    const col2Body = joinedLines.length > 0
      ? joinedLines.join('\n')
      : (isEs ? '- Sin cambios de color en este giro' : '- No color match change on this turn');

    const uniqueLines = [];
    const repeatedLines = [];
    if (S.cubeMode === 'matrix4') {
      for (let f = 0; f < 6; f++) {
        const vName = getFaceViewName(f, faceMap, isEs);
        const aArr = afterFaceStickers.get(f);
        const counts = new Map();
        for (const st of aArr) {
          if (st && st.fruit !== null && st.fruit !== undefined) {
            counts.set(st.fruit, (counts.get(st.fruit) || 0) + 1);
          }
        }
        const uniqTags = [];
        const repTags = [];
        for (const [fr, cnt] of counts.entries()) {
          const itemLabel = getItemDisplayName(getTheme(), fr, isEs);
          if (cnt === 1) uniqTags.push(`[[SPR:${fr}:]]`);
          else if (cnt > 1) repTags.push(`[[SPR:${fr}:×${cnt}]]`);
        }
        uniqueLines.push(`- ${vName} (${uniqTags.length}/16): ${uniqTags.length > 0 ? uniqTags.join(' ') : (isEs ? 'ninguno' : 'none')}`);
        repeatedLines.push(`- ${vName}: ${repTags.length > 0 ? repTags.join(' ') : (isEs ? 'sin repetidos' : 'none')}`);
      }
    }

    const col3Body = uniqueLines.length > 0 ? uniqueLines.join('\n') : (isEs ? '- Modo clásico (sin símbolos)' : '- Classic mode (no symbols)');
    const col4Body = repeatedLines.length > 0 ? repeatedLines.join('\n') : (isEs ? '- Modo clásico (sin repetidos)' : '- Classic mode (no duplicates)');

    return `${line1}\n${col2Title}\n${col2Body}\n${col3Title}\n${col3Body}\n${col4Title}\n${col4Body}`;
  }

    return {
      getCubeStateSignature,
      areMovesOpposite,
      areMovesSame,
      recordExecutedMoveForSolver,
      hasPendingMovesToSolve,
      updateAssistButtonState,
      computeOptimalNextMove,
      resolveSuggestionScreenDirection,
      openAssistModal,
      closeAssistModal,
      activateSuggestedMove,
      disableAssistMode,
      computeLayerScreenDirection,
      getMoveScreenDirectionForTile,
      getCenterCubeFaceMap,
      getFaceViewName,
      pickRepresentativeTileForLayerMove,
      buildRubikTurnReason
    };
  }

  App.games.rubik = App.games.rubik || {};
  App.games.rubik.createSolver = createSolver;
})(window.GamesApp);
