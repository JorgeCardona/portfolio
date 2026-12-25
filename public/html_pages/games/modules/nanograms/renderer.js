/* ============================================================================
   GamesApp — Nanograms (Picross) Module: Renderer
   Renders clue headers, thick 5×5 guide lines, hover row/col highlight,
   tool toggle (■ Fill / ✕ Mark), and Victory / Game Over modals.
   ============================================================================ */
((App) => {
  'use strict';

  const ngNS = App.games.nanograms = App.games.nanograms || {};
  const qs = (id) => document.getElementById(id);

  function computeCellSize(size) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const maxW = Math.max(240, w - (size === 15 ? 210 : 160));
    const maxH = Math.max(240, h - (size === 15 ? 260 : 230));
    const raw = Math.floor(Math.min(maxW / size, maxH / size));
    if (size === 5)  return Math.max(38, Math.min(64, raw));
    if (size === 10) return Math.max(26, Math.min(44, raw));
    return Math.max(18, Math.min(32, raw));
  }

  function render(stageEl, S) {
    if (!stageEl || !S.puzzle) return;
    const isEs = (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
    const St = ngNS.state;
    const n = S.size;
    const pz = S.puzzle;
    const cellSize = computeCellSize(n);
    const clueFs = n === 15 ? 10 : (n === 10 ? 11.5 : 13.5);

    stageEl.style.setProperty('--ng-cell-size', `${cellSize}px`);
    stageEl.style.setProperty('--ng-clue-fs', `${clueFs}px`);
    stageEl.style.setProperty('--ng-reveal-color', pz.color || '#22c55e');

    // Topbar pills
    const pRem = qs('valNanoRemaining');
    const pLives = qs('valNanoLives');
    if (pRem) pRem.textContent = `⬛ ${isEs ? 'Restantes' : 'Left'}: ${St.countRemaining(S)}`;
    if (pLives) {
      const hearts = S.livesEnabled
        ? `${'❤️'.repeat(S.lives)}${'🖤'.repeat(Math.max(0, S.maxLives - S.lives))}`
        : (isEs ? '∞ Libre' : '∞ Free');
      pLives.textContent = hearts;
    }

    // HUD inside stage
    const diffLabel = n === 5 ? (isEs ? 'Fácil 5×5' : 'Easy 5×5')
      : (n === 10 ? (isEs ? 'Medio 10×10' : 'Medium 10×10') : (isEs ? 'Difícil 15×15' : 'Hard 15×15'));
    const hudHtml = `
      <div class="ng-hud">
        <span class="ng-pill">🧩 ${diffLabel}</span>
        <span class="ng-pill">${isEs ? 'Puzzle' : 'Puzzle'} #${S.puzzleIdx + 1}</span>
        ${S.livesEnabled
          ? `<span class="ng-pill ng-hearts">${'❤️'.repeat(S.lives)}${'🖤'.repeat(Math.max(0, S.maxLives - S.lives))}</span>`
          : `<span class="ng-pill">∞ ${isEs ? 'Sin límite' : 'No limit'}</span>`}
        <span class="ng-pill">⬛ ${isEs ? 'Restantes' : 'Left'}: ${St.countRemaining(S)}</span>
      </div>
    `;

    // Column clues header row (stacked with discrete horizontal divider)
    let colHeaders = `<th class="ng-corner"></th>`;
    for (let c = 0; c < n; c++) {
      const done = St.isColComplete(S, c);
      const hov = (S.hoverC === c);
      const clueHtml = pz.colClues[c]
        .map((v, i) => `${i > 0 ? '<span class="ng-col-sep" aria-hidden="true"></span>' : ''}<span class="ng-clue-num">${v}</span>`)
        .join('');
      colHeaders += `<th class="ng-col-clue ${done ? 'done' : ''} ${hov ? 'hover' : ''}" data-ng-col="${c}"><div class="ng-col-clue-inner">${clueHtml}</div></th>`;
    }

    // Board rows (row clues separated with pipe `|`)
    let rowsHtml = '';
    for (let r = 0; r < n; r++) {
      const rDone = St.isRowComplete(S, r);
      const rHov = (S.hoverR === r);
      const rClueHtml = pz.rowClues[r]
        .map((v, i) => `${i > 0 ? '<span class="ng-clue-sep" aria-hidden="true">|</span>' : ''}<span class="ng-clue-num">${v}</span>`)
        .join('');
      let tds = `<th class="ng-row-clue ${rDone ? 'done' : ''} ${rHov ? 'hover' : ''}" data-ng-row="${r}"><div class="ng-row-clue-inner">${rClueHtml}</div></th>`;
      for (let c = 0; c < n; c++) {
        const val = S.board[r][c];
        const cls = ['ng-cell'];
        if (r % 5 === 0) cls.push('thick-top');
        if (c % 5 === 0) cls.push('thick-left');
        if (c === n - 1) cls.push('thick-right');
        if (r === n - 1) cls.push('thick-bottom');
        if (val === 1) cls.push('filled', S.won ? 'won-fill' : '');
        else if (val === 2) cls.push('marked');
        else if (val === 3) cls.push('error');
        if (S.errorCell && S.errorCell.r === r && S.errorCell.c === c) cls.push('shake');
        if (!S.won && (S.hoverR === r || S.hoverC === c) && val !== 1) cls.push('hover-line');
        const txt = (val === 2 || val === 3) ? '✕' : '';
        tds += `<td class="${cls.join(' ')}" data-r="${r}" data-c="${c}">${txt}</td>`;
      }
      rowsHtml += `<tr>${tds}</tr>`;
    }

    const toolbarHtml = `
      <div class="ng-toolbar">
        <button type="button" class="ng-tool-btn ${S.tool === 'fill' ? 'active' : ''}" id="ngToolFill">■ ${isEs ? 'Rellenar' : 'Fill'}</button>
        <button type="button" class="ng-tool-btn ${S.tool === 'mark' ? 'active' : ''}" id="ngToolMark">✕ ${isEs ? 'Marcar X' : 'Mark X'}</button>
        <button type="button" class="ng-tool-btn" id="ngBtnHint">💡 ${isEs ? 'Pista' : 'Hint'}</button>
        <button type="button" class="ng-tool-btn" id="ngBtnUndo" ${S.history.length ? '' : 'disabled'}>↩ ${isEs ? 'Deshacer' : 'Undo'}</button>
        <button type="button" class="ng-tool-btn" id="ngBtnReset">↺ ${isEs ? 'Reiniciar' : 'Reset'}</button>
        <button type="button" class="ng-tool-btn" id="ngBtnLives">${S.livesEnabled ? (isEs ? '❤️ Vidas: ON' : '❤️ Lives: ON') : (isEs ? '∞ Vidas: OFF' : '∞ Lives: OFF')}</button>
      </div>
    `;

    let modalHtml = '';
    if (S.won) {
      const elapsed = App.core.timer ? App.core.timer.getElapsedSeconds() : 0;
      const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
      const ss = String(elapsed % 60).padStart(2, '0');
      modalHtml = `
        <div class="ng-modal-backdrop" id="ngWinModal">
          <div class="ng-modal-card">
            <div style="font-size:42px;">🎉</div>
            <h3>${isEs ? '¡Puzzle completado!' : 'Puzzle Solved!'}</h3>
            <p><strong style="color:${pz.color};font-size:18px;">${isEs ? pz.nameEs : pz.nameEn}</strong><br>${isEs ? 'Tiempo' : 'Time'}: ${mm}:${ss} · ${isEs ? 'Pistas' : 'Hints'}: ${S.hintsUsed}</p>
            <div class="ng-modal-actions">
              <button type="button" class="ng-btn-green" id="ngNextPuzzleBtn">► ${isEs ? 'Siguiente Puzzle' : 'Next Puzzle'}</button>
              <button type="button" class="ng-btn-blue" id="ngCloseWinBtn">${isEs ? 'Ver dibujo' : 'View Art'}</button>
            </div>
          </div>
        </div>
      `;
    } else if (S.lost) {
      modalHtml = `
        <div class="ng-modal-backdrop" id="ngLoseModal">
          <div class="ng-modal-card lose">
            <div style="font-size:42px;">💔</div>
            <h3>${isEs ? 'Sin vidas' : 'Out of Lives'}</h3>
            <p>${isEs ? 'Has agotado tus 3 vidas en este puzzle.' : 'You ran out of lives on this puzzle.'}</p>
            <div class="ng-modal-actions">
              <button type="button" class="ng-btn-green" id="ngRetryBtn">↺ ${isEs ? 'Reintentar' : 'Retry'}</button>
              <button type="button" class="ng-btn-blue" id="ngNewPuzzleBtn">► ${isEs ? 'Nuevo Puzzle' : 'New Puzzle'}</button>
            </div>
          </div>
        </div>
      `;
    }

    stageEl.innerHTML = `
      ${hudHtml}
      <div class="ng-board-wrap">
        <table class="ng-grid-table" id="ngGridTable">
          <thead><tr>${colHeaders}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      ${toolbarHtml}
      ${modalHtml}
    `;
  }

  ngNS.renderer = { render };
})(window.GamesApp);
