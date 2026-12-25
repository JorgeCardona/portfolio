/* ============================================================================
   GamesApp — Poker Module: Suite Lifecycle Controller (5th Game)
   - Full integration with router.js, i18n.js, topbar popovers, fullscreen,
     Solitaire card art/themes, Assist confirmation modal, Show Solution
     (Auto-Play Demo Hand with Speed: & Show Comments), Start Toast, and
     unified Win Celebration + Confetti!
   ============================================================================ */
((App) => {
  'use strict';

  const pkNS = App.games.poker = App.games.poker || {};
  const qs = (id) => document.getElementById(id);

  function getLang() {
    return App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en');
  }
  function isEs() { return getLang() === 'es'; }

  function create() {
    const E = pkNS.engine;
    const AI = pkNS.ai;
    const R = pkNS.renderer;

    let S = E.createInitialState();
    let stageEl = null;
    let abortCtrl = null;
    let botTimer = null;
    let runoutTimer = null;
    let demoTimer = null;
    let demoRunning = false;
    let demoPaused = false;
    let activeDemoStep = null;
    let firstRandomUsed = false;
    let bjState = null;

    const ui = {
      bannerMsg: '',
      raiseTarget: 40,
      optionsOpen: false,
      numpadOpen: false,
      numpadValue: 0,
      numpadWarn: ''
    };

    function safeStartTimer() {
      if (App.core.timer) {
        if (typeof App.core.timer.startTimer === 'function') App.core.timer.startTimer();
        else if (typeof App.core.timer.startTimerNow === 'function') App.core.timer.startTimerNow();
      }
    }

    function clearTimers() {
      if (botTimer) { clearTimeout(botTimer); botTimer = null; }
      if (S.botTimer) { clearTimeout(S.botTimer); S.botTimer = null; }
      if (runoutTimer) { clearTimeout(runoutTimer); runoutTimer = null; }
      if (demoTimer) { clearTimeout(demoTimer); demoTimer = null; }
      if (S.autoAdvanceTimer) { clearTimeout(S.autoAdvanceTimer); S.autoAdvanceTimer = null; }
    }

    function getSolutionDelayMs() {
      const sel = qs('selSolutionSpeed');
      if (sel && sel.value) {
        const lvl = Math.min(9, Math.max(1, Number(sel.value) || 5));
        return 1000 + (lvl - 1) * 500;
      }
      if (App.core.timer && typeof App.core.timer.getSolutionIntervalMs === 'function') {
        return App.core.timer.getSolutionIntervalMs();
      }
      return 3000;
    }

    function setSolutionControlsVisible(show) {
      const bar = qs('solutionControlsBar');
      const pauseBtn = qs('btnToggleRubikSolutionPause');
      const optsGrp = qs('solutionOptsGroup');
      if (bar) bar.style.display = show ? 'flex' : 'none';
      if (pauseBtn) pauseBtn.style.display = show ? '' : 'none';
      if (optsGrp) optsGrp.style.display = show ? 'inline-flex' : 'none';
      if (App.core.timer && typeof App.core.timer.updateSolutionPauseButtonsUI === 'function') {
        App.core.timer.updateSolutionPauseButtonsUI();
      }
    }

    function stopDemo() {
      demoRunning = false;
      demoPaused = false;
      activeDemoStep = null;
      if (demoTimer) { clearTimeout(demoTimer); demoTimer = null; }
      App.state.solutionPlaybackPaused = false;
      setSolutionControlsVisible(false);
    }

    function applyThemeClasses() {
      const sol = App.games.solitaire;
      if (sol && typeof sol.applyCardThemeClasses === 'function') {
        sol.applyCardThemeClasses(stageEl, S.activeTheme);
        sol.applyCardThemeClasses(document.body, S.activeTheme);
      }
    }

    function clearBodyThemeClasses() {
      Array.from(document.body.classList).forEach(cls => {
        if (cls.startsWith('theme-')) document.body.classList.remove(cls);
      });
    }

    function syncHeaderTitle() {
      const titleEl = qs('appTitle');
      if (!titleEl || App.state.activeGame !== 'poker') return;
      const entry = E.MODE_LABELS[S.activeVariant] || E.MODE_LABELS[S.mode];
      titleEl.textContent = (entry && entry[isEs() ? 'es' : 'en']) || '♠ Poker';
    }

    function syncRadarButtonUI() {
      const btn = qs('btnPokerRadar');
      if (!btn) return;
      const on = Boolean(S.radarEnabled);
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = isEs()
        ? (on ? '📡 Radar: ON' : '📡 Radar: OFF')
        : (on ? '📡 Radar: ON' : '📡 Radar: OFF');
    }

    function setRadarEnabled(enabled, countAssist = false) {
      S.radarEnabled = Boolean(enabled);
      if (S.radarEnabled && countAssist) {
        App.state.assistedMoveCount = (App.state.assistedMoveCount || 0) + 1;
      }
      syncRadarButtonUI();
    }

    function syncValidationPills() {
      const pPot = qs('valPokerPot');
      const pChips = qs('valPokerChips');
      const pHand = qs('valPokerHand');
      if (pPot) pPot.textContent = `💰 ${isEs() ? 'Bote' : 'Pot'}: ${S.pot}`;
      if (pChips) pChips.textContent = `🪙 ${isEs() ? 'Fichas' : 'Chips'}: ${S.players[0].chips}`;
      if (pHand) pHand.textContent = `# ${isEs() ? 'Juego' : 'Game'} #${S.handNum || 1}`;
      const bUndo = qs('btnPokerUndo');
      if (bUndo) bUndo.disabled = true;
    }

    function render() {
      if (!stageEl) return;
      if (S.mode === 'blackjack' && pkNS.blackjack) {
        if (!bjState) bjState = pkNS.blackjack.createState(S.startingChips);
        pkNS.blackjack.render(stageEl, bjState, S.activeTheme, {
          onUpdate: () => render(),
          onRestart: () => {
            bjState = pkNS.blackjack.createState(S.startingChips);
            render();
          },
          onNewSession: () => {
            if (App.core.modals && typeof App.core.modals.openWelcomeSetupModal === 'function') {
              App.core.modals.openWelcomeSetupModal();
            }
          }
        });
        syncHeaderTitle();
        return;
      }
      R.renderStage(stageEl, S, ui);
      bindStageClicks();
      syncHeaderTitle();
      syncValidationPills();
    }

    function checkSessionEnd() {
      if (demoRunning) return false;
      const liveWithChips = S.players.filter(p => !p.eliminated && p.chips > 0).length;
      if (!S.isHouseGame && liveWithChips <= 1 && !S.bankrupt) {
        if (S.players[0].chips > 0) S.sessionWon = true;
        else S.bankrupt = true;
      }
      if (S.bankrupt || S.sessionWon) {
        S.autoAdvance = false;
        clearTimers();
      }
      if (S.bankrupt) {
        render();
        return true;
      }
      if (S.sessionWon) {
        render();
        if (App.core.timer) App.core.timer.completeTimerIfRunning();
        if (App.core.audio) {
          App.core.audio.stopBgMusicOnWin();
          App.core.audio.playVictoryFanfare();
        }
        if (App.core.fireworks) App.core.fireworks.startCelebration();
        if (App.core.modals) {
          const badge = (E.MODE_LABELS[S.activeVariant]?.[getLang()] || 'POKER').toUpperCase();
          App.core.modals.openWinCelebration({
            celebrate: true,
            moves: S.handNum,
            assistedMoves: App.state.assistedMoveCount || 0,
            gameBadgeText: `${badge} · ${S.players[0].chips} CHIPS`
          });
        }
        return true;
      }
      return false;
    }

    function scheduleRunoutStep() {
      if (botTimer) { clearTimeout(botTimer); botTimer = null; }
      if (S.botTimer) { clearTimeout(S.botTimer); S.botTimer = null; }
      if (runoutTimer) { clearTimeout(runoutTimer); runoutTimer = null; }
      if (App.core.timer && typeof App.core.timer.isPaused === 'function' && App.core.timer.isPaused()) return;

      ui.bannerMsg = isEs()
        ? '🔥 ¡All-In! Repartiendo cartas restantes…'
        : '🔥 All-In! Dealing remaining cards…';
      render();

      runoutTimer = setTimeout(() => {
        runoutTimer = null;
        try {
          if (App.state.activeGame !== 'poker' || S.phase === 'showdown') return;
          if (App.core.timer && typeof App.core.timer.isPaused === 'function' && App.core.timer.isPaused()) return;
          E.advanceStreetOrDraw(S);
          if (S.phase === 'showdown') {
            ui.bannerMsg = '';
            afterStateStep();
          } else {
            scheduleRunoutStep();
          }
        } catch (err) {
          console.error('[poker runout]', err);
        }
      }, 800);
    }

    function afterStateStep() {
      render();
      if (S.phase === 'showdown') {
        setRadarEnabled(false, false);
        if (demoRunning) {
          stopDemo();
          if (App.core.modals && typeof App.core.modals.showMotivatingSolutionToast === 'function') {
            App.core.modals.showMotivatingSolutionToast();
          }
          return;
        }
        if (checkSessionEnd()) return;
        if (S.autoAdvance) {
          S.autoAdvanceTimer = setTimeout(() => {
            if (App.state.activeGame === 'poker' && S.phase === 'showdown' && !S.bankrupt && !S.sessionWon) {
              beginNextHand();
            }
          }, 2600);
        }
        return;
      }

      if (S.phase === 'runout' || (S.phase === 'betting' && (!E.canAnyoneAct(S) || S.activeSeat < 0))) {
        scheduleRunoutStep();
        return;
      }

      if (!demoRunning && S.phase === 'betting' && S.activeSeat > 0) {
        scheduleBotTurn();
      }
    }

    function scheduleBotTurn() {
      if (botTimer) { clearTimeout(botTimer); botTimer = null; }
      if (S.botTimer) { clearTimeout(S.botTimer); S.botTimer = null; }
      if (App.core.timer && typeof App.core.timer.isPaused === 'function' && App.core.timer.isPaused()) return;
      if (demoRunning || S.phase !== 'betting' || S.activeSeat <= 0) return;

      const tId = setTimeout(() => {
        botTimer = null;
        S.botTimer = null;
        try {
          if (App.state.activeGame !== 'poker' || S.phase !== 'betting' || S.activeSeat <= 0) return;
          if (App.core.timer && typeof App.core.timer.isPaused === 'function' && App.core.timer.isPaused()) return;
          const p = S.players[S.activeSeat];
          if (!p || p.eliminated || p.folded || p.allIn || p.chips <= 0) {
            if (!E.canAnyoneAct(S)) {
              E.advanceStreetOrDraw(S);
            } else {
              const next = E.nextActiveSeat(S, S.activeSeat);
              if (next === -1) E.advanceStreetOrDraw(S);
              else S.activeSeat = next;
            }
            afterStateStep();
            return;
          }
          const toCall = Math.max(0, S.currentBet - p.bet);
          const dec = AI.decideBetAction({
            variant: S.activeVariant,
            holeCards: p.hole,
            boardCards: S.board,
            toCall,
            pot: S.pot,
            chips: p.chips,
            minRaise: S.bigBlind,
            difficulty: S.difficulty
          });
          E.applyPlayerAction(S, S.activeSeat, dec.action, p.bet + dec.amount);
          afterStateStep();
        } catch (err) {
          console.error('[poker bot turn]', err);
        }
      }, 650);
      botTimer = tId;
      S.botTimer = tId;
    }

    function beginNextHand() {
      clearTimers();
      ui.bannerMsg = '';
      E.startHand(S);
      ui.raiseTarget = Math.min(S.players[0].chips + S.players[0].bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind * 2));
      if (App.core.timer && S.handNum === 1) App.core.timer.resetTimer();
      render();
      if (S.phase === 'betting' && S.activeSeat > 0) {
        scheduleBotTurn();
      }
    }

    function startNew(opts = {}) {
      stopDemo();
      clearTimers();
      ui.bannerMsg = '';
      setRadarEnabled(false, false);
      App.state.assistedMoveCount = 0;

      if (opts.mode && E.POKER_MODES.includes(opts.mode)) {
        S.mode = opts.mode;
      } else if (opts.fromRandom && !firstRandomUsed) {
        S.mode = 'texas-holdem';
      }

      const sol = App.games.solitaire;
      const themes = (sol && Array.isArray(sol.SOLITAIRE_THEMES_LIST)) ? sol.SOLITAIRE_THEMES_LIST : ['royal'];
      if (opts.theme) {
        if (opts.theme === 'random') {
          S.themeMode = 'random';
          S.activeTheme = !firstRandomUsed ? 'royal' : themes[Math.floor(Math.random() * themes.length)];
        } else if (themes.includes(opts.theme)) {
          S.themeMode = opts.theme;
          S.activeTheme = opts.theme;
        }
      } else if (!firstRandomUsed) {
        S.themeMode = 'royal';
        S.activeTheme = 'royal';
      }
      if (opts.fromRandom) firstRandomUsed = true;

      if (opts.difficulty) {
        const dMap = { '10': 1, '15': 2, '20': 3, '25': 4, '30': 5 };
        S.difficulty = dMap[String(opts.difficulty)] || Math.min(5, Math.max(1, Number(opts.difficulty) || 3));
      }

      S.horseIdx = 0;
      S.handNum = 0;
      S.winsCount = 0;
      S.bankrupt = false;
      S.sessionWon = false;

      const chipsSel = qs('pokerStartingChipsSelect');
      const requestedChips = Number(opts.startingChips || (chipsSel && chipsSel.value) || S.startingChips || 5000);
      const startStack = Math.min(20000, Math.max(1000, requestedChips));
      S.startingChips = startStack;
      S.targetChips = startStack * 2;
      if (chipsSel) chipsSel.value = String(startStack);
      S.players.forEach(p => {
        p.chips = startStack;
        p.eliminated = false;
        p.folded = false;
        p.allIn = false;
      });

      applyThemeClasses();
      if (sol && typeof sol.populateCardThemeSelectsForGame === 'function') {
        sol.populateCardThemeSelectsForGame('poker', S);
      }
      const mSel = qs('pokerModeSelect');
      if (mSel) mSel.value = S.mode;
      if (App.core.timer) App.core.timer.resetTimer();

      beginNextHand();
      if (S.mode === 'blackjack' && pkNS.blackjack) {
        bjState = pkNS.blackjack.createState(S.startingChips);
        render();
      }
      if (App.state.activeGame === 'poker' && App.core.modals && typeof App.core.modals.showScrambleGoToast === 'function') {
        App.core.modals.showScrambleGoToast();
      }
    }

    function requestAssist() {
      if (S.phase === 'showdown') return;
      const modal = qs('assistModal');
      if (!modal) { showAssistNow(); return; }
      const titleEl = qs('assistModalTitle');
      const subEl = qs('assistModalSub');
      const yesBtn = qs('btnAssistYes');
      const noBtn = qs('btnAssistNo');
      if (titleEl) titleEl.textContent = isEs() ? '¿Mostrar el movimiento óptimo?' : 'Show optimal move?';
      if (subEl) {
        subEl.textContent = isEs()
          ? 'Se resaltará la jugada y las cartas recomendadas para esta mano.'
          : 'The recommended action and cards for this hand will be highlighted.';
      }
      if (yesBtn) yesBtn.textContent = isEs() ? 'Sí' : 'Yes';
      if (noBtn) noBtn.textContent = isEs() ? 'No' : 'No';
      modal.classList.add('open');
      if (yesBtn) {
        yesBtn.onclick = () => {
          if (App.state.activeGame !== 'poker') return;
          modal.classList.remove('open');
          showAssistNow();
        };
      }
      if (noBtn) {
        noBtn.onclick = () => {
          if (App.state.activeGame !== 'poker') return;
          modal.classList.remove('open');
        };
      }
    }

    function showAssistNow() {
      const adv = AI.getAssistAdvice(S);
      if (!adv) return;
      S.assistData = adv;
      App.state.assistedMoveCount = (App.state.assistedMoveCount || 0) + 1;
      ui.bannerMsg = isEs() ? adv.msgEs : adv.msgEn;
      render();
    }

    // Show Solution -> Auto-Play / Demo Hand step by step with Speed: & Show Comments
    function startDemoHand() {
      if (demoRunning) { stopDemo(); return; }
      if (S.phase === 'showdown') beginNextHand();
      demoRunning = true;
      demoPaused = false;
      App.state.solutionPlaybackPaused = false;
      setSolutionControlsVisible(true);

      const stepDemo = () => {
        demoTimer = null;
        if (!demoRunning || App.state.activeGame !== 'poker') return;
        if (demoPaused || App.state.solutionPlaybackPaused) return;
        if (S.phase === 'showdown') {
          afterStateStep();
          return;
        }
        const delayMs = getSolutionDelayMs();

        if (S.phase === 'draw' && S.activeSeat === 0) {
          const disc = AI.decideDiscards(S.activeVariant, S.players[0].hole);
          ui.bannerMsg = App.state.showSolutionCommentsEnabled
            ? (isEs() ? `🤖 Demo: cambiando ${disc.length} carta(s).` : `🤖 Demo: drawing ${disc.length} card(s).`)
            : '';
          E.applyDrawRound(S, disc);
          render();
          demoTimer = setTimeout(stepDemo, delayMs);
          return;
        }

        const seat = S.activeSeat;
        const p = S.players[seat];
        if (!p || p.folded || p.allIn) {
          E.applyPlayerAction(S, seat, 'check', 0);
          render();
          demoTimer = setTimeout(stepDemo, Math.round(delayMs * 0.5));
          return;
        }

        if (S.isHouseGame) {
          const adv = AI.getAssistAdvice(S);
          const act = adv ? adv.recommendedAction : 'play';
          ui.bannerMsg = App.state.showSolutionCommentsEnabled && adv
            ? (isEs() ? `🤖 Demo: ${adv.msgEs}` : `🤖 Demo: ${adv.msgEn}`)
            : '';
          E.applyPlayerAction(S, 0, act, 0);
          afterStateStep();
          return;
        }

        const toCall = Math.max(0, S.currentBet - p.bet);
        const dec = AI.decideBetAction({
          variant: S.activeVariant,
          holeCards: p.hole,
          boardCards: S.board,
          toCall,
          pot: S.pot,
          chips: p.chips,
          minRaise: S.bigBlind,
          difficulty: S.difficulty
        });
        if (App.state.showSolutionCommentsEnabled) {
          ui.bannerMsg = `🤖 ${isEs() ? p.nameEs : p.nameEn}: ${isEs() ? dec.reasonEs : dec.reasonEn}`;
        } else {
          ui.bannerMsg = '';
        }
        E.applyPlayerAction(S, seat, dec.action, p.bet + dec.amount);
        render();
        if (S.phase === 'showdown') {
          afterStateStep();
        } else {
          demoTimer = setTimeout(stepDemo, delayMs);
        }
      };

      activeDemoStep = stepDemo;
      stepDemo();
    }

    function bindStageClicks() {
      if (!stageEl) return;
      const hero = S.players[0];

      stageEl.querySelector('#pkBannerClose')?.addEventListener('click', () => {
        S.assistData = null;
        ui.bannerMsg = '';
        render();
      });
      stageEl.querySelector('#pkReloadBtn')?.addEventListener('click', () => {
        E.reloadChips(S);
        render();
      });
      const restartFullGame = () => {
        S.bankrupt = false;
        S.sessionWon = false;
        S.autoAdvance = false;
        clearTimers();
        startNew({ mode: S.mode, theme: S.themeMode, difficulty: S.difficulty, startingChips: S.startingChips });
      };
      stageEl.querySelector('#pkModalPlayAgainBtn')?.addEventListener('click', restartFullGame);
      stageEl.querySelector('#pkNewGameSideBtn')?.addEventListener('click', restartFullGame);
      stageEl.querySelector('#pkPlayAgainBtn')?.addEventListener('click', restartFullGame);
      stageEl.querySelector('#pkNewSessionBtn')?.addEventListener('click', () => {
        if (App.core.modals && typeof App.core.modals.openWelcomeSetupModal === 'function') {
          App.core.modals.openWelcomeSetupModal();
        }
      });
      stageEl.querySelector('#pkOptionsBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        ui.optionsOpen = !ui.optionsOpen;
        render();
      });
      stageEl.querySelector('#pkOptionsPopover')?.addEventListener('click', (e) => {
        e.stopPropagation();
      });
      stageEl.querySelector('#pkFoldBtn')?.addEventListener('click', () => {
        if (demoRunning) return;
        ui.optionsOpen = false;
        ui.bannerMsg = '';
        safeStartTimer();
        E.applyPlayerAction(S, 0, 'fold', 0);
        afterStateStep();
      });
      stageEl.querySelector('#pkCheckBtn')?.addEventListener('click', () => {
        if (demoRunning) return;
        ui.optionsOpen = false;
        ui.bannerMsg = '';
        safeStartTimer();
        E.applyPlayerAction(S, 0, 'check', 0);
        afterStateStep();
      });
      stageEl.querySelector('#pkCallBtn')?.addEventListener('click', () => {
        if (demoRunning) return;
        ui.optionsOpen = false;
        ui.bannerMsg = '';
        safeStartTimer();
        E.applyPlayerAction(S, 0, 'call', 0);
        afterStateStep();
      });
      stageEl.querySelector('#pkPlayBtn')?.addEventListener('click', () => {
        if (demoRunning) return;
        ui.optionsOpen = false;
        ui.bannerMsg = '';
        safeStartTimer();
        E.applyPlayerAction(S, 0, 'play', 0);
        afterStateStep();
      });
      stageEl.querySelector('#pkRaiseBtn')?.addEventListener('click', () => {
        if (demoRunning) return;
        ui.optionsOpen = false;
        ui.bannerMsg = '';
        safeStartTimer();
        E.applyPlayerAction(S, 0, 'raise', ui.raiseTarget);
        afterStateStep();
      });
      stageEl.querySelector('#pkRaiseSlider')?.addEventListener('input', (e) => {
        ui.raiseTarget = parseInt(e.target.value, 10) || ui.raiseTarget;
        const rb = stageEl.querySelector('#pkRaiseBtn');
        if (rb) rb.textContent = `⬆ ${isEs() ? `Subir ${ui.raiseTarget}` : `Raise ${ui.raiseTarget}`}`;
        const lv = stageEl.querySelector('#pkOptionsLiveVal');
        if (lv) lv.innerHTML = `${isEs() ? 'Subir' : 'Raise'}: <strong>${ui.raiseTarget}</strong>`;
      });
      stageEl.querySelectorAll('[data-pk-q]').forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.pkQ;
          const minR = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
          const maxR = hero.chips + hero.bet;
          if (mode === 'min') ui.raiseTarget = minR;
          else if (mode === 'half') ui.raiseTarget = Math.min(maxR, Math.max(minR, Math.round(S.currentBet + S.pot * 0.5)));
          else if (mode === 'pot') ui.raiseTarget = Math.min(maxR, Math.max(minR, Math.round(S.currentBet + S.pot)));
          else if (mode === 'allin') ui.raiseTarget = maxR;
          render();
        });
      });
      stageEl.querySelector('#pkCustomRaiseBtn')?.addEventListener('click', () => {
        const minR = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
        const maxR = hero.chips + hero.bet;
        ui.optionsOpen = false;
        ui.numpadValue = Math.min(maxR, Math.max(minR, ui.raiseTarget || minR));
        ui.numpadWarn = '';
        ui.numpadOpen = true;
        render();
      });
      stageEl.querySelector('#pkNumpadModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'pkNumpadModal') {
          const minR = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
          const maxR = hero.chips + hero.bet;
          if (ui.numpadValue >= minR && ui.numpadValue <= maxR) ui.raiseTarget = ui.numpadValue;
          ui.numpadOpen = false;
          ui.numpadWarn = '';
          render();
        }
      });
      stageEl.querySelector('#pkNumpadCancel')?.addEventListener('click', () => {
        const minR = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
        const maxR = hero.chips + hero.bet;
        if (ui.numpadValue >= minR && ui.numpadValue <= maxR) ui.raiseTarget = ui.numpadValue;
        ui.numpadOpen = false;
        ui.numpadWarn = '';
        render();
      });
      stageEl.querySelector('#pkNumpadConfirm')?.addEventListener('click', () => {
        if (demoRunning) return;
        const minR = Math.min(hero.chips + hero.bet, Math.max(S.currentBet + S.bigBlind, S.bigBlind));
        const maxR = hero.chips + hero.bet;
        const val = Math.min(maxR, Number(ui.numpadValue) || 0);
        if (val < minR) return;
        ui.raiseTarget = val;
        ui.numpadOpen = false;
        ui.numpadWarn = '';
        ui.bannerMsg = '';
        safeStartTimer();
        E.applyPlayerAction(S, 0, 'raise', val);
        afterStateStep();
      });
      stageEl.querySelectorAll('[data-pk-np-key]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.pkNpKey;
          const maxR = hero.chips + hero.bet;
          let cur = Math.max(0, Number(ui.numpadValue) || 0);
          ui.numpadWarn = '';
          if (k === 'C') {
            cur = 0;
          } else if (k === '⌫') {
            cur = Math.floor(cur / 10);
          } else {
            const next = Number(String(cur) + k);
            if (next > maxR) {
              cur = maxR;
              ui.numpadWarn = isEs() ? `Máximo permitido: ${maxR}` : `Max allowed: ${maxR}`;
            } else {
              cur = next;
            }
          }
          ui.numpadValue = cur;
          render();
        });
      });
      stageEl.querySelectorAll('[data-pk-np-add]').forEach(btn => {
        btn.addEventListener('click', () => {
          const add = btn.dataset.pkNpAdd;
          const maxR = hero.chips + hero.bet;
          ui.numpadWarn = '';
          if (add === 'max') {
            ui.numpadValue = maxR;
          } else {
            const next = (Number(ui.numpadValue) || 0) + Number(add);
            if (next > maxR) {
              ui.numpadValue = maxR;
              ui.numpadWarn = isEs() ? `Máximo permitido: ${maxR}` : `Max allowed: ${maxR}`;
            } else {
              ui.numpadValue = next;
            }
          }
          render();
        });
      });
      stageEl.querySelector('#pkDrawBtn')?.addEventListener('click', () => {
        if (demoRunning) return;
        ui.bannerMsg = '';
        const idx = Array.from(S.selectedDiscards);
        E.applyDrawRound(S, idx);
        afterStateStep();
      });
      stageEl.querySelector('#pkStandPatBtn')?.addEventListener('click', () => {
        if (demoRunning) return;
        ui.bannerMsg = '';
        E.applyDrawRound(S, []);
        afterStateStep();
      });
      stageEl.querySelector('#pkNextHandBtn')?.addEventListener('click', () => {
        beginNextHand();
      });
      stageEl.querySelector('#pkAutoAdvance')?.addEventListener('change', (e) => {
        S.autoAdvance = Boolean(e.target.checked);
      });

      // Click cards during Draw phase
      if (S.phase === 'draw') {
        stageEl.querySelectorAll('.pk-hero-seat .pk-card[data-card-idx]').forEach(el => {
          el.addEventListener('pointerup', () => {
            const idx = parseInt(el.dataset.cardIdx, 10);
            if (isNaN(idx)) return;
            if (S.selectedDiscards.has(idx)) S.selectedDiscards.delete(idx);
            else S.selectedDiscards.add(idx);
            render();
          });
        });
      }
    }

    function bindGlobalEvents(signal) {
      const rBtn = qs('btnPokerRadar');
      if (rBtn) {
        rBtn.addEventListener('click', () => {
          if (App.state.activeGame !== 'poker') return;
          setRadarEnabled(!S.radarEnabled, !S.radarEnabled);
          render();
        }, { signal });
      }
      const cSel = qs('pokerStartingChipsSelect');
      if (cSel) {
        cSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'poker') return;
          const val = Math.min(20000, Math.max(1000, Number(e.target.value) || 5000));
          startNew({ mode: S.mode, theme: S.themeMode, difficulty: S.difficulty, startingChips: val });
        }, { signal });
      }
      const mSel = qs('pokerModeSelect');
      if (mSel) {
        mSel.addEventListener('change', (e) => {
          if (App.state.activeGame !== 'poker') return;
          const v = e.target.value;
          const nextMode = v === 'random'
            ? E.POKER_MODES[Math.floor(Math.random() * E.POKER_MODES.length)]
            : v;
          startNew({ mode: nextMode, theme: S.themeMode, difficulty: S.difficulty });
        }, { signal });
      }
      document.addEventListener('fullscreenchange', () => {
        if (App.state.activeGame === 'poker') render();
      }, { signal });
      document.addEventListener('click', () => {
        if (App.state.activeGame === 'poker' && ui.optionsOpen) {
          ui.optionsOpen = false;
          render();
        }
      }, { signal });
      document.addEventListener('keydown', (e) => {
        if (App.state.activeGame !== 'poker') return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        if (e.key.toLowerCase() === 'h') { e.preventDefault(); requestAssist(); }
        else if (e.key === 'Escape' && ui.numpadOpen) { ui.numpadOpen = false; ui.numpadWarn = ''; render(); }
        else if (e.key === 'Escape' && ui.optionsOpen) { ui.optionsOpen = false; render(); }
        else if (e.key === 'Escape' && S.assistData) { S.assistData = null; ui.bannerMsg = ''; render(); }
      }, { signal });
    }

    function mount(stageHost) {
      if (stageHost) stageHost.innerHTML = '<div id="pokerStageArea"></div>';
      stageEl = qs('pokerStageArea');
      abortCtrl = new AbortController();
      setRadarEnabled(false, false);
      bindGlobalEvents(abortCtrl.signal);
      applyThemeClasses();
    }

    function unmount() {
      stopDemo();
      clearTimers();
      if (bjState && pkNS.blackjack && typeof pkNS.blackjack.clearBjTimer === 'function') {
        pkNS.blackjack.clearBjTimer(bjState);
      }
      clearBodyThemeClasses();
      const yesBtn = qs('btnAssistYes');
      const noBtn = qs('btnAssistNo');
      if (yesBtn) yesBtn.onclick = null;
      if (noBtn) noBtn.onclick = null;
      if (abortCtrl) { abortCtrl.abort(); abortCtrl = null; }
      stageEl = null;
    }

    const instance = {
      id: 'poker',
      mount,
      unmount,
      startInitial: (opts) => startNew(opts || { mode: 'texas-holdem', theme: 'royal' }),
      startNew,
      reset: () => startNew({ mode: S.mode, theme: S.activeTheme, difficulty: S.difficulty }),
      resetCurrent: () => startNew({ mode: S.mode, theme: S.activeTheme, difficulty: S.difficulty }),
      showSolution: () => startDemoHand(),
      requestAssist,
      onThemeChange: (val) => {
        const sol = App.games.solitaire;
        const themes = (sol && Array.isArray(sol.SOLITAIRE_THEMES_LIST)) ? sol.SOLITAIRE_THEMES_LIST : ['royal'];
        const v = val || (qs('themeSelect') && qs('themeSelect').value) || 'royal';
        S.themeMode = v;
        S.activeTheme = v === 'random' ? themes[Math.floor(Math.random() * themes.length)] : v;
        applyThemeClasses();
        render(); // Preserves current hand!
      },
      onPauseToggle: (paused) => {
        if (paused) {
          if (botTimer) { clearTimeout(botTimer); botTimer = null; }
          if (S.botTimer) { clearTimeout(S.botTimer); S.botTimer = null; }
          if (runoutTimer) { clearTimeout(runoutTimer); runoutTimer = null; }
        } else if (S.phase === 'runout') {
          scheduleRunoutStep();
        } else if (!demoRunning && S.phase === 'betting' && S.activeSeat > 0) {
          scheduleBotTurn();
        }
      },
      onSolutionPauseToggle: (paused) => {
        demoPaused = Boolean(paused);
        if (demoPaused && demoTimer) { clearTimeout(demoTimer); demoTimer = null; }
        else if (!demoPaused && demoRunning && typeof activeDemoStep === 'function') {
          demoTimer = setTimeout(activeDemoStep, getSolutionDelayMs());
        }
      },
      onSolutionSpeedChange: () => {
        if (demoRunning && !demoPaused && !App.state.solutionPlaybackPaused && typeof activeDemoStep === 'function') {
          if (demoTimer) { clearTimeout(demoTimer); demoTimer = null; }
          demoTimer = setTimeout(activeDemoStep, getSolutionDelayMs());
        }
      },
      onLanguageChange: () => {
        const lbl = qs('pokerChipsLabel');
        if (lbl) lbl.textContent = isEs() ? 'Fichas iniciales:' : 'Starting Chips:';
        syncRadarButtonUI();
        const sol = App.games.solitaire;
        if (sol && typeof sol.populateCardThemeSelectsForGame === 'function') {
          sol.populateCardThemeSelectsForGame('poker', S);
        }
        render();
      },
      onResize: () => {
        if (App.state.activeGame === 'poker') render();
      },
      getTitle: () => {
        const entry = E.MODE_LABELS[S.activeVariant] || E.MODE_LABELS[S.mode];
        return (entry && entry[isEs() ? 'es' : 'en']) || '♠ Poker';
      }
    };

    pkNS.instance = instance;
    return instance;
  }

  pkNS.POKER_MODES = pkNS.engine ? pkNS.engine.POKER_MODES : [];
  pkNS.create = create;
})(window.GamesApp);
