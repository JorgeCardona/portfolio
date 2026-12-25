/* ============================================================================
   GamesApp — Sudoku Module: Renderer (Board DOM, Symbol Pad, Picker Sheet,
   SVG Marching Ants Overlay, Validation Pills & Refresh UI)
   ============================================================================ */
((App) => {
  'use strict';

  const sudokuNS = App.games.sudoku = App.games.sudoku || {};

  function createRenderer(ctx) {
    const { S, gen, solver, actions, playTone } = ctx;
    let iconRafId = null;

    const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en'));
    const t = (key) => (App.core.i18n ? App.core.i18n.t(key) : key);

    function scheduleIconResize() {
      if (iconRafId !== null) cancelAnimationFrame(iconRafId);
      iconRafId = requestAnimationFrame(() => {
        iconRafId = null;
        sdkApplyAllCellIconSizes();
      });
    }

    function cancelPendingFrames() {
      if (iconRafId !== null) {
        cancelAnimationFrame(iconRafId);
        iconRafId = null;
      }
    }

      function clearAllHighlights() {
    document.querySelectorAll('.assist-hint, .selected').forEach(el => {
      el.classList.remove('assist-hint', 'selected');
    });
    document.querySelectorAll(
      '.rubik-selection-svg .rubik-dash-assist, ' +
      '.rubik-selection-svg .rubik-dash-assist-bg, ' +
      '.rubik-selection-svg .rubik-dash-active, ' +
      '.rubik-selection-svg .rubik-dash-active-bg, ' +
      '.sudoku-cell .rubik-dash-assist, ' +
      '.sudoku-cell .rubik-dash-assist-bg, ' +
      '.sudoku-cell .rubik-dash-active, ' +
      '.sudoku-cell .rubik-dash-active-bg'
    ).forEach(el => el.remove());
    const svg = document.getElementById('rubikSelectionSvg');
    if (svg) svg.innerHTML = '';
  }

  function sdkCloseCellPickerSheet() {
    const sheet = document.getElementById('sudokuCellPickerSheet');
    if (sheet) sheet.classList.remove('open');
  }

  function sdkOpenCellPickerSheet() {
    sdkCloseCellPickerSheet();
  }

  function sdkColLetter(cIdx) {
    return gen.sdkColLetter(cIdx);
  }

  function sdkComputeCellIconFontSize(cellEl, symStr) {
    const isMobile = window.innerWidth <= 640;
    const boardSpan = isMobile
      ? Math.min(window.innerWidth * 0.86, 360)
      : Math.min(window.innerWidth * 0.52, window.innerHeight * 0.68, 600);
    const estCellPx = boardSpan / Math.max(2, S.gridSize);
    const len = (symStr || '').length;
    const themeNow = App.core.themes ? App.core.themes.getCurrentTheme() : (App.state.currentTheme || 'numeros');
    const isEmoji = themeNow !== 'numeros' && themeNow !== 'romanos' && themeNow !== 'matematicos' && themeNow !== 'griego';
    const gridScale = S.gridSize >= 25 ? 0.58 : (S.gridSize >= 16 ? 0.68 : 0.76);
    let ratio = isEmoji
      ? gridScale
      : (len >= 4 ? 0.34 * gridScale : (len === 3 ? 0.44 * gridScale : (len === 2 ? 0.56 * gridScale : 0.72 * gridScale)));
    return `${Math.max(11, Math.round(estCellPx * ratio))}px`;
  }

  function sdkApplyAllCellIconSizes() {
    const gridEl = document.getElementById('sudokuGrid');
    if (!gridEl) return;
    gridEl.querySelectorAll('.sudoku-cell').forEach(cell => {
      const r = Number(cell.dataset.r);
      const c = Number(cell.dataset.c);
      const val = S.currentBoard[r] ? S.currentBoard[r][c] : 0;
      const symStr = val > 0 ? gen.sdkGetSymbol(val) : 'M';
      cell.style.fontSize = sdkComputeCellIconFontSize(cell, symStr);
    });
  }

  function sdkBuildBoardDOM() {
    const gridEl = document.getElementById('sudokuGrid');
    const topRowEl = document.getElementById('sdkCoordTopRow');
    const leftColEl = document.getElementById('sdkCoordLeftCol');
    if (!gridEl) return;
    gridEl.innerHTML = '';
    if (topRowEl) {
      topRowEl.innerHTML = '';
      topRowEl.style.gridTemplateColumns = `repeat(${S.gridSize}, 1fr)`;
      for (let c = 0; c < S.gridSize; c++) {
        const s = document.createElement('span');
        s.textContent = gen.sdkColLetter(c);
        topRowEl.appendChild(s);
      }
    }
    if (leftColEl) {
      leftColEl.innerHTML = '';
      leftColEl.style.gridTemplateRows = `repeat(${S.gridSize}, 1fr)`;
      for (let r = 0; r < S.gridSize; r++) {
        const s = document.createElement('span');
        s.textContent = String(r + 1);
        leftColEl.appendChild(s);
      }
    }
    gridEl.style.gridTemplateColumns = `repeat(${S.gridSize}, 1fr)`;
    gridEl.style.gridTemplateRows = `repeat(${S.gridSize}, 1fr)`;

    const cellFont = sdkComputeCellIconFontSize(null, 'M');

    for (let r = 0; r < S.gridSize; r++) {
      for (let c = 0; c < S.gridSize; c++) {
        const cell = document.createElement('div');
        cell.className = 'sudoku-cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.style.fontSize = cellFont;

        cell.style.backgroundColor = '#ffffff';

        if ((c + 1) % S.boxSize === 0 && c !== S.gridSize - 1) {
          cell.style.borderRight = '2.5px solid #0f172a';
        }
        if ((r + 1) % S.boxSize === 0 && r !== S.gridSize - 1) {
          cell.style.borderBottom = '2.5px solid #0f172a';
        }

        cell.addEventListener('click', (e) => {
          e.stopPropagation();
          actions.selectCell(r, c, true);
        });
        gridEl.appendChild(cell);
      }
    }
  }

  function sdkBuildSymbolPad() {
    const pad = document.getElementById('sudokuSymbolPad');
    const padLbl = document.getElementById('sudokuPadLabel');
    if (!pad) return;
    pad.innerHTML = '';
    const isMobile = window.innerWidth <= 640;
    const baseLabel = (getLang() === 'es') ? 'Fichas:' : 'Tiles:';
    if (!isMobile) {
      const cols = Math.max(2, Math.min(3, Math.ceil(S.gridSize / 9)));
      const rows = Math.ceil(S.gridSize / cols);
      pad.style.display = 'grid';
      pad.style.flexWrap = '';
      pad.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      pad.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
      pad.dataset.cols = String(cols);
      pad.dataset.rows = String(rows);
    } else if (S.gridSize === 9) {
      // En móvil (3x3 -> 9 fichas): 2 filas exactas: fila 1 con 5 fichas, fila 2 con 4 fichas
      pad.style.display = 'flex';
      pad.style.flexWrap = 'wrap';
      pad.style.justifyContent = 'center';
      pad.style.gridTemplateColumns = '';
      pad.style.gridTemplateRows = '';
    } else if (S.gridSize === 25) {
      // En móvil (5x5 -> 25 fichas): 3 filas exactas -> 1-8, 9-16, 17-25
      pad.style.display = 'flex';
      pad.style.flexDirection = 'column';
      pad.style.flexWrap = 'nowrap';
      pad.style.alignItems = 'center';
      pad.style.justifyContent = 'center';
      pad.style.gridTemplateColumns = '';
      pad.style.gridTemplateRows = '';
    } else {
      pad.style.display = 'flex';
      pad.style.flexWrap = 'wrap';
      pad.style.justifyContent = 'center';
      pad.style.gridTemplateColumns = '';
      pad.style.gridTemplateRows = '';
    }
    let row25_1 = null, row25_2 = null, row25_3 = null;
    if (isMobile && S.gridSize === 25) {
      const mkRow = () => {
        const d = document.createElement('div');
        d.style.display = 'flex';
        d.style.flexDirection = 'row';
        d.style.flexWrap = 'nowrap';
        d.style.justifyContent = 'center';
        d.style.alignItems = 'center';
        d.style.gap = '3px';
        d.style.width = '100%';
        return d;
      };
      row25_1 = mkRow();
      row25_2 = mkRow();
      row25_3 = mkRow();
      pad.appendChild(row25_1);
      pad.appendChild(row25_2);
      pad.appendChild(row25_3);
    }

    for (let v = 1; v <= S.gridSize; v++) {
      const sym = gen.sdkGetSymbol(v);
      const btn = document.createElement('button');
      btn.className = 'sudoku-num-btn';
      btn.dataset.val = String(v);
      btn.innerHTML = `<span class="sdk-sym-glyph">${sym}</span><span class="sdk-rem-badge">${S.gridSize}</span>`;
      const tint = gen.SUDOKU_PASTEL_COLORS[(v - 1) % 6].bg;
      btn.style.setProperty('--sdk-tile-tint', tint);
      if (isMobile && S.gridSize === 25) {
        btn.style.width = '31px';
        btn.style.minWidth = '31px';
        btn.style.height = '31px';
        btn.style.minHeight = '31px';
        btn.style.fontSize = '13px';
        btn.style.padding = '1px';
      }
      const showPreview = () => {
        if (padLbl) {
          padLbl.textContent = (getLang() === 'es') ? `Seleccionar: ${sym}` : `Select: ${sym}`;
        }
      };
      const resetPreview = () => {
        if (padLbl) padLbl.textContent = baseLabel;
      };
      btn.addEventListener('mouseenter', showPreview);
      btn.addEventListener('focus', showPreview);
      btn.addEventListener('mouseleave', resetPreview);
      btn.addEventListener('blur', resetPreview);
      btn.addEventListener('click', () => {
        sdkLastPickedVal = v;
        if (S.selectedCell) {
          actions.handleValueInput(v);
        }
        sdkRefreshUI();
      });
      if (isMobile && S.gridSize === 25) {
        if (v <= 8) row25_1.appendChild(btn);
        else if (v <= 16) row25_2.appendChild(btn);
        else row25_3.appendChild(btn);
      } else {
        pad.appendChild(btn);
        if (isMobile && S.gridSize === 9 && v === 5) {
          const brk = document.createElement('div');
          brk.style.flexBasis = '100%';
          brk.style.height = '0';
          pad.appendChild(brk);
        }
      }
    }
  }

  let sdkLastPickedVal = 0;

  let sdkDigitBuffer = '';
  let sdkDigitBufferTimer = null;

  function sdkRenderCellPickerSheet() {
    if (!S.selectedCell) return;
    const { r, c } = S.selectedCell;
    const isEs = getLang() === 'es';
    const br = Math.floor(r / S.boxSize);
    const bc = Math.floor(c / S.boxSize);
    const regionColor = gen.SUDOKU_PASTEL_COLORS[S.regionColorMap[br][bc] % 6];

    document.getElementById('sudokuSheetCellTitle').textContent = isEs
      ? `Casilla F${r + 1} · C${c + 1}`
      : `Cell R${r + 1} · C${c + 1}`;
    const badge = document.getElementById('sudokuSheetRegionBadge');
    badge.textContent = isEs ? `F${r + 1} · C${c + 1}` : `R${r + 1} · C${c + 1}`;
    badge.style.backgroundColor = regionColor.bg;

    const container = document.getElementById('sudokuSheetOptionsContainer');
    const actionsRow = document.getElementById('sudokuSheetActionsRow');
    container.innerHTML = '';

    if (S.initialBoard[r][c] !== 0) {
      const notice = document.createElement('div');
      notice.className = 'sheet-given-notice';
      notice.textContent = isEs ? '🔒 Casilla fija del puzzle' : '🔒 Fixed puzzle clue';
      container.appendChild(notice);
      actionsRow.style.display = 'none';
      return;
    }

    actionsRow.style.display = 'flex';
    const grid = document.createElement('div');
    grid.className = 'sheet-options-grid';
    const cols = S.gridSize <= 9 ? S.gridSize : (S.gridSize === 16 ? 8 : 9);
    grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

    const currentVal = S.currentBoard[r][c];
    for (let v = 1; v <= S.gridSize; v++) {
      const btn = document.createElement('button');
      btn.className = 'sheet-opt-btn';
      btn.textContent = gen.sdkGetSymbol(v);
      btn.style.backgroundColor = gen.SUDOKU_PASTEL_COLORS[(v - 1) % 6].bg;
      if (currentVal === v) btn.classList.add('current-val');
      if (S.notesBoard[r][c].has(v)) btn.classList.add('has-note');

      btn.addEventListener('click', () => {
        actions.handleValueInput(v);
        if (!S.notesMode) sdkCloseCellPickerSheet();
      });
      grid.appendChild(btn);
    }
    container.appendChild(grid);

    const btnSheetNotes = document.getElementById('btnSudokuSheetNotes');
    btnSheetNotes.textContent = isEs
      ? (S.notesMode ? '✏️ Notas: ON' : '✏️ Notas: OFF')
      : (S.notesMode ? '✏️ Notes: ON' : '✏️ Notes: OFF');
    btnSheetNotes.classList.toggle('notes-active', S.notesMode);
    document.getElementById('btnSudokuSheetErase').textContent = isEs ? '⌫ Borrar' : '⌫ Erase';
    document.getElementById('btnSudokuSheetHint').textContent = isEs ? '💡 Asistencia aquí' : '💡 Assist here';
    document.getElementById('btnSudokuSheetUndo').disabled = S.undoStack.length === 0 || S.gameCompleted;
  }

  function sdkRenderSelectionOverlaySVG() {
    const gridEl = document.getElementById('sudokuGrid');
    if (!gridEl) return;
    let svg = document.getElementById('rubikSelectionSvg');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('id', 'rubikSelectionSvg');
      svg.setAttribute('class', 'rubik-selection-svg');
      svg.setAttribute('viewBox', '0 0 900 900');
      svg.setAttribute('preserveAspectRatio', 'none');
      gridEl.appendChild(svg);
    }
    svg.style.pointerEvents = 'none';
    svg.innerHTML = '';

    const cellUnit = 900 / S.gridSize;
    const makeRect = (r, c, cls, pad = 2) => {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', (c * cellUnit + pad).toFixed(2));
      rect.setAttribute('y', (r * cellUnit + pad).toFixed(2));
      rect.setAttribute('width', (cellUnit - pad * 2).toFixed(2));
      rect.setAttribute('height', (cellUnit - pad * 2).toFixed(2));
      rect.setAttribute('rx', '4');
      rect.setAttribute('class', cls);
      return rect;
    };

    if (S.selectedCell) {
      const { r: selR, c: selC } = S.selectedCell;
      if (S.radarEnabled) {
        const br0 = Math.floor(selR / S.boxSize) * S.boxSize;
        const bc0 = Math.floor(selC / S.boxSize) * S.boxSize;

        for (let dr = 0; dr < S.boxSize; dr++) {
          for (let dc = 0; dc < S.boxSize; dc++) {
            const rr = br0 + dr;
            const cc = bc0 + dc;
            if (rr === selR && cc === selC) continue;
            const rBox = makeRect(rr, cc, 'rubik-dash-box', 2);
            rBox.style.stroke = '#ffffff';
            rBox.style.strokeDasharray = '7 5';
            svg.appendChild(rBox);
          }
        }

        for (let c = 0; c < S.gridSize; c++) {
          if (c === selC) continue;
          const rRow = makeRect(selR, c, 'rubik-dash-row', 2);
          rRow.style.stroke = '#ffffff';
          rRow.style.strokeDasharray = '7 5';
          svg.appendChild(rRow);
        }

        for (let r = 0; r < S.gridSize; r++) {
          if (r === selR) continue;
          const rCol = makeRect(r, selC, 'rubik-dash-col', 2);
          rCol.style.stroke = '#ffffff';
          rCol.style.strokeDasharray = '7 5';
          svg.appendChild(rCol);
        }
      }

      svg.appendChild(makeRect(selR, selC, 'rubik-dash-active-bg', 2));
    }

    const focusCell = S.assistCell || S.selectedCell;
    if (focusCell) {
      const { r: fR, c: fC } = focusCell;
      const fVal = S.currentBoard[fR][fC] || (S.assistCell ? S.solutionBoard[fR][fC] : 0);
      const fBox = Math.floor(fR / S.boxSize) * S.boxSize + Math.floor(fC / S.boxSize);

      svg.querySelectorAll('.rubik-dash-active, .rubik-dash-active-bg').forEach(el => el.remove());
      svg.appendChild(makeRect(fR, fC, 'rubik-dash-active-bg', 2));
      const redRect = makeRect(fR, fC, 'rubik-dash-active', 2);
      redRect.style.stroke = '#dc2626';
      redRect.style.strokeWidth = '6.5';
      svg.appendChild(redRect);

      if (S.radarEnabled && fVal > 0) {
        for (let r = 0; r < S.gridSize; r++) {
          for (let c = 0; c < S.gridSize; c++) {
            if (r === fR && c === fC) continue;
            const bIdx = Math.floor(r / S.boxSize) * S.boxSize + Math.floor(c / S.boxSize);
            const sameZone = (r === fR || c === fC || bIdx === fBox);
            const curV = S.currentBoard[r][c];
            if (curV === fVal) {
              if (sameZone) {
                const gBg = makeRect(r, c, 'rubik-dash-active-bg', 2);
                const gDash = makeRect(r, c, 'rubik-dash-green', 2);
                svg.appendChild(gBg);
                svg.appendChild(gDash);
              } else {
                const oBg = makeRect(r, c, 'rubik-dash-active-bg', 2);
                const oDash = makeRect(r, c, 'rubik-dash-orange', 2);
                svg.appendChild(oBg);
                svg.appendChild(oDash);
              }
            }
          }
        }
      }
    }
  }

  
  function syncDockAndTileMarchingSVG() {
    const dockEl = document.getElementById('sudokuBottomPadBar');
    const hasSel = Boolean(S.selectedCell && !S.gameCompleted);
    if (dockEl) {
      dockEl.classList.toggle('cell-ready', hasSel);
      dockEl.classList.remove('value-assigned');
      let dSvg = dockEl.querySelector('.dock-march-svg');
      if (dSvg) dSvg.remove();
    }

    const padEl = document.getElementById('sudokuSymbolPad');
    if (padEl) {
      padEl.querySelectorAll('.sudoku-num-btn').forEach(btn => {
        const isPicked = btn.classList.contains('is-picked-value');
        let bSvg = btn.querySelector('.btn-march-svg');
        if (bSvg) bSvg.remove();
        if (isPicked) {
          const w = Math.max(24, btn.clientWidth || 80);
          const h = Math.max(24, btn.clientHeight || 80);
          bSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          bSvg.setAttribute('class', 'btn-march-svg');
          bSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
          bSvg.setAttribute('width', w);
          bSvg.setAttribute('height', h);

          const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          bgRect.setAttribute('x', '3');
          bgRect.setAttribute('y', '3');
          bgRect.setAttribute('width', Math.max(8, w - 6));
          bgRect.setAttribute('height', Math.max(8, h - 6));
          bgRect.setAttribute('rx', '8');
          bgRect.setAttribute('class', 'rubik-dash-active-bg');

          const dashRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          dashRect.setAttribute('x', '3');
          dashRect.setAttribute('y', '3');
          dashRect.setAttribute('width', Math.max(8, w - 6));
          dashRect.setAttribute('height', Math.max(8, h - 6));
          dashRect.setAttribute('rx', '8');
          dashRect.setAttribute('class', 'rubik-dash-active');

          bSvg.appendChild(bgRect);
          bSvg.appendChild(dashRect);
          btn.appendChild(bSvg);
        }
      });
    }
  }

  function sdkRefreshUI() {
    if (App.state.activeGame !== 'sudoku') return;
    const isEs = getLang() === 'es';
    const tr = t();

    document.getElementById('appTitle').textContent = `🧩 Sudoku ${S.boxSize}×${S.boxSize}`;
    document.getElementById('btnReset').textContent = isEs ? '💡 Mostrar Solución' : '💡 Show Solution';
    document.getElementById('btnAssist').textContent = isEs ? '🧭 Asistencia' : '🧭 Assist';
    document.getElementById('btnAssist').disabled = S.gameCompleted;

    const btnRadar = document.getElementById('btnSudokuRadar');
    if (btnRadar) {
      btnRadar.textContent = S.radarEnabled ? '📡 Radar: ON' : '📡 Radar: OFF';
      btnRadar.classList.toggle('active', S.radarEnabled);
    }

    const dockEl = document.getElementById('sudokuBottomPadBar');
    const padLabelEl = document.getElementById('sudokuPadLabel');
    const hasSel = Boolean(S.selectedCell && !S.gameCompleted);
    if (dockEl) {
      dockEl.classList.toggle('cell-ready', hasSel);
    }
    if (padLabelEl) {
      if (hasSel) {
        const coordTag = `${gen.sdkColLetter(S.selectedCell.c)}${S.selectedCell.r + 1}`;
        padLabelEl.textContent = isEs ? `▶ ${coordTag} · Elige ficha:` : `▶ ${coordTag} · Pick tile:`;
      } else {
        padLabelEl.textContent = isEs ? 'Fichas:' : 'Tiles:';
      }
    }
    const btnNotes = document.getElementById('btnSudokuNotes');
    if (btnNotes) {
      btnNotes.textContent = isEs
        ? (S.notesMode ? '✏️ Notas: ON' : '✏️ Notas: OFF')
        : (S.notesMode ? '✏️ Notes: ON' : '✏️ Notes: OFF');
      btnNotes.classList.toggle('notes-active', S.notesMode);
    }
    const btnErase = document.getElementById('btnSudokuErase');
    if (btnErase) btnErase.textContent = isEs ? '⌫ Borrar' : '⌫ Erase';
    const btnSdkUndo = document.getElementById('btnSudokuUndo');
    if (btnSdkUndo) {
      btnSdkUndo.textContent = isEs ? '↩ Deshacer' : '↩ Undo';
      btnSdkUndo.disabled = S.undoStack.length === 0 || S.gameCompleted;
    }

    const gridEl = document.getElementById('sudokuGrid');
    const cells = gridEl ? gridEl.querySelectorAll('.sudoku-cell') : [];
    if (!cells.length) return;

    const conflicts = solver.sdkFindConflicts();
    let remainingCount = 0;
    const valueCounts = Array(S.gridSize + 1).fill(0);

    for (let r = 0; r < S.gridSize; r++) {
      for (let c = 0; c < S.gridSize; c++) {
        const v = S.currentBoard[r][c];
        if (v === 0) remainingCount++;
        else valueCounts[v]++;
      }
    }

    const padEl = document.getElementById('sudokuSymbolPad');
    if (padEl) {
      const curVal = S.selectedCell ? S.currentBoard[S.selectedCell.r][S.selectedCell.c] : 0;
      const curNotes = S.selectedCell ? S.notesBoard[S.selectedCell.r][S.selectedCell.c] : null;
      padEl.querySelectorAll('.sudoku-num-btn').forEach(btn => {
        const v = Number(btn.dataset.val);
        btn.classList.toggle('completed-symbol', (valueCounts[v] || 0) >= S.gridSize);
        const isPicked = Boolean(S.selectedCell && ((sdkLastPickedVal && sdkLastPickedVal === v) || (!sdkLastPickedVal && curVal === v)));
        btn.classList.toggle('is-current-cell-val', Boolean(S.selectedCell && curVal === v));
        btn.classList.toggle('is-picked-value', isPicked);
        btn.classList.toggle('has-cell-note', Boolean(S.selectedCell && curNotes && curNotes.has(v)));
      });
    }
    syncDockAndTileMarchingSVG();

    const selVal = S.selectedCell ? S.currentBoard[S.selectedCell.r][S.selectedCell.c] : 0;
    const selBox = S.selectedCell
      ? Math.floor(S.selectedCell.r / S.boxSize) * S.boxSize + Math.floor(S.selectedCell.c / S.boxSize)
      : -1;

    cells.forEach(cell => {
      const r = Number(cell.dataset.r);
      const c = Number(cell.dataset.c);
      const val = S.currentBoard[r][c];
      const isGiven = S.initialBoard[r][c] !== 0;
      const boxIdx = Math.floor(r / S.boxSize) * S.boxSize + Math.floor(c / S.boxSize);

      cell.classList.toggle('given', isGiven);
      cell.classList.toggle('user-val', !isGiven && val !== 0);

      const isSelected = S.selectedCell && S.selectedCell.r === r && S.selectedCell.c === c;
      const inSameRow = Boolean(S.radarEnabled && S.selectedCell && S.selectedCell.r === r && !isSelected);
      const inSameCol = Boolean(S.radarEnabled && S.selectedCell && S.selectedCell.c === c && !isSelected);
      const inSameBox = Boolean(S.radarEnabled && S.selectedCell && boxIdx === selBox && !isSelected);
      const isHighlightedZone = Boolean(isSelected || inSameRow || inSameCol || inSameBox);

      cell.classList.toggle('selected', Boolean(isSelected));
      cell.classList.toggle('peer-row', inSameRow);
      cell.classList.toggle('peer-col', inSameCol);
      cell.classList.toggle('peer-box', inSameBox);
      cell.classList.toggle('radar-dimmed', Boolean(S.radarEnabled && S.selectedCell && !isHighlightedZone));

      cell.classList.toggle(
        'same-val-highlight',
        Boolean(S.radarEnabled && selVal > 0 && val === selVal && !isSelected)
      );
      cell.classList.toggle(
        'conflict',
        Boolean(S.radarEnabled && conflicts.has(`${r},${c}`))
      );
      const activeFocus = S.assistCell || S.selectedCell;
      const focusVal = activeFocus ? (S.currentBoard[activeFocus.r][activeFocus.c] || (S.assistCell ? S.solutionBoard[activeFocus.r][activeFocus.c] : 0)) : 0;
      const focusBox = activeFocus
        ? Math.floor(activeFocus.r / S.boxSize) * S.boxSize + Math.floor(activeFocus.c / S.boxSize)
        : -1;
      const inSamePeerAsFocus = Boolean(
        S.radarEnabled &&
        activeFocus &&
        (activeFocus.r === r || activeFocus.c === c || boxIdx === focusBox) &&
        !(activeFocus.r === r && activeFocus.c === c)
      );
      const isRepeatedInZone = Boolean(
        S.radarEnabled && activeFocus && focusVal > 0 && val === focusVal && inSamePeerAsFocus
      );
      const isHiddenMatch = Boolean(
        S.radarEnabled && activeFocus && focusVal > 0 && val === focusVal && !isRepeatedInZone
      );

      cell.classList.toggle(
        'assist-hint',
        Boolean(S.assistCell && S.assistCell.r === r && S.assistCell.c === c)
      );
      cell.classList.toggle('assist-hidden-match', isHiddenMatch);
      cell.classList.toggle('assist-dup-green', isRepeatedInZone);

      if (val > 0) {
        const symStr = gen.sdkGetSymbol(val);
        cell.textContent = symStr;
        cell.style.fontSize = sdkComputeCellIconFontSize(cell, symStr);
      } else if (S.notesBoard[r][c].size > 0) {
        cell.innerHTML = '';
        const mini = document.createElement('div');
        mini.className = 'notes-mini-grid';
        mini.style.gridTemplateColumns = `repeat(${S.boxSize}, 1fr)`;
        mini.style.fontSize = S.boxSize >= 4 ? '7px' : '9.5px';
        for (let nv = 1; nv <= S.gridSize; nv++) {
          const sp = document.createElement('span');
          sp.textContent = S.notesBoard[r][c].has(nv) ? gen.sdkGetSymbol(nv) : '';
          mini.appendChild(sp);
        }
        cell.appendChild(mini);
      } else {
        cell.textContent = '';
      }
    });

    const padLbl = document.getElementById('sudokuPadLabel');
    if (padLbl) {
      if (S.notesMode) {
        padLbl.textContent = isEs ? '✏️ Modo notas' : '✏️ Notes mode';
      } else if (S.selectedCell) {
        const coord = `${gen.sdkColLetter(S.selectedCell.c)}${S.selectedCell.r + 1}`;
        padLbl.textContent = isEs ? `Celda ${coord}` : `Cell ${coord}`;
      } else {
        padLbl.textContent = isEs ? 'Elige ficha' : 'Pick tile';
      }
    }

    const padBarEl = document.getElementById('sudokuBottomPadBar');
    if (padBarEl) {
      padBarEl.classList.toggle('show-tile-counts', Boolean(S.showTileCounts));
    }
    const selValNow = (S.selectedCell && S.currentBoard[S.selectedCell.r])
      ? S.currentBoard[S.selectedCell.r][S.selectedCell.c]
      : 0;
    document.querySelectorAll('#sudokuSymbolPad .sudoku-num-btn').forEach(btn => {
      const v = Number(btn.dataset.val);
      const glyphEl = btn.querySelector('.sdk-sym-glyph');
      const badgeEl = btn.querySelector('.sdk-rem-badge');
      const rem = Math.max(0, S.gridSize - (valueCounts[v] || 0));
      if (glyphEl) {
        glyphEl.textContent = gen.sdkGetSymbol(v);
      } else {
        btn.textContent = gen.sdkGetSymbol(v);
      }
      if (badgeEl) {
        badgeEl.textContent = rem === 0 ? '✓' : String(rem);
      }
      btn.classList.toggle('completed-symbol', Boolean(S.showTileCounts && rem === 0));
      btn.classList.toggle('is-depleted', Boolean(S.showTileCounts && rem === 0));
      btn.classList.toggle('is-current-cell-val', selValNow === v && v > 0);
    });

    document.getElementById('valSudokuRegions').textContent = isEs
      ? `🎨 ${S.gridSize} Regiones Rubik`
      : `🎨 ${S.gridSize} Rubik Regions`;

    const valConflictsEl = document.getElementById('valSudokuConflicts');
    if (!S.radarEnabled) {
      valConflictsEl.textContent = isEs ? '📡 Radar apagado (Modo observación)' : '📡 Radar off (Pure observation)';
      valConflictsEl.className = 'val-pill warn';
    } else if (conflicts.size === 0) {
      valConflictsEl.textContent = isEs ? '✅ Sin conflictos' : '✅ No conflicts';
      valConflictsEl.className = 'val-pill ok';
    } else {
      valConflictsEl.textContent = isEs
        ? `⚠️ ${conflicts.size} ${conflicts.size === 1 ? 'conflicto' : 'conflictos'}`
        : `⚠️ ${conflicts.size} ${conflicts.size === 1 ? 'conflict' : 'conflicts'}`;
      valConflictsEl.className = 'val-pill warn';
    }

    document.getElementById('valSudokuRemaining').textContent = isEs
      ? `🔢 Faltan: ${remainingCount}`
      : `🔢 Remaining: ${remainingCount}`;

    const helpPill = document.getElementById('valSudokuHelpPlays');
    helpPill.textContent = isEs
      ? `🛡️ Jugadas con ayuda: ${S.assistedMoveCount}`
      : `🛡️ Assisted moves: ${S.assistedMoveCount}`;
    helpPill.className = S.assistedMoveCount === 0 ? 'val-pill ok' : 'val-pill warn';

    sdkRenderSelectionOverlaySVG();
    if (document.getElementById('sudokuCellPickerSheet').classList.contains('open')) {
      sdkRenderCellPickerSheet();
    }

    const donePill = document.getElementById('valDone');
    if (remainingCount === 0 && conflicts.size === 0) {
      donePill.textContent = tr.doneOk;
      donePill.className = 'val-pill ok';
      if (!S.gameCompleted) {
        S.gameCompleted = true;
        if (App.core.timer) App.core.timer.completeTimerIfRunning();
        if (App.core.audio) App.core.audio.stopBgMusicOnWin();
        sdkCloseCellPickerSheet();
        App.state.playerMoveCount = S.moveCount;
        App.state.assistedMoveCount = S.assistedMoveCount;
        if (!App.state.usedShowSolution) {
          if (App.core.audio) App.core.audio.playVictoryFanfare();
          if (App.core.fireworks) App.core.fireworks.startCelebration();
          if (App.core.modals) {
            App.core.modals.openWinCelebration({
              celebrate: true,
              moves: S.moveCount,
              assistedMoves: S.assistedMoveCount,
              gameBadgeText: `🧩 SUDOKU ${S.gridSize}×${S.gridSize}`
            });
          }
        }
      }
    } else {
      donePill.textContent = tr.inProgress;
      donePill.className = 'val-pill warn';
    }
    if (App.core.timer) App.core.timer.updateTimerDisplay();
    scheduleIconResize();
  }

    return {
      clearAllHighlights,
      sdkCloseCellPickerSheet,
      sdkOpenCellPickerSheet,
      sdkComputeCellIconFontSize,
      sdkApplyAllCellIconSizes,
      sdkBuildBoardDOM,
      sdkBuildSymbolPad,
      sdkRenderCellPickerSheet,
      sdkRenderSelectionOverlaySVG,
      syncDockAndTileMarchingSVG,
      sdkRefreshUI,
      scheduleIconResize,
      cancelPendingFrames
    };
  }

  sudokuNS.createRenderer = createRenderer;
})(window.GamesApp);
