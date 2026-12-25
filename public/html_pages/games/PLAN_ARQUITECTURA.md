# Plan de Arquitectura — Refactorización Modular `games/`

> **Regla de Oro:** Fidelidad 100% visual, sonora y mecánica respecto a `public/html_pages/rubik_matrix.html` (archivo original **intacto** como respaldo).
> **Stack:** HTML5, CSS3 y Vanilla JS puro (cero dependencias, compatible con `file://`, servidor HTTP local y empaquetado Android WebView / Capacitor / PWA).

---

## 1. Inventario Exacto de `rubik_matrix.html`

- **Tamaño:** 15,764 líneas (~655 KB) — **CSS:** `L7–L3074` (3,068 líneas) · **HTML:** `L3076–L3570` (495 líneas) · **JS:** 3 bloques `<script>` (`L3571–L15489`, `L15490–L15508`, `L15509–L15762`).
- **Activos externos:** Ninguno (0 imágenes/fuentes/audios externos; solo URL compartida `https://jorgecardona.github.io/portfolio/` en `L9643` y URIs XML namespace SVG). Todo es procedural: sprites Canvas 2D, 52 SVG embebidos y 15 pistas sintetizadas con Web Audio API.
- **`localStorage` / `sessionStorage`:** 0 referencias actuales (la persistencia actual es solo vía código/archivo `.rbk` v2).

### 1.1 Juegos Detectados (3 juegos + selector Random)
| ID | Juego | Modos / Tamaños | Temas propios / compartidos | Save/Load v2 |
| :--- | :--- | :--- | :--- | :--- |
| `rubik` | **Rubik Cube** | `matrix4` (Rubik Matrix 4×4), `classic2` (2×2), `classic3` (3×3), `classic4` (4×4) | 10 temas compartidos (`THEMES`, 16 ítems c/u + sprites Canvas 2D) | Sí (`L13677`) |
| `sudoku` | **Sudoku Rubik Matrix** | `2` (4×4), `3` (9×9), `4` (16×16), `5` (25×25) | 10 temas compartidos + `SUDOKU_EXTENDED_THEMES` (hasta 25 símbolos) | Sí (`L13663`) |
| `sliding` | **Sliding Puzzle** | `2` (3-Puzzle) a `7` (48-Puzzle) | 52 temas SVG propios (`SLIDING_FIGURE_CATALOG`, `L14214`) + números | Pendiente (extensible vía contrato) |

### 1.2 Mapa de CSS: Propio vs. Compartido (`L7–L3074`)
| Rango | Propietario | Clases / Selectores clave |
| :--- | :--- | :--- |
| `L8–L44`, `L151–L418` | **Core (Compartido)** | Reset, `html/body` `100dvh`, `.topbar`, `.topbar.solution-single-row`, `#btnRandomGame`, `.actions`, `.scramble-group`, `.lang-group`, `.theme-group`, `.timer-bar`, `.validation-bar`, `.val-pill` |
| `L46–L81` | **Rubik** | Colores de botones en barra superior vía `body:not(:has(#sudokuStageArea.active))` |
| `L83–L150` | **Sudoku** | Colores de botones en barra superior vía `body:has(#sudokuStageArea.active)` |
| `L419–L728` | **Rubik** | `.views-panel`, `.face-card` (`scale(3.24)` hover), `.center-mode-card`, `.play-area`, `.stage`, `.cube-pane`, `.pane-side`, `.pane-center`, `.pane-legend` |
| `L729–L953` | **Core + Rubik** | `.bottombar`, `.ctrl-group`, `.undo-btn`, `.sel-badge` (Rubik); `.dpad-cross`, `.dpad-*`, `.slice-btn.dir-*` (**compartidos** entre Rubik y Sliding) |
| `L954–L1338` | **Core (Modales/FX)** | `.help-btn`, `.assist-btn`, `.assist-modal-*`, `.win-modal-*`, `.win-genius-badge`, `#fireworksCanvas`, `.help-modal-*`, `.scramble-toast` |
| `L1339–L1717` | **Responsive Core + Rubik** | `@media (max-width: 900px)` y `@media (max-width: 640px)` (topbar, views 2 filas, cubos ayuda arriba/abajo, barra lateral derecha, modales) |
| `L1718–L2319` | **Sudoku** | `.sudoku-stage-area`, `.sudoku-board-container`, `.sdk-coord-*`, `.sudoku-grid`, `.sudoku-cell.*`, `@keyframes rubikMarch*`, `.sudoku-left-dock`, `.cell-picker-sheet`, `.sheet-*`, `@media (max-width: 640px)` |
| `L2320–L2377` | **Responsive Mixto** | Ajustes móviles de `.topbar` (Core), `.stage/.bottombar` (Rubik) y `.sudoku-grid/.sudoku-num-btn` (Sudoku) |
| `L2378–L3073` | **Sliding** | `.sliding-stage-area`, `.sliding-grid`, `.sliding-tile.*`, `.sliding-guide-*`, `.sliding-solution-*`, `.sliding-dpad-side`, SVG marching ants (`L2781`), focus solución (`L2827`), visibilidad `:has(#slidingStageArea.active)` (`L2922`). *(Nota: `L2934–L2946` `.bottombar.hidden-controls` y `#btnToggleControls` pertenecen a Rubik).* |

