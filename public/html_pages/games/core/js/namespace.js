/* ============================================================================
   GamesApp — Shared Namespace & Pure Utilities
   ============================================================================ */
((root) => {
  'use strict';

  const existing = root.GamesApp || {};

  const App = Object.assign(existing, {
    version: '1.0.0',
    core: existing.core || {},
    games: existing.games || {},
    registry: existing.registry || [],
    state: Object.assign({
      activeGame: 'rubik',
      gameSelectorMode: 'rubik',
      currentLang: 'en',
      themeMode: 'fixed',
      currentTheme: 'frutas',
      isGamePaused: false,
      isWelcomeModalOpen: false,
      initialSessionStarted: false,
      usedShowSolution: false,
      isShowingSolutionSequence: false,
      solutionSequenceLocked: false,
      showSolutionCommentsEnabled: true,
      showSolutionAxesEnabled: false,
      solutionPlaybackPaused: false,
      solutionSpeedLevel: 5,
      bgMusicEnabled: true,
      musicMode: 'random',
      melodyMode: 'fixed',
      selectedMelodyPart: 'all',
      assistedMoveCount: 0,
      playerMoveCount: 0
    }, existing.state || {}),
    utils: existing.utils || {}
  });

  function shuffleArray(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function refillBag(items, lastValue = null) {
    const bag = shuffleArray(items);
    if (bag.length > 1 && lastValue !== null && bag[bag.length - 1] === lastValue) {
      const swapIdx = Math.floor(Math.random() * (bag.length - 1));
      [bag[bag.length - 1], bag[swapIdx]] = [bag[swapIdx], bag[bag.length - 1]];
    }
    return bag;
  }

  function nextFromBag(bagRef, items, lastValue = null) {
    if (!items || !items.length) return null;
    if (items.length === 1) return items[0];
    if (!Array.isArray(bagRef.bag)) bagRef.bag = [];
    bagRef.bag = bagRef.bag.filter(v => items.includes(v));
    if (bagRef.bag.length === 0) {
      bagRef.bag = refillBag(items, lastValue);
    }
    return bagRef.bag.pop();
  }

  function createBag(initialItems = [], lastValue = null) {
    return {
      bag: initialItems.length ? refillBag(initialItems, lastValue) : [],
      last: lastValue
    };
  }

  function qs(id) {
    return document.getElementById(id);
  }

  function dispatchSelect(sel, val) {
    if (!sel || val === null || val === undefined) return;
    sel.value = val;
    sel.dispatchEvent(new Event('change', { bubbles: false }));
  }

  function getActiveGameInstance() {
    if (App.core.router && typeof App.core.router.getActiveInstance === 'function') {
      return App.core.router.getActiveInstance();
    }
    return null;
  }

  function emit(eventName, detail) {
    document.dispatchEvent(new CustomEvent('gamesapp:' + eventName, { detail }));
  }

  function on(eventName, handler, options) {
    document.addEventListener('gamesapp:' + eventName, handler, options);
  }

  Object.assign(App.utils, {
    shuffleArray,
    refillBag,
    nextFromBag,
    createBag,
    qs,
    dispatchSelect,
    getActiveGameInstance,
    emit,
    on
  });

  root.GamesApp = App;
})(window);
