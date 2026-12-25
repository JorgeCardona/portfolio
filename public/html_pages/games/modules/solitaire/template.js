/* ============================================================================
   GamesApp — Solitaire Collection Module DOM Template
   Uses the suite's shared .topbar, .solution-controls-bar, and #winModal.
   ============================================================================ */
((App) => {
  'use strict';

  const solNS = App.games.solitaire = App.games.solitaire || {};

  solNS.stageHtml = `<main class="solitaire-stage-area theme-royal" id="solitaireStageArea">
  <div class="solitaire-solver-note" id="solitaireSolverNote" style="display:none;"></div>
  <div class="board" id="solitaireBoard"></div>
</main>`;
  solNS.modalsHtml = '';
})(window.GamesApp);