### 1.3 Inventario del DOM (214 IDs estáticos + 16 dinámicos, 120 clases)
- **Shell Global (`L3078–L3391`):**
  - `.topbar`: `#appTitle`, `#btnNewSession`, `#btnStart`, `#btnResetGame`, `#btnSaveCode`, `#btnLoadCode`, `#gameSelectGroup` (`#gameSelect`), `#gameModeGroup`, `#themeGroup` (`#themeSelect`, `#btnRandomTheme`), `.scramble-group` (`#btnScramble`, `#difficultyLabel`, `#scrambleCount`), `#btnPauseGame`, `#btnRandomGame`, `#btnReset`, `#btnAssist`, `#solutionOptsGroup` (`#chkShowSolutionComments`, `#selSolutionSpeed`), `#langSelect`, `#btnFullscreen`, `#btnHelp`.
  - `#timerBar`: `#musicGroup` (`#btnMusic`, `#musicTrackSelect`, `#melodyVarSelect`, `#btnRandomMusic`, `#musicVolume`), `#timerReadout` (`#clockIcon`, `#timerDays`, `#timerHMS`, `#timerStatus`).
  - `#validationBar`: `#valDone` (global) + píldoras por juego (ocultas/visibles según juego activo).
  - Overlays/Modales globales: `#scrambleToast`, `#fireworksCanvas`, `#winModal` (reutilizado para **Welcome**, **New Game** y **Victoria**), `#helpModal`, `#assistModal`, `#solDoneModal`, `#saveCodeModal`, `#loadCodeModal`.
