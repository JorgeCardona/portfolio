/* ============================================================================
   GamesApp — Poker Module: Renderer (Reuses Solitaire Card Art & Themes)
   Explicitly delegates Royal SVGs and Animal/Fruit emojis to App.games.solitaire.
   ============================================================================ */
((App) => {
  'use strict';

  const pkNS = App.games.poker = App.games.poker || {};

  function getSolitaireHelpers() {
    return App.games.solitaire || {};
  }

  function renderCardHtml(card, theme, opts = {}) {
    const sol = getSolitaireHelpers();
    const isRed = typeof sol.isRed === 'function' ? sol.isRed(card.suit) : (card.suit === '♥' || card.suit === '♦');
    const faceDown = opts.forceHidden || !card.faceUp;
    const classes = ['pk-card'];
    if (opts.mini) classes.push('mini');
    if (opts.clickable) classes.push('clickable');
    if (opts.selected) classes.push('selected-discard');
    if (opts.highlighted) classes.push('pk-hint-card');

    if (faceDown) {
      classes.push('back');
      return `<div class="${classes.join(' ')}" data-card-id="${card.id}" aria-label="Hidden card"></div>`;
    }

    if (isRed) classes.push('red');
    const centerHtml = (typeof sol.getCardCenterHtml === 'function')
      ? sol.getCardCenterHtml(card, theme)
      : `<span class="classic-suit-center">${card.suit}</span>`;

    const dataIdx = (typeof opts.idx === 'number') ? ` data-card-idx="${opts.idx}"` : '';
    return `
      <div class="${classes.join(' ')}" data-card-id="${card.id}"${dataIdx}>
        <div class="pk-card-top">${card.rank}${card.suit}</div>
        <div class="pk-card-center">${centerHtml}</div>
        <div class="pk-card-bot">${card.rank}${card.suit}</div>
      </div>
    `;
  }

  function renderStage(stageEl, S, ui) {
    if (!stageEl) return;
    const isEs = (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
    const labels = pkNS.engine.MODE_LABELS;
    const variantLabel = (labels[S.activeVariant] && labels[S.activeVariant][isEs ? 'es' : 'en']) || S.activeVariant;
    const hero = S.players[0];
    const radarAdvice = (S.radarEnabled && S.phase !== 'showdown' && !hero.folded && pkNS.ai && typeof pkNS.ai.getHandAdvice === 'function')
      ? pkNS.ai.getHandAdvice(S)
      : null;
    const activeAdvice = S.assistData || radarAdvice;
    const hintSet = new Set((S.assistData && S.assistData.highlightCards) || []);
    const recAct = activeAdvice ? activeAdvice.recommendedAction : null;

    stageEl.classList.toggle('pk-assist-active', Boolean(S.assistData));
    stageEl.classList.toggle('pk-radar-active', Boolean(radarAdvice));

    // Stats strip
    const horseTag = S.mode === 'horse' ? ` · H.O.R.S.E. (${(S.horseIdx % 5) + 1}/5)` : '';
    const statsHtml = `
      <div class="pk-stats-bar">
        <span class="pk-chip-pill">${isEs ? 'Variante' : 'Variant'}: <strong>${variantLabel}${horseTag}</strong></span>
        <span class="pk-chip-pill">🪙 ${isEs ? 'Fichas' : 'Chips'}: <strong>${hero.chips}</strong></span>
        <span class="pk-chip-pill">💰 ${isEs ? 'Bote' : 'Pot'}: <strong>${S.pot}</strong></span>
        ${S.isHouseGame ? `<span class="pk-chip-pill">🎯 ${isEs ? 'Meta' : 'Goal'}: <strong>${S.targetChips || S.startingChips * 2}</strong></span>` : ''}
        <span class="pk-chip-pill"># <strong>${S.handNum}</strong></span>
      </div>
    `;

    // Assist / Demo banner (with visual strength meter when Assist advice is active)
    const bannerMsg = ui.bannerMsg || (S.assistData ? (isEs ? S.assistData.msgEs : S.assistData.msgEn) : '');
    const assistMeterHtml = S.assistData ? `
      <div class="pk-banner-top">
        <span><strong>${isEs ? S.assistData.strengthLabelEs : S.assistData.strengthLabelEn}</strong></span>
        <div class="pk-meter-track"><div class="pk-meter-fill tier-${S.assistData.tier || 'medium'}" style="width:${S.assistData.winChancePct || 0}%;"></div></div>
        <span>${S.assistData.winChancePct || 0}%</span>
        <span class="pk-rec-pill">${isEs ? (S.assistData.actionEs || S.assistData.action) : S.assistData.action}</span>
      </div>
    ` : '';
    const bannerHtml = `
      <div class="pk-banner ${bannerMsg ? 'show' : ''}" id="pkBanner">
        <div class="pk-banner-body">
          ${assistMeterHtml}
          <span>${bannerMsg}</span>
        </div>
        ${bannerMsg ? `<button type="button" class="pk-banner-close" id="pkBannerClose" title="Close">✕</button>` : ''}
      </div>
    `;

    // Live Radar panel above hero seat (never covers cards)
    const radarHtml = radarAdvice ? `
      <div class="pk-radar-panel tier-${radarAdvice.tier || 'medium'}" id="pkRadarPanel">
        <span>📡 ${isEs ? radarAdvice.strengthLabelEs : radarAdvice.strengthLabelEn}</span>
        <div class="pk-meter-track"><div class="pk-meter-fill tier-${radarAdvice.tier || 'medium'}" style="width:${radarAdvice.winChancePct || 0}%;"></div></div>
        <span>${radarAdvice.winChancePct || 0}%</span>
        <span class="pk-rec-pill">${isEs ? (radarAdvice.actionEs || radarAdvice.action) : radarAdvice.action}</span>
      </div>
    ` : '';

    // Opponents or Dealer row
    let topRowHtml = '';
    if (S.isHouseGame) {
      const dealerTitle = isEs ? '🎩 Banca (Dealer)' : '🎩 Dealer';
      const qualTxt = S.activeVariant === 'three-card-poker'
        ? (isEs ? 'Califica con Q+' : 'Qualifies Q+')
        : (isEs ? 'Califica con A-K+' : 'Qualifies A-K+');
      const dCards = S.dealerHand.map(c => renderCardHtml(c, S.activeTheme)).join('');
      const payTxt = S.activeVariant === 'caribbean-stud'
        ? (isEs ? 'Pagos: Real 100:1 · Esc.Color 50:1 · Póker 20:1 · Full 7:1 · Color 5:1 · Esc. 4:1' : 'Payouts: Royal 100:1 · SF 50:1 · 4K 20:1 · FH 7:1 · Flush 5:1 · Str 4:1')
        : (isEs ? 'Pagos: Esc.Color 5:1 · Trío 4:1 · Esc. 1:1' : 'Payouts: SF 5:1 · Trips 4:1 · Str 1:1');
      topRowHtml = `
        <div class="pk-dealer-row">
          <div class="pk-seat ${S.phase === 'showdown' && !S.winnerIds.includes(0) ? 'winner' : ''}">
            <div class="pk-seat-head">
              <span>${dealerTitle}</span>
              <span class="pk-seat-badge">${qualTxt}</span>
            </div>
            <div class="pk-cards-row">${dCards}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:center;"><div class="pk-payout-box">${payTxt}</div></div>
      `;
    } else {
      const oppSeats = S.players.slice(1).map(p => {
        const isOut = Boolean(p.eliminated);
        const isTurn = (!isOut && S.phase === 'betting' && S.activeSeat === p.id);
        const isWin = S.winnerIds.includes(p.id);
        const cls = ['pk-seat'];
        if (isTurn) cls.push('active-turn');
        if (isWin) cls.push('winner');
        if (p.folded || isOut) cls.push('folded');
        if (isOut) cls.push('eliminated');
        const cardsHtml = isOut
          ? `<div class="pk-out-tag">${isEs ? '❌ ELIMINADO' : '❌ OUT'}</div>`
          : p.hole.map(c => renderCardHtml(c, S.activeTheme, { mini: true, forceHidden: !c.faceUp })).join('');
        const evalTxt = isOut
          ? `<span class="pk-seat-badge pk-out-badge">${isEs ? 'OUT' : 'OUT'}</span>`
          : ((S.phase === 'showdown' && !p.folded && p.evalHigh)
            ? `<span class="pk-seat-badge">${isEs ? p.evalHigh.nameEs : p.evalHigh.nameEn}</span>`
            : (p.lastAction ? `<span class="pk-seat-badge">${p.lastAction}</span>` : ''));
        return `
          <div class="${cls.join(' ')}">
            <div class="pk-seat-head">
              <span>${isEs ? p.nameEs : p.nameEn} · 🪙${p.chips}</span>
              ${evalTxt}
            </div>
            <div class="pk-cards-row">${cardsHtml}</div>
          </div>
        `;
      }).join('');
      topRowHtml = `<div class="pk-opponents-row">${oppSeats}</div>`;
    }

    // Center community board & pot
    const boardCardsHtml = S.board.map(c => renderCardHtml(c, S.activeTheme)).join('');
    const winnerBannerHtml = (S.phase === 'showdown' && (S.winnerSummaryEn || S.winnerSummaryEs))
      ? `<div class="pk-winner-banner">🏆 ${isEs ? S.winnerSummaryEs : S.winnerSummaryEn}</div>`
      : '';
    const centerHtml = `
      <div class="pk-center">
        <div class="pk-pot-display">💰 ${isEs ? 'Bote' : 'Pot'}: ${S.pot}</div>
        ${boardCardsHtml ? `<div class="pk-cards-row">${boardCardsHtml}</div>` : ''}
        ${winnerBannerHtml}
      </div>
    `;

    // Hero seat
    const isHeroTurn = (S.phase === 'betting' && S.activeSeat === 0) || (S.phase === 'draw' && S.activeSeat === 0);
    const isHeroWin = S.winnerIds.includes(0);
    const heroCls = ['pk-seat', 'pk-hero-seat'];
    if (isHeroTurn) heroCls.push('active-turn');
    if (isHeroWin) heroCls.push('winner');
    if (hero.folded) heroCls.push('folded');

    const heroEvalTxt = (S.phase === 'showdown' && hero.evalHigh)
      ? `<span class="pk-seat-badge">${isEs ? hero.evalHigh.nameEs : hero.evalHigh.nameEn}</span>`
      : (hero.bet > 0 ? `<span class="pk-seat-badge">${isEs ? 'Apuesta' : 'Bet'}: ${hero.bet}</span>` : '');
    const heroCardsHtml = hero.hole.map((c, idx) => renderCardHtml(c, S.activeTheme, {
      idx,
      clickable: (S.phase === 'draw' && !hero.folded),
      selected: S.selectedDiscards.has(idx),
      highlighted: hintSet.has(c.id)
    })).join('');

    const heroHtml = `
      <div class="${heroCls.join(' ')}">
        <div class="pk-seat-head">
          <span>${isEs ? hero.nameEs : hero.nameEn} · 🪙${hero.chips}</span>
          ${heroEvalTxt}
        </div>
        <div class="pk-cards-row">${heroCardsHtml}</div>
      </div>
    `;

    // Controls
    let controlsHtml = '';
    if (S.phase === 'showdown') {
      controlsHtml = `
        <div class="pk-controls">
          <div class="pk-btn-row">
            <button type="button" class="pk-action-btn pk-next" id="pkNextHandBtn">▶ ${isEs ? 'Siguiente mano' : 'Next Hand'}</button>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="pkAutoAdvance" ${S.autoAdvance ? 'checked' : ''} style="accent-color:#10b981;">
              <span>${isEs ? 'Avanzar auto' : 'Auto-advance'}</span>
            </label>
          </div>
        </div>
      `;
    } else if (S.phase === 'draw' && S.activeSeat === 0) {
      const selCount = S.selectedDiscards.size;
      controlsHtml = `
        <div class="pk-controls">
          <div style="font-size:12px;font-weight:700;color:#fde047;">
            ${isEs ? 'Toca las cartas que quieras cambiar y pulsa Cambiar:' : 'Tap cards to replace, then press Draw:'}
          </div>
          <div class="pk-btn-row">
            <button type="button" class="pk-action-btn pk-call ${recAct === 'draw' ? 'pk-hint-action' : ''}" id="pkDrawBtn">🔄 ${isEs ? `Cambiar (${selCount})` : `Draw (${selCount})`}</button>
            <button type="button" class="pk-action-btn pk-check ${recAct === 'standpat' ? 'pk-hint-action' : ''}" id="pkStandPatBtn">✋ ${isEs ? 'Servido' : 'Stand Pat'}</button>
          </div>
        </div>
      `;
    } else if (S.isHouseGame && S.phase === 'betting') {
      const raiseMult = S.activeVariant === 'three-card-poker' ? 1 : 2;
      controlsHtml = `
        <div class="pk-controls">
          <div class="pk-btn-row">
            <button type="button" class="pk-action-btn pk-fold ${recAct === 'fold' ? 'pk-hint-action' : ''}" id="pkFoldBtn">✕ ${isEs ? 'Retirarse' : 'Fold'}</button>
            <button type="button" class="pk-action-btn pk-call ${recAct === 'play' ? 'pk-hint-action' : ''}" id="pkPlayBtn">▶ ${isEs ? `Jugar / Igualar (${raiseMult}× Ante)` : `Play / Call (${raiseMult}× Ante)`}</button>
          </div>
        </div>
      `;
    } else if (S.phase === 'betting' && S.activeSeat === 0) {
      const toCall = Math.max(0, S.currentBet - hero.bet);
      const minRaise = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
      const maxRaise = hero.chips + hero.bet;
      const curRaise = Math.min(maxRaise, Math.max(minRaise, ui.raiseTarget || minRaise));
      controlsHtml = `
        <div class="pk-controls">
          <div class="pk-btn-row">
            <button type="button" class="pk-action-btn pk-fold ${recAct === 'fold' ? 'pk-hint-action' : ''}" id="pkFoldBtn">✕ ${isEs ? 'Retirarse' : 'Fold'}</button>
            ${toCall === 0
              ? `<button type="button" class="pk-action-btn pk-check ${recAct === 'check' ? 'pk-hint-action' : ''}" id="pkCheckBtn">✓ ${isEs ? 'Pasar' : 'Check'}</button>`
              : `<button type="button" class="pk-action-btn pk-call ${recAct === 'call' ? 'pk-hint-action' : ''}" id="pkCallBtn">＝ ${isEs ? `Igualar ${toCall}` : `Call ${toCall}`}</button>`}
            <button type="button" class="pk-action-btn pk-raise ${recAct === 'raise' ? 'pk-hint-action' : ''}" id="pkRaiseBtn">⬆ ${isEs ? `Subir ${curRaise}` : `Raise ${curRaise}`}</button>
          </div>
          ${hero.chips > toCall ? `
            <div class="pk-btn-row">
              <button type="button" class="pk-quick" data-pk-q="min">Min</button>
              <button type="button" class="pk-quick" data-pk-q="half">½ Pot</button>
              <button type="button" class="pk-quick" data-pk-q="pot">Pot</button>
              <button type="button" class="pk-quick" data-pk-q="allin">All-In</button>
              <button type="button" class="pk-quick" id="pkCustomRaiseBtn">⌨ ${isEs ? 'Personalizado' : 'Custom'}</button>
              <input type="range" class="pk-raise-slider" id="pkRaiseSlider" min="${minRaise}" max="${maxRaise}" step="10" value="${curRaise}">
            </div>
          ` : ''}
        </div>
      `;
    } else if (S.phase === 'runout') {
      controlsHtml = `
        <div class="pk-controls">
          <div style="font-size:13px;font-weight:800;color:#fde047;">
            ${isEs ? '🔥 ¡All-In! Repartiendo cartas restantes…' : '🔥 All-In! Dealing remaining cards…'}
          </div>
        </div>
      `;
    } else {
      controlsHtml = `
        <div class="pk-controls">
          <div style="font-size:12.5px;font-weight:700;opacity:0.9;">
            ${isEs ? '⏳ Esperando turno de los bots…' : '⏳ Waiting for bots…'}
          </div>
        </div>
      `;
    }

    const latestLog = S.actionLog[0] ? (isEs ? S.actionLog[0].es : S.actionLog[0].en) : '';

    const bankruptModalHtml = S.bankrupt ? `
      <div class="pk-bankrupt-backdrop" id="pkBankruptModal">
        <div class="pk-bankrupt-card">
          <div style="font-size:44px;line-height:1;">💸</div>
          <h3>${isEs ? '¡Sin fichas!' : 'Out of Chips!'}</h3>
          <p>${isEs
            ? `Te quedaste sin fichas tras <strong>${S.handNum}</strong> mano(s).`
            : `You ran out of chips after <strong>${S.handNum}</strong> hand(s).`}</p>
          <div class="pk-btn-row">
            <button type="button" class="pk-action-btn pk-next" id="pkPlayAgainBtn">↺ ${isEs ? 'Jugar de nuevo' : 'Play Again'}</button>
            <button type="button" class="pk-action-btn pk-call" id="pkNewSessionBtn">✨ ${isEs ? 'Nueva sesión' : 'New Session'}</button>
          </div>
        </div>
      </div>
    ` : '';

    const numpadMin = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
    const numpadMax = hero.chips + hero.bet;
    const npVal = Math.max(0, Number(ui.numpadValue) || 0);
    const npInvalidLow = npVal < numpadMin;
    const numpadModalHtml = (ui.numpadOpen && S.phase === 'betting' && S.activeSeat === 0 && hero.chips > Math.max(0, S.currentBet - hero.bet)) ? `
      <div class="pk-numpad-backdrop" id="pkNumpadModal">
        <div class="pk-numpad-card" role="dialog" aria-modal="true">
          <div class="pk-numpad-display">
            <div class="pk-numpad-amount">${npVal}</div>
            <div class="pk-numpad-range">Min: <strong>${numpadMin}</strong> · Max: <strong>${numpadMax}</strong></div>
          </div>
          <div class="pk-numpad-warn">${ui.numpadWarn || (npInvalidLow ? (isEs ? `Subida mínima: ${numpadMin}` : `Min raise: ${numpadMin}`) : '')}</div>
          <div class="pk-numpad-quick">
            <button type="button" data-pk-np-add="50">+50</button>
            <button type="button" data-pk-np-add="100">+100</button>
            <button type="button" data-pk-np-add="500">+500</button>
            <button type="button" data-pk-np-add="max">Max</button>
          </div>
          <div class="pk-numpad-grid">
            ${['1','2','3','4','5','6','7','8','9','⌫','0','C'].map(k => `
              <button type="button" class="pk-numpad-key ${(k === '⌫' || k === 'C') ? 'pk-key-fn' : ''}" data-pk-np-key="${k}">${k}</button>
            `).join('')}
          </div>
          <div class="pk-numpad-actions">
            <button type="button" class="pk-action-btn pk-check" id="pkNumpadCancel">${isEs ? 'Cancelar' : 'Cancel'}</button>
            <button type="button" class="pk-action-btn pk-raise" id="pkNumpadConfirm" ${npInvalidLow ? 'disabled' : ''}>${isEs ? `Confirmar subida ${npVal}` : `Confirm Raise ${npVal}`}</button>
          </div>
        </div>
      </div>
    ` : '';

    stageEl.innerHTML = `
      ${statsHtml}
      ${bannerHtml}
      <div class="pk-table">
        ${topRowHtml}
        ${centerHtml}
        ${radarHtml}
        ${heroHtml}
        ${controlsHtml}
        ${latestLog ? `<div class="pk-log" style="margin:0 auto;">${latestLog}</div>` : ''}
      </div>
      ${bankruptModalHtml}
      ${numpadModalHtml}
    `;
  }

  pkNS.renderer = {
    renderCardHtml,
    renderStage
  };
})(window.GamesApp);
