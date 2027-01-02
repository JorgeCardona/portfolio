/* ============================================================================
   GamesApp — Core Modals & Toast Manager
   Manages: Welcome Setup, New Game Setup, Win Celebration, Help, SolDone, Toasts
   Fidelity: 100% aligned with public/html_pages/rubik_matrix.html
   ============================================================================ */
((App) => {
  'use strict';

  const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang);
  const t = () => (App.core.i18n ? App.core.i18n.t() : {});
  const qs = (id) => document.getElementById(id);

  let scrambleToastTimer = null;
  let scrambleToastHideTimer = null;
  let lastWinPayload = null;

  function clearScrambleToast() {
    const el = qs('scrambleToast');
    if (scrambleToastTimer) { clearTimeout(scrambleToastTimer); scrambleToastTimer = null; }
    if (scrambleToastHideTimer) { clearTimeout(scrambleToastHideTimer); scrambleToastHideTimer = null; }
    if (App.core.timer) App.core.timer.setScrambleToastActive(false);
    if (el) el.classList.remove('show', 'hiding');
  }

  function showScrambleGoToast(customMsg = null, durationMs = 2200) {
    const el = qs('scrambleToast');
    if (!el) return;
    if (scrambleToastTimer) { clearTimeout(scrambleToastTimer); scrambleToastTimer = null; }
    if (scrambleToastHideTimer) { clearTimeout(scrambleToastHideTimer); scrambleToastHideTimer = null; }
    if (App.core.timer) {
      App.core.timer.setScrambleToastActive(true);
      App.core.timer.updateTimerDisplay();
    }
    const msgs = (App.core.i18n && App.core.i18n.SCRAMBLE_GO_MSGS) || {};
    const lang = getLang();
    el.textContent = customMsg || msgs[lang] || msgs.en || "🔥 Let's solve it!";
    el.classList.remove('hiding');
    el.classList.add('show');
    scrambleToastTimer = setTimeout(() => {
      el.classList.remove('show');
      el.classList.add('hiding');
      scrambleToastHideTimer = setTimeout(() => {
        el.classList.remove('hiding');
        if (App.core.timer) {
          App.core.timer.setScrambleToastActive(false);
          App.core.timer.updateTimerDisplay();
        }
      }, 560);
    }, durationMs);
  }

  function showStepExplanationToast(msg, durationMs = 920) {
    const targetGame = App.state.activeGame || 'rubik';
    if (App.core.timer && typeof App.core.timer.setSolutionBannerMessage === 'function') {
      App.core.timer.setSolutionBannerMessage(targetGame, msg || '');
    }
    if (!msg) return;
    const el = qs('scrambleToast');
    if (!el) return;
    if (scrambleToastTimer) { clearTimeout(scrambleToastTimer); scrambleToastTimer = null; }
    if (scrambleToastHideTimer) { clearTimeout(scrambleToastHideTimer); scrambleToastHideTimer = null; }
    el.textContent = msg;
    el.classList.remove('hiding');
    el.classList.add('show');
    scrambleToastTimer = setTimeout(() => {
      el.classList.remove('show');
      el.classList.add('hiding');
      scrambleToastHideTimer = setTimeout(() => {
        el.classList.remove('hiding');
      }, 360);
    }, durationMs);
  }

  function showMotivatingSolutionToast() {
    const modal = qs('solDoneModal');
    const isEs = getLang() === 'es';
    const titleEl = qs('solDoneModalTitle');
    const subEl = qs('solDoneModalSub');
    const okBtn = qs('btnSolDoneOk');
    if (titleEl) titleEl.textContent = isEs ? '✅ ¡Solución completada!' : '✅ Solution completed!';
    if (subEl) {
      subEl.textContent = isEs
        ? 'Espero que este ejemplo te sirva para tu próxima partida. ¡Tú puedes!'
        : 'Hope this example helps on your next game. You’ve got this!';
    }
    if (okBtn) okBtn.textContent = isEs ? 'OK' : 'OK';
    if (modal) {
      modal.classList.add('open');
      requestAnimationFrame(() => { if (okBtn) okBtn.focus(); });
    }
  }

  function closeSolDoneModal() {
    const modal = qs('solDoneModal');
    if (modal) modal.classList.remove('open');
  }

  function openHelpModal() {
    const modal = qs('helpModal');
    if (modal) modal.classList.add('open');
  }

  function closeHelpModal() {
    const modal = qs('helpModal');
    if (modal) modal.classList.remove('open');
  }

  function closeWinCelebration() {
    const winModal = qs('winModal');
    if (winModal) winModal.classList.remove('open');
  }

  function getRegistryEntry(gameId) {
    return (App.registry || []).find(g => g.id === gameId) || null;
  }

  function syncWinModalOptions() {
    const wGameSel = qs('winGameSelect');
    const wModeBox = qs('winModeBox');
    const wModeSel = qs('winModeSelect');
    const wThemeBox = qs('winThemeBox');
    const wThemeSel = qs('winThemeSelect');
    const wMusicBox = qs('winMusicBox');
    const wMelodyBox = qs('winMelodyBox');
    const rubikModeSel = qs('gameModeSelect');
    const sudokuModeSel = qs('sudokuModeSelect');
    const slidingModeSel = qs('slidingModeSelect');
    const mainThemeSel = qs('themeSelect');

    if (!wGameSel || !wModeSel) return;
    const modalGame = wGameSel.value || App.state.gameSelectorMode || 'random';

    if (wMusicBox) wMusicBox.style.display = '';
    if (wMelodyBox) wMelodyBox.style.display = '';

    const wTetrisSizeBox = qs('winTetrisSizeBox');
    const wTetrisSizeSel = qs('winTetrisSizeSelect');
    const wTetrisSizeLbl = qs('winTetrisSizeLabel');
    if (wTetrisSizeBox) wTetrisSizeBox.style.display = 'none';
    const wChessSideBox = qs('winChessSideBox');
    const wChessSideSel = qs('winChessSideSelect');
    const wChessSideLbl = qs('winChessSideLabel');
    if (wChessSideBox) wChessSideBox.style.display = 'none';

    const activeGame = App.state.activeGame || 'rubik';
    const effectiveGame = (modalGame === 'random') ? activeGame : modalGame;
    const isEs = (getLang() === 'es');
    const wScrLblReset = qs('winScrambleLabel');
    if (wScrLblReset) wScrLblReset.textContent = isEs ? 'Dificultad' : 'Difficulty';

    if (effectiveGame === 'solitaire' || effectiveGame === 'poker') {
      const modeSel = qs(effectiveGame === 'poker' ? 'pokerModeSelect' : 'solitaireModeSelect');
      if (wModeBox) wModeBox.style.display = '';
      if (modeSel && wModeSel) {
        wModeSel.innerHTML = modeSel.innerHTML;
        wModeSel.value = App.state.isWelcomeModalOpen ? 'random' : (modeSel.value || 'random');
      }
      if (wThemeBox) wThemeBox.style.display = '';
      if (wThemeSel) {
        const list = (App.games.solitaire && Array.isArray(App.games.solitaire.SOLITAIRE_THEMES))
          ? App.games.solitaire.SOLITAIRE_THEMES
          : [];
        const opts = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          ...list.map(t => `<option value="${t.key}">${t.icon} ${isEs ? t.labelEs : t.labelEn}</option>`)
        ];
        wThemeSel.innerHTML = opts.join('');
        wThemeSel.dataset.isSolitaireThemes = '1';
        delete wThemeSel.dataset.isSlidingThemes;
        wThemeSel.value = 'random';
      }
    } else if (effectiveGame === 'sliding') {
      if (wModeBox) wModeBox.style.display = '';
      if (slidingModeSel) {
        wModeSel.innerHTML = slidingModeSel.innerHTML;
        const slInst = App.games.sliding && App.games.sliding.instance;
        wModeSel.value = App.state.isWelcomeModalOpen
          ? 'random'
          : ((slInst && slInst.getModeSelectorState && slInst.getModeSelectorState()) || 'random');
      }
      if (wThemeBox) wThemeBox.style.display = '';
      if (wThemeSel) {
        const slidingCatalog = (App.games.sliding && App.games.sliding.themesSvg && App.games.sliding.themesSvg.CATALOG) || [];
        const opts = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="numbers">${isEs ? '🔢 Números clásicos' : '🔢 Classic Numbers'}</option>`,
          ...slidingCatalog.map(it => `<option value="${it.key}">${it.icon} ${isEs ? it.labelEs : it.labelEn}</option>`)
        ];
        wThemeSel.innerHTML = opts.join('');
        wThemeSel.dataset.isSlidingThemes = '1';
        const slInst = App.games.sliding && App.games.sliding.instance;
        wThemeSel.value = App.state.isWelcomeModalOpen
          ? 'random'
          : ((slInst && slInst.getThemeMode && slInst.getThemeMode()) || 'random');
      }
    } else if (effectiveGame === 'nanograms') {
      const ngSel = qs('nanogramsModeSelect');
      if (wModeBox) wModeBox.style.display = '';
      if (ngSel && wModeSel) {
        wModeSel.innerHTML = ngSel.innerHTML;
        wModeSel.value = App.state.isWelcomeModalOpen ? 'random' : (ngSel.value || '5');
      }
      if (wThemeBox) wThemeBox.style.display = 'none';
    } else if (effectiveGame === 'tetris') {
      const tModeSel = qs('tetrisModeSelect');
      const tDiffSel = qs('tetrisRaritySelect');
      if (wModeBox) wModeBox.style.display = '';
      if (tModeSel && wModeSel) {
        wModeSel.innerHTML = tModeSel.innerHTML;
        wModeSel.value = App.state.isWelcomeModalOpen ? 'random' : (tModeSel.value || 'random');
      }
      if (wThemeBox) wThemeBox.style.display = '';
      if (wThemeSel) {
        const tThemes = (App.games.tetris && App.games.tetris.TETRIS_THEMES) || {};
        const themeEntries = Object.entries(tThemes);
        const opts = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          ...themeEntries.map(([k, v]) => `<option value="${k}">${v.label}</option>`)
        ];
        wThemeSel.innerHTML = opts.join('');
        wThemeSel.dataset.isTetrisThemes = '1';
        delete wThemeSel.dataset.isSlidingThemes;
        delete wThemeSel.dataset.isSolitaireThemes;
        const curThemeSel = qs('tetrisThemeSelect');
        wThemeSel.value = App.state.isWelcomeModalOpen
          ? 'random'
          : ((curThemeSel && curThemeSel.value) || 'random');
      }
      if (wTetrisSizeBox) wTetrisSizeBox.style.display = '';
      if (wTetrisSizeLbl) wTetrisSizeLbl.textContent = isEs ? 'Tamaño' : 'Size';
      if (wTetrisSizeSel) {
        const curSizeSel = qs('tetrisDiffSelect');
        if (curSizeSel) wTetrisSizeSel.innerHTML = curSizeSel.innerHTML;
        wTetrisSizeSel.value = App.state.isWelcomeModalOpen
          ? 'random'
          : ((curSizeSel && curSizeSel.value) || 'random');
      }
      const wScrSel = qs('winScrambleSelect');
      if (wScrSel && tDiffSel) {
        wScrSel.innerHTML = tDiffSel.innerHTML;
        wScrSel.value = App.state.isWelcomeModalOpen ? 'random' : (tDiffSel.value || 'random');
      }
      return;
    } else if (effectiveGame === 'rummy') {
      if (wModeBox) wModeBox.style.display = '';
      if (wModeSel) {
        wModeSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="rummy-classic">${isEs ? '🃏 Clásico' : '🃏 Classic'}</option>`,
          `<option value="rummy-500">🃏 Rummy 500</option>`
        ].join('');
        const rmSel = qs('rummyModeSelect');
        wModeSel.value = App.state.isWelcomeModalOpen ? 'random' : ((rmSel && rmSel.value) || 'random');
      }
      if (wThemeBox) wThemeBox.style.display = '';
      if (wThemeSel) {
        wThemeSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="alt">${isEs ? '🎨 Alterno (4 col.)' : '🎨 Alternate (4-color)'}</option>`,
          `<option value="classic">${isEs ? '🃏 Clásico' : '🃏 Classic'}</option>`,
          `<option value="royal">👑 Royal Fantasy</option>`,
          `<option value="animals">${isEs ? '🐾 Animales' : '🐾 Animals'}</option>`,
          `<option value="fruits">${isEs ? '🍓 Frutas' : '🍓 Fruits'}</option>`
        ].join('');
        delete wThemeSel.dataset.isTetrisThemes;
        delete wThemeSel.dataset.isSlidingThemes;
        wThemeSel.dataset.isRummyThemes = '1';
        wThemeSel.value = App.state.isWelcomeModalOpen ? 'random' : 'alt';
      }
      const wScrSel = qs('winScrambleSelect');
      if (wScrSel) {
        wScrSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="1">${isEs ? '1 — Muy fácil' : '1 — Very Easy'}</option>`,
          `<option value="2">${isEs ? '2 — Fácil' : '2 — Easy'}</option>`,
          `<option value="3">${isEs ? '3 — Intermedio' : '3 — Medium'}</option>`,
          `<option value="4">${isEs ? '4 — Difícil (2 IAs)' : '4 — Hard (2 AIs)'}</option>`,
          `<option value="5">${isEs ? '5 — Extremo (3 IAs)' : '5 — Extreme (3 AIs)'}</option>`,
          `<option value="6">${isEs ? '6 — Maestro (3 IAs)' : '6 — Master (3 AIs)'}</option>`,
          `<option value="7">${isEs ? '7 — Gran Maestro (3 IAs)' : '7 — Grandmaster (3 AIs)'}</option>`,
          `<option value="8">${isEs ? '8 — Leyenda (3 IAs)' : '8 — Legend (3 AIs)'}</option>`,
          `<option value="9">${isEs ? '9 — Imposible (3 IAs)' : '9 — Impossible (3 AIs)'}</option>`
        ].join('');
        wScrSel.value = App.state.isWelcomeModalOpen ? 'random' : '3';
      }
      return;
    } else if (effectiveGame === 'domino') {
      const dmModeSel = qs('dominoModeSelect');
      const dmOppSel = qs('dominoOpponentsSelect');
      if (wModeBox) wModeBox.style.display = '';
      if (wModeSel) {
        wModeSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="classic6">${isEs ? '🁣 Dominó Clásico (0–6)' : '🁣 Classic Domino (0–6)'}</option>`,
          `<option value="double9">${isEs ? '🁣 Doble-9 (0–9)' : '🁣 Double-9 (0–9)'}</option>`,
          `<option value="tri5">${isEs ? '▲ Triominó (0–5)' : '▲ Triomino (0–5)'}</option>`,
          `<option value="tri6">${isEs ? '▲ Triominó (0–6)' : '▲ Triomino (0–6)'}</option>`,
          `<option value="tri7">${isEs ? '▲ Triominó (0–7)' : '▲ Triomino (0–7)'}</option>`
        ].join('');
        wModeSel.value = App.state.isWelcomeModalOpen ? 'random' : ((dmModeSel && dmModeSel.value) || 'random');
      }
      if (wThemeBox) wThemeBox.style.display = 'none';
      const wScrLbl = qs('winScrambleLabel');
      if (wScrLbl) wScrLbl.textContent = isEs ? 'Oponentes' : 'Opponents';
      const wScrSel = qs('winScrambleSelect');
      if (wScrSel) {
        wScrSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="1">${isEs ? '1 IA' : '1 AI'}</option>`,
          `<option value="2">${isEs ? '2 IAs' : '2 AIs'}</option>`,
          `<option value="3">${isEs ? '3 IAs' : '3 AIs'}</option>`,
          `<option value="4">${isEs ? '4 IAs' : '4 AIs'}</option>`,
          `<option value="5">${isEs ? '5 IAs' : '5 AIs'}</option>`,
          `<option value="6">${isEs ? '6 IAs' : '6 AIs'}</option>`,
          `<option value="7">${isEs ? '7 IAs' : '7 AIs'}</option>`,
          `<option value="8">${isEs ? '8 IAs' : '8 AIs'}</option>`,
          `<option value="9">${isEs ? '9 IAs' : '9 AIs'}</option>`
        ].join('');
        wScrSel.value = App.state.isWelcomeModalOpen ? 'random' : ((dmOppSel && dmOppSel.value) || 'random');
      }
      return;
    } else if (effectiveGame === 'rayas') {
      const ryModeSel = qs('rayasModeSelect');
      const ryThemeSel = qs('rayasThemeSelect');
      const ryDiffSel = qs('rayasDiffSelect');
      if (wModeBox) wModeBox.style.display = '';
      if (wModeSel) {
        wModeSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="3">⭕ Tic-Tac-Toe (3×3)</option>`,
          `<option value="4">${isEs ? '⭕ Conecta 4 (7×6)' : '⭕ Connect 4 (7×6)'}</option>`,
          `<option value="5">${isEs ? '⭕ Conecta 5 (9×7)' : '⭕ Connect 5 (9×7)'}</option>`,
          `<option value="escalation">${isEs ? '🔒 Infinite Purga & Bloqueo (3×3)' : '🔒 Infinite Purge & Lock (3×3)'}</option>`,
          `<option value="matryoshka">${isEs ? '🪆 Matryoshka (3×3 S/M/L)' : '🪆 Matryoshka (3×3 S/M/L)'}</option>`
        ].join('');
        wModeSel.value = App.state.isWelcomeModalOpen ? 'random' : ((ryModeSel && ryModeSel.value) || 'random');
      }
      if (wThemeBox) wThemeBox.style.display = '';
      if (wThemeSel) {
        const isMat = wModeSel && wModeSel.value === 'matryoshka';
        const matList = (App.games.rayas && App.games.rayas.MATRYOSHKA_THEMES) || [];
        if (isMat && matList.length) {
          wThemeSel.innerHTML = [
            `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
            ...matList.map(t => `<option value="${t.key}">${t.icon} ${isEs ? t.es : t.en}</option>`)
          ].join('');
          wThemeSel.value = App.state.isWelcomeModalOpen ? 'random' : ((ryThemeSel && ryThemeSel.value) || 'random');
          if (wChessSideBox) wChessSideBox.style.display = '';
          if (wChessSideLbl) wChessSideLbl.textContent = isEs ? 'Lado / Fichas' : 'Side / Pieces';
          if (wChessSideSel) {
            wChessSideSel.innerHTML = [
              `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
              `<option value="1">${isEs ? '◀ Lado 1 (Izquierda)' : '◀ Side 1 (Left)'}</option>`,
              `<option value="2">${isEs ? '▶ Lado 2 (Derecha)' : '▶ Side 2 (Right)'}</option>`
            ].join('');
            wChessSideSel.value = 'random';
          }
        } else {
          wThemeSel.innerHTML = [
            `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
            `<option value="classic">${isEs ? '🎨 Clásico' : '🎨 Classic'}</option>`,
            `<option value="wood">${isEs ? '🪵 Madera' : '🪵 Wood'}</option>`,
            `<option value="royal">🤴 Royal</option>`
          ].join('');
          wThemeSel.value = App.state.isWelcomeModalOpen ? 'random' : ((ryThemeSel && ryThemeSel.value) || 'random');
        }
      }
      const wScrSel = qs('winScrambleSelect');
      if (wScrSel) {
        wScrSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="1">1</option>`,
          `<option value="2">2</option>`,
          `<option value="3">3</option>`,
          `<option value="4">4</option>`,
          `<option value="5">5</option>`,
          `<option value="6">6</option>`,
          `<option value="7">7</option>`,
          `<option value="8">8</option>`,
          `<option value="9">9</option>`
        ].join('');
        wScrSel.value = App.state.isWelcomeModalOpen ? 'random' : ((ryDiffSel && ryDiffSel.value) || 'random');
      }
      return;
    } else if (effectiveGame === 'chess') {
      const chModeSel = qs('chessModeSelect');
      const chThemeSel = qs('chessThemeSelect');
      const chPiecesSel = qs('chessPiecesSelect');
      const chSideSel = qs('chessSideSelect');
      const chDiffSel = qs('chessDiffSelect');
      if (wModeBox) wModeBox.style.display = '';
      if (wModeSel) {
        wModeSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="classic">${isEs ? '♟ Ajedrez Clásico' : '♟ Classic Chess'}</option>`,
          `<option value="super">${isEs ? '🔥 Super Ajedrez 3D' : '🔥 Super Chess 3D'}</option>`
        ].join('');
        wModeSel.value = App.state.isWelcomeModalOpen ? 'random' : ((chModeSel && chModeSel.value) || 'random');
      }
      if (wThemeBox) wThemeBox.style.display = '';
      if (wThemeSel) {
        wThemeSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="green">${isEs ? '🟩 Verde' : '🟩 Green'}</option>`,
          `<option value="wood">${isEs ? '🪵 Madera' : '🪵 Wood'}</option>`,
          `<option value="rome">${isEs ? '🏛️ Mármol Romano' : '🏛️ Roman Marble'}</option>`,
          `<option value="egypt">${isEs ? '🐪 Arena Egipcia' : '🐪 Egyptian Sandstone'}</option>`
        ].join('');
        wThemeSel.value = App.state.isWelcomeModalOpen ? 'random' : ((chThemeSel && chThemeSel.value) || 'random');
      }
      if (wTetrisSizeBox) wTetrisSizeBox.style.display = '';
      if (wTetrisSizeLbl) wTetrisSizeLbl.textContent = isEs ? 'Piezas' : 'Pieces';
      if (wTetrisSizeSel && chPiecesSel) {
        wTetrisSizeSel.innerHTML = chPiecesSel.innerHTML;
        wTetrisSizeSel.value = App.state.isWelcomeModalOpen ? 'random' : (chPiecesSel.value || 'icefire');
      }
      if (wChessSideBox) wChessSideBox.style.display = '';
      if (wChessSideLbl) wChessSideLbl.textContent = isEs ? 'Lado' : 'Side';
      if (wChessSideSel) {
        wChessSideSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="w">${isEs ? '⚪ Blancas' : '⚪ White'}</option>`,
          `<option value="b">${isEs ? '⚫ Negras' : '⚫ Black'}</option>`
        ].join('');
        wChessSideSel.value = App.state.isWelcomeModalOpen ? 'random' : ((chSideSel && chSideSel.value) || 'random');
      }
      const wScrSel = qs('winScrambleSelect');
      if (wScrSel) {
        wScrSel.innerHTML = [
          `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
          `<option value="1">1</option>`,
          `<option value="2">2</option>`,
          `<option value="3">3</option>`,
          `<option value="4">4</option>`,
          `<option value="5">5</option>`,
          `<option value="6">6</option>`,
          `<option value="7">7</option>`,
          `<option value="8">8</option>`,
          `<option value="9">9</option>`
        ].join('');
        wScrSel.value = App.state.isWelcomeModalOpen ? 'random' : ((chDiffSel && chDiffSel.value) || 'random');
      }
      return;
    } else if (effectiveGame === 'sudoku') {
      if (wModeBox) wModeBox.style.display = '';
      if (sudokuModeSel) {
        wModeSel.innerHTML = sudokuModeSel.innerHTML;
        wModeSel.value = App.state.sudokuModeSelectorState || 'random';
      }
      if (wThemeBox) wThemeBox.style.display = '';
      if (wThemeSel) {
        if (wThemeSel.dataset.isSlidingThemes && App.core.themes) {
          App.core.themes.restoreStandardThemeSelectOptions(wThemeSel, App.state.themeMode || 'random');
        } else if (mainThemeSel && !mainThemeSel.dataset.isSlidingThemes) {
          wThemeSel.innerHTML = mainThemeSel.innerHTML;
          wThemeSel.value = App.state.isWelcomeModalOpen ? 'random' : (App.state.themeMode || 'random');
        }
      }
    } else {
      if (wModeBox) wModeBox.style.display = '';
      if (rubikModeSel) {
        wModeSel.innerHTML = rubikModeSel.innerHTML;
        wModeSel.value = App.state.rubikModeSelectorState || 'random';
      }
      const isClassic = (wModeSel.value !== 'matrix4' && wModeSel.value !== 'random');
      if (wThemeBox) wThemeBox.style.display = isClassic ? 'none' : '';
      if (wThemeSel) {
        if (wThemeSel.dataset.isSlidingThemes && App.core.themes) {
          App.core.themes.restoreStandardThemeSelectOptions(wThemeSel, App.state.themeMode || 'random');
        } else if (mainThemeSel && !mainThemeSel.dataset.isSlidingThemes) {
          wThemeSel.innerHTML = mainThemeSel.innerHTML;
          wThemeSel.value = App.state.isWelcomeModalOpen ? 'random' : (App.state.themeMode || 'random');
        }
      }
    }

    // Dificultad
    const wScrSel = qs('winScrambleSelect');
    const mainScrSel = qs('scrambleCount');
    if (wScrSel && mainScrSel) {
      wScrSel.innerHTML = mainScrSel.innerHTML;
      wScrSel.value = App.state.isWelcomeModalOpen ? 'random' : (mainScrSel.value || '20');
    }
  }

  function populateSharedSetupSelects(isWelcome) {
    const isEs = getLang() === 'es';
    const tr = t();
    const mainGameSel = qs('gameSelect');
    const mainThemeSel = qs('themeSelect');
    const mainScrSel = qs('scrambleCount');
    const mainMusSel = qs('musicTrackSelect');
    const mainMelSel = qs('melodyVarSelect');
    const mainLangSel = qs('langSelect');

    const wGameLbl = qs('winGameLabel');
    const wGameSel = qs('winGameSelect');
    const wModeLbl = qs('winModeLabel');
    const wThemeLbl = qs('winThemeLabel');
    const wThemeSel = qs('winThemeSelect');
    const wScrLbl = qs('winScrambleLabel');
    const wScrSel = qs('winScrambleSelect');
    const wMusLbl = qs('winMusicLabel');
    const wMusSel = qs('winMusicSelect');
    const wMelLbl = qs('winMelodyLabel');
    const wMelSel = qs('winMelodySelect');
    const wLangLbl = qs('winLangLabel');
    const wLangSel = qs('winLangSelect');

    if (wGameLbl) wGameLbl.textContent = isEs ? 'Juego' : 'Game';
    if (wGameSel && mainGameSel) {
      wGameSel.innerHTML = mainGameSel.innerHTML;
      wGameSel.value = isWelcome ? 'random' : (App.state.gameSelectorMode || 'rubik');
    }
    if (wModeLbl) wModeLbl.textContent = (tr.modeLabel || (isEs ? 'Modo:' : 'Mode:')).replace(/[:：]\s*$/, '');
    if (wThemeLbl) wThemeLbl.textContent = (tr.themeLabel || 'Theme:').replace(/[:：]\s*$/, '');
    if (wThemeSel && mainThemeSel) {
      wThemeSel.innerHTML = mainThemeSel.innerHTML;
      wThemeSel.value = Array.from(wThemeSel.options).some(o => o.value === 'random')
        ? 'random'
        : (wThemeSel.options[0]?.value || '');
    }
    if (wScrLbl) wScrLbl.textContent = isEs ? 'Dificultad' : 'Difficulty';
    if (wScrSel && mainScrSel) {
      wScrSel.innerHTML = mainScrSel.innerHTML;
      if (isWelcome) {
        wScrSel.value = 'random';
      } else if (App.core.router && App.core.router.applyFixedDifficultyForAnyGame) {
        wScrSel.value = App.core.router.applyFixedDifficultyForAnyGame(mainScrSel.value);
      } else {
        wScrSel.value = mainScrSel.value || '20';
      }
    }
    if (wMusLbl) wMusLbl.textContent = '🎵 Music';
    if (wMusSel && mainMusSel) {
      wMusSel.innerHTML = mainMusSel.innerHTML;
      wMusSel.value = 'random';
    }
    if (wMelLbl) wMelLbl.textContent = '🎼 Melody';
    if (wMelSel && mainMelSel) {
      wMelSel.innerHTML = mainMelSel.innerHTML;
      wMelSel.value = 'all';
    }
    if (wLangLbl) wLangLbl.textContent = '🌐 Language:';
    if (wLangSel && mainLangSel) {
      wLangSel.innerHTML = mainLangSel.innerHTML;
      wLangSel.value = mainLangSel.value;
    }
  }

  function resetSelectorsToRandomForSetup(resolvedGame) {
    const mainGameSel = qs('gameSelect');
    const mainModeSel = qs('gameModeSelect');
    const sdkModeSel = qs('sudokuModeSelect');
    const mainThemeSel = qs('themeSelect');
    const mainScrSel = qs('scrambleCount');
    const mainMusSel = qs('musicTrackSelect');
    const mainMelSel = qs('melodyVarSelect');

    if (mainGameSel) mainGameSel.value = resolvedGame;
    if (mainModeSel) mainModeSel.value = 'random';
    if (sdkModeSel) sdkModeSel.value = 'random';
    if (mainThemeSel) mainThemeSel.value = 'random';
    if (mainScrSel) mainScrSel.value = 'random';
    if (mainMusSel) mainMusSel.value = 'random';
    if (mainMelSel) mainMelSel.value = 'all';

    App.state.gameSelectorMode = resolvedGame;
    App.state.rubikModeSelectorState = 'random';
    App.state.sudokuModeSelectorState = 'random';
    App.state.themeMode = 'random';
    if (App.core.themes) App.core.themes.setThemeMode('random');
    if (App.core.audio) {
      App.core.audio.setMusicMode('random');
      App.core.audio.setMelodyMode('fixed');
      App.core.audio.setSelectedMelodyPart('all');
    }
  }

  function openNewGameSetupPopup(forceGame = null) {
    const winModal = qs('winModal');
    if (!winModal) return;
    App.state.isWelcomeModalOpen = true;
    const isEs = getLang() === 'es';
    const active = App.state.activeGame || 'rubik';
    const resolvedGame = forceGame || (['rubik', 'sudoku', 'sliding', 'solitaire', 'poker', 'nanograms', 'rummy', 'tetris', 'domino', 'rayas', 'chess'].includes(active) ? active : 'rubik');

    resetSelectorsToRandomForSetup(resolvedGame);

    const wCard = qs('winModalCard');
    const wEmojis = winModal.querySelector('.win-emojis');
    const wBadge = qs('winGeniusBadge');
    const wEffort = qs('winEffortMsg');
    const wTitle = qs('winTitle');
    const wSub = qs('winSub');
    const wAgain = qs('btnWinPlayAgain');
    const wShare = qs('btnWinShare');
    const wClose = qs('btnWinClose');
    const shareFb = qs('winShareFeedback');
    const wGameInfo = qs('winGameInfoBadge');
    const wGameBox = qs('winGameBox');

    if (wGameInfo) wGameInfo.style.display = 'none';
    if (wCard) wCard.classList.remove('super-genius');
    if (wBadge) wBadge.style.display = 'none';
    if (wEffort) wEffort.style.display = 'none';
    if (shareFb) shareFb.textContent = '';

    const SETUP_META = {
      rubik:     { emojis: '🧊 ✨ 🎮', esTitle: '🧊 Nuevo Juego Rubik',    enTitle: '🧊 New Rubik Game',       esSub: 'Configura tu nueva partida de Rubik.',          enSub: 'Configure your new Rubik game.' },
      sudoku:    { emojis: '🧩 ✨ 🎮', esTitle: '🧩 Nuevo Juego Sudoku',   enTitle: '🧩 New Sudoku Game',      esSub: 'Configura tu nueva partida de Sudoku.',         enSub: 'Configure your new Sudoku game.' },
      sliding:   { emojis: '🔢 ✨ 🎮', esTitle: '🔢 Nuevo Juego Sliding',  enTitle: '🔢 New Sliding Game',     esSub: 'Configura tu nueva partida de Sliding Puzzle.', enSub: 'Configure your new Sliding Puzzle game.' },
      solitaire: { emojis: '♠ ✨ 🎮',  esTitle: '♠ Nuevo Solitario',       enTitle: '♠ New Solitaire Game',    esSub: 'Configura tu nueva partida de Solitario.',      enSub: 'Configure your new Solitaire game.' },
      poker:     { emojis: '🃏 ✨ 🎮', esTitle: '🃏 Nuevo Póker',          enTitle: '🃏 New Poker Game',       esSub: 'Configura tu nueva partida de Póker.',          enSub: 'Configure your new Poker game.' },
      nanograms: { emojis: '▦ ✨ 🎮',  esTitle: '▦ Nuevo Nanograms',       enTitle: '▦ New Nanograms Game',    esSub: 'Configura tu nuevo puzzle Nanograms.',          enSub: 'Configure your new Nanograms puzzle.' },
      rummy:     { emojis: '🃏 ✨ 🎮', esTitle: '🃏 Nuevo Rummy',          enTitle: '🃏 New Rummy Game',       esSub: 'Configura tu nueva partida de Rummy.',          enSub: 'Configure your new Rummy game.' },
      tetris:    { emojis: '🧱 ✨ 🎮', esTitle: '🧱 Nuevo Tetris',         enTitle: '🧱 New Tetris Game',      esSub: 'Configura tu nueva partida de Tetris.',         enSub: 'Configure your new Tetris game.' },
      domino:    { emojis: '🁣 ✨ 🎮', esTitle: '🁣 Nuevo Dominó',         enTitle: '🁣 New Domino Game',      esSub: 'Configura tu nueva partida de Dominó.',         enSub: 'Configure your new Domino game.' },
      rayas:     { emojis: '⭕ ✨ 🎮', esTitle: '⭕ Nuevo Tic-Tac-Toe',    enTitle: '⭕ New Tic-Tac-Toe Game', esSub: 'Configura tu nueva partida de Tic-Tac-Toe.',    enSub: 'Configure your new Tic-Tac-Toe game.' },
      chess:     { emojis: '♛ ✨ 🎮',  esTitle: '♛ Nuevo Ajedrez',         enTitle: '♛ New Chess Game',        esSub: 'Configura tu nueva partida de Ajedrez.',        enSub: 'Configure your new Chess game.' }
    };
    const meta = SETUP_META[resolvedGame] || SETUP_META.rubik;
    if (wEmojis) {
      wEmojis.style.display = '';
      wEmojis.textContent = meta.emojis;
    }
    if (wTitle) {
      wTitle.textContent = isEs ? meta.esTitle : meta.enTitle;
    }
    if (wSub) {
      wSub.textContent = isEs ? meta.esSub : meta.enSub;
    }
    if (wAgain) wAgain.textContent = isEs ? '▶ Comenzar' : '▶ Start Game';
    if (wShare) wShare.style.display = 'none';
    if (wClose) wClose.textContent = isEs ? 'Cerrar' : 'Close';

    populateSharedSetupSelects(false);
    if (wGameBox) wGameBox.style.display = 'none';
    const wGameSel = qs('winGameSelect');
    if (wGameSel) wGameSel.value = resolvedGame;
    syncWinModalOptions();
    if (wGameBox) wGameBox.style.display = 'none';

    const wThemeSel = qs('winThemeSelect');
    if (wThemeSel && Array.from(wThemeSel.options).some(o => o.value === 'random')) {
      wThemeSel.value = 'random';
    }
    winModal.classList.add('open');
  }

  function openWelcomeSetupModal() {
    const winModal = qs('winModal');
    if (!winModal) return;
    App.state.isWelcomeModalOpen = true;
    const isEs = getLang() === 'es';

    resetSelectorsToRandomForSetup('random');

    const wCard = qs('winModalCard');
    const wEmojis = winModal.querySelector('.win-emojis');
    const wBadge = qs('winGeniusBadge');
    const wEffort = qs('winEffortMsg');
    const wTitle = qs('winTitle');
    const wSub = qs('winSub');
    const wAgain = qs('btnWinPlayAgain');
    const wShare = qs('btnWinShare');
    const wClose = qs('btnWinClose');
    const shareFb = qs('winShareFeedback');
    const wGameInfo = qs('winGameInfoBadge');
    const wGameBox = qs('winGameBox');

    if (wGameInfo) wGameInfo.style.display = 'none';
    if (wCard) wCard.classList.remove('super-genius');
    if (wEmojis) {
      wEmojis.style.display = '';
      wEmojis.textContent = '🎮 🧊 🧩 ✨';
    }
    if (wBadge) wBadge.style.display = 'none';
    if (wEffort) wEffort.style.display = 'none';
    if (shareFb) shareFb.textContent = '';

    if (wTitle) wTitle.textContent = isEs ? '🎮 Nueva sesión' : '🎮 New Session';
    if (wSub) {
      wSub.textContent = isEs
        ? 'Configura tu sesión o deja ❓ Aleatorio para comenzar.'
        : 'Configure your session or keep ❓ Random to begin.';
    }
    if (wAgain) wAgain.textContent = isEs ? '▶ Iniciar sesión' : '▶ Start Session';
    if (wShare) wShare.style.display = 'none';
    if (wClose) wClose.textContent = isEs ? 'Cerrar' : 'Close';

    populateSharedSetupSelects(true);
    if (wGameBox) wGameBox.style.display = '';
    syncWinModalOptions();
    winModal.classList.add('open');
  }

  function openWinCelebration(options = true) {
    const opts = (typeof options === 'boolean') ? { celebrate: options } : (options || {});
    const celebrate = opts.celebrate !== false;
    lastWinPayload = opts;
    App.state.isWelcomeModalOpen = false;

    const winModal = qs('winModal');
    if (!winModal) return;
    const isEs = getLang() === 'es';
    const tr = t();

    const active = App.state.activeGame || 'rubik';
    const assistCount = Number(opts.assistedMoves ?? App.state.assistedMoveCount ?? 0);
    const movesCount = Number(opts.moves ?? App.state.playerMoveCount ?? 0);
    const isZeroAssist = celebrate && assistCount === 0;

    const wCard = qs('winModalCard');
    const wEmojis = qs('winEmojis');
    const wBadge = qs('winGeniusBadge');
    const wEffort = qs('winEffortMsg');
    const wTitle = qs('winTitle');
    const wSub = qs('winSub');
    const wAgain = qs('btnWinPlayAgain');
    const wShare = qs('btnWinShare');
    const wClose = qs('btnWinClose');
    const shareFb = qs('winShareFeedback');
    const wGameInfo = qs('winGameInfoBadge');
    const wGameBox = qs('winGameBox');

    if (shareFb) shareFb.textContent = '';
    if (wShare) {
      wShare.style.display = '';
      wShare.textContent = isEs ? '🔗 Compartir sitio' : '🔗 Share site';
    }
    if (wGameBox) wGameBox.style.display = '';

    const entry = getRegistryEntry(active);
    if (wGameInfo) {
      wGameInfo.style.display = 'inline-flex';
      wGameInfo.textContent = opts.gameBadgeText || (entry ? `${entry.icon} ${entry.id.toUpperCase()}` : active.toUpperCase());
    }

    if (wCard) wCard.classList.toggle('super-genius', isZeroAssist);
    if (wEmojis) {
      wEmojis.style.display = '';
      wEmojis.textContent = isZeroAssist ? '👑 🏆 🎆 🎉 🧠' : '🎆 💣 🎉 🏆 🎇';
    }
    if (wBadge) {
      wBadge.style.display = celebrate ? '' : 'none';
      if (isZeroAssist) {
        wBadge.textContent = isEs ? '👑 0 ASISTENCIAS · MENTE BRILLANTE 🧠' : '👑 0 ASSISTS · BRILLIANT MIND 🧠';
      } else {
        wBadge.textContent = isEs
          ? `🧭 ${assistCount} ${assistCount === 1 ? 'ASISTENCIA' : 'ASISTENCIAS'}`
          : `🧭 ${assistCount} ${assistCount === 1 ? 'ASSIST' : 'ASSISTS'}`;
      }
    }
    if (wEffort) {
      wEffort.style.display = celebrate ? '' : 'none';
      wEffort.textContent = isZeroAssist
        ? (isEs ? '¡Lo resolviste completamente sin ayudas! Extraordinario.' : 'Solved completely without assists! Extraordinary.')
        : (isEs ? '¡Excelente trabajo completando el reto!' : 'Great job completing the challenge!');
    }
    if (wTitle) {
      wTitle.textContent = celebrate
        ? (tr.winTitle || (isEs ? '¡Has completado con éxito el juego!' : 'You have successfully completed the game!'))
        : (isEs ? '🎉 Solución mostrada' : '🎉 Solution shown');
    }
    if (wSub) {
      const elapsedSec = App.core.timer ? App.core.timer.getElapsedSeconds() : 0;
      const h = Math.floor((elapsedSec % 86400) / 3600);
      const m = Math.floor((elapsedSec % 3600) / 60);
      const s = elapsedSec % 60;
      const pad = n => String(n).padStart(2, '0');
      const movesStr = (tr.winMovesText && tr.winMovesText(movesCount))
        || (isEs ? `Completado en ${movesCount} movimientos` : `Completed in ${movesCount} moves`);
      wSub.textContent = opts.subtitle || `${movesStr} · ⏱ ${pad(h)}:${pad(m)}:${pad(s)}`;
    }
    if (wAgain) wAgain.textContent = tr.winPlayAgain || (isEs ? '♻ Jugar de nuevo' : '♻ Play Again');
    if (wClose) wClose.textContent = tr.winClose || (isEs ? 'Cerrar' : 'Close');

    populateSharedSetupSelects(false);
    syncWinModalOptions();
    winModal.classList.add('open');

    if (App.core.fireworks) {
      if (celebrate) App.core.fireworks.startCelebration({ isZeroAssist });
      else App.core.fireworks.stopCelebration();
    }
  }

  function bindGlobalModalEvents() {
    const winModal = qs('winModal');
    const helpModal = qs('helpModal');
    const solDoneModal = qs('solDoneModal');

    qs('btnWinClose')?.addEventListener('click', closeWinCelebration);
    winModal?.addEventListener('click', (e) => {
      if (e.target === winModal) closeWinCelebration();
    });

    qs('btnWinShare')?.addEventListener('click', async () => {
      const fb = qs('winShareFeedback');
      const shareUrl = 'https://jorgecardona.github.io/portfolio/';
      const shareTitle = document.title || 'Rubik Matrix 4×4';
      const shareText = `${shareTitle} — ${(qs('winSub')?.textContent || '')}`;
      const isEs = getLang() === 'es';
      try {
        if (navigator.share) {
          await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
          if (fb) fb.textContent = isEs ? '✅ ¡Enlace compartido!' : '✅ Shared!';
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        if (fb) fb.textContent = isEs ? `✅ Copiado: ${shareUrl}` : `✅ Copied: ${shareUrl}`;
      } catch (_) {
        if (fb) fb.textContent = shareUrl;
      }
    });

    qs('btnWinPlayAgain')?.addEventListener('click', () => {
      if (App.core.router && typeof App.core.router.handleWinPlayAgain === 'function') {
        App.core.router.handleWinPlayAgain();
      } else {
        closeWinCelebration();
      }
    });

    qs('winGameSelect')?.addEventListener('change', syncWinModalOptions);
    qs('winModeSelect')?.addEventListener('change', () => {
      const wGameSel = qs('winGameSelect');
      const wModeSel = qs('winModeSelect');
      const wThemeBox = qs('winThemeBox');
      if (!wGameSel || !wModeSel || !wThemeBox) return;
      const eff = wGameSel.value === 'random' ? App.state.activeGame : wGameSel.value;
      if (eff === 'rubik') {
        const isClassic = (wModeSel.value !== 'matrix4' && wModeSel.value !== 'random');
        wThemeBox.style.display = isClassic ? 'none' : '';
      } else if (eff === 'rayas') {
        const wThemeSel = qs('winThemeSelect');
        const wSideBox = qs('winChessSideBox');
        const wSideLbl = qs('winChessSideLabel');
        const wSideSel = qs('winChessSideSelect');
        const isEs = getLang() === 'es';
        if (wModeSel.value === 'escalation') {
          wThemeBox.style.display = 'none';
          if (wSideBox) wSideBox.style.display = 'none';
        } else if (wModeSel.value === 'matryoshka') {
          wThemeBox.style.display = '';
          const matList = (App.games.rayas && App.games.rayas.MATRYOSHKA_THEMES) || [];
          if (wThemeSel && matList.length) {
            wThemeSel.innerHTML = [
              `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
              ...matList.map(t => `<option value="${t.key}">${t.icon} ${isEs ? t.es : t.en}</option>`)
            ].join('');
            wThemeSel.value = 'random';
          }
          if (wSideBox) wSideBox.style.display = '';
          if (wSideLbl) wSideLbl.textContent = isEs ? 'Lado / Fichas' : 'Side / Pieces';
          if (wSideSel) {
            wSideSel.innerHTML = [
              `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
              `<option value="1">${isEs ? '◀ Lado 1 (Izquierda)' : '◀ Side 1 (Left)'}</option>`,
              `<option value="2">${isEs ? '▶ Lado 2 (Derecha)' : '▶ Side 2 (Right)'}</option>`
            ].join('');
            wSideSel.value = 'random';
          }
        } else {
          wThemeBox.style.display = '';
          if (wSideBox) wSideBox.style.display = 'none';
          if (wThemeSel) {
            wThemeSel.innerHTML = [
              `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
              `<option value="classic">${isEs ? '🎨 Clásico' : '🎨 Classic'}</option>`,
              `<option value="wood">${isEs ? '🪵 Madera' : '🪵 Wood'}</option>`,
              `<option value="royal">🤴 Royal</option>`
            ].join('');
            wThemeSel.value = 'random';
          }
        }
      }
    });
    qs('winLangSelect')?.addEventListener('change', (e) => {
      const next = e.target.value || 'en';
      const mainLang = qs('langSelect');
      if (mainLang) mainLang.value = next;
      if (App.core.i18n) {
        App.core.i18n.setLang(next);
        App.core.i18n.applyLanguage();
      }
      syncWinModalOptions();
    });

    qs('btnHelp')?.addEventListener('click', openHelpModal);
    qs('btnCloseHelp')?.addEventListener('click', closeHelpModal);
    qs('btnOkHelp')?.addEventListener('click', closeHelpModal);
    helpModal?.addEventListener('click', (e) => {
      if (e.target === helpModal) closeHelpModal();
    });

    qs('btnSolDoneOk')?.addEventListener('click', closeSolDoneModal);
    solDoneModal?.addEventListener('click', (e) => {
      if (e.target === solDoneModal) closeSolDoneModal();
    });
  }

  App.core.modals = {
    clearScrambleToast,
    showScrambleGoToast,
    showStepExplanationToast,
    showMotivatingSolutionToast,
    closeSolDoneModal,
    openHelpModal,
    closeHelpModal,
    openNewGameSetupPopup,
    openWelcomeSetupModal,
    openWinCelebration,
    closeWinCelebration,
    syncWinModalOptions,
    bindGlobalModalEvents,
    getLastWinPayload: () => lastWinPayload
  };
})(window.GamesApp);
