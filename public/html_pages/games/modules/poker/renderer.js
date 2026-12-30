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

  const RANK_HIGH = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
  const RANK_LOW  = { 'A': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13 };
  const SUIT_ORD  = { '♠': 0, '♥': 1, '♦': 2, '♣': 3 };

  function sortCardsForDisplay(cards, variant, respectFaceUp = false) {
    const isLow = (variant === 'razz');
    const tbl = isLow ? RANK_LOW : RANK_HIGH;
    const items = cards.map((card, origIdx) => ({ card, origIdx }));
    items.sort((a, b) => {
      if (respectFaceUp) {
        const aUp = a.card.faceUp ? 1 : 0;
        const bUp = b.card.faceUp ? 1 : 0;
        if (aUp !== bUp) return bUp - aUp;
        if (!aUp && !bUp) return a.origIdx - b.origIdx;
      }
      const ra = tbl[a.card.rank] || 0;
      const rb = tbl[b.card.rank] || 0;
      if (ra !== rb) return isLow ? (ra - rb) : (rb - ra);
      return (SUIT_ORD[a.card.suit] ?? 9) - (SUIT_ORD[b.card.suit] ?? 9);
    });
    return items;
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
      <div class="${classes.join(' ')}" data-card-id="${card.id}" data-suit="${card.suit}"${dataIdx}>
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

    // Duplicate middle stats bar removed — Pot, Chips & Game #X live in .topbar
    const statsHtml = '';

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

    function renderOpponentSeat(p, posKey) {
      const isOut = Boolean(p.eliminated);
      const isTurn = (!isOut && S.phase === 'betting' && S.activeSeat === p.id);
      const isWin = S.winnerIds.includes(p.id);
      const cls = ['pk-seat', `pk-seat-${posKey}`];
      if (isTurn) cls.push('active-turn');
      if (isWin) {
        cls.push('winner');
        if (S.winnerIds.length > 1) cls.push('win-tie');
        else if (p.id === 1) cls.push('win-luna');
        else if (p.id === 2) cls.push('win-max');
        else if (p.id === 3) cls.push('win-iris');
      }
      if (p.folded || isOut) cls.push('folded');
      if (isOut) cls.push('eliminated');
      const isSide = (posKey === 'left' || posKey === 'right');
      const cardsHtml = isOut
        ? `<div class="pk-out-tag">${isEs ? '❌ ELIMINADO' : '❌ OUT'}</div>`
        : sortCardsForDisplay(p.hole, S.variant, true).map(({ card: c }) => {
            const cHtml = renderCardHtml(c, S.activeTheme, { forceHidden: !c.faceUp });
            return isSide ? `<div class="pk-card-rot-slot">${cHtml}</div>` : cHtml;
          }).join('');
      const evalTxt = isOut
        ? `<span class="pk-seat-badge pk-out-badge">OUT</span>`
        : ((S.phase === 'showdown' && !p.folded && p.evalHigh)
          ? `<span class="pk-seat-badge">${isEs ? p.evalHigh.nameEs : p.evalHigh.nameEn}</span>`
          : (p.lastAction ? `<span class="pk-seat-badge">${p.lastAction}</span>` : ''));
      const nCardsAttr = isSide ? ` style="--n-cards:${Math.max(1, p.hole.length)};"` : '';
      return `
        <div class="pk-seat-slot pk-slot-${posKey}">
          <div class="${cls.join(' ')}"${nCardsAttr}>
            <div class="pk-seat-head">
              <span>${isEs ? p.nameEs : p.nameEn} · 🪙${p.chips}</span>
              ${evalTxt}
            </div>
            <div class="pk-cards-row">${cardsHtml}</div>
          </div>
        </div>
      `;
    }

    // Opponents or Dealer row (Square table: Luna left, Max top, Iris right)
    let seatsHtml = '';
    if (S.isHouseGame) {
      const dealerTitle = isEs ? '🎩 Banca (Dealer)' : '🎩 Dealer';
      const qualTxt = S.activeVariant === 'three-card-poker'
        ? (isEs ? 'Califica con Q+' : 'Qualifies Q+')
        : (isEs ? 'Califica con A-K+' : 'Qualifies A-K+');
      const dCards = S.dealerHand.map(c => renderCardHtml(c, S.activeTheme)).join('');
      const payTxt = S.activeVariant === 'caribbean-stud'
        ? (isEs ? 'Pagos: Real 100:1 · Esc.Color 50:1 · Póker 20:1 · Full 7:1 · Color 5:1 · Esc. 4:1' : 'Payouts: Royal 100:1 · SF 50:1 · 4K 20:1 · FH 7:1 · Flush 5:1 · Str 4:1')
        : (isEs ? 'Pagos: Esc.Color 5:1 · Trío 4:1 · Esc. 1:1' : 'Payouts: SF 5:1 · Trips 4:1 · Str 1:1');
      seatsHtml = `
        <div class="pk-seat-slot pk-slot-top">
          <div class="pk-dealer-wrap">
            <div class="pk-seat ${S.phase === 'showdown' && !S.winnerIds.includes(0) ? 'winner' : ''}">
              <div class="pk-seat-head">
                <span>${dealerTitle}</span>
                <span class="pk-seat-badge">${qualTxt}</span>
              </div>
              <div class="pk-cards-row">${dCards}</div>
            </div>
            <div class="pk-payout-box">${payTxt}</div>
          </div>
        </div>
      `;
    } else {
      const luna = S.players[1];
      const max  = S.players[2];
      const iris = S.players[3];
      seatsHtml = `
        ${renderOpponentSeat(max, 'top')}
        ${renderOpponentSeat(luna, 'left')}
        ${renderOpponentSeat(iris, 'right')}
      `;
    }

    // Center community board & pot
    const playersWithChips = S.players.filter(p => !p.eliminated && p.chips > 0).length;
    const isGameOverState = Boolean(S.bankrupt || S.sessionWon || (!S.isHouseGame && playersWithChips <= 1));
    const boardCardsHtml = S.board.map(c => renderCardHtml(c, S.activeTheme)).join('');
    let winColorCls = 'win-you';
    if (S.bankrupt) winColorCls = 'win-max';
    else if (S.sessionWon) winColorCls = 'win-you';
    else if (S.winnerIds.length > 1) winColorCls = 'win-tie';
    else if (S.winnerIds[0] === 0) winColorCls = 'win-you';
    else if (S.winnerIds[0] === 1) winColorCls = 'win-luna';
    else if (S.winnerIds[0] === 2) winColorCls = 'win-max';
    else if (S.winnerIds[0] === 3) winColorCls = 'win-iris';
    else if (S.isHouseGame && S.phase === 'showdown' && !S.winnerIds.includes(0)) winColorCls = 'win-max';
    const winnerBannerHtml = isGameOverState
      ? `<div class="pk-winner-banner pk-gameover-banner ${winColorCls}">${S.bankrupt
          ? (isEs ? '💸 Game Over — ¡Sin fichas!' : '💸 Game Over — Out of Chips!')
          : (isEs ? '🏆 ¡Ganaste la partida!' : '🏆 You Win the Game!')}</div>`
      : ((S.phase === 'showdown' && (S.winnerSummaryEn || S.winnerSummaryEs))
        ? `<div class="pk-winner-banner ${winColorCls}">🏆 ${isEs ? S.winnerSummaryEs : S.winnerSummaryEn}</div>`
        : '');
    const latestLog = (S.phase !== 'showdown' && !isGameOverState && S.actionLog[0])
      ? (isEs ? S.actionLog[0].es : S.actionLog[0].en)
      : '';
    const centerHtml = `
      <div class="pk-center pk-slot-center">
        <div class="pk-pot-display">💰 ${isEs ? 'Bote' : 'Pot'}: ${S.pot}</div>
        ${boardCardsHtml ? `<div class="pk-center-frame"><div class="pk-cards-row pk-board-row">${boardCardsHtml}</div></div>` : ''}
        ${winnerBannerHtml}
        ${latestLog ? `<div class="pk-log">${latestLog}</div>` : ''}
      </div>
    `;

    // Hero seat
    const isHeroTurn = (S.phase === 'betting' && S.activeSeat === 0) || (S.phase === 'draw' && S.activeSeat === 0);
    const isHeroWin = S.winnerIds.includes(0);
    const heroCls = ['pk-seat', 'pk-hero-seat'];
    if (isHeroTurn) heroCls.push('active-turn');
    if (isHeroWin) {
      heroCls.push('winner');
      heroCls.push(S.winnerIds.length > 1 ? 'win-tie' : 'win-you');
    }
    if (hero.folded) heroCls.push('folded');

    const heroEvalTxt = (S.phase === 'showdown' && hero.evalHigh)
      ? `<span class="pk-seat-badge">${isEs ? hero.evalHigh.nameEs : hero.evalHigh.nameEn}</span>`
      : (hero.bet > 0 ? `<span class="pk-seat-badge">${isEs ? 'Apuesta' : 'Bet'}: ${hero.bet}</span>` : '');
    const heroCardsHtml = sortCardsForDisplay(hero.hole, S.variant, false).map(({ card: c, origIdx: idx }) => renderCardHtml(c, S.activeTheme, {
      idx,
      clickable: (S.phase === 'draw' && !hero.folded),
      selected: S.selectedDiscards.has(idx),
      highlighted: hintSet.has(c.id)
    })).join('');

    // Right-hand action column placed beside Hero's cards
    let actionsHtml = '';
    if (isGameOverState) {
      actionsHtml = `
        <div class="pk-hero-actions">
          <button type="button" class="pk-action-btn pk-next" id="pkNewGameSideBtn">↻ ${isEs ? 'Nuevo juego' : 'New Game'}</button>
        </div>
      `;
    } else if (S.phase === 'showdown') {
      actionsHtml = `
        <div class="pk-hero-actions">
          <button type="button" class="pk-action-btn pk-next" id="pkNextHandBtn">▶ ${isEs ? 'Siguiente mano' : 'Next Hand'}</button>
          <label class="pk-auto-lbl">
            <input type="checkbox" id="pkAutoAdvance" ${S.autoAdvance ? 'checked' : ''} style="accent-color:#10b981;">
            <span>${isEs ? 'Avanzar auto' : 'Auto-advance'}</span>
          </label>
        </div>
      `;
    } else if (S.phase === 'draw' && S.activeSeat === 0) {
      const selCount = S.selectedDiscards.size;
      actionsHtml = `
        <div class="pk-hero-actions">
          <button type="button" class="pk-action-btn pk-call ${recAct === 'draw' ? 'pk-hint-action' : ''}" id="pkDrawBtn">🔄 ${isEs ? `Cambiar (${selCount})` : `Draw (${selCount})`}</button>
          <button type="button" class="pk-action-btn pk-check ${recAct === 'standpat' ? 'pk-hint-action' : ''}" id="pkStandPatBtn">✋ ${isEs ? 'Servido' : 'Stand Pat'}</button>
        </div>
      `;
    } else if (S.isHouseGame && S.phase === 'betting') {
      const raiseMult = S.activeVariant === 'three-card-poker' ? 1 : 2;
      actionsHtml = `
        <div class="pk-hero-actions">
          <button type="button" class="pk-action-btn pk-fold ${recAct === 'fold' ? 'pk-hint-action' : ''}" id="pkFoldBtn">✕ ${isEs ? 'Retirarse' : 'Fold'}</button>
          <button type="button" class="pk-action-btn pk-call ${recAct === 'play' ? 'pk-hint-action' : ''}" id="pkPlayBtn">▶ ${isEs ? `Jugar (${raiseMult}×)` : `Play (${raiseMult}×)`}</button>
        </div>
      `;
    } else if (S.phase === 'betting' && S.activeSeat === 0) {
      const toCall = Math.max(0, S.currentBet - hero.bet);
      const minRaise = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
      const maxRaise = hero.chips + hero.bet;
      const curRaise = Math.min(maxRaise, Math.max(minRaise, ui.raiseTarget || minRaise));
      const canRaise = hero.chips > toCall;
      const optionsPopoverHtml = (ui.optionsOpen && canRaise) ? `
        <div class="pk-options-popover" id="pkOptionsPopover" role="dialog">
          <div class="pk-opts-live-val" id="pkOptionsLiveVal">${isEs ? 'Subir' : 'Raise'}: <strong>${curRaise}</strong></div>
          <div class="pk-options-grid">
            <button type="button" class="pk-quick" data-pk-q="min">Min</button>
            <button type="button" class="pk-quick" data-pk-q="half">½ Pot</button>
            <button type="button" class="pk-quick" data-pk-q="pot">Pot</button>
            <button type="button" class="pk-quick" data-pk-q="allin">All-In</button>
          </div>
          <input type="range" class="pk-raise-slider" id="pkRaiseSlider" min="${minRaise}" max="${maxRaise}" step="10" value="${curRaise}">
          <button type="button" class="pk-quick pk-custom-opt-btn" id="pkCustomRaiseBtn">⌨ ${isEs ? 'Personalizado' : 'Custom'}</button>
        </div>
      ` : '';
      actionsHtml = `
        <div class="pk-hero-actions">
          ${optionsPopoverHtml}
          ${toCall === 0
            ? `<button type="button" class="pk-action-btn pk-check ${recAct === 'check' ? 'pk-hint-action' : ''}" id="pkCheckBtn">✓ ${isEs ? 'Pasar' : 'Check'}</button>`
            : `<button type="button" class="pk-action-btn pk-call ${recAct === 'call' ? 'pk-hint-action' : ''}" id="pkCallBtn">＝ ${isEs ? `Igualar ${toCall}` : `Call ${toCall}`}</button>`}
          <button type="button" class="pk-action-btn pk-raise ${recAct === 'raise' ? 'pk-hint-action' : ''}" id="pkRaiseBtn">⬆ ${isEs ? `Subir ${curRaise}` : `Raise ${curRaise}`}</button>
          <button type="button" class="pk-action-btn pk-fold ${recAct === 'fold' ? 'pk-hint-action' : ''}" id="pkFoldBtn">✕ ${isEs ? 'Retirarse' : 'Fold'}</button>
          ${canRaise ? `
            <button type="button" class="pk-action-btn pk-check pk-opts-trigger ${ui.optionsOpen ? 'active' : ''}" id="pkOptionsBtn" aria-expanded="${Boolean(ui.optionsOpen)}">⚙ ${isEs ? 'Opciones' : 'Options'}</button>
          ` : ''}
        </div>
      `;
    } else if (S.phase === 'runout') {
      actionsHtml = `
        <div class="pk-hero-actions">
          <div class="pk-wait-pill">${isEs ? '🔥 ¡All-In! Repartiendo…' : '🔥 All-In! Dealing…'}</div>
        </div>
      `;
    } else {
      actionsHtml = `
        <div class="pk-hero-actions">
          <div class="pk-wait-pill">${isEs ? '⏳ Esperando bots…' : '⏳ Waiting for bots…'}</div>
        </div>
      `;
    }

    const heroHtml = `
      <div class="pk-seat-slot pk-slot-bottom">
        ${radarHtml}
        <div class="pk-hero-row">
          <div class="${heroCls.join(' ')}">
            <div class="pk-seat-head">
              <span>${isEs ? hero.nameEs : hero.nameEn} · 🪙${hero.chips}${S.isHouseGame ? ` · 🎯${S.targetChips || S.startingChips * 2}` : ''}</span>
              ${heroEvalTxt}
            </div>
            <div class="pk-cards-row">${heroCardsHtml}</div>
            ${(S.phase === 'draw' && S.activeSeat === 0) ? `<div style="font-size:11.5px;font-weight:700;color:#fde047;">${isEs ? 'Toca las cartas a cambiar' : 'Tap cards to replace'}</div>` : ''}
          </div>
          ${actionsHtml}
        </div>
      </div>
    `;

    const controlsHtml = '';

    const bankruptModalHtml = S.bankrupt ? `
      <div class="pk-bankrupt-backdrop" id="pkBankruptModal">
        <div class="pk-bankrupt-card">
          <div style="font-size:44px;line-height:1;">💸</div>
          <h3>${isEs ? '¡Sin fichas!' : 'Out of Chips!'}</h3>
          <p>${isEs
            ? `Te quedaste sin fichas tras <strong>${S.handNum}</strong> mano(s).`
            : `You ran out of chips after <strong>${S.handNum}</strong> hand(s).`}</p>
          <div class="pk-btn-row">
            <button type="button" class="pk-action-btn pk-next" id="pkModalPlayAgainBtn">↺ ${isEs ? 'Jugar de nuevo' : 'Play Again'}</button>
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
      ${bannerHtml}
      <div class="pk-table ${S.isHouseGame ? 'pk-table-house' : 'pk-table-square'}">
        ${seatsHtml}
        ${centerHtml}
        ${heroHtml}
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
