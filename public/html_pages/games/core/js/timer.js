/* ============================================================================
   GamesApp — Core Timer, Analog 2-Hand Clock, Pause & Solution Speed Control
   Extracted verbatim from public/html_pages/rubik_matrix.html (100% fidelity)
   ============================================================================ */
((App) => {
  'use strict';

  function t() {
    return App.core.i18n ? App.core.i18n.t() : {};
  }

  function getLang() {
    return App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang;
  }

  function getActiveGame() {
    return App.state.activeGame || 'rubik';
  }

  function updateMusicButtonLabel() {
    if (App.core.audio && typeof App.core.audio.updateMusicButtonLabel === 'function') {
      App.core.audio.updateMusicButtonLabel();
    }
  }

  function ensureAudioContext() {
    return App.core.audio ? App.core.audio.ensureAudioContext() : null;
  }

  function restartBgMusicLoop() {
    if (App.core.audio) App.core.audio.restartBgMusicLoop();
  }

  function enforceNewGameBesideNewSession() {
    // En el topbar con popovers, #btnStart y #btnNewSession conservan su ubicación declarativa
    if (document.querySelector('.menu-dropdown')) return;
    const btnNew = document.getElementById('btnNewSession');
    const btnStart = document.getElementById('btnStart');
    if (btnNew && btnStart && btnNew.parentNode) {
      if (btnStart.parentNode !== btnNew.parentNode || btnNew.nextSibling !== btnStart) {
        btnNew.parentNode.insertBefore(btnStart, btnNew.nextSibling);
      }
    }
  }

  // =========================================================================
  // CRONÓMETRO CON DÍAS, HORAS (0..24), MINUTOS, SEGUNDOS Y RELOJ DE 2 AGUJAS
  // =========================================================================
  let timerRunning = false;
  let timerFinished = false;
  let waitingForFirstPlayerMove = false;
  let scrambleToastActive = false;
  let elapsedMs = 0;
  let lastTickPerf = null;

  function getElapsedSeconds() {
    let totalMs = elapsedMs;
    if (timerRunning && lastTickPerf !== null) {
      totalMs += Math.max(0, performance.now() - lastTickPerf);
    }
    return Math.floor(totalMs / 1000);
  }

  function drawAnalogTwoHandClock(hours, minutes, isRunning, isFinished) {
    const cv = document.getElementById('clockIcon');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const cx = w / 2, cy = h / 2;
    const r = Math.min(cx, cy) - 2;

    ctx.clearRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = isFinished ? '#d1fae5' : (isRunning ? '#e0f2fe' : '#f8fafc');
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isFinished ? '#10b981' : (isRunning ? '#0284c7' : '#334155');
    ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      const x1 = cx + Math.cos(ang) * (r - 3.5);
      const y1 = cy + Math.sin(ang) * (r - 3.5);
      const x2 = cx + Math.cos(ang) * (r - 1.2);
      const y2 = cy + Math.sin(ang) * (r - 1.2);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    const hourInCycle = hours % 12 + minutes / 60;
    const hourAngle = (hourInCycle / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hourAngle) * (r * 0.48), cy + Math.sin(hourAngle) * (r * 0.48));
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    const minAngle = (minutes / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAngle) * (r * 0.74), cy + Math.sin(minAngle) * (r * 0.74));
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
  }

  function updateTimerDisplay() {
    const elDays = document.getElementById('timerDays');
    const elHMS = document.getElementById('timerHMS');
    const elReadout = document.getElementById('timerReadout');
    const elStatus = document.getElementById('timerStatus');
    if (!elDays || !elHMS || !elReadout || !elStatus) return;

    const totalSec = getElapsedSeconds();
    const secsInDay = 24 * 3600;
    const days = Math.floor(totalSec / secsInDay);
    const remDay = totalSec % secsInDay;
    const hours = Math.floor(remDay / 3600);
    const minutes = Math.floor((remDay % 3600) / 60);
    const seconds = remDay % 60;

    const tr = t();
    const pad = (n) => String(n).padStart(2, '0');
    elDays.textContent = `${days} ${days === 1 ? tr.day : tr.days}`;
    elHMS.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

    drawAnalogTwoHandClock(hours, minutes + seconds / 60, timerRunning, timerFinished);

    elReadout.classList.toggle('running', timerRunning && !timerFinished);
    elReadout.classList.toggle('finished', timerFinished);
    elStatus.classList.toggle('running', timerRunning && !timerFinished);
    elStatus.classList.toggle('finished', timerFinished);

    if (timerFinished) {
      elStatus.textContent = tr.timerFinished;
    } else if (timerRunning) {
      elStatus.textContent = tr.timerRunning;
    } else if (waitingForFirstPlayerMove) {
      elStatus.textContent = getLang() === 'es'
        ? (scrambleToastActive ? '⏳ Espera el mensaje y haz tu primer movimiento...' : '🎯 Haz tu primer movimiento para iniciar el reloj')
        : (scrambleToastActive ? '⏳ Wait for the message and make your first move...' : '🎯 Make your first move to start the clock');
    } else {
      elStatus.textContent = tr.timerReady;
    }
  }

  function armTimerForFirstMove() {
    if (timerFinished) {
      elapsedMs = 0;
      timerFinished = false;
    }
    if (!timerRunning) {
      waitingForFirstPlayerMove = true;
      if (App.core.audio && typeof App.core.audio.startMusicOnGameplayStart === 'function') {
        App.core.audio.startMusicOnGameplayStart();
      }
      updateTimerDisplay();
    }
  }

  let timerDisplayInterval = null;

  function ensureTimerInterval() {
    if (timerDisplayInterval) return;
    timerDisplayInterval = setInterval(() => {
      if (!timerRunning || isGamePaused) return;
      updateTimerDisplay();
    }, 250);
  }

  function stopTimerInterval() {
    if (timerDisplayInterval) {
      clearInterval(timerDisplayInterval);
      timerDisplayInterval = null;
    }
  }

  function startTimerNow() {
    if (timerFinished) {
      elapsedMs = 0;
      timerFinished = false;
    }
    waitingForFirstPlayerMove = false;
    if (!timerRunning) {
      timerRunning = true;
      lastTickPerf = performance.now();
      if (App.core.audio && typeof App.core.audio.startMusicOnGameplayStart === 'function') {
        App.core.audio.startMusicOnGameplayStart();
      }
      ensureTimerInterval();
      updateTimerDisplay();
    } else {
      ensureTimerInterval();
    }
  }

  function startTimer() {
    startTimerNow();
  }

  function resetTimer() {
    if (timerRunning && lastTickPerf !== null) {
      elapsedMs += Math.max(0, performance.now() - lastTickPerf);
    }
    timerRunning = false;
    timerFinished = false;
    waitingForFirstPlayerMove = false;
    isGamePaused = false;
    stopTimerInterval();
    elapsedMs = 0;
    lastTickPerf = null;
    updatePauseGameButtonLabel();
    updateTimerDisplay();
  }

  let isGamePaused = false;
  let musicWasEnabledBeforePause = true;
  let usedShowSolution = false;
  let isShowingSolutionSequence = false;
  let solutionSequenceLocked = false;
  let showSolutionCommentsEnabled = true;
  let showSolutionAxesEnabled = false;
  let solutionPlaybackPaused = false;
  let solutionSpeedLevel = 5;
  let sdkSolutionTimer = null;
  let sdkSolutionQueue = [];

  function setSolutionBannerMessage(targetGame, msg) {
    renderSolutionBannerMessage(targetGame, msg);
  }

  function updateSolutionPauseButtonsUI() {
    const isEs = getLang() === 'es';
    const paused = Boolean(solutionPlaybackPaused || App.state.solutionPlaybackPaused);
    const label = paused
      ? (isEs ? '▶ Reanudar solución' : '▶ Resume Solution')
      : (isEs ? '⏸ Pausar solución' : '⏸ Pause Solution');
    const rBtn = document.getElementById('btnToggleRubikSolutionPause');
    const sBtn = document.getElementById('btnToggleSudokuSolutionPause');
    [rBtn, sBtn].forEach(btn => {
      if (!btn) return;
      btn.textContent = label;
      btn.classList.toggle('is-paused', paused);
    });
  }

  function toggleSolutionPlaybackPause() {
    solutionPlaybackPaused = !solutionPlaybackPaused;
    updateSolutionPauseButtonsUI();
    if (solutionPlaybackPaused) {
      if (sdkSolutionTimer) {
        clearTimeout(sdkSolutionTimer);
        sdkSolutionTimer = null;
      }
    } else if (getActiveGame() === 'sudoku' && isShowingSolutionSequence && sdkSolutionQueue.length > 0 && !sdkSolutionTimer) {
      scheduleNextSudokuSolutionStep(getSolutionIntervalMs());
    }
  }

  function getSolutionIntervalMs() {
    const lvl = Math.min(9, Math.max(1, Number(solutionSpeedLevel) || 5));
    // Level 1 = 1s, Level 5 (default) = 3s (3000ms), Level 9 = 5s
    return 1000 + (lvl - 1) * 500;
  }

  function getRubikSolutionFrameSpeed() {
    const intervalMs = getSolutionIntervalMs();
    // At ~60fps, each move completes in roughly `intervalMs / 1000` seconds
    const frames = Math.max(6, (intervalMs / 1000) * 60);
    return 1 / frames;
  }


  function enforceNewGameBesideNewSession() {
    // En el topbar con popovers, #btnStart y #btnNewSession conservan su ubicación declarativa
    if (document.querySelector('.menu-dropdown')) return;
    const newSess = document.getElementById('btnNewSession');
    const allStarts = Array.from(document.querySelectorAll('#btnStart'));
    const primaryStart = allStarts[0] || document.getElementById('btnStart');
    for (let i = 1; i < allStarts.length; i++) {
      allStarts[i].remove();
    }
    if (newSess && primaryStart && newSess.parentElement) {
      if (newSess.nextElementSibling !== primaryStart) {
        newSess.insertAdjacentElement('afterend', primaryStart);
      }
      primaryStart.style.display = '';
    }
  }

  function setSolutionBarsVisibility(inRubikSol, inSudokuSol) {
    // En el topbar con popovers, usar la barra dedicada .solution-controls-bar sin mover #musicGroup
    if (document.querySelector('.menu-dropdown')) {
      const rBanner = document.getElementById('rubikSolutionBanner');
      const sBanner = document.getElementById('sudokuSolutionBanner');
      const rBottomBar = document.querySelector('#rubikPlayArea .bottombar');
      const sPadBar = document.getElementById('sudokuBottomPadBar');
      const solBar = document.getElementById('solutionControlsBar');
      const rPauseTopBtn = document.getElementById('btnToggleRubikSolutionPause');
      const solOpts = document.getElementById('solutionOptsGroup');
      const inSol = Boolean(inRubikSol || inSudokuSol);
      if (rBanner) rBanner.style.display = inRubikSol ? 'block' : 'none';
      if (rBottomBar) rBottomBar.style.display = inRubikSol ? 'none' : '';
      if (sBanner) sBanner.style.display = inSudokuSol ? 'block' : 'none';
      if (sPadBar) sPadBar.style.display = inSudokuSol ? 'none' : '';
      if (solBar) solBar.style.display = inSol ? 'flex' : 'none';
      if (rPauseTopBtn) rPauseTopBtn.style.display = inSol ? 'inline-flex' : 'none';
      if (solOpts) solOpts.style.display = inSol ? 'inline-flex' : 'none';
      updateSolutionPauseButtonsUI();
      return;
    }
    const inSol = Boolean(inRubikSol || inSudokuSol);
    const timerBarEl = document.getElementById('timerBar');
    const valBarEl = document.getElementById('validationBar');
    const viewsPanelEl = document.getElementById('viewsPanel');
    const leftPaneEl = document.getElementById('paneLeft');
    const rightPaneEl = document.getElementById('paneRight');

    if (timerBarEl) timerBarEl.style.display = inSol ? 'none' : '';
    if (valBarEl) valBarEl.style.display = inSol ? 'none' : '';
    if (viewsPanelEl) viewsPanelEl.style.display = inSol ? 'none' : '';
    if (inRubikSol) {
      if (leftPaneEl) leftPaneEl.classList.remove('hidden');
      if (rightPaneEl) rightPaneEl.classList.remove('hidden');
      const btnSide = document.getElementById('btnToggleSideCubes');
      if (btnSide) btnSide.textContent = t().hideHelper;
    } else if (inSudokuSol) {
      if (leftPaneEl) leftPaneEl.classList.add('hidden');
      if (rightPaneEl) rightPaneEl.classList.add('hidden');
    }

    // En la barra superior, dejar visibles únicamente: New Session, New Game (al lado), Pausar Solución (al lado), Show Comments y Speed
    const keepIds = new Set([
      'btnNewSession',
      'btnStart',
      'btnToggleRubikSolutionPause',
      'btnToggleSudokuSolutionPause',
      'musicGroup',
      'btnMusic',
      'musicTrackSelect',
      'melodyVarSelect',
      'btnRandomMusic',
      'musicVolume',
      'solutionOptsGroup',
      'chkShowSolutionComments',
      'lblShowSolutionComments',
      'lblSolutionSpeed',
      'selSolutionSpeed',
      'langGroup',
      'langLabel',
      'langSelect'
    ]);
    enforceNewGameBesideNewSession();
    const speedSelSync = document.getElementById('selSolutionSpeed');
    if (speedSelSync && String(solutionSpeedLevel)) {
      speedSelSync.value = String(solutionSpeedLevel);
    }
    const topbarEl = document.querySelector('.topbar');
    if (topbarEl) {
      topbarEl.classList.toggle('solution-single-row', inSol);
      topbarEl.querySelectorAll('.title-box > *, .actions > *').forEach(el => {
        if (!inSol) {
          if (el.dataset.prevDisplay !== undefined) {
            el.style.display = el.dataset.prevDisplay;
          }
          return;
        }
        if (el.dataset.prevDisplay === undefined) {
          el.dataset.prevDisplay = el.style.display || '';
        }
        const hasKeptChild = keepIds.has(el.id) || Boolean(Array.from(keepIds).some(id => el.querySelector && el.querySelector('#' + id)));
        el.style.display = hasKeptChild ? (el.id === 'musicGroup' ? 'inline-flex' : '') : 'none';
      });
    }

    const musicGrpEl = document.getElementById('musicGroup');
    const actionsEl = document.querySelector('.topbar .actions');
    const timerBarMusicHost = document.querySelector('#timerBar #musicGroup') ? document.getElementById('timerBar') : null;
    if (musicGrpEl && actionsEl) {
      if (inSol) {
        if (musicGrpEl.parentElement !== actionsEl) {
          actionsEl.insertBefore(musicGrpEl, document.getElementById('solutionOptsGroup') || actionsEl.firstChild);
        }
        musicGrpEl.style.display = 'inline-flex';
        ['btnMusic', 'btnRandomMusic', 'musicVolume'].forEach(cid => {
          const cEl = document.getElementById(cid);
          if (cEl) cEl.style.display = '';
        });
        ['musicTrackSelect', 'melodyVarSelect'].forEach(cid => {
          const cEl = document.getElementById(cid);
          if (cEl) cEl.style.display = 'none';
        });
      } else {
        ['musicTrackSelect', 'melodyVarSelect'].forEach(cid => {
          const cEl = document.getElementById(cid);
          if (cEl) cEl.style.display = '';
        });
        if (timerBarMusicHost && musicGrpEl.parentElement !== timerBarMusicHost) {
          timerBarMusicHost.insertBefore(musicGrpEl, timerBarMusicHost.firstChild);
        }
      }
    }

    const rBottomBar = document.querySelector('#rubikPlayArea .bottombar');
    const rBanner = document.getElementById('rubikSolutionBanner');
    const rPauseTopBtn = document.getElementById('btnToggleRubikSolutionPause');
    const startBtn = document.getElementById('btnStart');
    let sPauseBtn = document.getElementById('btnToggleSudokuSolutionPause');
    if (!sPauseBtn && startBtn && startBtn.parentElement) {
      sPauseBtn = document.createElement('button');
      sPauseBtn.type = 'button';
      sPauseBtn.id = 'btnToggleSudokuSolutionPause';
      sPauseBtn.style.cssText = 'padding:6px 12px;font-size:12.5px;border-radius:8px;background:#0284c7;border-color:#38bdf8;color:#fff;';
      sPauseBtn.textContent = (getLang() === 'es') ? '⏸ Pausar Solución' : '⏸ Pause Solution';
      sPauseBtn.addEventListener('click', () => {
        toggleSolutionPlaybackPause();
      });
    }
    if (sPauseBtn && startBtn && startBtn.parentElement) {
      if (sPauseBtn.parentElement !== startBtn.parentElement || sPauseBtn.previousElementSibling !== startBtn) {
        startBtn.insertAdjacentElement('afterend', sPauseBtn);
      }
    }
    if (rBottomBar) {
      rBottomBar.style.display = inRubikSol ? 'none' : '';
    }
    if (rBanner) {
      rBanner.style.display = inRubikSol ? 'block' : 'none';
    }
    if (rPauseTopBtn) {
      rPauseTopBtn.style.display = inRubikSol ? 'inline-flex' : 'none';
    }
    if (sPauseBtn) {
      sPauseBtn.style.display = inSudokuSol ? 'inline-flex' : 'none';
    }

    const sPadBar = document.getElementById('sudokuBottomPadBar');
    const sBanner = document.getElementById('sudokuSolutionBanner');
    if (sPadBar) {
      sPadBar.classList.toggle('active', !inSudokuSol && getActiveGame() === 'sudoku');
      sPadBar.style.display = inSudokuSol ? 'none' : '';
    }
    if (sBanner) {
      sBanner.style.display = inSudokuSol ? 'block' : 'none';
    }
    const btnResetGameEl = document.getElementById('btnResetGame');
    if (btnResetGameEl) {
      btnResetGameEl.style.display = inSol ? 'none' : '';
    }
  }

  function renderSolutionBannerMessage(targetGame, msg) {
    if (targetGame === 'sudoku') {
      const span = document.getElementById('sudokuSolutionBannerText');
      const sPauseBtn = document.getElementById('btnToggleSudokuSolutionPause');
      const startBtn = document.getElementById('btnStart');
      if (sPauseBtn && startBtn && startBtn.parentElement && sPauseBtn.parentElement !== startBtn.parentElement) {
        startBtn.insertAdjacentElement('afterend', sPauseBtn);
      }
      if (!span) return;
      span.style.whiteSpace = 'pre-line';
      span.style.display = 'inline-block';
      span.style.textAlign = 'left';
      span.style.lineHeight = '1.45';
      if (!showSolutionCommentsEnabled) {
        span.textContent = (getLang() === 'es')
          ? '⚙️ Reproduciendo solución paso a paso...'
          : '⚙️ Playing solution step by step...';
        return;
      }
      const escaped = String(msg)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      span.innerHTML = escaped.replace(
        /&quot;([^&]+?)&quot;/g,
        '<span style="display:inline-flex;align-items:center;justify-content:center;padding:0 5px;margin:0 2px;border-radius:6px;background:rgba(255,255,255,0.16);border:1px solid rgba(125,211,252,0.55);font-family:\'Apple Color Emoji\',\'Segoe UI Emoji\',\'Noto Color Emoji\',sans-serif;font-size:18px;line-height:1.2;color:#ffffff;">$1</span>'
      );
      return;
    }

    const step1El = document.getElementById('rubikSolutionStep1');
    const colsEl = document.getElementById('rubikSolutionCols');
    const t2El = document.getElementById('rubikSolCol2Title');
    const b2El = document.getElementById('rubikSolCol2Body');
    const t3El = document.getElementById('rubikSolCol3Title');
    const b3El = document.getElementById('rubikSolCol3Body');
    const t4El = document.getElementById('rubikSolCol4Title');
    const b4El = document.getElementById('rubikSolCol4Body');
    const hiddenSpan = document.getElementById('rubikSolutionBannerText');
    if (!step1El || !colsEl) return;

    if (b2El) b2El.innerHTML = '';
    if (b3El) b3El.innerHTML = '';
    if (b4El) b4El.innerHTML = '';

    if (!showSolutionCommentsEnabled) {
      step1El.textContent = (getLang() === 'es')
        ? '⚙️ Reproduciendo solución paso a paso...'
        : '⚙️ Playing solution step by step...';
      colsEl.style.display = 'none';
      if (hiddenSpan) hiddenSpan.textContent = '';
      return;
    }

    const isClassicSol = ((App.state.cubeMode || 'matrix4') !== 'matrix4');
    colsEl.style.display = 'grid';
    colsEl.style.gridTemplateColumns = isClassicSol ? 'minmax(0, 1fr)' : 'repeat(3, minmax(0, 1fr))';
    if (colsEl.children[1]) colsEl.children[1].style.display = isClassicSol ? 'none' : '';
    if (colsEl.children[2]) colsEl.children[2].style.display = isClassicSol ? 'none' : '';

    const normalizedMsg = String(msg).replace(/\\n/g, '\n');
    const rawLines = normalizedMsg.split('\n');
    const line1 = rawLines[0] || '';

    const getSpriteImgHtml = (idx, px) => (App.core.themes && typeof App.core.themes.getSpriteImgHtml === 'function')
      ? App.core.themes.getSpriteImgHtml(idx, px)
      : '';
    const renderRichLine = (rawStr, imgSize = 18) => {
      const esc = String(rawStr)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const withSpr = esc.replace(
        /\[\[SPR:(\d+):([^\]]*)\]\]/g,
        (_, idxStr, lblText) => {
          const fIdx = Number(idxStr);
          const imgTag = getSpriteImgHtml(fIdx, imgSize);
          const extra = lblText ? `<span style="margin-left:1px;font-size:11px;font-weight:800;color:#ffffff;">${lblText}</span>` : '';
          return `<span style="display:inline-flex;align-items:center;vertical-align:middle;margin:0 2px;">${imgTag}${extra}</span>`;
        }
      );
      return withSpr.replace(
        /\[\[DIR:(up|down|left|right):(#[0-9a-fA-F]{3,8}):([^\]]+)\]\]/g,
        (_, _dKey, hexCol, glyph) => {
          const fPx = Math.max(24, imgSize + 6);
          return `<span style="display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;margin:0 4px;color:${hexCol};font-size:${fPx}px;font-weight:900;line-height:1;-webkit-text-stroke:1.4px ${hexCol};text-shadow:0 0 1px ${hexCol};">${glyph}</span>`;
        }
      );
    };

    step1El.innerHTML = renderRichLine(line1, 20);

    const sections = { s2: [], s3: [], s4: [] };
    let curSec = null;
    for (let i = 1; i < rawLines.length; i++) {
      const ln = rawLines[i];
      if (!ln || !ln.trim()) continue;
      if (/^(2\.\s*(Junta|Joins):)/i.test(ln.trim())) {
        curSec = 's2';
        if (t2El) t2El.textContent = ln.trim();
        continue;
      }
      if (/^(3\.\s*(Sin repetir|Unique):)/i.test(ln.trim())) {
        curSec = 's3';
        if (t3El) t3El.textContent = ln.trim();
        continue;
      }
      if (/^(4\.\s*(Repetidos|Repeated):)/i.test(ln.trim())) {
        curSec = 's4';
        if (t4El) t4El.textContent = ln.trim();
        continue;
      }
      if (curSec) {
        sections[curSec].push(ln.replace(/^\s*-\s*/, '• '));
      }
    }

    if (b2El) b2El.textContent = sections.s2.join('\n');
    if (b3El) b3El.innerHTML = sections.s3.map(l => renderRichLine(l, 16)).join('<br>');
    if (b4El) b4El.innerHTML = sections.s4.map(l => renderRichLine(l, 16)).join('<br>');
    if (hiddenSpan) { hiddenSpan.textContent = ''; hiddenSpan.style.display = 'none'; }
  }

  function updatePauseGameButtonLabel() {
    const btn = document.getElementById('btnPauseGame');
    if (!btn) return;
    const isEs = getLang() === 'es';
    if (isGamePaused) {
      btn.textContent = isEs ? '▶ Continuar Juego' : '▶ Continue Game';
      btn.classList.remove('assist-btn');
      btn.classList.add('success');
    } else {
      btn.textContent = isEs ? '⏸ Pausar Juego' : '⏸ Pause Game';
      btn.classList.remove('success');
      btn.classList.add('assist-btn');
    }
  }

  function pauseActiveGame() {
    if (isGamePaused) return;
    if (timerRunning && lastTickPerf !== null) {
      elapsedMs += Math.max(0, performance.now() - lastTickPerf);
    }
    timerRunning = false;
    lastTickPerf = null;
    stopTimerInterval();
    isGamePaused = true;
    musicWasEnabledBeforePause = Boolean(
      App.core.audio && (App.core.audio.getBgMusicEnabled() || App.core.audio.isTimerRunning() || App.state.bgMusicEnabled)
    );
    if (App.core.audio) {
      App.core.audio.setBgMusic(false);
    }
    updatePauseGameButtonLabel();
    updateTimerDisplay();
  }

  function continueActiveGame() {
    if (!isGamePaused) return;
    isGamePaused = false;
    waitingForFirstPlayerMove = false;
    if (!timerFinished) {
      timerRunning = true;
      lastTickPerf = performance.now();
      ensureTimerInterval();
    }
    if (App.core.audio) {
      if (musicWasEnabledBeforePause) {
        App.core.audio.setBgMusic(true);
      } else {
        App.core.audio.updateMusicButtonLabel();
      }
    }
    updatePauseGameButtonLabel();
    updateTimerDisplay();
  }

  function togglePauseContinueGame() {
    if (isGamePaused) {
      continueActiveGame();
    } else {
      pauseActiveGame();
    }
  }

  function completeTimerIfRunning() {
    if (timerRunning) {
      if (lastTickPerf !== null) {
        elapsedMs += Math.max(0, performance.now() - lastTickPerf);
      }
      timerRunning = false;
      lastTickPerf = null;
      stopTimerInterval();
      timerFinished = true;
      updateTimerDisplay();
    }
  }

  function getLiveElapsedMs() {
    let ms = elapsedMs || 0;
    if (timerRunning && lastTickPerf !== null) {
      ms += Math.max(0, performance.now() - lastTickPerf);
    }
    return ms;
  }

  function setElapsedMs(ms) {
    elapsedMs = Math.max(0, Number(ms) || 0);
    lastTickPerf = timerRunning ? performance.now() : null;
    updateTimerDisplay();
  }

  App.core.timer = {
    getElapsedSeconds,
    getLiveElapsedMs,
    setElapsedMs,
    drawAnalogTwoHandClock,
    updateTimerDisplay,
    armTimerForFirstMove,
    startTimerNow,
    startTimer,
    resetTimer,
    completeTimerIfRunning,
    updatePauseGameButtonLabel,
    pauseActiveGame,
    continueActiveGame,
    togglePauseContinueGame,
    setSolutionBannerMessage,
    updateSolutionPauseButtonsUI,
    toggleSolutionPlaybackPause,
    getSolutionIntervalMs,
    getRubikSolutionFrameSpeed,
    enforceNewGameBesideNewSession,
    setSolutionBarsVisibility,
    renderSolutionBannerMessage,
    isRunning: () => timerRunning,
    setRunning: (v) => { timerRunning = Boolean(v); lastTickPerf = timerRunning ? performance.now() : null; },
    isFinished: () => timerFinished,
    setFinished: (v) => { timerFinished = Boolean(v); },
    isWaitingForFirstMove: () => waitingForFirstPlayerMove,
    setWaitingForFirstMove: (v) => { waitingForFirstPlayerMove = Boolean(v); },
    isPaused: () => isGamePaused,
    setPaused: (v) => { isGamePaused = Boolean(v); App.state.isGamePaused = isGamePaused; },
    setScrambleToastActive: (v) => { scrambleToastActive = Boolean(v); },
    getSolutionSpeedLevel: () => solutionSpeedLevel,
    setSolutionSpeedLevel: (v) => { solutionSpeedLevel = v; App.state.solutionSpeedLevel = v; },
    isSolutionPlaybackPaused: () => solutionPlaybackPaused,
    setSolutionPlaybackPaused: (v) => { solutionPlaybackPaused = Boolean(v); App.state.solutionPlaybackPaused = solutionPlaybackPaused; }
  };
})(window.GamesApp);
