/* ============================================================================
   GamesApp — Scalable Game Registry (Single Source of Truth)
   To add a new game:
   1. Create games/modules/<id>/ (styles.css, template.js, index.js, ...)
   2. Load its <script defer> tags in games/index.html
   3. Add ONE entry to App.registry below.
   ============================================================================ */
((App) => {
  'use strict';

  App.registry = [
    {
      id: 'rubik',
      icon: '🧊',
      labelKey: 'rubik',
      defaultMode: 'matrix4',
      modes: ['random', 'matrix4', 'classic2', 'classic3', 'classic4'],
      supportsSaveCode: true,
      styleHref: './modules/rubik/styles.css',
      topbarControls: [
        'gameModeSelect',
        'btnToggleViews',
        'btnToggleSideCubes',
        'btnToggleRubikSliceGuides',
        'btnToggleTileCounts',
        'btnToggleControls',
        'btnUndo',
        'btnToggleRubikSolutionPause'
      ],
      validationPills: ['valColors', 'valFruits', 'valRings']
    },
    {
      id: 'sudoku',
      icon: '🧩',
      labelKey: 'sudoku',
      defaultMode: '3',
      modes: ['random', '2', '3', '4', '5'],
      supportsSaveCode: true,
      styleHref: './modules/sudoku/styles.css',
      topbarControls: [
        'sudokuModeSelect',
        'btnSudokuRadar',
        'btnToggleTileCounts',
        'btnSudokuUndo',
        'btnSudokuControls'
      ],
      validationPills: [
        'valSudokuRegions',
        'valSudokuConflicts',
        'valSudokuRemaining',
        'valSudokuHelpPlays'
      ]
    },
    {
      id: 'sliding',
      icon: '🔢',
      labelKey: 'sliding',
      defaultMode: '4',
      modes: ['random', '2', '3', '4', '5', '6', '7'],
      supportsSaveCode: true,
      styleHref: './modules/sliding/styles.css',
      topbarControls: [
        'slidingModeSelect',
        'btnSlidingGuide',
        'btnSlidingNumbers',
        'btnSlidingArrows',
        'btnSlidingUndo',
        'btnSlidingControls'
      ],
      validationPills: ['valSlidingMoves', 'valSlidingCorrect']
    },
    {
      id: 'solitaire',
      icon: '♠',
      labelKey: 'solitaire',
      defaultMode: 'klondike',
      modes: ['random', 'klondike', 'spider', 'freecell', 'tripeaks', 'pyramid'],
      supportsSaveCode: false,
      styleHref: './modules/solitaire/styles.css',
      topbarControls: [
        'solitaireModeSelect',
        'btnSolitaireAuto',
        'btnSolitaireUndo',
        'btnToggleTileCounts'
      ],
      validationPills: ['valSolitaireMoves', 'valSolitairePasses']
    },
    {
      id: 'poker',
      icon: '🃏',
      labelKey: 'poker',
      defaultMode: 'texas-holdem',
      modes: [
        'random',
        'texas-holdem',
        'omaha',
        'omaha-hilo',
        'seven-card-stud',
        'five-card-draw',
        'razz',
        'short-deck',
        'badugi',
        'horse',
        'caribbean-stud',
        'three-card-poker',
        'blackjack'
      ],
      supportsSaveCode: false,
      styleHref: './modules/poker/styles.css',
      topbarControls: ['pokerModeSelect', 'pokerChipsGroup', 'btnPokerRadar'],
      validationPills: ['valPokerPot', 'valPokerChips', 'valPokerHand']
    },
    {
      id: 'nanograms',
      icon: '▦',
      labelKey: 'nanograms',
      defaultMode: '5',
      modes: ['random', '5', '10', '15'],
      supportsSaveCode: true,
      styleHref: './modules/nanograms/styles.css',
      topbarControls: ['nanogramsModeSelect', 'btnNanoUndo'],
      validationPills: ['valNanoRemaining', 'valNanoLives']
    },
    {
      id: 'rummy',
      icon: '🃏',
      labelKey: 'rummy',
      defaultMode: 'rummy-classic',
      modes: ['rummy-classic', 'rummy-500'],
      supportsSaveCode: true,
      styleHref: './modules/rummy/styles.css',
      topbarControls: ['rummyModeSelect', 'rummyDiffSelect', 'btnRummyUndo', 'btnRummyHighlight', 'btnRummyControls'],
      validationPills: []
    },
    {
      id: 'tetris',
      icon: '🧱',
      labelKey: 'tetris',
      defaultMode: 'supertetris',
      modes: ['supertetris', 'tetris'],
      supportsSaveCode: true,
      styleHref: './modules/tetris/styles.css',
      topbarControls: [
        'tetrisModeSelect',
        'tetrisRaritySelect',
        'tetrisSizeGroup',
        'tetrisThemeGroup',
        'btnTetrisExtraControls',
        'btnTetrisNextHint',
        'btnTetrisGhost',
        'btnTetrisAidCredits',
        'btnTetrisCodesHint',
        'btnTetrisSfx',
        'sfxVolumeGroup',
        'btnTetrisLeftPanel',
        'btnTetrisShopPanel'
      ],
      validationPills: []
    },
    {
      id: 'domino',
      icon: '🁣',
      labelKey: 'domino',
      defaultMode: 'classic6',
      modes: ['random', 'classic6', 'double9', 'tri5', 'tri6', 'tri7'],
      supportsSaveCode: true,
      styleHref: './modules/domino/styles.css',
      topbarControls: ['dominoModeSelect', 'dominoOpponentsSelect', 'btnDominoRadar', 'btnDominoSpots'],
      validationPills: []
    },
    {
      id: 'rayas',
      icon: '⭕',
      labelKey: 'rayas',
      defaultMode: '3',
      modes: ['random', '3', '4', '5', 'escalation', 'matryoshka'],
      supportsSaveCode: true,
      styleHref: './modules/rayas/styles.css',
      topbarControls: ['rayasModeSelect', 'rayasDiffSelect', 'rayasThemeGroup', 'rayasSideGroup', 'rayasEndModeGroup', 'btnRayasUndo', 'btnRayasHint', 'btnRayasSwapSide'],
      validationPills: []
    },
    {
      id: 'chess',
      icon: '♛',
      labelKey: 'chess',
      defaultMode: 'super',
      modes: ['random', 'classic', 'super'],
      supportsSaveCode: true,
      styleHref: './modules/chess/styles.css',
      topbarControls: ['chessModeSelect', 'chessDiffSelect', 'chessThemeGroup', 'chessPiecesGroup', 'chessSideGroup', 'btnChessUndo', 'btnChessHints', 'btnChessDanger', 'btnChessLastMove', 'btnChessCodes', 'btnChessFlip'],
      validationPills: []
    }
  ];
})(window.GamesApp);
