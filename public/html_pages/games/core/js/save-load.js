/* ============================================================================
   GamesApp — Core Save / Load (JSON v1 + Compact v2 deflate-raw Base64URL + .rbk)
   Delegates per-game state to module serializeState() / deserializeState(data).
   ============================================================================ */
((App) => {
  'use strict';

  const getLang = () => (App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang);
  const qs = (id) => document.getElementById(id);

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const bin = atob(b64.replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(b64url) {
    let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function packBoardGrid(grid) {
    if (!Array.isArray(grid) || grid.length === 0) return '';
    return grid.map(r => r.map(v => (v === null || v === undefined || v === 0) ? '.' : v.toString(36)).join('')).join('|');
  }

  function unpackBoardGrid(str, size) {
    if (!str) return [];
    const rows = str.split('|');
    return rows.map(r => r.split('').map(ch => ch === '.' ? 0 : parseInt(ch, 36))).slice(0, size || rows.length);
  }

  function packNotes(notesBoard) {
    if (!Array.isArray(notesBoard)) return [];
    const out = [];
    for (let r = 0; r < notesBoard.length; r++) {
      for (let c = 0; c < notesBoard[r].length; c++) {
        const s = notesBoard[r][c];
        const arr = Array.isArray(s) ? s : (s ? Array.from(s) : []);
        if (arr.length > 0) out.push([r, c, arr]);
      }
    }
    return out;
  }

  function unpackNotes(arr, size) {
    const board = Array.from({ length: size }, () => Array.from({ length: size }, () => []));
    if (!Array.isArray(arr)) return board;
    arr.forEach(([r, c, vals]) => {
      if (board[r] && board[r][c] !== undefined) board[r][c] = Array.isArray(vals) ? vals.slice() : [];
    });
    return board;
  }

  function packMoves(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(m => [m.axis, m.layers, m.dir]);
  }

  function unpackMoves(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(([axis, layers, dir]) => ({ axis, layers: Array.isArray(layers) ? layers.slice() : [], dir }));
  }

  function packCubies(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(c => [c.pos, Object.entries(c.stickers || {}).map(([f, st]) => [Number(f), st.face, st.fruit])]);
  }

  function unpackCubies(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(([pos, entries]) => {
      const stickers = {};
      (entries || []).forEach(([f, face, fruit]) => { stickers[f] = { face, fruit }; });
      return { pos: pos.slice(), stickers };
    });
  }

  const GAME_CODE_TO_ID = ['rubik', 'sudoku', 'sliding', 'tetris', 'nanograms', 'solitaire', 'poker', 'rummy', 'domino', 'rayas', 'chess'];
  const GAME_ID_TO_CODE = Object.fromEntries(GAME_CODE_TO_ID.map((id, idx) => [id, idx]));

  function buildCompactV2Array(p) {
    const isSdk = p.game === 'sudoku';
    const gameCode = Object.prototype.hasOwnProperty.call(GAME_ID_TO_CODE, p.game) ? GAME_ID_TO_CODE[p.game] : 0;
    const meta = [
      2,
      gameCode,
      p.lang,
      p.theme,
      p.difficulty,
      p.elapsedMs,
      p.timerFinished ? 1 : 0,
      p.usedShowSolution ? 1 : 0
    ];
    if (isSdk && p.sudoku) {
      const s = p.sudoku;
      meta.push([
        s.boxSize, s.gridSize,
        packBoardGrid(s.initialBoard),
        packBoardGrid(s.currentBoard),
        packBoardGrid(s.solutionBoard),
        packNotes(s.notesBoard),
        packBoardGrid(s.regionColorMap),
        s.moveCount, s.assistedMoveCount,
        s.gameCompleted ? 1 : 0,
        s.radarEnabled ? 1 : 0
      ]);
    } else if (p.game === 'sliding' && p.sliding) {
      meta.push(p.sliding);
    } else if (p.game === 'rubik' && p.rubik) {
      const r = p.rubik;
      const snap = r.initialSnapshot ? [
        packCubies(r.initialSnapshot.cubies),
        packMoves(r.initialSnapshot.solutionStack),
        r.initialSnapshot.activeTopFace,
        r.initialSnapshot.flipState,
        r.initialSnapshot.viewMat
      ] : null;
      meta.push([
        r.cubeMode, r.gridN, r.activeTopFace, r.flipState, r.viewMat,
        packCubies(r.cubies),
        packMoves(r.solutionStack),
        packMoves(r.moveHistory),
        snap,
        r.playerMoveCount,
        r.assistedMoveCount
      ]);
    } else if (p.game && p[p.game]) {
      meta.push(p[p.game]);
    }
    return meta;
  }

  function expandCompactV2Array(a) {
    if (!Array.isArray(a) || a[0] !== 2) throw new Error('Invalid v2 array');
    const gameCode = a[1];
    const game = GAME_CODE_TO_ID[gameCode] || 'rubik';
    const p = {
      v: 1,
      game,
      lang: a[2],
      theme: a[3],
      difficulty: a[4],
      elapsedMs: a[5],
      timerFinished: a[6] === 1,
      usedShowSolution: a[7] === 1
    };
    const d = a[8];
    if (game === 'sudoku' && Array.isArray(d)) {
      const size = d[1];
      p.sudoku = {
        boxSize: d[0],
        gridSize: size,
        initialBoard: unpackBoardGrid(d[2], size),
        currentBoard: unpackBoardGrid(d[3], size),
        solutionBoard: unpackBoardGrid(d[4], size),
        notesBoard: unpackNotes(d[5], size),
        regionColorMap: unpackBoardGrid(d[6], size),
        moveCount: d[7],
        assistedMoveCount: d[8],
        gameCompleted: d[9] === 1,
        radarEnabled: d[10] === 1
      };
    } else if (game === 'sliding' && d) {
      p.sliding = d;
    } else if (game === 'rubik' && Array.isArray(d)) {
      p.rubik = {
        cubeMode: d[0],
        gridN: d[1],
        activeTopFace: d[2],
        flipState: d[3],
        viewMat: d[4],
        cubies: unpackCubies(d[5]),
        solutionStack: unpackMoves(d[6]),
        moveHistory: unpackMoves(d[7]),
        initialSnapshot: d[8] ? {
          cubies: unpackCubies(d[8][0]),
          solutionStack: unpackMoves(d[8][1]),
          activeTopFace: d[8][2],
          flipState: d[8][3],
          viewMat: d[8][4]
        } : null,
        playerMoveCount: d[9],
        assistedMoveCount: d[10]
      };
    } else if (game && d) {
      p[game] = d;
    }
    return p;
  }

  async function encodeSaveCodeV2(payload) {
    const compactJson = JSON.stringify(buildCompactV2Array(payload));
    const utf8Bytes = new TextEncoder().encode(compactJson);
    if (typeof CompressionStream !== 'undefined') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const writer = cs.writable.getWriter();
        writer.write(utf8Bytes);
        writer.close();
        const compressedBuf = await new Response(cs.readable).arrayBuffer();
        return 'v2:' + bytesToBase64Url(new Uint8Array(compressedBuf));
      } catch (_) { /* fallback below */ }
    }
    return 'v2u:' + bytesToBase64Url(utf8Bytes);
  }

  async function decodeSaveCodeAny(raw) {
    const trimmed = (raw || '').trim();
    if (!trimmed) throw new Error('Empty code.');
    if (trimmed.startsWith('v2:')) {
      const bytes = base64UrlToBytes(trimmed.slice(3));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const text = await new Response(ds.readable).text();
      return expandCompactV2Array(JSON.parse(text));
    }
    if (trimmed.startsWith('v2u:')) {
      const bytes = base64UrlToBytes(trimmed.slice(4));
      const text = new TextDecoder().decode(bytes);
      return expandCompactV2Array(JSON.parse(text));
    }
    return JSON.parse(base64ToUtf8(trimmed));
  }

  function buildGameSavePayload() {
    const activeGame = App.state.activeGame || 'rubik';
    const scrSel = qs('scrambleCount');
    const diffVal = scrSel ? scrSel.value : '20';
    const liveMs = App.core.timer ? Math.floor(App.core.timer.getLiveElapsedMs()) : 0;

    const base = {
      v: 1,
      game: activeGame,
      lang: getLang(),
      theme: App.core.themes ? App.core.themes.getCurrentTheme() : App.state.currentTheme,
      difficulty: diffVal,
      elapsedMs: liveMs,
      timerFinished: App.core.timer ? App.core.timer.isFinished() : false,
      usedShowSolution: Boolean(App.state.usedShowSolution)
    };

    const inst = App.utils.getActiveGameInstance();
    if (inst && typeof inst.serializeState === 'function') {
      const serialized = inst.serializeState();
      // Support modules returning either flat state or { [activeGame]: state }
      if (serialized && typeof serialized === 'object' && serialized[activeGame] && typeof serialized[activeGame] === 'object' && Object.keys(serialized).length === 1) {
        base[activeGame] = serialized[activeGame];
      } else {
        base[activeGame] = serialized;
      }
    }
    return base;
  }

  async function applyGameSavePayload(data) {
    if (!data || typeof data !== 'object' || data.v !== 1) {
      throw new Error('Invalid or unsupported save version.');
    }
    if (!GAME_CODE_TO_ID.includes(data.game)) {
      throw new Error('Unknown game type in code.');
    }

    if (App.core.modals) App.core.modals.clearScrambleToast();
    if (data.lang && App.core.i18n) {
      App.core.i18n.setLang(data.lang);
      const langSel = qs('langSelect');
      if (langSel) langSel.value = data.lang;
    }
    if (data.game !== 'tetris' && data.theme && App.core.themes && App.core.themes.THEMES[data.theme]) {
      App.core.themes.setCurrentTheme(data.theme);
      App.core.themes.setThemeMode('fixed');
    }
    const scrSel = qs('scrambleCount');
    if (data.game !== 'tetris' && scrSel && data.difficulty) scrSel.value = data.difficulty;

    App.state.usedShowSolution = Boolean(data.usedShowSolution);

    if (App.core.router) {
      await App.core.router.switchGame(data.game, { skipInitialLaunch: true });
    }
    const inst = App.utils.getActiveGameInstance();
    if (inst && typeof inst.deserializeState === 'function') {
      inst.deserializeState(data[data.game], data);
    }

    if (App.core.timer) {
      App.core.timer.setFinished(Boolean(data.timerFinished));
      App.core.timer.setRunning(!data.timerFinished);
      App.core.timer.setElapsedMs(Number(data.elapsedMs) || 0);
      App.core.timer.updatePauseGameButtonLabel();
      App.core.timer.updateTimerDisplay();
    }
    if (App.core.i18n) App.core.i18n.applyLanguage();
  }

  function bindEvents() {
    const saveModal = qs('saveCodeModal');
    const loadModal = qs('loadCodeModal');
    const btnSave = qs('btnSaveCode');
    const btnLoad = qs('btnLoadCode');
    const btnCopy = qs('btnCopySaveCode');
    const btnDl = qs('btnDownloadSaveTxt');
    const btnCloseSave = qs('btnCloseSaveCode');
    const btnConfirmLoad = qs('btnConfirmLoadCode');
    const btnUpload = qs('btnUploadSaveTxt');
    const btnCancelLoad = qs('btnCancelLoadCode');
    const saveOut = qs('saveCodeOutput');
    const saveFb = qs('saveCodeCopyFeedback');
    const loadIn = qs('loadCodeInput');
    const loadFileIn = qs('loadCodeFileInput');
    const loadErr = qs('loadCodeError');

    if (btnSave && saveModal) {
      btnSave.addEventListener('click', async () => {
        const isEs = getLang() === 'es';
        const tEl = qs('saveCodeModalTitle');
        const sEl = qs('saveCodeModalSub');
        if (tEl) tEl.textContent = isEs ? 'Save Game · Guardar Partida' : 'Save Game';
        if (sEl) {
          sEl.textContent = isEs
            ? 'Copia este código o guarda un archivo .rbk para restaurar tu partida exacta más adelante.'
            : 'Copy this code or save a .rbk file to restore your exact game later.';
        }
        if (btnCopy) btnCopy.textContent = isEs ? 'Copiar Código' : 'Copy Code';
        if (btnCloseSave) btnCloseSave.textContent = isEs ? 'Cerrar' : 'Close';
        if (saveFb) saveFb.textContent = '';
        const payload = buildGameSavePayload();
        const code = await encodeSaveCodeV2(payload);
        if (saveOut) saveOut.value = code;
        saveModal.classList.add('open');
        requestAnimationFrame(() => { if (saveOut) saveOut.select(); });
      });
    }

    btnCopy?.addEventListener('click', async () => {
      if (!saveOut) return;
      const isEs = getLang() === 'es';
      try {
        await navigator.clipboard.writeText(saveOut.value);
        if (saveFb) saveFb.textContent = isEs ? '✅ ¡Código copiado!' : '✅ Code copied!';
      } catch (_) {
        saveOut.select();
        document.execCommand?.('copy');
        if (saveFb) saveFb.textContent = isEs ? '✅ Código seleccionado.' : '✅ Code selected.';
      }
    });

    btnDl?.addEventListener('click', () => {
      if (!saveOut || !saveOut.value) return;
      const active = App.state.activeGame || 'rubik';
      const prefix = active === 'sudoku' ? 'sudoku_save' : (active === 'sliding' ? 'sliding_save' : (active === 'tetris' ? 'tetris_save' : 'rubik_save'));
      const blob = new Blob([saveOut.value], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${prefix}_${Date.now()}.rbk`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    btnCloseSave?.addEventListener('click', () => saveModal?.classList.remove('open'));
    saveModal?.addEventListener('click', (e) => {
      if (e.target === saveModal) saveModal.classList.remove('open');
    });

    if (btnLoad && loadModal) {
      btnLoad.addEventListener('click', () => {
        const isEs = getLang() === 'es';
        const tEl = qs('loadCodeModalTitle');
        const sEl = qs('loadCodeModalSub');
        if (tEl) tEl.textContent = isEs ? 'Load Game · Cargar Partida' : 'Load Game';
        if (sEl) {
          sEl.textContent = isEs
            ? 'Pega tu código guardado o carga un archivo .rbk para continuar.'
            : 'Paste your saved code below or load a .rbk save file to resume.';
        }
        if (loadErr) loadErr.textContent = '';
        loadModal.classList.add('open');
        requestAnimationFrame(() => { if (loadIn) loadIn.focus(); });
      });
    }

    btnUpload?.addEventListener('click', () => loadFileIn?.click());
    loadFileIn?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (loadIn) loadIn.value = String(reader.result || '').trim();
        if (loadErr) loadErr.textContent = '';
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    btnConfirmLoad?.addEventListener('click', async () => {
      if (!loadIn) return;
      try {
        const data = await decodeSaveCodeAny(loadIn.value);
        await applyGameSavePayload(data);
        loadModal?.classList.remove('open');
        if (loadErr) loadErr.textContent = '';
      } catch (err) {
        if (loadErr) loadErr.textContent = '❌ ' + (err && err.message ? err.message : 'Invalid save code.');
      }
    });

    btnCancelLoad?.addEventListener('click', () => loadModal?.classList.remove('open'));
    loadModal?.addEventListener('click', (e) => {
      if (e.target === loadModal) loadModal.classList.remove('open');
    });
  }

  App.core.saveLoad = {
    utf8ToBase64,
    base64ToUtf8,
    bytesToBase64Url,
    base64UrlToBytes,
    packBoardGrid,
    unpackBoardGrid,
    packNotes,
    unpackNotes,
    packMoves,
    unpackMoves,
    packCubies,
    unpackCubies,
    buildCompactV2Array,
    expandCompactV2Array,
    encodeSaveCodeV2,
    decodeSaveCodeAny,
    buildGameSavePayload,
    applyGameSavePayload,
    bindEvents
  };
})(window.GamesApp);