- **DOM exclusivo Rubik (`L3086, L3098, L3179–L3181, L3380–L3382, L3392–L3471`):** `#btnToggleRubikSolutionPause`, `#gameModeSelect`, `#btnToggleViews`, `#btnToggleSideCubes`, `#btnToggleControls`, `#valColors`, `#valFruits`, `#valRings`, `#viewsPanel` (+ dinámicos `viewsLeftCluster`, `viewsFacesCluster`, `viewsFacesRow`, `viewsRightCluster`, `downPreviewCard_*`, `rightPreviewCard_*`, `faceCard_*`, `miniGrid_*`), `#rubikPlayArea`, `#rubikSolutionBanner`, `#paneLeft/#cvLeft`, `#cvCenter`, `#paneRight/#cvRight`, `.bottombar` (`#btnView*`, `#selBadge`, `#btnSlice*`, `#btnUndo`, `#undoCount`).
- **DOM exclusivo Sudoku (`L3105, L3156, L3383–L3386, L3474–L3497, L3537–L3569`):** `#sudokuModeSelect`, `#btnSudokuRadar`, `#valSudokuRegions`, `#valSudokuConflicts`, `#valSudokuRemaining`, `#valSudokuHelpPlays`, `#sudokuStageArea`, `#sudokuBottomPadBar`, `#sudokuSymbolPad`, `#btnSudokuNotes/Erase/Undo`, `#sudokuSolutionBanner`, `#sudokuBoardContainer`, `#sdkCoordTopRow`, `#sdkCoordLeftCol`, `#sudokuGrid`, `#sudokuCellPickerSheet`, `#sudokuHintConfirmModal`, + dinámicos `#btnToggleSudokuSolutionPause` (`L7370`) y `#sudokuStartDiffGroup` (`L12869`).
- **DOM exclusivo Sliding (`L3112, L3158–L3160, L3387–L3388, L3500–L3534`):** `#slidingModeSelect`, `#btnSlidingGuide`, `#btnSlidingNumbers`, `#btnSlidingArrows`, `#valSlidingMoves`, `#valSlidingCorrect`, `#slidingStageArea`, `#slidingSolutionBanner`, `#slidingGuidePanel/#slidingGuideGrid`, `#slidingBoardWrapper/#slidingGrid/#slidingPauseOverlay`, `#slidingDpadSide` (`#btnSlidingUp/Down/Left/Right`), `#slidingControlsBar` (`#slidingSizePill`, `#btnSlidingUndo`).

### 1.4 Variables de Estado y Funciones por Dominio (`L3571–L15762`)
- **Total detectado:** 232 variables top-level, 262 funciones, 73 referencias a propiedades `window.__*`.
- **Propiedades en `window` (contaminación actual a encapsular):**
  - Rubik solución: `window.__currentRubikSolStep`, `window.__rubikSolStage`, `window.__rubikSolStageUntil`, `window.__rubikSolutionPauseUntil`, `window.__pendingRubikSolutionSteps`, `window.__rubikSolStepIndex`, `window.__rubikSolTotalSteps`.
  - Sliding bridge: `window.__slidingForceSelectTheme`, `window.__slidingToastTimer`, `window.__pickSlidingRandomThemeFromBag`, `window.__slidingLastTheme`.
