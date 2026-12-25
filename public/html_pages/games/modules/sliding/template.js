/* ============================================================================
   GamesApp — Sliding Puzzle Module DOM Template
   ============================================================================ */
((App) => {
  'use strict';

  const slidingNS = App.games.sliding = App.games.sliding || {};

  slidingNS.stageHtml = `<main class="sliding-stage-area" id="slidingStageArea">
  <div class="sliding-solution-banner" id="slidingSolutionBanner">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
      <div>
        <div class="sliding-solution-step" id="slidingSolutionStep">🧩 Paso 1 / 1</div>
        <div class="sliding-solution-reason" id="slidingSolutionReason"></div>
      </div>

    </div>
  </div>
  <div class="sliding-main-layout">
    <aside class="sliding-guide-panel" id="slidingGuidePanel">
      <div class="sliding-guide-title" id="slidingGuideTitle">🗺️ Guide (1–N²)</div>
      <div class="sliding-guide-grid" id="slidingGuideGrid"></div>
    </aside>
    <div class="sliding-board-wrapper" id="slidingBoardWrapper">
      <div class="sliding-grid" id="slidingGrid"></div>
      <div class="sliding-pause-overlay" id="slidingPauseOverlay">⏸ Pausado</div>
    </div>
    <aside class="sliding-dpad-side" id="slidingDpadSide">
      <span class="ctrl-label" id="slidingMoveLabel" style="text-align:center;font-size:12.5px;">Move</span>
      <div class="dpad-cross slice-dpad" role="group" aria-label="Sliding Puzzle D-Pad">
        <button type="button" class="slice-btn dir-up dpad-up" id="btnSlidingUp" title="Up">▲</button>
        <button type="button" class="slice-btn dir-left dpad-left" id="btnSlidingLeft" title="Left">◀</button>
        <div class="dpad-center" aria-hidden="true"></div>
        <button type="button" class="slice-btn dir-right dpad-right" id="btnSlidingRight" title="Right">▶</button>
        <button type="button" class="slice-btn dir-down dpad-down" id="btnSlidingDown" title="Down">▼</button>
      </div>
    </aside>
  </div>
</main>`;
  slidingNS.modalsHtml = '';
})(window.GamesApp);
