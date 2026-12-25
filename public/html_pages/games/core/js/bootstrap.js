/* ============================================================================
   GamesApp — Bootstrap (Exact Original Startup Fidelity)
   Always initializes on Rubik Matrix 4×4 / Fruits / Difficulty 20
   with the Welcome Setup Modal open and music enabled with auto-unlock.
   ============================================================================ */
((App) => {
  'use strict';

  function boot() {
    const { qs } = App.utils;

    // Estado inicial 100% fiel al original (NO lee localStorage para mantener paridad)
    App.state.activeGame = 'rubik';
    App.state.gameSelectorMode = 'rubik';
    App.state.rubikModeSelectorState = 'matrix4';
    App.state.cubeMode = 'matrix4';

    if (App.core.themes) {
      App.core.themes.setThemeMode('fixed');
      App.core.themes.setCurrentTheme('frutas');
      App.core.themes.buildSprites();
    }
    if (App.core.audio) {
      App.core.audio.setMusicMode('random');
      App.core.audio.setMelodyMode('fixed');
      App.core.audio.setSelectedMelodyPart('all');
      App.core.audio.setBgMusicEnabled(true);
    }

    const initGameSel = qs('gameSelect');
    if (initGameSel) initGameSel.value = 'rubik';
    const initModeSel = qs('gameModeSelect');
    if (initModeSel) initModeSel.value = 'matrix4';
    const initThemeSel = qs('themeSelect');
    if (initThemeSel) initThemeSel.value = 'frutas';

    if (App.core.router) {
      App.core.router.applyFixedDifficultyForAnyGame('30');
      App.core.router.bindGlobalTopbarEvents();
    }
    if (App.core.modals) {
      App.core.modals.bindGlobalModalEvents();
    }
    if (App.core.saveLoad) {
      App.core.saveLoad.bindEvents();
    }
    if (App.core.timer) {
      App.core.timer.enforceNewGameBesideNewSession();
      App.core.timer.updateTimerDisplay();
    }

    // Montar el juego inicial (cuando el módulo Rubik esté disponible en Paso 4)
    if (App.core.router) {
      App.core.router.switchGame('rubik', { skipInitialLaunch: true, skipLanguageSync: true });
    }

    if (App.core.i18n) {
      App.core.i18n.applyLanguage();
    }
    if (App.core.audio) {
      App.core.audio.updateMusicButtonLabel();
      App.core.audio.bindAutoUnlock();
    }
    if (App.core.modals) {
      App.core.modals.openWelcomeSetupModal();
    }

    App.utils.emit('ready', { version: App.version });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(window.GamesApp);