- **Mapa de bloques JS:**
  1. **Temas y Sprites (`L3574–L3685`, `L4946–L5005`, `L5345–L5740`):** `THEMES`, `THEME_KEYS`, `themeMode`, `currentTheme`, `FRUIT_ITEM_NAMES`, `stickerSprites/bgSprites/iconSprites`, `drawGrape/Banana/Blueberry/BrightYellowOrange/BlushedGreenMangoIcon`, `renderIconOnly`, `buildSprites`, `getSpriteImgHtml`, `restoreStandardThemeSelectOptions`.
  2. **I18N — 25 idiomas (`L3688–L4945`):** `LANG_PACKS`, `POPULAR_20_LANGS`, `I18N`, `EXTRA_LANG_STRINGS`, `MODE_I18N`, `MUSIC_BTN_LABELS`, `NEW_GAME_I18N`, `currentLang`, `t()`, `applyLanguage()`.
  3. **Audio y Música (`L5741–L6431`, `L13138–L13165`):** `audioCtx`, `BG_TRACKS` (15 pistas de `RAW_TRACK_SEEDS`), `bgMusicEnabled`, `bgMusicTimer`, `musicMode`, `melodyMode`, `bgMasterGain`, `ensureAudioContext`, `playTone`, `playVictorySound`, `buildExtendedTrack`, `playBgStep`, `restartBgMusicLoop`, `setBgMusic`, `stopBgMusicOnWin`, `startMusicOnGameplayStart`.
  4. **Fuegos Artificiales y Modales (`L6432–L7027`, `L10193–L10512`):** `fwCanvas`, `winModal`, `spawnCelebrationBurst`, `loopFireworks`, `openNewGameSetupPopup`, `openWelcomeSetupModal`, `openWinCelebration`, `closeWinCelebration`, `syncWinModalOptions`, `showScrambleGoToast`.
  5. **Cronómetro y Pausa (`L7028–L7600`):** `timerRunning`, `timerFinished`, `elapsedMs`, `isGamePaused`, `solutionPlaybackPaused`, `solutionSpeedLevel`, `drawAnalogTwoHandClock`, `updateTimerDisplay`, `armTimerForFirstMove`, `startTimerNow`, `resetTimer`, `pauseActiveGame`, `continueActiveGame`, `setSolutionBarsVisibility`, `renderSolutionBannerMessage`.
  6. **Rubik Engine + 3D + Views + Solver (`L5008–L5344`, `L7602–L10475`, `L10767–L11239`, `L13172–L13366`, `L15490–L15508`):** `cubies`, `viewMat`, `layerAnim`, `moveQueue`, `moveHistory`, `solutionStack`, `selectedTile`, `initSolved`, `mulMat/rotAxisMat/orthonormalizeMat/matToAxisAngle`, `commitLayerMove`, `undoMoves`, `getActiveMoveDefs`, `buildMiniViewsDOM`, `renderViewsOrder`, `updateMiniViews`, `updateValidationBar`, `getSelectedSlicesInfo`, `moveSelectedSlice`, `projectIso`, `drawTexturedQuad`, `renderCube`, `tick`, `computeOptimalNextMove`, `buildRubikTurnReason`, `scrambleRandomly`, `bindCubeCanvasEvents` (`touchstart/move/end`), `syncControlsBtn`.
  7. **Orquestador Multi-Juego (`L10519–L10725`, `L11240–L11421`, `L12818–L13136`, `L15509–L15762`):** `activeGame`, `gameSelectorMode`, `pickNextAlternatingGame`, `applyFixedDifficultyForAnyGame`, `syncSelectorsWithGeneratedState`, `resetAllGameAssistsOnNewGame`, `launchGameBySpec`, `switchActiveGame`, `triggerNewRandomOrActiveGame`, `isolateModeControls`, `resetCurrentGame`, `#btnRandomGame` (bolsa sin repetición).
  8. **Sudoku Engine + UI + Solver (`L11423–L12817`, `L12968–L13107`):** `SUDOKU_PASTEL_COLORS`, `SUDOKU_EXTENDED_THEMES`, `sdkBoxSize/GridSize/Board/Notes/UndoStack`, `sdkGenerateSolved`, `sdkGenerateRegionColors`, `sdkCountSolutions`, `sdkCreatePuzzle`, `sdkBuildBoardDOM`, `sdkBuildSymbolPad`, `sdkRenderCellPickerSheet`, `sdkFindConflicts`, `sdkHandleValueInput`, `sdkRequestSmartAssist`, `sdkRenderSelectionOverlaySVG`, `syncDockAndTileMarchingSVG`, `sdkRefreshUI`, `sdkStartNewGame`, `buildSudokuLogicalReason`.
  9. **Save / Load v2 (`L13367–L14078`):** `encodeSaveCodeV2` (`CompressionStream('deflate-raw')` + Base64URL), `decodeSaveCodeAny`, `pack/unpackBoardGrid`, `pack/unpackNotes`, `pack/unpackCubies`, `buildGameSavePayload`, `applyGameSavePayload`, descarga/carga `.rbk`.
  10. **Sliding Puzzle (`L14082–L15488`):** `SLIDING_FIGURE_CATALOG` (52 figuras SVG), `slidingBoard`, `slidingN`, `slidingSolutionStack`, `buildSlidingThemeSvgMarkup`, `populateSlidingThemeSelects`, `renderSlidingGuide`, `renderSlidingBoard`, `appendSlidingMarchSvg`, `bindSlidingTouchGestures` (`pointerdown/move/up`), `handleSlidingTileClick`, `moveSlidingByDirection`, `initSlidingGame`, `showSlidingAssist`, `showSlidingSolution`, `enterSlidingMode`, `exitSlidingMode`.

