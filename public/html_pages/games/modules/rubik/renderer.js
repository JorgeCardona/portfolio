/* ============================================================================
   GamesApp — Rubik Isometric 3D Renderer, Views Panel & Cancelable RAF Loop
   Extracted verbatim from public/html_pages/rubik_matrix.html (100% fidelity)
   ============================================================================ */
((App) => {
  'use strict';

  function createRenderer(S, engine, solver) {
    const math = App.games.rubik.math3d;
    const {
      DIAG_H, CAM_DIR, FACE_NORMALS, FACE_QUADS,
      mulMat, rotAxisMat, applyMatVec, orthonormalizeMat, projectIso, drawTexturedQuad
    } = math;
    const t = () => (App.core.i18n ? App.core.i18n.t() : {});
    const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang);
    const getFaceInfo = () => App.core.themes.getFaceInfo();
    const getActiveItems = () => App.core.themes.getActiveItems();
    const getBgSprites = () => App.core.themes.bgSprites;
    const getIconSprites = () => App.core.themes.iconSprites;

    const LEFT_REL = rotAxisMat(0, 1, 0, Math.PI);
    const RIGHT_REL = rotAxisMat(DIAG_H[0], DIAG_H[1], DIAG_H[2], Math.PI);

    let rafId = null;
    let running = false;

    function getOrderedFaces() {
      const order = [];
      for (let i = 0; i < 6; i++) order.push((S.activeTopFace + i) % 6);
      return order;
    }

    function renderViewsOrder() {
      const facesRow = document.getElementById('viewsFacesRow') || document.getElementById('viewsFacesCluster');
      if (!facesRow) return;
      const ordered = getOrderedFaces();
      const tr = t();
      const FACE_INFO = getFaceInfo();
      ordered.forEach((f, idx) => {
        const card = document.getElementById('faceCard_' + f);
        const lbl = document.getElementById('faceCardLabel_' + f);
        if (!card || !lbl) return;
        facesRow.appendChild(card);
        const isFirstTop = (idx === 0);
        card.classList.toggle('active-top', isFirstTop);
        const rawFace = (tr.faces && tr.faces[f]) || (FACE_INFO[f] && FACE_INFO[f].name) || '';
        const facePart = rawFace.includes('·') ? rawFace.split('·')[1].trim() : rawFace;
        lbl.textContent = isFirstTop ? (tr.topStar ? tr.topStar(facePart) : `1 · ★ ${facePart}`) : `${idx + 1} · ${facePart}`;
      });
    }

    function getStepMat(axis, angle, presses) {
      let mat = orthonormalizeMat(engine.getCurrentViewMat());
      const stepRot = rotAxisMat(axis[0], axis[1], axis[2], angle);
      const n = Math.max(0, Math.min(3, presses));
      for (let i = 0; i < n; i++) mat = orthonormalizeMat(mulMat(stepRot, mat));
      return mat;
    }

    function getVerticalStepMat(presses) {
      return S.verticalPreviewDir === 'up'
        ? getStepMat(DIAG_H, -Math.PI / 2, presses)
        : getStepMat(DIAG_H, Math.PI / 2, presses);
    }

    function getHorizontalStepMat(presses) {
      return S.horizontalPreviewDir === 'left'
        ? getStepMat([0, 1, 0], Math.PI / 2, presses)
        : getStepMat([0, 1, 0], -Math.PI / 2, presses);
    }

    function applyVerticalPressStep(presses) {
      S.activePreviewSelection = { kind: S.verticalPreviewDir, step: presses };
      engine.animateViewTo(getVerticalStepMat(presses));
      updateCenterModeCardsUI();
      renderViewsOrder();
    }

    function applyHorizontalPressStep(presses) {
      S.activePreviewSelection = { kind: S.horizontalPreviewDir, step: presses };
      engine.animateViewTo(getHorizontalStepMat(presses));
      updateCenterModeCardsUI();
      renderViewsOrder();
    }

    function updateCenterModeCardsUI() {
      const isEs = getLang() === 'es';
      const vWord = S.verticalPreviewDir === 'up' ? (isEs ? 'Arriba' : 'Up') : (isEs ? 'Abajo' : 'Down');
      const hWord = S.horizontalPreviewDir === 'left' ? (isEs ? 'Izquierda' : 'Left') : (isEs ? 'Derecha' : 'Right');
      const rDown = document.getElementById('radioVertDown');
      const rUp = document.getElementById('radioVertUp');
      const rLeft = document.getElementById('radioHorizLeft');
      const rRight = document.getElementById('radioHorizRight');
      if (rDown) rDown.checked = (S.verticalPreviewDir === 'down');
      if (rUp) rUp.checked = (S.verticalPreviewDir === 'up');
      if (rLeft) rLeft.checked = (S.horizontalPreviewDir === 'left');
      if (rRight) rRight.checked = (S.horizontalPreviewDir === 'right');

      const isCompact = window.innerWidth <= 900;
      for (let s = 1; s <= 3; s++) {
        const dCard = document.getElementById('downPreviewCard_' + s);
        const dLbl = document.getElementById('downPreviewLabel_' + s);
        if (dCard) dCard.classList.toggle('active-mode', S.activePreviewSelection.kind === S.verticalPreviewDir && S.activePreviewSelection.step === s);
        if (dLbl) {
          const fullTxt = isEs ? `${s}× ${vWord} (${s} ${s === 1 ? 'vez' : 'veces'})` : `${s}× ${vWord} (${s} ${s === 1 ? 'press' : 'presses'})`;
          dLbl.textContent = isCompact ? `${s}× ${vWord}` : fullTxt;
          dLbl.title = fullTxt;
        }
        const rCard = document.getElementById('rightPreviewCard_' + s);
        const rLbl = document.getElementById('rightPreviewLabel_' + s);
        if (rCard) rCard.classList.toggle('active-mode', S.activePreviewSelection.kind === S.horizontalPreviewDir && S.activePreviewSelection.step === s);
        if (rLbl) {
          const fullTxt = isEs ? `${s}× ${hWord} (${s} ${s === 1 ? 'vez' : 'veces'})` : `${s}× ${hWord} (${s} ${s === 1 ? 'press' : 'presses'})`;
          rLbl.textContent = isCompact ? `${s}× ${hWord}` : fullTxt;
          rLbl.title = fullTxt;
        }
      }
    }

    function renderViewsPreviewCubes() {
      for (let s = 1; s <= 3; s++) {
        const dCv = document.getElementById('previewDownCanvas_' + s);
        if (dCv) renderCube(dCv, getVerticalStepMat(s), 0.96, false);
        const rCv = document.getElementById('previewRightCanvas_' + s);
        if (rCv) renderCube(rCv, getHorizontalStepMat(s), 0.96, false);
      }
    }

    function bringFaceToTop(faceId) {
      const targetMats = {
        0: [[1,0,0],[0,1,0],[0,0,1]],
        1: [[1,0,0],[0,-1,0],[0,0,-1]],
        2: [[0,1,0],[-1,0,0],[0,0,1]],
        3: [[0,-1,0],[1,0,0],[0,0,1]],
        4: [[1,0,0],[0,0,1],[0,-1,0]],
        5: [[1,0,0],[0,0,-1],[0,1,0]]
      };
      S.activeTopFace = faceId;
      S.flipState = (faceId === 1) ? 1 : 0;
      engine.animateViewTo(targetMats[faceId]);
      renderViewsOrder();
    }

    function buildMiniViewsDOM() {
      const panel = document.getElementById('viewsPanel');
      if (!panel) return;
      panel.innerHTML = '';

      const leftCluster = document.createElement('div');
      leftCluster.className = 'views-cluster';
      leftCluster.id = 'viewsLeftCluster';
      const vertRadioBox = document.createElement('div');
      vertRadioBox.className = 'dir-radio-group';
      vertRadioBox.innerHTML = `
        <label><input type="radio" name="vertDirRadio" id="radioVertDown" value="down" ${S.verticalPreviewDir === 'down' ? 'checked' : ''}> Down</label>
        <label><input type="radio" name="vertDirRadio" id="radioVertUp" value="up" ${S.verticalPreviewDir === 'up' ? 'checked' : ''}> Up</label>
      `;
      vertRadioBox.addEventListener('change', (e) => {
        if (e.target && e.target.name === 'vertDirRadio') {
          S.verticalPreviewDir = e.target.value;
          updateCenterModeCardsUI();
          renderViewsPreviewCubes();
        }
      });
      leftCluster.appendChild(vertRadioBox);
      const leftCardsRow = document.createElement('div');
      leftCardsRow.className = 'views-cluster-row';
      for (let s = 1; s <= 3; s++) {
        const card = document.createElement('div');
        card.className = 'center-mode-card' + (s === 1 ? ' active-mode' : '');
        card.id = 'downPreviewCard_' + s;
        card.addEventListener('click', () => applyVerticalPressStep(s));
        const lbl = document.createElement('div');
        lbl.className = 'center-mode-label';
        lbl.id = 'downPreviewLabel_' + s;
        const cv = document.createElement('canvas');
        cv.className = 'center-preview-canvas';
        cv.id = 'previewDownCanvas_' + s;
        cv.width = 112;
        cv.height = 112;
        card.appendChild(lbl);
        card.appendChild(cv);
        leftCardsRow.appendChild(card);
      }
      leftCluster.appendChild(leftCardsRow);
      panel.appendChild(leftCluster);

      const facesCluster = document.createElement('div');
      facesCluster.className = 'views-cluster';
      facesCluster.id = 'viewsFacesCluster';
      const facesRow = document.createElement('div');
      facesRow.className = 'views-cluster-row';
      facesRow.id = 'viewsFacesRow';
      const FACE_INFO = getFaceInfo();
      for (let f = 0; f < 6; f++) {
        const card = document.createElement('div');
        card.className = 'face-card';
        card.id = 'faceCard_' + f;
        card.addEventListener('click', () => bringFaceToTop(f));
        const lbl = document.createElement('div');
        lbl.className = 'face-card-label';
        lbl.id = 'faceCardLabel_' + f;
        lbl.textContent = (t().faces && t().faces[f]) || (FACE_INFO[f] && FACE_INFO[f].name) || '';
        const grid = document.createElement('div');
        grid.className = 'mini-grid';
        grid.id = 'miniGrid_' + f;
        for (let i = 0; i < S.gridN * S.gridN; i++) {
          const cell = document.createElement('div');
          cell.className = 'mini-cell';
          grid.appendChild(cell);
        }
        card.appendChild(lbl);
        card.appendChild(grid);
        facesRow.appendChild(card);
      }
      facesCluster.appendChild(facesRow);
      panel.appendChild(facesCluster);

      const rightCluster = document.createElement('div');
      rightCluster.className = 'views-cluster';
      rightCluster.id = 'viewsRightCluster';
      const horizRadioBox = document.createElement('div');
      horizRadioBox.className = 'dir-radio-group';
      horizRadioBox.innerHTML = `
        <label><input type="radio" name="horizDirRadio" id="radioHorizLeft" value="left" ${S.horizontalPreviewDir === 'left' ? 'checked' : ''}> Left</label>
        <label><input type="radio" name="horizDirRadio" id="radioHorizRight" value="right" ${S.horizontalPreviewDir === 'right' ? 'checked' : ''}> Right</label>
      `;
      horizRadioBox.addEventListener('change', (e) => {
        if (e.target && e.target.name === 'horizDirRadio') {
          S.horizontalPreviewDir = e.target.value;
          updateCenterModeCardsUI();
          renderViewsPreviewCubes();
        }
      });
      rightCluster.appendChild(horizRadioBox);
      const rightCardsRow = document.createElement('div');
      rightCardsRow.className = 'views-cluster-row';
      for (let s = 1; s <= 3; s++) {
        const card = document.createElement('div');
        card.className = 'center-mode-card opposite-mode';
        card.id = 'rightPreviewCard_' + s;
        card.addEventListener('click', () => applyHorizontalPressStep(s));
        const lbl = document.createElement('div');
        lbl.className = 'center-mode-label';
        lbl.id = 'rightPreviewLabel_' + s;
        const cv = document.createElement('canvas');
        cv.className = 'center-preview-canvas';
        cv.id = 'previewRightCanvas_' + s;
        cv.width = 112;
        cv.height = 112;
        card.appendChild(lbl);
        card.appendChild(cv);
        rightCardsRow.appendChild(card);
      }
      rightCluster.appendChild(rightCardsRow);
      panel.appendChild(rightCluster);

      updateCenterModeCardsUI();
      renderViewsOrder();
      renderViewsPreviewCubes();
    }

    function updateMiniViews() {
      const n = S.gridN;
      const total = n * n;
      const grids = Array.from({ length: 6 }, () => Array(total).fill(null));
      const maxC = S.COORDS[n - 1];
      for (const c of S.cubies) {
        const ix = Math.round(c.pos[0] + maxC);
        const iy = Math.round(c.pos[1] + maxC);
        const iz = Math.round(c.pos[2] + maxC);
        if (c.stickers[0]) grids[0][iz * n + ix] = c.stickers[0];
        if (c.stickers[1]) grids[1][(n - 1 - iz) * n + ix] = c.stickers[1];
        if (c.stickers[2]) grids[2][(n - 1 - iy) * n + iz] = c.stickers[2];
        if (c.stickers[3]) grids[3][(n - 1 - iy) * n + (n - 1 - iz)] = c.stickers[3];
        if (c.stickers[4]) grids[4][(n - 1 - iy) * n + ix] = c.stickers[4];
        if (c.stickers[5]) grids[5][(n - 1 - iy) * n + (n - 1 - ix)] = c.stickers[5];
      }

      const FACE_INFO = getFaceInfo();
      const items = getActiveItems();
      const isClassic = (S.cubeMode !== 'matrix4');
      for (let f = 0; f < 6; f++) {
        const gridEl = document.getElementById('miniGrid_' + f);
        if (!gridEl) continue;
        gridEl.style.gridTemplateColumns = `repeat(${n}, 19px)`;
        gridEl.style.gridTemplateRows = `repeat(${n}, 19px)`;
        while (gridEl.children.length < total) {
          const cell = document.createElement('div');
          cell.className = 'mini-cell';
          gridEl.appendChild(cell);
        }
        while (gridEl.children.length > total) gridEl.removeChild(gridEl.lastChild);
        for (let i = 0; i < total; i++) {
          const cell = gridEl.children[i];
          const st = grids[f][i];
          if (!st) continue;
          const info = FACE_INFO[st.face] || FACE_INFO[0];
          cell.style.background = info.bg;
          cell.textContent = isClassic ? '' : (items[st.fruit] || '');
        }
      }
      updateValidationBar();
    }

    function updateValidationBar() {
      const elColors = document.getElementById('valColors');
      const elFruits = document.getElementById('valFruits');
      const elRings = document.getElementById('valRings');
      const elDone = document.getElementById('valDone');
      if (!elColors || !elDone) return;

      const tr = t();
      const isClassic = (S.cubeMode !== 'matrix4');
      const expectedPerFace = S.gridN * S.gridN;
      const colorOkFaces = [];
      const fruitOkFaces = [];
      const okRings = [];

      for (let f = 0; f < 6; f++) {
        const list = [];
        for (const c of S.cubies) if (c.stickers[f]) list.push(c.stickers[f]);
        if (list.length === expectedPerFace && new Set(list.map(s => s.face)).size === 1) colorOkFaces.push(f + 1);
        if (!isClassic && list.length === expectedPerFace && new Set(list.map(s => s.fruit)).size === 16) fruitOkFaces.push(f + 1);
      }
      if (!isClassic) {
        let rIdx = 1;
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
            if (new Set(ring).size === 16) okRings.push(rIdx);
            rIdx++;
          }
        }
      }

      const allColorsOk = colorOkFaces.length === 6;
      const allFruitsOk = isClassic || (fruitOkFaces.length === 6);
      const allRingsOk = isClassic || (okRings.length === 12);
      const isCompleted = allColorsOk && allFruitsOk && allRingsOk;

      elColors.textContent = allColorsOk
        ? tr.colorOk
        : (colorOkFaces.length > 0 && tr.colorPartial ? tr.colorPartial(colorOkFaces.join(', ')) : tr.colorNone);
      elColors.className = 'val-pill ' + (allColorsOk ? 'ok' : 'warn');

      if (elFruits && !isClassic) {
        const tKey = App.core.themes.getCurrentTheme();
        const th = App.core.themes.THEMES[tKey] || App.core.themes.THEMES.frutas;
        const tLabel = (tr.themes && tr.themes[tKey]) || th.label;
        elFruits.textContent = allFruitsOk
          ? tr.itemsOk(th.badgeIcon, tLabel)
          : (fruitOkFaces.length > 0 ? tr.itemsPartial(th.badgeIcon, tLabel, fruitOkFaces.join(', ')) : tr.itemsNone(th.badgeIcon, tLabel));
        elFruits.className = 'val-pill ' + (allFruitsOk ? 'ok' : 'warn');
      }
      if (elRings && !isClassic) {
        elRings.textContent = allRingsOk
          ? tr.ringsOk
          : (okRings.length > 0 ? tr.ringsPartial(okRings.join(', ')) : tr.ringsNone);
        elRings.className = 'val-pill ' + (allRingsOk ? 'ok' : 'warn');
      }

      if (isCompleted) {
        elDone.textContent = tr.doneOk || '🏆 Completed OK';
        elDone.className = 'val-pill ok';
        if (S.canTriggerVictory && !S.layerAnim && S.moveQueue.length === 0 && !S.isShowingSolutionSequence) {
          S.canTriggerVictory = false;
          if (App.core.timer) App.core.timer.completeTimerIfRunning();
          if (App.core.audio) {
            App.core.audio.stopBgMusicOnWin();
            App.core.audio.playVictorySound();
          }
          if (App.core.modals) {
            App.core.modals.openWinCelebration({
              celebrate: !App.state.usedShowSolution,
              moves: S.playerMoveCount,
              assistedMoves: S.assistedMoveCount,
              gameBadgeText: S.cubeMode === 'matrix4' ? '🧊 RUBIK MATRIX 4×4' : `🧊 CLASSIC ${S.gridN}×${S.gridN}`
            });
          }
        }
      } else {
        elDone.textContent = tr.inProgress || '⏳ In progress';
        elDone.className = 'val-pill warn';
      }
    }

    function updateUndoUI() {
      const btn = document.getElementById('btnUndo');
      if (btn) btn.disabled = (S.moveHistory.length === 0 || S.solutionSequenceLocked);
    }

    function updateSelectionUI() {
      const badge = document.getElementById('selBadge');
      const btnUp = document.getElementById('btnSliceUp');
      const btnDown = document.getElementById('btnSliceDown');
      const btnLeft = document.getElementById('btnSliceLeft');
      const btnRight = document.getElementById('btnSliceRight');
      if (!badge || !btnUp) return;

      if (!S.selectedTile || !S.selectedTile.cubie || !S.selectedTile.cubie.stickers[S.selectedTile.face]) {
        S.selectedTile = null;
        badge.innerHTML = t().clickTile || 'Click a cube tile';
        badge.style.borderColor = '#cbd5e1';
        [btnUp, btnDown, btnLeft, btnRight].forEach(b => b && (b.disabled = true));
        return;
      }
      const st = S.selectedTile.cubie.stickers[S.selectedTile.face];
      const FACE_INFO = getFaceInfo();
      const info = FACE_INFO[st.face] || FACE_INFO[0];
      const symbolText = S.cubeMode === 'matrix4' ? (getActiveItems()[st.fruit] || '') : '';
      const rawFace = ((t().faces && t().faces[st.face]) || info.name || '');
      const fName = rawFace.includes('·') ? rawFace.split('·')[1].trim() : rawFace;
      badge.innerHTML = `<span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${info.bg};border:1px solid #0f172a;"></span> ${symbolText} ${symbolText ? '· ' : ''}${fName}`;
      badge.style.borderColor = info.border;

      const lockDir = (S.assistSuggestionActive && S.suggestedMove) ? S.suggestedMove.screenDir : null;
      btnUp.disabled = Boolean(lockDir && lockDir !== 'up');
      btnDown.disabled = Boolean(lockDir && lockDir !== 'down');
      btnLeft.disabled = Boolean(lockDir && lockDir !== 'left');
      btnRight.disabled = Boolean(lockDir && lockDir !== 'right');
    }

    function renderCube(canvas, orientMat, paddingRatio, isCenter = false) {
      if (!canvas) return;
      const rawDpr = window.devicePixelRatio || 1;
      const dpr = Math.min(2, rawDpr);
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      const isPreview = Boolean(canvas.id && canvas.id.startsWith('preview'));
      const topReserve = (isCenter || isPreview) ? 0 : Math.min(h * 0.24, 62 * dpr);
      const bottomReserve = (isCenter || isPreview) ? 0 : Math.min(h * 0.06, 14 * dpr);
      const usableH = Math.max(20 * dpr, h - topReserve - bottomReserve);
      const spanMult = isPreview ? 0.90 : 1.0;
      const maxSpanX = S.gridN * Math.sqrt(3) * spanMult;
      const maxSpanY = 2 * S.gridN * spanMult;
      const safeFactor = isCenter ? 0.99 : (isPreview ? 1.04 : 0.93);
      const scale = (isCenter || isPreview)
        ? Math.min(w / maxSpanX, h / maxSpanY) * safeFactor
        : Math.min(w / maxSpanX, usableH / maxSpanY) * safeFactor;
      const cx = w / 2;
      const cy = (isCenter || isPreview) ? (h / 2) : (topReserve + usableH / 2);

      let animRot = null;
      if (S.layerAnim) {
        const ease = 1 - Math.pow(1 - S.layerAnim.progress, 2.2);
        const angle = S.layerAnim.dir * (Math.PI / 2) * ease;
        const ax = [0, 0, 0];
        ax[S.layerAnim.axis] = 1;
        animRot = rotAxisMat(ax[0], ax[1], ax[2], angle);
      }

      const bgSprites = getBgSprites();
      const iconSprites = getIconSprites();
      const isClassic = (S.cubeMode !== 'matrix4');
      const facesToDraw = [];

      for (const c of S.cubies) {
        const inMovingLayer = S.layerAnim && S.layerAnim.layers.some(l => Math.abs(c.pos[S.layerAnim.axis] - l) < 0.01);
        for (const fStr in c.stickers) {
          const f = Number(fStr);
          const st = c.stickers[f];
          let n = FACE_NORMALS[f];
          if (inMovingLayer && animRot) n = applyMatVec(animRot, n);
          const vn = applyMatVec(orientMat, n);
          if (vn[0]*CAM_DIR[0] + vn[1]*CAM_DIR[1] + vn[2]*CAM_DIR[2] <= 0.02) continue;

          const quad = FACE_QUADS[f];
          const pts = [];
          let avgDepth = 0;
          for (let k = 0; k < 4; k++) {
            let p = [c.pos[0] + quad[k][0], c.pos[1] + quad[k][1], c.pos[2] + quad[k][2]];
            if (inMovingLayer && animRot) p = applyMatVec(animRot, p);
            const vp = applyMatVec(orientMat, p);
            const pr = projectIso(vp, scale, cx, cy);
            pts.push(pr);
            avgDepth += pr.depth;
          }
          const shade = vn[1] > 0.5 ? 0 : (vn[0] > 0.5 ? 0.03 : 0.06);
          facesToDraw.push({
            cubie: c, face: f, colorFace: st.face, fruitIdx: st.fruit,
            depth: avgDepth / 4, pts,
            bgSprite: bgSprites[st.face],
            iconSprite: isClassic ? null : iconSprites[st.fruit],
            shade
          });
        }
      }

      facesToDraw.sort((a, b) => a.depth - b.depth);
      if (!isPreview) S.renderedPolysByCanvas.set(canvas, facesToDraw);

      const assistActive = Boolean(S.assistSuggestionActive && S.suggestedMove);
      const solActive = Boolean(S.isShowingSolutionSequence && S.sol.currentStep);
      const activeGuide = assistActive ? S.suggestedMove : (solActive ? S.sol.currentStep : null);
      const activeGuideLayerCoord = activeGuide ? (activeGuide.layers ? activeGuide.layers[0] : activeGuide.layerCoord) : 0;
      const solSelectOnly = Boolean(solActive && S.sol.stage === 'select_tile');

      let sliceInfo = null;
      if (!activeGuide && S.selectedTile && S.selectedTile.cubie && S.selectedTile.cubie.stickers[S.selectedTile.face]) {
        sliceInfo = engine.getSelectedSlicesInfo(S.selectedTile.cubie, S.selectedTile.face, orientMat);
      }

      let selectedItem = null;
      const rowItems = [];
      const colItems = [];
      const guideItems = [];

      for (const item of facesToDraw) {
        const [p0, p1, p2, p3] = item.pts;
        if (item.bgSprite) drawTexturedQuad(ctx, item.bgSprite, p0, p1, p2, p3, item.shade);
        if (item.iconSprite) {
          const qcx = (p0.x + p1.x + p2.x + p3.x) * 0.25;
          const qcy = (p0.y + p1.y + p2.y + p3.y) * 0.25;
          const e01 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          const e12 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          const iconDrawSize = Math.max(12, Math.min(e01, e12) * 0.88);
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
          ctx.closePath(); ctx.clip();
          ctx.drawImage(item.iconSprite, qcx - iconDrawSize * 0.5, qcy - iconDrawSize * 0.5, iconDrawSize, iconDrawSize);
          ctx.restore();
        }

        if (activeGuide && !isPreview) {
          const inLayer = Math.abs(item.cubie.pos[activeGuide.axis] - activeGuideLayerCoord) < 0.01 &&
            Math.abs(FACE_NORMALS[item.face][activeGuide.axis]) === 0;
          const isRep = activeGuide.repCubie === item.cubie && activeGuide.repFace === item.face;
          if (isRep) selectedItem = item;
          if (inLayer && !solSelectOnly) {
            guideItems.push(item);
          } else if (!isRep) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
            ctx.closePath();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
            ctx.fill();
            ctx.restore();
          }
        } else if (sliceInfo && !isPreview) {
          const isSel = (S.selectedTile.cubie === item.cubie && S.selectedTile.face === item.face);
          if (isSel) {
            selectedItem = item;
          } else {
            const inCol = Math.abs(item.cubie.pos[sliceInfo.colAxis] - sliceInfo.colCoord) < 0.01 &&
              Math.abs(FACE_NORMALS[item.face][sliceInfo.colAxis]) === 0;
            const inRow = Math.abs(item.cubie.pos[sliceInfo.rowAxis] - sliceInfo.rowCoord) < 0.01 &&
              Math.abs(FACE_NORMALS[item.face][sliceInfo.rowAxis]) === 0;
            if (inCol) colItems.push(item);
            if (inRow) rowItems.push(item);
          }
        }
      }

      const CYCLE_MS = 60000;
      const cycleProgress = (performance.now() % CYCLE_MS) / CYCLE_MS;
      const DIR_COLORS = {
        up:    { stroke: '#0284c7', dash: '#e0f2fe', rev: false },
        down:  { stroke: '#7c3aed', dash: '#ede9fe', rev: true  },
        left:  { stroke: '#059669', dash: '#d1fae5', rev: false },
        right: { stroke: '#d97706', dash: '#fef3c7', rev: true  }
      };

      function drawPerimeter(items, sideA, sideB, isCol) {
        if (!items || !items.length) return;
        ctx.save();
        ctx.lineJoin = 'round';
        const dashLen = (isCenter ? 7 : 5.5) * dpr;
        const offset = cycleProgress * 60 * dashLen * 2;
        const lw = Math.max(2.1, (isCenter ? 2.7 : 2.1) * dpr);
        const selCx = selectedItem ? (selectedItem.pts[0].x + selectedItem.pts[1].x + selectedItem.pts[2].x + selectedItem.pts[3].x) * 0.25 : 0;
        const selCy = selectedItem ? (selectedItem.pts[0].y + selectedItem.pts[1].y + selectedItem.pts[2].y + selectedItem.pts[3].y) * 0.25 : 0;
        for (const it of items) {
          const [p0, p1, p2, p3] = it.pts;
          const qcx = (p0.x + p1.x + p2.x + p3.x) * 0.25;
          const qcy = (p0.y + p1.y + p2.y + p3.y) * 0.25;
          const dirKey = selectedItem
            ? (isCol ? (qcy < selCy ? 'up' : 'down') : (qcx > selCx ? 'right' : 'left'))
            : sideB;
          const col = DIR_COLORS[dirKey] || DIR_COLORS[sideA] || DIR_COLORS.up;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.setLineDash([]);
          ctx.strokeStyle = col.stroke;
          ctx.lineWidth = lw;
          ctx.stroke();
          ctx.setLineDash([dashLen, dashLen]);
          ctx.lineDashOffset = col.rev ? offset : -offset;
          ctx.strokeStyle = col.dash;
          ctx.lineWidth = lw * 0.85;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (activeGuide && !solSelectOnly) {
        const dirKey = activeGuide.screenDir || solver.resolveSuggestionScreenDirection(activeGuide, orientMat);
        const col = DIR_COLORS[dirKey] || DIR_COLORS.up;
        ctx.save();
        ctx.lineJoin = 'round';
        const dashLen = (isCenter ? 7 : 5.5) * dpr;
        const offset = cycleProgress * 60 * dashLen * 2;
        const lw = Math.max(2.3, (isCenter ? 2.9 : 2.2) * dpr);
        for (const it of guideItems) {
          const [p0, p1, p2, p3] = it.pts;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.setLineDash([]); ctx.strokeStyle = col.stroke; ctx.lineWidth = lw; ctx.stroke();
          ctx.setLineDash([dashLen, dashLen]); ctx.lineDashOffset = col.rev ? offset : -offset;
          ctx.strokeStyle = col.dash; ctx.lineWidth = lw * 0.85; ctx.stroke();
        }
        ctx.restore();
      } else if (!isPreview && S.showSliceGuides) {
        drawPerimeter(colItems, 'up', 'down', true);
        drawPerimeter(rowItems, 'right', 'left', false);
      }

      if (selectedItem && !isPreview) {
        const [p0, p1, p2, p3] = selectedItem.pts;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        if (!activeGuide) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
          ctx.fill();
        }
        const selLw = Math.max(4, (isCenter ? 5.2 : 4.0) * dpr);
        const selDash = (isCenter ? 8 : 6) * dpr;
        const selOffset = cycleProgress * 75 * selDash * 2;
        ctx.lineJoin = 'round';
        ctx.setLineDash([]); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = selLw; ctx.stroke();
        ctx.setLineDash([selDash, selDash]); ctx.lineDashOffset = -selOffset;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = selLw * 0.62; ctx.stroke();
        ctx.restore();
      }
    }

    function isTileVisibleInMat(cubie, faceId, orientMat) {
      if (!cubie || !cubie.stickers || !cubie.stickers[faceId]) return false;
      const n = FACE_NORMALS[faceId];
      if (!n) return false;
      const vn = applyMatVec(orientMat, n);
      return (vn[0] * CAM_DIR[0] + vn[1] * CAM_DIR[1] + vn[2] * CAM_DIR[2]) > 0.02;
    }

    function validateSelectedTileVisibility() {
      if (!S.selectedTile || !S.selectedTile.cubie) return true;
      const { cubie, face } = S.selectedTile;
      if (!cubie.stickers || !cubie.stickers[face]) {
        S.selectedTile = null;
        S.activeControlOrientMat = null;
        updateSelectionUI();
        return false;
      }
      const centerMat = engine.getCurrentViewMat();
      let visible = isTileVisibleInMat(cubie, face, centerMat);
      if (!visible) {
        const pL = document.getElementById('paneLeft');
        const pR = document.getElementById('paneRight');
        const helpersOn = Boolean(
          (pL && !pL.classList.contains('hidden')) ||
          (pR && !pR.classList.contains('hidden'))
        );
        if (helpersOn) {
          visible = isTileVisibleInMat(cubie, face, mulMat(LEFT_REL, centerMat)) ||
                    isTileVisibleInMat(cubie, face, mulMat(RIGHT_REL, centerMat));
        }
      }
      if (!visible) {
        S.selectedTile = null;
        S.activeControlOrientMat = null;
        updateSelectionUI();
        return false;
      }
      return true;
    }

    function renderFrameNow() {
      const paneLeft = document.getElementById('paneLeft');
      const paneRight = document.getElementById('paneRight');
      const cvLeft = document.getElementById('cvLeft');
      const cvCenter = document.getElementById('cvCenter');
      const cvRight = document.getElementById('cvRight');
      const viewsPanel = document.getElementById('viewsPanel');

      const centerMat = engine.getCurrentViewMat();
      if (paneLeft && cvLeft && !paneLeft.classList.contains('hidden')) {
        renderCube(cvLeft, mulMat(LEFT_REL, centerMat), 0.90, false);
      }
      if (cvCenter) {
        renderCube(cvCenter, centerMat, 0.99, true);
      }
      if (paneRight && cvRight && !paneRight.classList.contains('hidden')) {
        renderCube(cvRight, mulMat(RIGHT_REL, centerMat), 0.90, false);
      }
      if (viewsPanel && !viewsPanel.classList.contains('hidden')) {
        renderViewsPreviewCubes();
      }
    }

    function tick() {
      if (!running) return;
      try {
        const nowPerf = performance.now();

      if (S.viewRotAnim) {
        const stepSpeed = S.viewRotQueue.length > 0 ? 0.14 : 0.085;
        S.viewRotAnim.progress += stepSpeed;
        if (S.viewRotAnim.progress >= 1) {
          S.viewMat = S.viewRotAnim.toMat;
          S.viewRotAnim = null;
          if (S.viewRotQueue.length > 0) engine.startViewStep(S.viewRotQueue.shift());
          else validateSelectedTileVisibility();
        }
      }

      // Secuencia de solución paso a paso (encapsulada en S.sol)
      if (S.isShowingSolutionSequence && !S.solutionPlaybackPaused && !S.layerAnim && S.sol.currentStep) {
        const stage = S.sol.stage || 'select_tile';
        if (stage === 'select_tile' && nowPerf >= (S.sol.stageUntil || 0)) {
          S.sol.stage = 'show_dir';
          const ms = App.core.timer ? App.core.timer.getSolutionIntervalMs() : 3000;
          S.sol.stageUntil = nowPerf + ms;
        } else if (stage === 'show_dir' && nowPerf >= (S.sol.stageUntil || 0)) {
          S.sol.stage = 'turning';
          S.layerAnim = { ...S.sol.currentStep, progress: 0 };
        }
      }

      if (!S.layerAnim && S.moveQueue.length > 0 && (!S.isShowingSolutionSequence || (!S.solutionPlaybackPaused && !S.sol.currentStep))) {
        S.layerAnim = { ...S.moveQueue.shift(), progress: 0 };
      }

      if (S.layerAnim) {
        S.layerAnim.progress += S.layerAnim.speed || 0.045;
        if (S.layerAnim.progress >= 1) {
          const finishedScramble = Boolean(S.layerAnim.isScramble);
          const finishedSol = Boolean(S.layerAnim.isAutoSolve);
          engine.commitLayerMove(S.layerAnim);
          S.layerAnim = null;
          validateSelectedTileVisibility();
          if (finishedSol) {
            S.sol.currentStep = null;
            S.sol.stage = null;
            if (Array.isArray(S.sol.pendingSteps) && S.sol.pendingSteps.length > 0) {
              S.sol.stepIndex++;
              const nextStep = S.sol.pendingSteps.shift();
              S.sol.currentStep = nextStep;
              S.sol.stage = 'select_tile';
              S.sol.stageUntil = nowPerf + 1000;
              if (App.core.timer) {
                App.core.timer.renderSolutionBannerMessage('rubik', solver.buildRubikTurnReason(nextStep));
              }
            } else {
              engine.clearSolutionPlaybackState();
              if (App.core.timer) App.core.timer.setSolutionBarsVisibility(false, false);
              if (App.core.modals) App.core.modals.showMotivatingSolutionToast();
            }
          } else if (finishedScramble && S.pendingScrambleStartTimer && !S.moveQueue.some(m => m && m.isScramble)) {
            S.pendingScrambleStartTimer = false;
            engine.captureInitialRubikSnapshot();
            if (App.core.timer) {
              App.core.timer.armTimerForFirstMove();
              App.core.timer.updateTimerDisplay();
            }
            if (App.core.modals) App.core.modals.showScrambleGoToast();
          }
        }
      }

        renderFrameNow();
        if (App.core.timer && App.core.timer.isRunning()) {
          App.core.timer.updateTimerDisplay();
        }
      } catch (err) {
        console.error('[Rubik] tick error:', err);
      } finally {
        if (running) rafId = requestAnimationFrame(tick);
      }
    }

    function startLoop() {
      if (running) return;
      running = true;
      rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      running = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    return {
      LEFT_REL,
      RIGHT_REL,
      getOrderedFaces,
      renderViewsOrder,
      updateCenterModeCardsUI,
      renderViewsPreviewCubes,
      bringFaceToTop,
      buildMiniViewsDOM,
      updateMiniViews,
      updateValidationBar,
      updateUndoUI,
      updateSelectionUI,
      validateSelectedTileVisibility,
      renderCube,
      renderFrameNow,
      startLoop,
      stopLoop
    };
  }

  App.games.rubik = App.games.rubik || {};
  App.games.rubik.createRenderer = createRenderer;
})(window.GamesApp);
