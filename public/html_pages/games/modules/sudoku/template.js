/* ============================================================================
   GamesApp — Sudoku Module DOM Templates
   ============================================================================ */
((App) => {
  'use strict';

  const sudokuNS = App.games.sudoku = App.games.sudoku || {};

  sudokuNS.stageHtml = `<main class="sudoku-stage-area" id="sudokuStageArea">
  <aside class="sudoku-left-dock" id="sudokuBottomPadBar">
    <span class="sudoku-pad-label" id="sudokuPadLabel">Pick tile</span>
    <div class="sudoku-symbol-pad" id="sudokuSymbolPad"></div>
  </aside>
  <div style="flex:1 1 0;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;">
    <div id="sudokuSolutionBanner" style="display:none;width:100%;max-width:640px;padding:10px 16px;border-radius:14px;background:linear-gradient(135deg,#0f172a,#1e293b);border:1.5px solid rgba(56,189,248,0.55);color:#f8fafc;font-size:14px;font-weight:700;text-align:center;box-shadow:0 8px 24px rgba(15,23,42,0.22);">
      <span id="sudokuSolutionBannerText"></span>
      
    </div>
    <div class="sudoku-board-container" id="sudokuBoardContainer">
      <div class="sdk-coord-top-row" id="sdkCoordTopRow"></div>
      <div class="sdk-coord-body-row">
        <div class="sdk-coord-left-col" id="sdkCoordLeftCol"></div>
        <div class="sudoku-grid" id="sudokuGrid"></div>
      </div>
    </div>
  </div>
</main>`;

  sudokuNS.modalsHtml = `<div class="cell-picker-sheet" id="sudokuCellPickerSheet">
  <div class="sheet-header">
    <div class="sheet-title-group">
      <span class="sheet-title" id="sudokuSheetCellTitle">Cell R1 · C1</span>
      <span class="sheet-region-badge" id="sudokuSheetRegionBadge">R1 · C1</span>
    </div>
    <button class="sheet-close-btn" id="btnSudokuSheetClose">✕</button>
  </div>
  <div id="sudokuSheetOptionsContainer"></div>
  <div class="sheet-actions" id="sudokuSheetActionsRow">
    <div class="sheet-actions-left">
      <button class="sheet-pill-btn" id="btnSudokuSheetNotes">✏️ Notes: OFF</button>
      <button class="sheet-pill-btn erase-btn" id="btnSudokuSheetErase">⌫ Erase</button>
      <button class="sheet-pill-btn assist-btn" id="btnSudokuSheetHint">💡 Assist here</button>
    </div>
    <div class="sheet-actions-right">
      <button class="sheet-undo-btn" id="btnSudokuSheetUndo" disabled title="Undo">↩</button>
    </div>
  </div>
</div>

<!-- MODAL CONFIRMACIÓN DE PISTA SUDOKU -->
<div class="assist-modal-backdrop" id="sudokuHintConfirmModal" role="dialog" aria-modal="true">
  <div class="assist-modal" style="max-width: 400px;">
    <div class="assist-modal-icon">💡</div>
    <div class="assist-modal-title" id="sudokuHintConfirmTitle">💡 Use Assist?</div>
    <div class="assist-modal-sub" id="sudokuHintConfirmBody">The cell will light up with the Rubik Matrix glow and reveal its tile.</div>
    <div class="assist-modal-actions">
      <button type="button" class="assist-choice-btn assist-choice-yes is-focused" id="btnSudokuAcceptHint">✨ Yes</button>
      <button type="button" class="assist-choice-btn assist-choice-no" id="btnSudokuCancelHint">Cancel</button>
    </div>
  </div>
</div>`;
})(window.GamesApp);