### 1.5 Dependencias Cruzadas y Hallazgos Críticos
1. **Interceptores frágiles en fase `capture`:** Sudoku (`L12977–L13003`) y Sliding (`L15392–L15411`) usan `addEventListener('click', ..., true)` + `stopImmediatePropagation()` sobre `#btnStart`, `#btnScramble`, `#btnReset`, `#btnAssist`, `#btnResetGame` y `#btnPauseGame` para secuestrar clics que originalmente pertenecían a Rubik.
2. **3 listeners globales simultáneos de `keydown`** (`L10353` Rubik, `L13067` Sudoku, `L15457` Sliding) y `requestAnimationFrame(tick)` de Rubik corriendo incluso cuando Rubik está oculto.
3. **Mutación física del DOM compartido:** `switchActiveGame('sudoku')` (`L12865`) mueve `#btnStart`, `#difficultyLabel` y `#scrambleCount` dentro de `#timerBar` (`#sudokuStartDiffGroup`) y los devuelve al salir; `populateSlidingThemeSelects()` (`L14347`) sobreescribe las `<option>` de `#themeSelect` y `#winThemeSelect`.
4. **Selectores CSS `:has(...)`:** Los colores de botones y visibilidad dependen de `body:has(#sudokuStageArea.active)` y `body:has(#slidingStageArea.active)`.
5. **Función duplicada en Rubik:** `pickRepresentativeTileForLayerMove` está declarada dos veces (`L9341` y `L10908`); en tiempo de ejecución prevalece `L10908`. En la extracción se conservará únicamente `L10908`.
6. **Bug latente de alcance en Script 3 (`L15509–L15762`):** Al estar fuera del IIFE principal, `syncSlidingControlsAndBoard` (`L15593`) referencia `currentLang`, `slidingGuideOpen`, `slidingShowNumbers`, `slidingN` sin acceso al closure. Al integrarlo en `core/js/router.js` vía contrato de juego, se resuelve limpiamente.

---

## 2. Árbol de Carpetas Definitivo

