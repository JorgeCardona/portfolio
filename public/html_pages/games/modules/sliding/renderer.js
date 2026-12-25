/* ============================================================================
   GamesApp — Sliding Puzzle Module: Renderer
   Board grid, SVG figures, Guide panel, Marching ants SVG, Arrows & Validation pills.
   ============================================================================ */
((App) => {
  'use strict';

  const slidingNS = App.games.sliding = App.games.sliding || {};

  function createRenderer(ctx) {
    const { S, engine, onTileClick } = ctx;
    const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en'));
    const t = (key) => (App.core.i18n ? App.core.i18n.t(key) : key);

    const getAdjacentMoveDir = (tileIdx, emptyIdx, n) => engine.getAdjacentMoveDir(tileIdx, emptyIdx, n);
    const getTileMoveDir = (tileIdx, emptyIdx, n) => engine.getTileMoveDir(tileIdx, emptyIdx, n);
    const getSlidingModeName = (n) => engine.getSlidingModeName(n);
    const isSlidingSolved = () => engine.isSlidingSolved();
    const countSlidingCorrect = () => engine.countSlidingCorrect();
    const handleSlidingTileClick = (idx) => onTileClick(idx);
    const stopSlidingAutoSolve = () => engine.stopSlidingAutoSolve();
    const setSolutionBarsVisibility = (a, b) => { if (App.core.timer) App.core.timer.setSolutionBarsVisibility(a, b); };

  function updateSlidingToggleButtonLabels() {
    const isEs = (typeof getLang() !== 'undefined' && getLang() === 'es');
    const bGuide = document.getElementById('btnSlidingGuide');
    const bArrShow = document.getElementById('btnSlidingArrows');
    if (bArrShow) bArrShow.style.display = 'inline-flex';
    const bNums  = document.getElementById('btnSlidingNumbers');
    const bArr   = document.getElementById('btnSlidingArrows');
    if (bGuide) {
      bGuide.textContent = isEs
        ? (S.guideOpen ? '🖼️ Imagen: ON' : '🖼️ Imagen: OFF')
        : (S.guideOpen ? '🖼️ Image: ON' : '🖼️ Image: OFF');
      bGuide.classList.toggle('active', Boolean(S.guideOpen));
      bGuide.setAttribute('aria-pressed', String(Boolean(S.guideOpen)));
  }
    if (bNums) {
      bNums.textContent = isEs
        ? (S.showNumbers ? '🔢 Números: ON' : '🔢 Números: OFF')
        : (S.showNumbers ? '🔢 Numbers: ON' : '🔢 Numbers: OFF');
      bNums.classList.toggle('active', Boolean(S.showNumbers));
      bNums.setAttribute('aria-pressed', String(Boolean(S.showNumbers)));
  }
    if (bArr) {
      bArr.textContent = isEs
        ? (S.showArrows ? '➤ Flechas: ON' : '➤ Flechas: OFF')
        : (S.showArrows ? '➤ Arrows: ON' : '➤ Arrows: OFF');
      bArr.classList.toggle('active', Boolean(S.showArrows));
      bArr.setAttribute('aria-pressed', String(Boolean(S.showArrows)));
  }
    const bUndo = document.getElementById('btnSlidingUndo');
    if (bUndo) {
      bUndo.textContent = isEs ? '↩ Deshacer' : '↩ Undo';
    }
  }
  // slidingLastMovedIdx moved to S.lastMovedIdx



  function buildRubikStyleArrowHtml(dirKey, sizePx, isEmptyTile) {
    const map = {
      up:    { hex: '#38bdf8', rot: 0 },
      left:  { hex: '#10b981', rot: 270 },
      right: { hex: '#f59e0b', rot: 90 },
      down:  { hex: '#a855f7', rot: 180 }
  };
    const info = map[dirKey] || map.up;
    if (isEmptyTile) {
      return '<span class="rubik-sol-arrow-graphic" style="display:inline-flex;align-items:center;justify-content:center;width:100%;height:100%;color:' + info.hex + ';">'
        + '<svg viewBox="0 0 100 100" aria-hidden="true" style="width:58%;height:58%;display:block;transform:rotate(' + info.rot + 'deg);filter:drop-shadow(0 0 6px rgba(255,255,255,0.98)) drop-shadow(0 3px 9px rgba(0,0,0,0.75));">'
        + '<path d="M50 8 L90 50 H66 V92 H34 V50 H10 Z" fill="' + info.hex + '" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/></svg></span>';
  }
    const px = sizePx || 28;
    return '<span class="rubik-sol-arrow-banner" style="display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;margin:0 6px;width:' + px + 'px;height:' + px + 'px;">'
      + '<svg viewBox="0 0 100 100" width="' + px + '" height="' + px + '" aria-hidden="true" style="display:block;transform:rotate(' + info.rot + 'deg);filter:drop-shadow(0 0 3px rgba(255,255,255,0.85)) drop-shadow(0 1px 3px rgba(0,0,0,0.65));">'
      + '<path d="M50 8 L90 50 H66 V92 H34 V50 H10 Z" fill="' + info.hex + '" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/></svg></span>';
  }

  function formatSlidingSolutionArrowHtml(text) {
    const esc = String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return esc
      .replace(/↑/g, buildRubikStyleArrowHtml('up', 28, false))
      .replace(/→/g, buildRubikStyleArrowHtml('right', 28, false))
      .replace(/↓/g, buildRubikStyleArrowHtml('down', 28, false))
      .replace(/←/g, buildRubikStyleArrowHtml('left', 28, false));
  }

  function appendSlidingMarchSvg(el, kind) {
    if (!el || el.querySelector('.sliding-march-svg')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'sliding-march-svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    const rBg = document.createElementNS(ns, 'rect');
    rBg.setAttribute('x', '2');
    rBg.setAttribute('y', '2');
    rBg.setAttribute('width', '96');
    rBg.setAttribute('height', '96');
    rBg.setAttribute('rx', '8');
    rBg.setAttribute('class', 'sliding-march-bg sliding-march-' + kind + '-bg');
    const rFg = document.createElementNS(ns, 'rect');
    rFg.setAttribute('x', '2');
    rFg.setAttribute('y', '2');
    rFg.setAttribute('width', '96');
    rFg.setAttribute('height', '96');
    rFg.setAttribute('rx', '8');
    rFg.setAttribute('class', 'sliding-march-fg sliding-march-' + kind + '-fg');
    svg.appendChild(rBg);
    svg.appendChild(rFg);
    el.appendChild(svg);
  }
  function updateSlidingNumbersButtons() {
    const isEs = (getLang() === 'es');
    const label = S.showNumbers
      ? (isEs ? '🔢 Ocultar números' : '🔢 Hide Numbers')
      : (isEs ? '🔢 Mostrar números' : '🔢 Show Numbers');
    ['btnSlidingNumbers', 'btnSlidingSolNumbers'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = label;
  });
  }

  // solution state moved to S.solutionModeActive / S.solMoveTileIdx / S.solTargetEmptyIdx
  // moved to S.solTotalSteps / S.solCurrentStep / S.solArrowText

  function renderSlidingGuide() {
    const panel = document.getElementById('slidingGuidePanel');
    const grid = document.getElementById('slidingGuideGrid');
    const title = document.getElementById('slidingGuideTitle');
    if (!panel || !grid) return;
    panel.classList.toggle('open', Boolean(S.guideOpen && App.state.activeGame === 'sliding'));
    if (!S.guideOpen || App.state.activeGame !== 'sliding') return;

    const n = S.n;
    grid.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    grid.style.gridTemplateRows = `repeat(${n}, minmax(0, 1fr))`;
    grid.innerHTML = '';

    const isEs = (getLang() === 'es');
    const cat = slidingNS.SLIDING_FIGURE_CATALOG.find(x => x.key === S.activeTheme);
    if (title) {
      const name = cat ? `${cat.icon} ${isEs ? cat.labelEs : cat.labelEn}` : (isEs ? '🔢 Números' : '🔢 Numbers');
      title.textContent = `${isEs ? '🗺️ Guía' : '🗺️ Guide'} · ${name}`;
  }

    const total = n * n;
    const uri = (S.activeTheme && S.activeTheme !== 'numbers') ? slidingNS.getSlidingSvgDataUri(S.activeTheme) : '';
    for (let i = 0; i < total; i++) {
      const isEmpty = (i === total - 1);
      const cell = document.createElement('div');
      cell.className = 'sliding-guide-cell' + (isEmpty ? ' empty' : '');
      if (uri) {
        const r = Math.floor(i / n), c = i % n;
        const px = n > 1 ? (c / (n - 1)) * 100 : 0;
        const py = n > 1 ? (r / (n - 1)) * 100 : 0;
        cell.style.backgroundImage = `url("${uri}")`;
        cell.style.backgroundSize = `${n * 100}% ${n * 100}%`;
        cell.style.backgroundPosition = `${px}% ${py}%`;
  } else {
        cell.style.background = isEmpty ? 'rgba(15,23,42,0.45)' : '#334155';
  }
      cell.textContent = isEmpty ? '□' : String(i + 1);
      grid.appendChild(cell);
  }
  }

  function applySlidingSolutionTopBar(inSol) {
    // En el topbar con popovers, usar la barra dedicada .solution-controls-bar sin mover #musicGroup
    if (document.querySelector('.menu-dropdown')) {
      const bannerEl = document.getElementById('slidingSolutionBanner');
      if (bannerEl) bannerEl.classList.toggle('active', Boolean(inSol));
      const solBar = document.getElementById('solutionControlsBar');
      if (solBar) solBar.style.display = inSol ? 'flex' : 'none';
      const pBtn = document.getElementById('btnToggleRubikSolutionPause');
      if (pBtn) pBtn.style.display = inSol ? 'inline-flex' : 'none';
      const solOpts = document.getElementById('solutionOptsGroup');
      if (solOpts) solOpts.style.display = inSol ? 'inline-flex' : 'none';
      if (App.core.timer && typeof App.core.timer.updateSolutionPauseButtonsUI === 'function') {
        App.core.timer.updateSolutionPauseButtonsUI();
      }
      return;
    }
    const timerBarEl = document.getElementById('timerBar');
    const valBarEl = document.getElementById('validationBar');
    const controlsBarEl = document.getElementById('slidingControlsBar');
    const bannerEl = document.getElementById('slidingSolutionBanner');
    const guidePanelEl = document.getElementById('slidingGuidePanel');
    if (timerBarEl) timerBarEl.style.display = inSol ? 'none' : '';
    if (valBarEl) valBarEl.style.display = inSol ? 'none' : '';
    if (controlsBarEl) controlsBarEl.style.display = inSol ? 'none' : '';
    if (bannerEl) bannerEl.classList.toggle('active', Boolean(inSol));
    if (inSol && guidePanelEl) {
      guidePanelEl.classList.remove('open');
  }

    const keepIds = new Set([
      'btnNewSession',
      'btnStart',
      'btnToggleRubikSolutionPause',
      'btnToggleSudokuSolutionPause',
      'musicGroup',
      'btnMusic',
      'btnRandomMusic',
      'musicVolume',
      'solutionOptsGroup',
      'chkShowSolutionComments',
      'lblShowSolutionComments',
      'lblSolutionSpeed',
      'selSolutionSpeed',
      'langGroup',
      'langLabel',
      'langSelect'
    ]);
    const topbarEl = document.querySelector('.topbar');
    if (topbarEl) {
      topbarEl.classList.toggle('solution-single-row', Boolean(inSol));
      topbarEl.querySelectorAll('.title-box > *, .actions > *').forEach(el => {
        if (!inSol) {
          if (el.dataset.prevDisplay !== undefined) el.style.display = el.dataset.prevDisplay;
          return;
  }
        if (el.dataset.prevDisplay === undefined) el.dataset.prevDisplay = el.style.display || '';
        const hasKept = keepIds.has(el.id) || Boolean(Array.from(keepIds).some(id => el.querySelector && el.querySelector('#' + id)));
        el.style.display = hasKept ? (el.id === 'musicGroup' ? 'inline-flex' : '') : 'none';
  });
  }
    const rPauseBtn = document.getElementById('btnToggleRubikSolutionPause');
    const sPauseBtn = document.getElementById('btnToggleSudokuSolutionPause');
    if (sPauseBtn) sPauseBtn.style.display = 'none';
    if (rPauseBtn) {
      rPauseBtn.style.display = inSol ? 'inline-flex' : 'none';
      if (App.core.timer) App.core.timer.updateSolutionPauseButtonsUI();
  }
    const solOpts = document.getElementById('solutionOptsGroup');
    if (solOpts) solOpts.style.display = inSol ? 'inline-flex' : 'none';
    const musicGrpEl = document.getElementById('musicGroup');
    const actionsEl = document.querySelector('.topbar .actions');
    const timerBarEl2 = document.getElementById('timerBar');
    if (musicGrpEl && actionsEl) {
      if (inSol) {
        if (musicGrpEl.parentElement !== actionsEl) {
          actionsEl.insertBefore(musicGrpEl, solOpts || actionsEl.firstChild);
  }
        musicGrpEl.style.display = 'inline-flex';
        ['btnMusic', 'btnRandomMusic', 'musicVolume'].forEach(cid => {
          const cEl = document.getElementById(cid);
          if (cEl) cEl.style.display = '';
  });
        ['musicTrackSelect', 'melodyVarSelect'].forEach(cid => {
          const cEl = document.getElementById(cid);
          if (cEl) cEl.style.display = 'none';
  });
  } else {
        ['musicTrackSelect', 'melodyVarSelect'].forEach(cid => {
          const cEl = document.getElementById(cid);
          if (cEl) cEl.style.display = '';
  });
        if (timerBarEl2 && musicGrpEl.parentElement !== timerBarEl2) {
          timerBarEl2.insertBefore(musicGrpEl, timerBarEl2.firstChild);
  }
  }
  }
  }

  function updateSlidingValidationBar() {
    if (App.state.activeGame !== 'sliding') return;
    const isEs = (getLang() === 'es');
    const { ok, total } = countSlidingCorrect();
    if (document.getElementById('valSlidingMoves')) {
      document.getElementById('valSlidingMoves').style.display = '';
      document.getElementById('valSlidingMoves').textContent = isEs ? `👣 Movimientos: ${S.movesCount}` : `👣 Moves: ${S.movesCount}`;
  }
    if (document.getElementById('valSlidingCorrect')) {
      document.getElementById('valSlidingCorrect').style.display = '';
      document.getElementById('valSlidingCorrect').textContent = `🧩 ${ok} / ${total}`;
      document.getElementById('valSlidingCorrect').className = (ok === total) ? 'val-pill ok' : 'val-pill warn';
  }
    const elDone = document.getElementById('valDone');
    if (elDone) {
      elDone.style.display = '';
      if (isSlidingSolved() && S.movesCount >= 0 && S.completed) {
        elDone.textContent = isEs ? '🏆 Completado' : '🏆 Completed';
        elDone.className = 'val-pill ok';
  } else {
        elDone.textContent = isEs ? '⏳ En progreso' : '⏳ In progress';
        elDone.className = 'val-pill warn';
  }
  }
    if (document.getElementById('btnSlidingUndo')) {
      document.getElementById('btnSlidingUndo').disabled = S.isSolving || App.state.isGamePaused || S.moveHistory.length === 0 || S.completed;
      document.getElementById('btnSlidingUndo').textContent = isEs ? '↩ Deshacer' : '↩ Undo';
  }
    const btnAssist = document.getElementById('btnAssist');
    if (btnAssist) {
      btnAssist.disabled = S.isSolving || App.state.isGamePaused || isSlidingSolved();
  }
    if (document.getElementById('slidingPauseOverlay')) {
      document.getElementById('slidingPauseOverlay').classList.toggle('open', Boolean(App.state.isGamePaused));
      document.getElementById('slidingPauseOverlay').textContent = isEs ? '⏸ Juego en pausa' : '⏸ Game Paused';
  }
  }

  function renderSlidingBoard() {
    const isClassicNumsRender = (S.activeTheme === 'numbers');
    ['btnSlidingNumbers', 'btnSlidingSolNumbers'].forEach(id => {
      const bn = document.getElementById(id);
      if (bn) bn.style.display = isClassicNumsRender ? 'none' : 'inline-flex';
  });
    const bArrRender = document.getElementById('btnSlidingArrows');
    if (bArrRender) bArrRender.style.display = 'inline-flex';
    if (!document.getElementById('slidingGrid')) return;
    document.getElementById('slidingGrid').classList.toggle('assist-locked', S.assistTileIdx >= 0);
    const n = S.n;
    document.getElementById('slidingGrid').style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    document.getElementById('slidingGrid').style.gridTemplateRows = `repeat(${n}, minmax(0, 1fr))`;
    const fontScale = n <= 2 ? '44px' : n === 3 ? '36px' : n === 4 ? '28px' : n === 5 ? '22px' : n === 6 ? '18px' : '15px';
    document.getElementById('slidingGrid').classList.toggle('in-solution-focus', Boolean(S.solutionModeActive));
    document.getElementById('slidingGrid').classList.toggle('arrows-enabled', Boolean(S.showArrows));
    updateSlidingToggleButtonLabels();
    document.getElementById('slidingGrid').innerHTML = '';

    
    for (let i = 0; i < n * n; i++) {
      const val = S.board[i];
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.style.backgroundImage = 'none';
      tile.style.backgroundSize = '';
      tile.style.backgroundPosition = '';
      tile.style.backgroundRepeat = '';
      tile.style.backgroundColor = '';
      if (val === 0) {
        const isSolTarget = (S.solutionModeActive && i === S.solTargetEmptyIdx);
        const assistDir = (S.assistTileIdx >= 0) ? getAdjacentMoveDir(S.assistTileIdx, i, n) : null;
        tile.className = 'sliding-tile empty sliding-empty-animated' + (isSolTarget ? ' sol-target-empty' : '') + (assistDir ? ' dir-' + assistDir.key : '');
        if (!tile.querySelector('.sliding-empty-selection-svg')) {
          const ns = 'http://www.w3.org/2000/svg';
          const emptySvg = document.createElementNS(ns, 'svg');
          emptySvg.setAttribute('class', 'sliding-empty-selection-svg rubik-selection-svg');
          emptySvg.setAttribute('viewBox', '0 0 100 100');
          emptySvg.setAttribute('preserveAspectRatio', 'none');
          emptySvg.style.position = 'absolute';
          emptySvg.style.inset = '0';
          emptySvg.style.width = '100%';
          emptySvg.style.height = '100%';
          emptySvg.style.pointerEvents = 'none';
          const rBg = document.createElementNS(ns, 'rect');
          rBg.setAttribute('x', '3');
          rBg.setAttribute('y', '3');
          rBg.setAttribute('width', '94');
          rBg.setAttribute('height', '94');
          rBg.setAttribute('rx', '6');
          rBg.setAttribute('class', 'rubik-dash-active-bg');
          const rFg = document.createElementNS(ns, 'rect');
          rFg.setAttribute('x', '3');
          rFg.setAttribute('y', '3');
          rFg.setAttribute('width', '94');
          rFg.setAttribute('height', '94');
          rFg.setAttribute('rx', '6');
          rFg.setAttribute('class', 'rubik-dash-active');
          emptySvg.appendChild(rBg);
          emptySvg.appendChild(rFg);
          tile.appendChild(emptySvg);
  }
        if (isSolTarget) {
          const targetDir = getAdjacentMoveDir(S.solMoveTileIdx, i, n);
          if (targetDir) {
            const arrEmpty = document.createElement('span');
            arrEmpty.className = 'tile-arrow-badge';
            arrEmpty.innerHTML = buildRubikStyleArrowHtml(targetDir.key, 0, true);
            tile.classList.add('dir-' + targetDir.key);
            tile.appendChild(arrEmpty);
  }
  } else if (assistDir) {
          const arrAssistEmpty = document.createElement('span');
          arrAssistEmpty.className = 'tile-arrow-badge assist-empty-arrow';
          arrAssistEmpty.setAttribute('data-dir', assistDir.key);
          arrAssistEmpty.style.cssText = 'display:flex!important;align-items:center;justify-content:center;position:absolute;inset:0;width:100%;height:100%;z-index:30;pointer-events:none;background:transparent;border:none;box-shadow:none;';
          arrAssistEmpty.innerHTML = buildRubikStyleArrowHtml(assistDir.key, 0, true);
          tile.appendChild(arrAssistEmpty);
  }
        if (!isSolTarget && !assistDir) { tile.textContent = ''; }

        tile.setAttribute('aria-label', 'empty');
  } else {
        const isInPlace = (val === i + 1);
        const isAssist = (i === S.assistTileIdx);
        const moveDir = getAdjacentMoveDir(i, S.emptyIdx, n);
        const isSolMove = (S.solutionModeActive && i === S.solMoveTileIdx);
        const isJustMoved = (i === S.lastMovedIdx);
        let dirCls = '';
        if ((isSolMove || isAssist) && moveDir) dirCls = ' dir-' + moveDir.key;
        tile.className = 'sliding-tile' + (isInPlace ? ' in-place' : '') + (isAssist ? ' assist-highlight' : '') + (isSolMove ? ' sol-move-tile' : '') + dirCls + (isJustMoved ? ' just-moved' : '');
        if (isAssist && moveDir) {
          appendSlidingMarchSvg(tile, moveDir.key);
          const arrAssist = document.createElement('span');
          arrAssist.className = 'tile-arrow-badge assist-tile-arrow';
          arrAssist.setAttribute('data-dir', moveDir.key);
          arrAssist.style.cssText = 'display:flex!important;align-items:center;justify-content:center;position:absolute;inset:0;width:100%;height:100%;z-index:30;pointer-events:none;background:transparent;border:none;box-shadow:none;';
          arrAssist.innerHTML = buildRubikStyleArrowHtml(moveDir.key, 0, true);
          tile.appendChild(arrAssist);
  }
        if (S.activeTheme && S.activeTheme !== 'numbers') {
          const origIdx = val - 1;
          const origR = Math.floor(origIdx / n);
          const origC = origIdx % n;
          const posX = (n > 1) ? (origC / (n - 1)) * 100 : 0;
          const posY = (n > 1) ? (origR / (n - 1)) * 100 : 0;
          tile.style.backgroundImage = `url("${slidingNS.getSlidingSvgDataUri(S.activeTheme)}")`;
          tile.style.backgroundSize = `${n * 100}% ${n * 100}%`;
          tile.style.backgroundPosition = `${posX}% ${posY}%`;
          tile.style.backgroundRepeat = 'no-repeat';
          tile.textContent = '';
          if (S.showNumbers) {
            const numOv = document.createElement('span');
            numOv.className = 'tile-num-overlay';
            numOv.textContent = String(val);
            tile.appendChild(numOv);
  }
  } else {
          tile.style.fontSize = fontScale;
          tile.textContent = String(val);
  }
        if (isSolMove && moveDir) {
          appendSlidingMarchSvg(tile, moveDir.key);
  } else if (!S.solutionModeActive && S.showArrows && moveDir) {
          appendSlidingMarchSvg(tile, moveDir.key);
  }
        if (moveDir) {
          tile.addEventListener('mouseenter', () => {
            if (!S.solutionModeActive) tile.classList.add('dir-' + moveDir.key);
  });
          tile.addEventListener('mouseleave', () => {
            if (!S.solutionModeActive && !tile.classList.contains('assist-highlight')) {
              tile.classList.remove('dir-' + moveDir.key);
  }
  });
  }
        tile.addEventListener('click', () => handleSlidingTileClick(i));
  }
      document.getElementById('slidingGrid').appendChild(tile);
  }

    if (document.getElementById('slidingSizePill')) {
      document.getElementById('slidingSizePill').textContent = getSlidingModeName(n);
  }
    updateSlidingValidationBar();
  }

  function showSlidingStartToast() {
    const toast = document.getElementById('scrambleToast');
    if (!toast) return;
    const msgs = {
      es: "🔥 ¡A resolverlo! ¡Demuestra de qué estás hecho!",
      en: "🔥 Let's solve it! Show what you've got!",
      de: "🔥 Lass es uns lösen! Zeig, was du drauf hast!",
      it: "🔥 Risolviamolo! Mostra di cosa sei capace!",
      zh: "🔥 开始解谜吧！展现你的实力！",
      fr: "🔥 Résolvons-le ! Montre ce dont tu es capable !",
      pt: "🔥 Vamos resolver! Mostre do que você é capaz!",
      ar: "🔥 لنحلّه! أرِنا ما لديك!",
      ru: "🔥 Решим это! Покажи, на что способен!",
      ja: "🔥 解いてみよう！実力を見せよう！",
      ko: "🔥 풀어보자! 실력을 보여줘!",
      hi: "🔥 इसे हल करते हैं! दिखाओ तुम्हारे पास क्या है!",
      bn: "🔥 চলো সমাধান করি! তোমার দক্ষতা দেখাও!",
      tr: "🔥 Hadi çözelim! Neler yapabileceğini göster!",
      vi: "🔥 Giải thôi! Thể hiện bản lĩnh nào!",
      nl: "🔥 Laten we het oplossen! Laat zien wat je kunt!",
      pl: "🔥 Rozwiążmy to! Pokaż, na co cię stać!",
      sv: "🔥 Nu löser vi det! Visa vad du går för!",
      fa: "🔥 حلش کنیم! توانایی‌ات را نشان بده!",
      th: "🔥 มาแก้กันเถอะ! โชว์ฝีมือเลย!",
      id: "🔥 Ayo pecahkan! Tunjukkan kemampuanmu!",
      uk: "🔥 Розв'яжемо це! Покажи, на що здатен!",
      el: "🔥 Ας το λύσουμε! Δείξε τι αξίζεις!",
      he: "🔥 בוא נפתור את זה! הראה מה אתה שווה!",
      tl: "🔥 Lutasin na natin! Ipakita ang galing mo!"
  };
    toast.textContent = msgs[getLang()] || msgs.en;
    toast.classList.remove('hiding');
    toast.classList.add('show');
    if (S.toastTimer) clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(() => {
      toast.classList.add('hiding');
      toast.classList.remove('show');
  }, 2200);
  }

    function clearToastTimer() {
      if (S.toastTimer) {
        clearTimeout(S.toastTimer);
        S.toastTimer = null;
  }
  }

    return {
      updateSlidingToggleButtonLabels,
      buildRubikStyleArrowHtml,
      formatSlidingSolutionArrowHtml,
      appendSlidingMarchSvg,
      updateSlidingNumbersButtons,
      renderSlidingGuide,
      applySlidingSolutionTopBar,
      updateSlidingValidationBar,
      renderSlidingBoard,
      showSlidingStartToast,
      clearToastTimer
  };
  }

  slidingNS.createRenderer = createRenderer;
})(window.GamesApp);
