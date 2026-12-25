/* ============================================================================
   GamesApp — Rubik Module DOM Templates
   Extracted verbatim from public/html_pages/rubik_matrix.html (L3392-L3471)
   ============================================================================ */
((App) => {
  'use strict';

  App.games.rubik = App.games.rubik || {};

  App.games.rubik.template = {
    viewsHtml: `<div class="views-panel hidden" id="viewsPanel"></div>`,
    stageHtml: `<div class="play-area" id="rubikPlayArea">
  <div id="rubikSolutionBanner" style="display:none;margin:4px 12px 6px;padding:6px 12px;border-radius:12px;background:linear-gradient(135deg,#0f172a,#1e293b);border:1.5px solid rgba(56,189,248,0.55);color:#f8fafc;font-size:12px;font-weight:700;box-shadow:0 6px 18px rgba(15,23,42,0.22);z-index:25;flex-shrink:0;">
    <div id="rubikSolutionStep1" style="text-align:center;font-size:13px;font-weight:800;color:#7dd3fc;margin-bottom:4px;line-height:1.22;"></div>
    <div id="rubikSolutionCols" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-items:start;text-align:left;line-height:1.22;">
      <div style="background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.2);border-radius:8px;padding:4px 8px;">
        <div id="rubikSolCol2Title" style="color:#fcd34d;font-weight:800;margin-bottom:2px;font-size:11.5px;"></div>
        <div id="rubikSolCol2Body" style="white-space:pre-line;font-size:11px;color:#f1f5f9;"></div>
      </div>
      <div style="background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.2);border-radius:8px;padding:4px 8px;">
        <div id="rubikSolCol3Title" style="color:#6ee7b7;font-weight:800;margin-bottom:2px;font-size:11.5px;"></div>
        <div id="rubikSolCol3Body" style="white-space:pre-line;font-size:11px;color:#f1f5f9;"></div>
      </div>
      <div style="background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.2);border-radius:8px;padding:4px 8px;">
        <div id="rubikSolCol4Title" style="color:#fda4af;font-weight:800;margin-bottom:2px;font-size:11.5px;"></div>
        <div id="rubikSolCol4Body" style="white-space:pre-line;font-size:11px;color:#f1f5f9;"></div>
      </div>
    </div>
    <span id="rubikSolutionBannerText" style="display:none !important;"></span>
  </div>
  <div class="stage">
    <div class="cube-pane pane-side hidden" id="paneLeft">
      <div class="pane-legend">
        <div class="pane-legend-title" id="leftLegendTitle">🔄 Hidden side faces</div>
        <div class="pane-legend-sub" id="leftLegendSub">Shows the 2 rear sides not visible at the front</div>
      </div>
      <canvas id="cvLeft"></canvas>
    </div>
    <div class="cube-pane pane-center"><canvas id="cvCenter"></canvas></div>
    <div class="cube-pane pane-side hidden" id="paneRight">
      <div class="pane-legend">
        <div class="pane-legend-title" id="rightLegendTitle">🔃 Inverted view (Bottom on top)</div>
        <div class="pane-legend-sub" id="rightLegendSub">Flips the cube upside down to see the bottom face</div>
      </div>
      <canvas id="cvRight"></canvas>
    </div>

    <div class="bottombar">
      <div class="ctrl-group">
        <span class="ctrl-label" id="centerViewLabel">Rotate Cube:</span>
        <div class="dpad-cross" role="group" aria-label="Rotate Cube D-Pad">
          <button class="view-btn dpad-up" id="btnViewUp" title="Up">▲</button>
          <button class="view-btn dpad-left" id="btnViewLeft" title="Left">◀</button>
          <div class="dpad-center" aria-hidden="true"></div>
          <button class="view-btn dpad-right" id="btnViewRight" title="Right">▶</button>
          <button class="view-btn dpad-down" id="btnViewDown" title="Down">▼</button>
        </div>
      </div>

      <div class="ctrl-group">
        <span class="ctrl-label" id="selTileLabel">Selected tile:</span>
        <span class="sel-badge" id="selBadge">Click a cube tile</span>
      </div>

      <div class="ctrl-group">
        <span class="ctrl-label" id="moveSliceLabel">Move Row / Column:</span>
        <div class="dpad-cross slice-dpad" role="group" aria-label="Move Row or Column D-Pad">
          <button class="slice-btn dir-up dpad-up" id="btnSliceUp" title="Up" disabled>▲</button>
          <button class="slice-btn dir-left dpad-left" id="btnSliceLeft" title="Left" disabled>◀</button>
          <div class="dpad-center" aria-hidden="true"></div>
          <button class="slice-btn dir-right dpad-right" id="btnSliceRight" title="Right" disabled>▶</button>
          <button class="slice-btn dir-down dpad-down" id="btnSliceDown" title="Down" disabled>▼</button>
        </div>
      </div>

      <div class="ctrl-group" style="display:none;">
        <select class="undo-select" id="undoCount" title="Select how many moves to undo (max 5)">
          <option value="1" selected>1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
          <option value="5">5</option>
        </select>
        <span class="ctrl-label" id="movesWordLabel" style="margin-left: 4px; margin-right: 0;">moves</span>
      </div>
    </div>
  </div>
</div>`
  };
})(window.GamesApp);