```text
c:\Users\USUARIO\Desktop\mis_repos\portfolio\games\
├── PLAN_ARQUITECTURA.md          # Este documento de arquitectura
├── index.html                    # Shell único (topbar, timer, validation, modales globales, #game-stage-host, #game-modals-host)
├── registry.js                   # Registro único escalable de juegos (único punto para alta de nuevos juegos)
├── core/
│   ├── css/
│   │   ├── base.css              # Reset, 100dvh, topbar, timer-bar, validation-bar, botones globales, D-pad compartido
│   │   ├── modals.css            # winModal, helpModal, assistModal, solDoneModal, save/load, toast, fireworksCanvas
│   │   └── responsive.css        # Breakpoints globales compartidos (<=900px, <=640px)
│   └── js/
│       ├── namespace.js          # window.GamesApp, utilidades puras (shuffle/bag sin repetición, helpers DOM)
│       ├── storage.js            # Wrapper seguro de localStorage (prefijo 'games_app_', fallback memoria para WebView privado)
│       ├── i18n.js               # Motor multilingüe (25 idiomas, tablas completas + t() + hooks por juego)
│       ├── themes.js             # THEMES (10 sets), generador de sprites Canvas 2D, FRUIT_ITEM_NAMES, selectores estándar
│       ├── audio.js              # AudioContext, desbloqueo táctil, playTone, fanfarria victoria, 15 pistas + mute/volumen
│       ├── timer.js              # Cronómetro días/HMS, reloj analógico 2 agujas, pause/continue, control de velocidad solución
│       ├── fireworks.js          # Motor Canvas de fuegos artificiales y bombas (#fireworksCanvas)
│       ├── modals.js             # Gestión de Welcome/New Session, New Game, Victoria, Help, Assist, SolDone y Toasts
│       ├── save-load.js          # Codificador/decodificador v2 (deflate-raw + Base64URL + .rbk) delegando en cada juego
│       ├── router.js             # Ciclo de vida mount/unmount, aislamiento CSS, navegación/menú, delegación topbar y Random Game
│       └── bootstrap.js          # Arranque inicial (Rubik Matrix 4×4 / Fruits + Welcome Setup Modal, 100% fiel)
└── modules/
    ├── rubik/
    │   ├── styles.css            # Estilos exclusivos de Rubik (views, 3 cubos, bottombar, colores topbar, responsive Rubik)
    │   ├── template.js           # DOM de #viewsPanel + #rubikPlayArea (cubos, solution banner, bottombar)
    │   ├── math3d.js             # Matrices 3×3, proyecciones isométricas y texturizado afín
    │   ├── engine.js             # Estado cubies (2×2/3×3/4×4), movimientos, undo, scramble, validaciones y snapshots
    │   ├── renderer.js           # renderCube, guías punteadas 4 colores, viewsPanel 6 caras/previews 3D, bucle RAF controlable
    │   ├── solver.js             # Asistencia óptima (solutionStack), resolución guiada paso a paso y explicaciones
    │   └── index.js              # Adaptador GamesApp.games.rubik (eventos touch/click/teclado, controles, mount/unmount)
    ├── sudoku/
    │   ├── styles.css            # Estilos exclusivos de Sudoku (tablero, dock, cell-picker-sheet, marching ants, responsive)
    │   ├── template.js           # DOM de #sudokuStageArea + #sudokuCellPickerSheet + #sudokuHintConfirmModal
    │   ├── generator.js          # Generador 2×2–5×5, regiones pastel Rubik, verificación solución única, dificultad
    │   ├── solver.js             # Asistencia inteligente, razón lógica y reproducción paso a paso
    │   ├── renderer.js           # Tablero, coordenadas, panel símbolos, sheet flotante, overlay SVG marching ants, radar
    │   └── index.js              # Adaptador GamesApp.games.sudoku (teclado/buffer multi-dígito, eventos, mount/unmount)
    └── sliding/
        ├── styles.css            # Estilos exclusivos de Sliding (tablero, guía, marching ants SVG, flechas, focus solución)
        ├── template.js           # DOM de #slidingStageArea (banner, guía, tablero, D-pad lateral, barra controles)
        ├── themes-svg.js         # Catálogo de 52 temas SVG embebidos + data URI generator
        ├── engine.js             # Tablero resoluble 2×2–7×7, scramble garantizado, undo, validación, assist y auto-solve
        ├── renderer.js           # Render tablero, guía miniatura, SVG marching ants, flechas direccionales, pausa overlay
        └── index.js              # Adaptador GamesApp.games.sliding (gestos pointer swipe, D-pad, teclado, mount/unmount)
```

---

## 3. Estrategia de Aislamiento y Escalabilidad

### 3.1 Carga Cero-Dependencias Compatible con `file://`, HTTP y Android WebView
- **Sin ES Modules ni `fetch()` local:** Abrir `file:///.../games/index.html` bloquea `import`/`fetch` por política CORS en navegadores y WebViews.
- **Carga clásica ordenada:** `games/index.html` carga scripts con rutas relativas `./` mediante `<script defer src="./...">` (Core → Módulos → `registry.js` → `bootstrap.js`).
- **Espacio de nombres único:** Cada archivo se encapsula en una IIFE `((App) => { 'use strict'; ... })(window.GamesApp)`. Cero variables globales sueltas y cero propiedades `window.__*`.

### 3.2 Aislamiento Total de CSS (Cero Colisiones)
1. **Activación exclusiva de hojas por juego:** `router.js` administra etiquetas `<link rel="stylesheet" data-game-css="<id>" href="./modules/<id>/styles.css">`. Al montar un juego, **solo** su hoja queda habilitada (`link.disabled = false`) y las de los juegos inactivos se deshabilitan a nivel de CSSOM (`link.disabled = true`).
2. **Scoping explícito + fidelidad de selectores:** `router.js` asigna `document.body.dataset.game = gameId` además de mantener los IDs/clases de escena originales (`#rubikPlayArea`, `#sudokuStageArea.active`, `#slidingStageArea.active`). Así las reglas de cada módulo solo aplican cuando su juego está activo y no pueden contaminar futuros juegos ni depender únicamente de `:has()` en WebViews antiguos.

### 3.3 Aislamiento Total de JS y Ciclo de Vida (`router.js` + `registry.js`)
```mermaid
flowchart LR
  Index["games/index.html (Shell)"] --> Core["games/core/* (Audio, Timer, I18N, Themes, Storage, Modals, SaveLoad)"]
  Index --> Reg["games/registry.js (Catálogo único)"]
  Reg --> Router["core/js/router.js"]
  Router -- "unmount(): cancela RAF/timers/listeners + link.disabled=true" --> OldGame["Juego Anterior"]
  Router -- "mount(hosts, ctx): inyecta DOM + link.disabled=false + enlaza eventos" --> NewGame["Juego Activo (rubik | sudoku | sliding | futuro)"]
```

- **Contrato uniforme por juego en `registry.js`:**
  Cada entrada declara `{ id, icon, labelKey, modes, defaultMode, supportsSaveCode, styles, topbarControls, validationPills, create(ctx) }`.
- **Métodos del ciclo de vida del módulo:**
  - `mount(stageHost, modalHost, viewsHost)` — inserta plantilla del juego, registra sus propios listeners (con `AbortController` para limpieza garantizada) y arranca su bucle/render si aplica.
  - `unmount()` — cancela `requestAnimationFrame` (Rubik deja de consumir CPU/batería en segundo plano), limpia `setInterval`/`setTimeout` (Sliding/Sudoku), ejecuta `abortController.abort()` y libera el host DOM.
  - Acciones delegadas desde la barra superior (eliminando los hacks `stopImmediatePropagation`): `startNew(opts)`, `reset()`, `undo()`, `pause()`, `resume()`, `requestAssist()`, `showSolution()`, `onModeChange(mode)`, `onThemeChange(theme)`, `onDifficultyChange(diff)`, `onLanguageChange(lang)`, `onResize()`, `serializeState()`, `deserializeState(data)`.
- **Cómo agregar un 4º juego en el futuro:**
  1. Crear `games/modules/<nuevo-juego>/` (`styles.css`, `template.js`, `index.js`, etc.).
  2. Referenciar su script en `games/index.html` y añadir **una sola entrada** en `games/registry.js`.

### 3.4 Preparación para Android (WebView / Capacitor / PWA)
- Todas las rutas son relativas (`./core/...`, `./modules/...`, `./registry.js`).
- Viewport con `100dvh`, `touch-action: none` en lienzos/tableros interactivos, soporte dual `touch*` y `pointer*`, desbloqueo automático de `AudioContext` al primer gesto táctil y sin dependencias externas (100% offline).

---

## 4. Plan de Migración Paso a Paso

| Paso | Objetivo | Archivos involucrados | Criterio de salida |
| :--- | :--- | :--- | :--- |
| **1. Base del Shell y Core CSS** | Crear estructura `games/`, `index.html` (shell + hosts) y extraer CSS compartido sin alterar ningún valor visual. | `games/index.html`, `core/css/{base,modals,responsive}.css` | Shell renderiza topbar, timer, validation bar y modales idénticos al original. |
| **2. Core JS Independiente** | Extraer módulos sin lógica de juegos: namespace, storage, i18n (25 idiomas), temas/sprites Canvas, audio (15 pistas), timer/reloj y fuegos artificiales. | `core/js/{namespace,storage,i18n,themes,audio,timer,fireworks}.js` | Audio, cronómetro analógico, cambio de 25 idiomas y sprites cargan sin errores en consola. |
| **3. Orquestación, Modales y Save/Load** | Implementar `modals.js`, `save-load.js` (delegando serialización al juego activo), `router.js`, `registry.js` y `bootstrap.js`. | `core/js/{modals,save-load,router,bootstrap}.js`, `registry.js` | El ciclo `mount`/`unmount` y el cambio de CSSOM (`disabled`) funcionan en vacío. |
| **4. Módulo Rubik** | Extraer CSS, plantilla, `math3d`, `engine`, `renderer`, `solver` (con `pickRepresentativeTileForLayerMove` de `L10908`) y adaptador `index.js` (incluyendo `#btnToggleControls`). | `modules/rubik/*` | Rubik 4×4 Matrix y Clásicos 2×2/3×3/4×4 funcionan al 100% (views con zoom `3.24`, helper cubes, asistencia, solución paso a paso, touch). |
| **5. Módulo Sudoku** | Extraer CSS, plantilla (`stage`, `cellPickerSheet`, `hintConfirmModal`), `generator`, `solver`, `renderer` y adaptador `index.js`. | `modules/sudoku/*` | Sudoku 2×2 a 5×5 idéntico (colores pastel, radar, notas, sheet flotante, SVG marching ants, teclado multi-dígito, asistencia y solución). |
| **6. Módulo Sliding Puzzle** | Extraer CSS, plantilla, `themes-svg.js` (52 SVG), `engine`, `renderer` y adaptador `index.js`. | `modules/sliding/*` | Sliding 2×2 a 7×7 idéntico (52 temas SVG, guía, números, flechas, marching ants SVG, swipe pointer, D-pad, asistencia y solución). |
| **7. Integración Final y Paridad** | Verificar flujo de `New Session`, `Random Game`, cambio rápido entre los 3 juegos, Save/Load `.rbk`, prueba en `file://` y servidor local, y prueba responsive móvil. | Todo `games/` | 0 errores en consola y 100% de ítems aprobados en la Checklist de Validación. |

---

## 5. Checklist de Validación (Fidelidad 100%)

- [ ] **Respaldo intacto:** `public/html_pages/rubik_matrix.html` sin modificaciones (`git diff` vacío sobre él).
- [ ] **Ejecución sin dependencias:** `games/index.html` abre y opera sin errores ni bloqueos CORS tanto por doble clic (`file://`) como en servidor local (`http://`).
- [ ] **Arranque inicial idéntico:** Inicia en Rubik Matrix 4×4 / Fruits con Welcome Setup Modal abierto y selectores visibles en `❓ Random`.
- [ ] **Aislamiento verificado:** Al cambiar entre `rubik` ↔ `sudoku` ↔ `sliding`:
  - Solo 1 hoja `<link data-game-css>` activa (`disabled === false`).
  - Sin fugas de `keydown`, sin `requestAnimationFrame` de Rubik corriendo en Sudoku/Sliding y sin intervalos huérfanos.
  - Cero variables globales fuera de `window.GamesApp`.
- [ ] **Fidelidad Rubik:** 4 modos (`matrix4`, `classic2/3/4`), 10 temas/sprites Canvas, Views (1 fila escritorio con zoom `3.24` sobre todo / 2 filas móvil con zoom `2.15`), Helper Cubes (lados escritorio / arriba-abajo móvil), Controls ON/OFF, D-pads, touch swipe, undo (1–5), Asistencia estricta, Solución guiada con comentarios/velocidad/pausa y victoria con fuegos artificiales.
- [ ] **Fidelidad Sudoku:** 4 tamaños (`2×2` a `5×5`), 9+ regiones pastel, Radar ON/OFF, Notas, Eraser, Undo, Cell Picker Sheet, Overlay SVG marching ants, entrada multi-dígito por teclado, Asistencia con modal de confirmación y Solución animada.
- [ ] **Fidelidad Sliding Puzzle:** 6 tamaños (`2×2` a `7×7`), 52 temas SVG + números, Image Guide, Numbers ON/OFF, Arrows ON/OFF, SVG marching ants, gestos pointer swipe, D-pad lateral, teclado WASD/flechas/Z, Pausa overlay, Asistencia y Auto-Solve.
- [ ] **Servicios compartidos:** 25 idiomas (incluyendo RTL para `ar`/`fa`/`he`), 15 pistas Web Audio + 5 arreglos de melodía + volumen + mute, Cronómetro con reloj analógico de 2 agujas y pausa, `Random Game` sin repetición por bolsa, `Reset Game`, y `Save/Load Game` (código Base64URL + archivo `.rbk`).
- [ ] **Android / Móvil:** Verificado en viewport `<= 900px` y `<= 640px`, 0 rutas absolutas, 0 peticiones de red requeridas, interacciones táctiles fluidas.
