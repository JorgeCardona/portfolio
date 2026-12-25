/* ============================================================================
   GamesApp — Core I18N (25 Languages + RTL + Toast Messages)
   Extracted verbatim from public/html_pages/rubik_matrix.html (100% fidelity)
   ============================================================================ */
((App) => {
  'use strict';

  // =========================================================================
  // MULTILENGUAJE COMPLETO (POR DEFECTO INGLÉS + ESPAÑOL, ALEMÁN, ITALIANO, CHINO + 20 IDIOMAS)
  // =========================================================================
  const LANG_PACKS = {
    en: {
      title: "🧊 Rubik Matrix 4×4",
      langLabel: "🌐 Language:",
      themeLabel: "Theme:",
      randomOption: "❓ Random",
      turnsSuffix: "turns",
      scramble: "🔀 Scramble",
      start: "▶ Start",
      reset: "♻ Reset Solved",
      showViews: "👁 Views",
      hideViews: "👁 Views",
      showHelper: "🧊 Helpers Cubes",
      hideHelper: "🧊 Helpers Cubes",
      leftTitle: "🔄 Hidden side faces",
      leftSub: "Shows the 2 rear sides not visible at the front",
      rightTitle: "🔃 Inverted view (Bottom on top)",
      rightSub: "Flips the cube upside down to see the bottom face",
      centerView: "🔄 Rotate Cube:",
      moveSlice: "🎯 Move Row / Column:",
      up: "↑ Up",
      down: "↓ Down",
      left: "← Left",
      right: "→ Right",
      selectedTile: "Selected tile:",
      clickTile: "Click a cube tile",
      moveCol: "Move Column:",
      moveRow: "Move Row:",
      undo: "↩ Undo",
      moves: "moves",
      day: "day",
      days: "days",
      timerReady: "⏸ Press Start to begin the timer",
      timerRunning: "⏱ Running (every 24h adds +1 day)",
      timerFinished: "🏁 Completed — Timer stopped",
      colorOk: "🎨 Color OK",
      colorPartial: (list) => `🎨 Face colors ${list} OK`,
      colorNone: "🎨 Face colors: none OK",
      itemsOk: (icon, label) => `${icon} ${label} OK`,
      itemsPartial: (icon, label, list) => `${icon} Unique ${label.toLowerCase()} on face ${list} OK`,
      itemsNone: (icon, label) => `${icon} Unique ${label.toLowerCase()} on face: none OK`,
      ringsOk: "🔄 Rows/Rings OK",
      ringsPartial: (list) => `🔄 Non-repeating rows: ${list} OK`,
      ringsNone: "🔄 Non-repeating rows: none OK",
      doneOk: "🏆 Completed OK",
      winTitle: "You have successfully completed the game!",
      winPlayAgain: "♻ Play Again",
      winMovesText: (n) => `Completed in ${n} ${n === 1 ? "move" : "moves"}`,
      winClose: "Close",
      inProgress: "⏳ In progress",
      faces: ["1 · Top", "2 · Bottom", "3 · Left", "4 · Right", "5 · Front", "6 · Back"],
      topStar: () => `1 · ★ Top`,
      helpTitle: "How to play",
      helpClose: "Got it",
      helpPoints: [
        "Click any square on the cube to select it (the selected tile stays highlighted in red) and highlight its row/column rings.",
        "With a square selected, use W/A/S/D, arrow keys, or the 4 color-coded buttons in the bottom bar (↑ Up blue, ↓ Down purple, ← Left green, → Right orange) to move its row or column.",
        "Click the selected tile again or click outside the cube to deselect it and rotate the cube view with arrow keys or view buttons.",
        "Use the music controls next to the timer to toggle Music ON/OFF, pick Random or any of the 15 tracks (65s+ loops), choose which melody/part to hear, and adjust volume.",
        "When you complete all face colors, unique items per face, and 12 rings, the timer and background music stop, a celebration modal appears with a Share button, and you can visit the portfolio badge anytime."
      ],
      themes: {
        frutas: "Fruits", tecnologia: "Technology", animales: "Animals", personajes: "Characters",
        navidad: "Christmas", halloween: "Halloween", numeros: "Numbers (1 to 16)", romanos: "Roman Numerals (I to XVI)",
        matematicos: "Math Symbols", griego: "Greek Alphabet"
      }
    },
    es: {
      title: "🧊 Matriz de Rubik 4×4",
      langLabel: "🌐 Idioma:",
      themeLabel: "Tema:",
      randomOption: "❓ Al azar",
      turnsSuffix: "giros",
      scramble: "🔀 Mezclar",
      start: "▶ Iniciar",
      reset: "♻ Reiniciar Resuelto",
      showViews: "👁 Vistas",
      hideViews: "👁 Vistas",
      showHelper: "🧊 Cubos de ayuda",
      hideHelper: "🧊 Cubos de ayuda",
      leftTitle: "🔄 Caras laterales ocultas",
      leftSub: "Muestra los 2 lados posteriores que no ves al frente",
      rightTitle: "🔃 Vista invertida (Base arriba)",
      rightSub: "Voltea el cubo al revés para ver la cara inferior",
      centerView: "🔄 Girar Cubo:",
      moveSlice: "🎯 Mover Fila / Columna:",
      up: "↑ Arriba",
      down: "↓ Abajo",
      left: "← Izq",
      right: "→ Der",
      selectedTile: "Cuadro seleccionado:",
      clickTile: "Haz clic en un cuadro del cubo",
      moveCol: "Mover Columna:",
      moveRow: "Mover Fila:",
      undo: "↩ Deshacer",
      moves: "movimientos",
      day: "día",
      days: "días",
      timerReady: "⏸ Presiona Iniciar para comenzar el tiempo",
      timerRunning: "⏱ En curso (cada 24h suma +1 día)",
      timerFinished: "🏁 Completado — Tiempo detenido",
      colorOk: "🎨 Color OK",
      colorPartial: (list) => `🎨 Colores de cara ${list} OK`,
      colorNone: "🎨 Colores de cara: ninguno OK",
      itemsOk: (icon, label) => `${icon} ${label} OK`,
      itemsPartial: (icon, label, list) => `${icon} ${label} diferentes en cara ${list} OK`,
      itemsNone: (icon, label) => `${icon} ${label} diferentes en cara: ninguna OK`,
      ringsOk: "🔄 Filas/Anillos OK",
      ringsPartial: (list) => `🔄 Filas sin repetir: ${list} OK`,
      ringsNone: "🔄 Filas sin repetir: ninguna OK",
      doneOk: "🏆 Completado OK",
      winTitle: "¡Has completado con éxito el juego!",
      winPlayAgain: "♻ Jugar de nuevo",
      winMovesText: (n) => `Completado en ${n} ${n === 1 ? "movimiento" : "movimientos"}`,
      winClose: "Cerrar",
      inProgress: "⏳ En progreso",
      faces: ["1 · Cara superior", "2 · Cara baja", "3 · Cara izquierda", "4 · Cara derecha", "5 · Cara izquierda", "6 · Cara derecha"],
      topStar: () => `1 · ★ Superior`,
      helpTitle: "Cómo se juega",
      helpClose: "Entendido",
      helpPoints: [
        "Haz clic en cualquier cuadro del cubo para seleccionarlo (la casilla seleccionada se mantiene resaltada en rojo) y resaltar sus anillos de fila y columna.",
        "Con un cuadro seleccionado, usa W/A/S/D, las flechas o los 4 botones con color de la barra inferior (↑ Arriba azul, ↓ Abajo morado, ← Izq verde, → Der naranja) para mover su fila o columna.",
        "Vuelve a hacer clic en la casilla seleccionada o fuera del cubo para deseleccionarla y girar la vista con las flechas o botones de vista.",
        "Junto al reloj puedes encender/apagar la música, elegir Al azar o cualquiera de las 15 pistas (ciclos de 65s+), seleccionar qué melodía o parte escuchar y ajustar el volumen.",
        "Al completar colores, símbolos únicos por cara y los 12 anillos, se detienen el reloj y la música, se abre la ventana de victoria con botón para compartir el sitio y puedes visitar el portafolio desde el botón junto al reloj."
      ],
      themes: {
        frutas: "Frutas", tecnologia: "Tecnología", animales: "Animales", personajes: "Personajes",
        navidad: "Navidad", halloween: "Halloween", numeros: "Números (1 a 16)", romanos: "Romanos (I a XVI)",
        matematicos: "Símbolos Matemáticos", griego: "Alfabeto Griego"
      }
    },
    de: {
      title: "🧊 Rubik-Matrix 4×4",
      langLabel: "🌐 Sprache:",
      themeLabel: "Thema:",
      randomOption: "❓ Zufällig",
      turnsSuffix: "Züge",
      scramble: "🔀 Mischen",
      start: "▶ Start",
      reset: "♻ Gelöst neu starten",
      showViews: "👁 Ansichten zeigen",
      hideViews: "👁 Ansichten ausblenden",
      showHelper: "🧊 Hilfswürfel zeigen",
      hideHelper: "🧊 Hilfswürfel ausblenden",
      leftTitle: "🔄 Verborgene Seitenflächen",
      leftSub: "Zeigt die 2 hinteren Seiten, die vorne nicht sichtbar sind",
      rightTitle: "🔃 Umgekehrte Ansicht (Unten oben)",
      rightSub: "Dreht den Würfel auf den Kopf für die Unterseite",
      centerView: "🔄 Würfel drehen:",
      moveSlice: "🎯 Reihe / Spalte bewegen:",
      up: "↑ Hoch",
      down: "↓ Runter",
      left: "← Links",
      right: "→ Rechts",
      selectedTile: "Gewähltes Feld:",
      clickTile: "Auf ein Würfelfeld klicken",
      moveCol: "Spalte bewegen:",
      moveRow: "Reihe bewegen:",
      undo: "↩ Rückgängig",
      moves: "Züge",
      day: "Tag",
      days: "Tage",
      timerReady: "⏸ Start drücken, um die Zeit zu starten",
      timerRunning: "⏱ Läuft (alle 24h +1 Tag)",
      timerFinished: "🏁 Abgeschlossen — Zeit gestoppt",
      colorOk: "🎨 Farbe OK",
      colorPartial: (list) => `🎨 Flächenfarben ${list} OK`,
      colorNone: "🎨 Flächenfarben: keine OK",
      itemsOk: (icon, label) => `${icon} ${label} OK`,
      itemsPartial: (icon, label, list) => `${icon} Einzigartige ${label} auf Fläche ${list} OK`,
      itemsNone: (icon, label) => `${icon} Einzigartige ${label} auf Fläche: keine OK`,
      ringsOk: "🔄 Reihen/Ringe OK",
      ringsPartial: (list) => `🔄 Reihen ohne Wiederholung: ${list} OK`,
      ringsNone: "🔄 Reihen ohne Wiederholung: keine OK",
      doneOk: "🏆 Abgeschlossen OK",
      inProgress: "⏳ In Bearbeitung",
      faces: ["1 · Oben", "2 · Unten", "3 · Links", "4 · Rechts", "5 · Vorne", "6 · Hinten"],
      topStar: () => `1 · ★ Oben `,
      themes: {
        frutas: "Früchte", tecnologia: "Technik", animales: "Tiere", personajes: "Figuren",
        navidad: "Weihnachten", halloween: "Halloween", numeros: "Zahlen", romanos: "Römisch",
        matematicos: "Mathe-Symbole", griego: "Griechisch"
      }
    },
    it: {
      title: "🧊 Matrice di Rubik 4×4",
      langLabel: "🌐 Lingua:",
      themeLabel: "Tema:",
      randomOption: "❓ Casuale",
      turnsSuffix: "mosse",
      scramble: "🔀 Mescola",
      start: "▶ Avvia",
      reset: "♻ Riavvia Risolto",
      showViews: "👁 Mostra viste",
      hideViews: "👁 Nascondi viste",
      showHelper: "🧊 Mostra cubi aiuto",
      hideHelper: "🧊 Nascondi cubi aiuto",
      leftTitle: "🔄 Facce laterali nascoste",
      leftSub: "Mostra i 2 lati posteriori non visibili davanti",
      rightTitle: "🔃 Vista capovolta (Base in alto)",
      rightSub: "Capovolge il cubo per vedere la faccia inferiore",
      centerView: "🔄 Ruota Cubo:",
      moveSlice: "🎯 Muovi Riga / Colonna:",
      up: "↑ Su",
      down: "↓ Giù",
      left: "← Sinistra",
      right: "→ Destra",
      selectedTile: "Casella selezionata:",
      clickTile: "Clicca una casella del cubo",
      moveCol: "Muovi Colonna:",
      moveRow: "Muovi Riga:",
      undo: "↩ Annulla",
      moves: "mosse",
      day: "giorno",
      days: "giorni",
      timerReady: "⏸ Premi Avvia per far partire il tempo",
      timerRunning: "⏱ In corso (ogni 24h +1 giorno)",
      timerFinished: "🏁 Completato — Tempo fermato",
      colorOk: "🎨 Colore OK",
      colorPartial: (list) => `🎨 Colori faccia ${list} OK`,
      colorNone: "🎨 Colori faccia: nessuno OK",
      itemsOk: (icon, label) => `${icon} ${label} OK`,
      itemsPartial: (icon, label, list) => `${icon} ${label} unici sulla faccia ${list} OK`,
      itemsNone: (icon, label) => `${icon} ${label} unici sulla faccia: nessuno OK`,
      ringsOk: "🔄 Righe/Anelli OK",
      ringsPartial: (list) => `🔄 Righe senza ripetizioni: ${list} OK`,
      ringsNone: "🔄 Righe senza ripetizioni: nessuna OK",
      doneOk: "🏆 Completato OK",
      inProgress: "⏳ In corso",
      faces: ["1 · Superiore", "2 · Inferiore", "3 · Sinistra", "4 · Destra", "5 · Frontale", "6 · Posteriore"],
      topStar: () => `1 · ★ Superiore `,
      themes: {
        frutas: "Frutta", tecnologia: "Tecnologia", animales: "Animali", personajes: "Personaggi",
        navidad: "Natale", halloween: "Halloween", numeros: "Numeri", romanos: "Romani",
        matematicos: "Simboli Mat.", griego: "Greco"
      }
    },
    zh: {
      title: "🧊 魔方矩阵 4×4",
      langLabel: "🌐 语言:",
      themeLabel: "主题:",
      randomOption: "❓ 随机",
      turnsSuffix: "步",
      scramble: "🔀 打乱",
      start: "▶ 开始",
      reset: "♻ 重置已还原",
      showViews: "👁 显示视图",
      hideViews: "👁 隐藏视图",
      showHelper: "🧊 显示辅助方块",
      hideHelper: "🧊 隐藏辅助方块",
      leftTitle: "🔄 隐藏侧面",
      leftSub: "显示正面看不到的后方 2 个侧面",
      rightTitle: "🔃 倒置视图（底面朝上）",
      rightSub: "翻转魔方以查看底面",
      centerView: "🔄 旋转魔方:",
      moveSlice: "🎯 移动行 / 列:",
      up: "↑ 上",
      down: "↓ 下",
      left: "← 左",
      right: "→ 右",
      selectedTile: "已选色块:",
      clickTile: "点击魔方色块",
      moveCol: "移动列:",
      moveRow: "移动行:",
      undo: "↩ 撤销",
      moves: "步",
      day: "天",
      days: "天",
      timerReady: "⏸ 点击开始以启动计时",
      timerRunning: "⏱ 计时中（每24小时 +1天）",
      timerFinished: "🏁 已完成 — 计时停止",
      colorOk: "🎨 颜色正常",
      colorPartial: (list) => `🎨 面 ${list} 颜色正常`,
      colorNone: "🎨 面颜色：尚无完成",
      itemsOk: (icon, label) => `${icon} ${label}正常`,
      itemsPartial: (icon, label, list) => `${icon} 面 ${list} ${label}不重复`,
      itemsNone: (icon, label) => `${icon} 面${label}不重复：尚无完成`,
      ringsOk: "🔄 环带正常",
      ringsPartial: (list) => `🔄 不重复环带：${list} 正常`,
      ringsNone: "🔄 不重复环带：尚无完成",
      doneOk: "🏆 已完成",
      inProgress: "⏳ 进行中",
      faces: ["1 · 上面", "2 · 下面", "3 · 左面", "4 · 右面", "5 · 前面", "6 · 后面"],
      topStar: () => `1 · ★ 上面 `,
      themes: {
        frutas: "水果", tecnologia: "科技", animales: "动物", personajes: "角色",
        navidad: "圣诞节", halloween: "万圣节", numeros: "数字", romanos: "罗马数字",
        matematicos: "数学符号", griego: "希腊字母"
      }
    }
  };

  // Traducciones completas para los 20 idiomas populares adicionales (incluyendo barra de validación y título con 4×4)
  const POPULAR_20_LANGS = {
    fr: {
      title: "🧊 Matrice Rubik 4×4", langLabel: "🌐 Langue:", themeLabel: "Thème:", randomOption: "❓ Aléatoire", turnsSuffix: "tours",
      scramble: "🔀 Mélanger", start: "▶ Démarrer", reset: "♻ Réinitialiser", showViews: "👁 Afficher vues", hideViews: "👁 Masquer vues",
      showHelper: "🧊 Cubes d'aide", hideHelper: "🧊 Masquer aide", leftTitle: "🔄 Faces latérales cachées",
      leftSub: "Affiche les 2 côtés arrière invisibles de face", rightTitle: "🔃 Vue inversée (Bas en haut)",
      rightSub: "Retourne le cube pour voir la face inférieure", centerView: "🔄 Tourner le Cube:", moveSlice: "🎯 Ligne / Colonne:", up: "↑ Haut", down: "↓ Bas",
      left: "← Gauche", right: "→ Droite", selectedTile: "Case sélectionnée:", clickTile: "Cliquez sur une case",
      moveCol: "Colonne:", moveRow: "Ligne:", undo: "↩ Annuler", moves: "coups", day: "jour", days: "jours",
      timerReady: "⏸ Appuyez sur Démarrer pour lancer le chrono", timerRunning: "⏱ En cours (toutes les 24h +1 jour)",
      timerFinished: "🏁 Terminé — Chrono arrêté", colorOk: "🎨 Couleur OK", colorPartial: (l) => `🎨 Couleurs face ${l} OK`,
      colorNone: "🎨 Couleurs face : aucune OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} uniques face ${l} OK`, itemsNone: (ic, lb) => `${ic} ${lb} uniques face : aucune OK`,
      ringsOk: "🔄 Lignes/Anneaux OK", ringsPartial: (l) => `🔄 Lignes sans doublon : ${l} OK`,
      ringsNone: "🔄 Lignes sans doublon : aucune OK", doneOk: "🏆 Terminé OK", inProgress: "⏳ En cours",
      faces: ["1 · Haut", "2 · Bas", "3 · Gauche", "4 · Droite", "5 · Avant", "6 · Arrière"], topStar: () => `1 · ★ Haut `,
      themes: { frutas: "Fruits", tecnologia: "Tech", animales: "Animaux", personajes: "Personnages", navidad: "Noël", halloween: "Halloween", numeros: "Nombres", romanos: "Romains", matematicos: "Symboles", griego: "Grec" }
    },
    pt: {
      title: "🧊 Matriz Rubik 4×4", langLabel: "🌐 Idioma:", themeLabel: "Tema:", randomOption: "❓ Aleatório", turnsSuffix: "giros",
      scramble: "🔀 Embaralhar", start: "▶ Iniciar", reset: "♻ Reiniciar", showViews: "👁 Vistas", hideViews: "👁 Vistas",
      showHelper: "🧊 Cubos de ajuda", hideHelper: "🧊 Ocultar ajuda", leftTitle: "🔄 Faces laterais ocultas",
      leftSub: "Mostra os 2 lados posteriores ocultos", rightTitle: "🔃 Vista invertida (Base em cima)",
      rightSub: "Vira o cubo para ver a face inferior", centerView: "🔄 Girar Cubo:", moveSlice: "🎯 Mover Linha / Coluna:", up: "↑ Cima", down: "↓ Baixo",
      left: "← Esq", right: "→ Dir", selectedTile: "Peça selecionada:", clickTile: "Clique em uma peça",
      moveCol: "Mover Coluna:", moveRow: "Mover Linha:", undo: "↩ Desfazer", moves: "movimentos", day: "dia", days: "dias",
      timerReady: "⏸ Pressione Iniciar para começar o tempo", timerRunning: "⏱ Em andamento (a cada 24h +1 dia)",
      timerFinished: "🏁 Concluído — Tempo parado", colorOk: "🎨 Cor OK", colorPartial: (l) => `🎨 Cores da face ${l} OK`,
      colorNone: "🎨 Cores da face: nenhuma OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} únicos na face ${l} OK`, itemsNone: (ic, lb) => `${ic} ${lb} únicos na face: nenhum OK`,
      ringsOk: "🔄 Linhas/Anéis OK", ringsPartial: (l) => `🔄 Linhas sem repetir: ${l} OK`,
      ringsNone: "🔄 Linhas sem repetir: nenhuma OK", doneOk: "🏆 Concluído OK", inProgress: "⏳ Em andamento",
      faces: ["1 · Superior", "2 · Inferior", "3 · Esquerda", "4 · Direita", "5 · Frontal", "6 · Traseira"], topStar: () => `1 · ★ Superior `,
      themes: { frutas: "Frutas", tecnologia: "Tecnologia", animales: "Animais", personajes: "Personagens", navidad: "Natal", halloween: "Halloween", numeros: "Números", romanos: "Romanos", matematicos: "Símbolos", griego: "Grego" }
    },
    ar: {
      title: "🧊 مصفوفة روبيك 4×4", langLabel: "🌐 اللغة:", themeLabel: "السمة:", randomOption: "❓ عشوائي", turnsSuffix: "دورات",
      scramble: "🔀 خلط", start: "▶ ابدأ", reset: "♻ إعادة ضبط", showViews: "👁 إظهار المناظر", hideViews: "👁 إخفاء المناظر",
      showHelper: "🧊 مكعبات مساعدة", hideHelper: "🧊 إخفاء المساعدة", leftTitle: "🔄 الأوجه الجانبية المخفية",
      leftSub: "يعرض الجانبين الخلفيين غير الظاهرين", rightTitle: "🔃 عرض مقلوب (الأسفل للأعلى)",
      rightSub: "يقلب المكعب لرؤية الوجه السفلي", centerView: "🔄 تدوير المكعب:", moveSlice: "🎯 تحريك صف / عمود:", up: "↑ أعلى", down: "↓ أسفل",
      left: "← يسار", right: "→ يمين", selectedTile: "المربع المحدد:", clickTile: "انقر على مربع",
      moveCol: "تحريك العمود:", moveRow: "تحريك الصف:", undo: "↩ تراجع", moves: "حركات", day: "يوم", days: "أيام",
      timerReady: "⏸ اضغط ابدأ لبدء المؤقت", timerRunning: "⏱ قيد التشغيل (كل 24 ساعة +1 يوم)",
      timerFinished: "🏁 مكتمل — تم إيقاف الوقت", colorOk: "🎨 اللون مكتمل", colorPartial: (l) => `🎨 ألوان الوجه ${l} مكتملة`,
      colorNone: "🎨 ألوان الوجه: لا يوجد", itemsOk: (ic, lb) => `${ic} ${lb} مكتمل`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} فريد على الوجه ${l} مكتمل`, itemsNone: (ic, lb) => `${ic} ${lb} فريد على الوجه: لا يوجد`,
      ringsOk: "🔄 الصفوف/الحلقات مكتملة", ringsPartial: (l) => `🔄 صفوف غير مكررة: ${l} مكتملة`,
      ringsNone: "🔄 صفوف غير مكررة: لا يوجد", doneOk: "🏆 مكتمل بنجاح", inProgress: "⏳ قيد التقدم",
      faces: ["1 · علوي", "2 · سفلي", "3 · يسار", "4 · يمين", "5 · أمامي", "6 · خلفي"], topStar: () => `1 · ★ علوي `,
      themes: { frutas: "فواكه", tecnologia: "تقنية", animales: "حيوانات", personajes: "شخصيات", navidad: "عيد الميلاد", halloween: "هالوين", numeros: "أرقام", romanos: "رومانية", matematicos: "رموز", griego: "يونانية" }
    },
    ru: {
      title: "🧊 Матрица Рубика 4×4", langLabel: "🌐 Язык:", themeLabel: "Тема:", randomOption: "❓ Случайно", turnsSuffix: "поворотов",
      scramble: "🔀 Перемешать", start: "▶ Старт", reset: "♻ Сбросить", showViews: "👁 Виды", hideViews: "👁 Скрыть виды",
      showHelper: "🧊 Подсказки", hideHelper: "🧊 Скрыть подсказки", leftTitle: "🔄 Скрытые боковые грани",
      leftSub: "Показывает 2 задние стороны куба", rightTitle: "🔃 Перевёрнутый вид (Низ вверху)",
      rightSub: "Переворачивает куб для просмотра низа", centerView: "🔄 Вращать куб:", moveSlice: "🎯 Ряд / Столбец:", up: "↑ Вверх", down: "↓ Вниз",
      left: "← Влево", right: "→ Вправо", selectedTile: "Выбран квадрат:", clickTile: "Нажмите на квадрат",
      moveCol: "Столбец:", moveRow: "Строка:", undo: "↩ Отмена", moves: "ходов", day: "день", days: "дней",
      timerReady: "⏸ Нажмите Старт для запуска таймера", timerRunning: "⏱ Идёт отсчёт (каждые 24ч +1 день)",
      timerFinished: "🏁 Завершено — Таймер остановлен", colorOk: "🎨 Цвет OK", colorPartial: (l) => `🎨 Цвета грани ${l} OK`,
      colorNone: "🎨 Цвета грани: нет OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} Уникальные ${lb} на грани ${l} OK`, itemsNone: (ic, lb) => `${ic} Уникальные ${lb} на грани: нет OK`,
      ringsOk: "🔄 Ряды/Кольца OK", ringsPartial: (l) => `🔄 Ряды без повторов: ${l} OK`,
      ringsNone: "🔄 Ряды без повторов: нет OK", doneOk: "🏆 Завершено OK", inProgress: "⏳ В процессе",
      faces: ["1 · Верх", "2 · Низ", "3 · Лево", "4 · Право", "5 · Перед", "6 · Зад"], topStar: () => `1 · ★ Верх `,
      themes: { frutas: "Фрукты", tecnologia: "Техника", animales: "Животные", personajes: "Персонажи", navidad: "Новый год", halloween: "Хэллоуин", numeros: "Числа", romanos: "Римские", matematicos: "Символы", griego: "Греческий" }
    },
    ja: {
      title: "🧊 ルービックマトリックス 4×4", langLabel: "🌐 言語:", themeLabel: "テーマ:", randomOption: "❓ ランダム", turnsSuffix: "回転",
      scramble: "🔀 シャッフル", start: "▶ 開始", reset: "♻ リセット", showViews: "👁 ビュー表示", hideViews: "👁 ビュー非表示",
      showHelper: "🧊 補助キューブ", hideHelper: "🧊 補助非表示", leftTitle: "🔄 隠れた側面",
      leftSub: "正面から見えない後ろの2面を表示", rightTitle: "🔃 反転ビュー（底面が上）",
      rightSub: "キューブを反転して底面を表示", centerView: "🔄 キューブを回転:", moveSlice: "🎯 行 / 列を動かす:", up: "↑ 上", down: "↓ 下",
      left: "← 左", right: "→ 右", selectedTile: "選択マス:", clickTile: "マスをクリック",
      moveCol: "列を動かす:", moveRow: "行を動かす:", undo: "↩ 元に戻す", moves: "手", day: "日", days: "日",
      timerReady: "⏸ 開始を押してタイマーを開始", timerRunning: "⏱ 計測中（24時間ごとに+1日）",
      timerFinished: "🏁 完了 — タイマー停止", colorOk: "🎨 色 OK", colorPartial: (l) => `🎨 面 ${l} の色 OK`,
      colorNone: "🎨 面の色の完了なし", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} 面 ${l} の${lb}重複なし OK`, itemsNone: (ic, lb) => `${ic} 面${lb}重複なしの完了なし`,
      ringsOk: "🔄 列・リング OK", ringsPartial: (l) => `🔄 重複なし列: ${l} OK`,
      ringsNone: "🔄 重複なし列の完了なし", doneOk: "🏆 完了 OK", inProgress: "⏳ 進行中",
      faces: ["1 · 上面", "2 · 下面", "3 · 左面", "4 · 右面", "5 · 前面", "6 · 背面"], topStar: () => `1 · ★ 上面`,
      themes: { frutas: "フルーツ", tecnologia: "テクノロジー", animales: "動物", personajes: "キャラクター", navidad: "クリスマス", halloween: "ハロウィン", numeros: "数字", romanos: "ローマ数字", matematicos: "数学記号", griego: "ギリシャ文字" }
    },
    ko: {
      title: "🧊 루빅 매트릭스 4×4", langLabel: "🌐 언어:", themeLabel: "테마:", randomOption: "❓ 무작위", turnsSuffix: "회전",
      scramble: "🔀 섞기", start: "▶ 시작", reset: "♻ 초기화", showViews: "👁 보기 표시", hideViews: "👁 보기 숨기기",
      showHelper: "🧊 보조 큐브", hideHelper: "🧊 보조 숨기기", leftTitle: "🔄 숨겨진 측면",
      leftSub: "앞에서 보이지 않는 뒤쪽 2면을 표시", rightTitle: "🔃 반전 보기 (아랫면이 위로)",
      rightSub: "큐브를 뒤집어 아랫면을 표시", centerView: "🔄 큐브 회전:", moveSlice: "🎯 행 / 열 이동:", up: "↑ 위", down: "↓ 아래",
      left: "← 왼쪽", right: "→ 오른쪽", selectedTile: "선택된 칸:", clickTile: "큐브 칸을 클릭하세요",
      moveCol: "열 이동:", moveRow: "행 이동:", undo: "↩ 실행 취소", moves: "회", day: "일", days: "일",
      timerReady: "⏸ 시작을 눌러 타이머를 시작하세요", timerRunning: "⏱ 진행 중 (24시간마다 +1일)",
      timerFinished: "🏁 완료 — 타이머 정지", colorOk: "🎨 색상 OK", colorPartial: (l) => `🎨 ${l}번 면 색상 OK`,
      colorNone: "🎨 면 색상 완료 없음", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} ${l}번 면 ${lb} 중복 없음 OK`, itemsNone: (ic, lb) => `${ic} 면 ${lb} 중복 없음 없음`,
      ringsOk: "🔄 행/링 OK", ringsPartial: (l) => `🔄 중복 없는 행: ${l} OK`,
      ringsNone: "🔄 중복 없는 행 없음", doneOk: "🏆 완료 OK", inProgress: "⏳ 진행 중",
      faces: ["1 · 위", "2 · 아래", "3 · 왼쪽", "4 · 오른쪽", "5 · 앞", "6 · 뒤"], topStar: () => `1 · ★ 위 `,
      themes: { frutas: "과일", tecnologia: "기술", animales: "동물", personajes: "캐릭터", navidad: "크리스마스", halloween: "할로윈", numeros: "숫자", romanos: "로마 숫자", matematicos: "수학 기호", griego: "그리스 문자" }
    },
    hi: {
      title: "🧊 रूबिक मैट्रिक्स 4×4", langLabel: "🌐 भाषा:", themeLabel: "थीम:", randomOption: "❓ यादृच्छिक", turnsSuffix: "चाल",
      scramble: "🔀 घुमाएँ", start: "▶ शुरू करें", reset: "♻ रीसेट करें", showViews: "👁 दृश्य दिखाएँ", hideViews: "👁 दृश्य छुपाएँ",
      showHelper: "🧊 सहायक क्यूब", hideHelper: "🧊 सहायक छुपाएँ", leftTitle: "🔄 छिपी हुई पार्श्व सतहें",
      leftSub: "सामने से न दिखने वाले 2 पीछे के हिस्से", rightTitle: "🔃 उल्टा दृश्य (नीचे ऊपर)",
      rightSub: "नीचे की सतह देखने के लिए उल्टा करें", centerView: "🔄 क्यूब घुमाएँ:", moveSlice: "🎯 पंक्ति / कॉलम:", up: "↑ ऊपर", down: "↓ नीचे",
      left: "← बाएँ", right: "→ दाएँ", selectedTile: "चयनित वर्ग:", clickTile: "किसी वर्ग पर क्लिक करें",
      moveCol: "कॉलम खिसकाएँ:", moveRow: "पंक्ति खिसकाएँ:", undo: "↩ पूर्ववत करें", moves: "चालें", day: "दिन", days: "दिन",
      timerReady: "⏸ टाइमर शुरू करने के लिए शुरू करें दबाएँ", timerRunning: "⏱ चल रहा है (हर 24 घंटे में +1 दिन)",
      timerFinished: "🏁 पूर्ण — टाइमर रुका", colorOk: "🎨 रंग ठीक", colorPartial: (l) => `🎨 सतह ${l} रंग ठीक`,
      colorNone: "🎨 सतह रंग: कोई नहीं", itemsOk: (ic, lb) => `${ic} ${lb} ठीक`,
      itemsPartial: (ic, lb, l) => `${ic} सतह ${l} पर ${lb} अलग-अलग ठीक`, itemsNone: (ic, lb) => `${ic} सतह पर ${lb}: कोई नहीं`,
      ringsOk: "🔄 पंक्तियाँ/रिंग ठीक", ringsPartial: (l) => `🔄 बिना दोहराव पंक्तियाँ: ${l} ठीक`,
      ringsNone: "🔄 बिना दोहराव पंक्तियाँ: कोई नहीं", doneOk: "🏆 पूर्ण ठीक", inProgress: "⏳ प्रगति पर",
      faces: ["1 · ऊपर", "2 · नीचे", "3 · बाएँ", "4 · दाएँ", "5 · आगे", "6 · पीछे"], topStar: () => `1 · ★ ऊपर `,
      themes: { frutas: "फल", tecnologia: "तकनीक", animales: "जानवर", personajes: "पात्र", navidad: "क्रिसमस", halloween: "हैलोवीन", numeros: "संख्याएँ", romanos: "रोमन", matematicos: "गणित चिह्न", griego: "यूनानी" }
    },
    bn: {
      title: "🧊 রুবিক ম্যাট্রিক্স 4×4", langLabel: "🌐 ভাষা:", themeLabel: "থিম:", randomOption: "❓ এলোমেলো", turnsSuffix: "ঘূর্ণন",
      scramble: "🔀 এলোমেলো করুন", start: "▶ শুরু", reset: "♻ রিসেট", showViews: "👁 ভিউ দেখান", hideViews: "👁 ভিউ লুকান",
      showHelper: "🧊 সহায়ক কিউব", hideHelper: "🧊 সহায়ক লুকান", leftTitle: "🔄 লুকানো পাশের তল",
      leftSub: "সামনে না দেখা পেছনের ২টি দিক", rightTitle: "🔃 উল্টানো দৃশ্য",
      rightSub: "নিচের তল দেখতে কিউব উল্টান", centerView: "🔄 কিউব ঘোরান:", moveSlice: "🎯 সারি / কলাম:", up: "↑ উপরে", down: "↓ নিচে",
      left: "← বামে", right: "→ ডানে", selectedTile: "নির্বাচিত ঘর:", clickTile: "একটি ঘরে ক্লিক করুন",
      moveCol: "কলাম সরান:", moveRow: "সারি সরান:", undo: "↩ পূর্বাবস্থা", moves: "চাল", day: "দিন", days: "দিন",
      timerReady: "⏸ সময় শুরু করতে শুরু চাপুন", timerRunning: "⏱ চলছে (প্রতি ২৪ ঘণ্টায় +১ দিন)",
      timerFinished: "🏁 সম্পন্ন — সময় বন্ধ", colorOk: "🎨 রঙ ঠিক আছে", colorPartial: (l) => `🎨 তল ${l} রঙ ঠিক`,
      colorNone: "🎨 তলের রঙ: কোনোটি নয়", itemsOk: (ic, lb) => `${ic} ${lb} ঠিক আছে`,
      itemsPartial: (ic, lb, l) => `${ic} তল ${l} এ ${lb} ভিন্ন ঠিক`, itemsNone: (ic, lb) => `${ic} তলে ${lb}: কোনোটি নয়`,
      ringsOk: "🔄 সারি/রিং ঠিক আছে", ringsPartial: (l) => `🔄 পুনরাবৃত্তিহীন সারি: ${l} ঠিক`,
      ringsNone: "🔄 পুনরাবৃত্তিহীন সারি: কোনোটি নয়", doneOk: "🏆 সম্পন্ন হয়েছে", inProgress: "⏳ চলছে",
      faces: ["1 · উপরে", "2 · নিচে", "3 · বামে", "4 · ডানে", "5 · সামনে", "6 · পেছনে"], topStar: () => `1 · ★ উপরে `,
      themes: { frutas: "ফল", tecnologia: "প্রযুক্তি", animales: "প্রাণী", personajes: "চরিত্র", navidad: "বড়দিন", halloween: "হ্যালোইন", numeros: "সংখ্যা", romanos: "রোমান", matematicos: "গণিত চিহ্ন", griego: "গ্রিক" }
    },
    tr: {
      title: "🧊 Rubik Matrisi 4×4", langLabel: "🌐 Dil:", themeLabel: "Tema:", randomOption: "❓ Rastgele", turnsSuffix: "hamle",
      scramble: "🔀 Karıştır", start: "▶ Başlat", reset: "♻ Sıfırla", showViews: "👁 Görünümler", hideViews: "👁 Gizle",
      showHelper: "🧊 Yardımcı Küpler", hideHelper: "🧊 Yardımcıyı Gizle", leftTitle: "🔄 Gizli Yan Yüzler",
      leftSub: "Önden görünmeyen 2 arka yüzü gösterir", rightTitle: "🔃 Ters Görünüm",
      rightSub: "Alt yüzü görmek için küpü çevirir", centerView: "🔄 Küpü Döndür:", moveSlice: "🎯 Satır / Sütun Taşı:", up: "↑ Yukarı", down: "↓ Aşağı",
      left: "← Sol", right: "→ Sağ", selectedTile: "Seçili Kare:", clickTile: "Bir kareye tıklayın",
      moveCol: "Sütunu Taşı:", moveRow: "Satırı Taşı:", undo: "↩ Geri Al", moves: "hamle", day: "gün", days: "gün",
      timerReady: "⏸ Süreyi başlatmak için Başlat'a basın", timerRunning: "⏱ Çalışıyor (her 24 saatte +1 gün)",
      timerFinished: "🏁 Tamamlandı — Süre durduruldu", colorOk: "🎨 Renk Tamam", colorPartial: (l) => `🎨 ${l}. yüz renkleri Tamam`,
      colorNone: "🎨 Yüz renkleri: hiçbiri değil", itemsOk: (ic, lb) => `${ic} ${lb} Tamam`,
      itemsPartial: (ic, lb, l) => `${ic} ${l}. yüzde ${lb} tekrarsız Tamam`, itemsNone: (ic, lb) => `${ic} Yüzde ${lb}: hiçbiri değil`,
      ringsOk: "🔄 Satırlar/Halkalar Tamam", ringsPartial: (l) => `🔄 Tekrarsız satırlar: ${l} Tamam`,
      ringsNone: "🔄 Tekrarsız satırlar: hiçbiri değil", doneOk: "🏆 Tamamlandı", inProgress: "⏳ Devam ediyor",
      faces: ["1 · Üst", "2 · Alt", "3 · Sol", "4 · Sağ", "5 · Ön", "6 · Arka"], topStar: () => `1 · ★ Üst `,
      themes: { frutas: "Meyveler", tecnologia: "Teknoloji", animales: "Hayvanlar", personajes: "Karakterler", navidad: "Yılbaşı", halloween: "Cadılar Bayramı", numeros: "Sayılar", romanos: "Romen", matematicos: "Semboller", griego: "Yunanca" }
    },
    vi: {
      title: "🧊 Ma Trận Rubik 4×4", langLabel: "🌐 Ngôn ngữ:", themeLabel: "Chủ đề:", randomOption: "❓ Ngẫu nhiên", turnsSuffix: "lượt",
      scramble: "🔀 Trộn", start: "▶ Bắt đầu", reset: "♻ Đặt lại", showViews: "👁 Hiện góc nhìn", hideViews: "👁 Ẩn góc nhìn",
      showHelper: "🧊 Khối hỗ trợ", hideHelper: "🧊 Ẩn hỗ trợ", leftTitle: "🔄 Mặt bên bị khuất",
      leftSub: "Hiển thị 2 mặt sau không thấy ở trước", rightTitle: "🔃 Góc nhìn đảo ngược",
      rightSub: "Lật ngược khối để xem mặt đáy", centerView: "🔄 Xoay Khối:", moveSlice: "🎯 Di chuyển Hàng / Cột:", up: "↑ Lên", down: "↓ Xuống",
      left: "← Trái", right: "→ Phải", selectedTile: "Ô đã chọn:", clickTile: "Nhấp vào một ô",
      moveCol: "Di chuyển cột:", moveRow: "Di chuyển hàng:", undo: "↩ Hoàn tác", moves: "bước", day: "ngày", days: "ngày",
      timerReady: "⏸ Nhấn Bắt đầu để chạy đồng hồ", timerRunning: "⏱ Đang chạy (mỗi 24 giờ +1 ngày)",
      timerFinished: "🏁 Hoàn tất — Đã dừng thời gian", colorOk: "🎨 Màu OK", colorPartial: (l) => `🎨 Màu mặt ${l} OK`,
      colorNone: "🎨 Màu mặt: chưa có", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} không trùng ở mặt ${l} OK`, itemsNone: (ic, lb) => `${ic} ${lb} không trùng ở mặt: chưa có`,
      ringsOk: "🔄 Hàng/Vòng OK", ringsPartial: (l) => `🔄 Hàng không trùng: ${l} OK`,
      ringsNone: "🔄 Hàng không trùng: chưa có", doneOk: "🏆 Hoàn tất OK", inProgress: "⏳ Đang tiến hành",
      faces: ["1 · Trên", "2 · Dưới", "3 · Trái", "4 · Phải", "5 · Trước", "6 · Sau"], topStar: () => `1 · ★ Trên `,
      themes: { frutas: "Trái cây", tecnologia: "Công nghệ", animales: "Động vật", personajes: "Nhân vật", navidad: "Giáng sinh", halloween: "Halloween", numeros: "Số", romanos: "La Mã", matematicos: "Ký hiệu", griego: "Hy Lạp" }
    },
    nl: {
      title: "🧊 Rubik Matrix 4×4", langLabel: "🌐 Taal:", themeLabel: "Thema:", randomOption: "❓ Willekeurig", turnsSuffix: "draaien",
      scramble: "🔀 Mengen", start: "▶ Start", reset: "♻ Reset", showViews: "👁 Weergaven", hideViews: "👁 Verberg weergaven",
      showHelper: "🧊 Hulpkubussen", hideHelper: "🧊 Verberg hulp", leftTitle: "🔄 Verborgen zijvlakken",
      leftSub: "Toont de 2 achterste zijden", rightTitle: "🔃 Omgekeerd aanzicht",
      rightSub: "Draait de kubus om voor de onderkant", centerView: "🔄 Kubus draaien:", moveSlice: "🎯 Rij / Kolom:", up: "↑ Omhoog", down: "↓ Omlaag",
      left: "← Links", right: "→ Rechts", selectedTile: "Geselecteerd vak:", clickTile: "Klik op een vak",
      moveCol: "Kolom:", moveRow: "Rij:", undo: "↩ Ongedaan maken", moves: "zetten", day: "dag", days: "dagen",
      timerReady: "⏸ Druk op Start om de tijd te starten", timerRunning: "⏱ Actief (elke 24u +1 dag)",
      timerFinished: "🏁 Voltooid — Tijd gestopt", colorOk: "🎨 Kleur OK", colorPartial: (l) => `🎨 Vlakkleuren ${l} OK`,
      colorNone: "🎨 Vlakkleuren: geen OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} Unieke ${lb} op vlak ${l} OK`, itemsNone: (ic, lb) => `${ic} Unieke ${lb} op vlak: geen OK`,
      ringsOk: "🔄 Rijen/Ringen OK", ringsPartial: (l) => `🔄 Rijen zonder herhaling: ${l} OK`,
      ringsNone: "🔄 Rijen zonder herhaling: geen OK", doneOk: "🏆 Voltooid OK", inProgress: "⏳ Bezig",
      faces: ["1 · Boven", "2 · Onder", "3 · Links", "4 · Rechts", "5 · Voor", "6 · Achter"], topStar: () => `1 · ★ Boven `,
      themes: { frutas: "Fruit", tecnologia: "Tech", animales: "Dieren", personajes: "Personages", navidad: "Kerst", halloween: "Halloween", numeros: "Nummers", romanos: "Romeins", matematicos: "Symbolen", griego: "Grieks" }
    },
    pl: {
      title: "🧊 Macierz Rubika 4×4", langLabel: "🌐 Język:", themeLabel: "Motyw:", randomOption: "❓ Losowo", turnsSuffix: "ruchów",
      scramble: "🔀 Pomieszaj", start: "▶ Start", reset: "♻ Resetuj", showViews: "👁 Widoki", hideViews: "👁 Ukryj widoki",
      showHelper: "🧊 Kostki pomocy", hideHelper: "🧊 Ukryj pomoc", leftTitle: "🔄 Ukryte ściany boczne",
      leftSub: "Pokazuje 2 tylne ściany", rightTitle: "🔃 Widok odwrócony",
      rightSub: "Obraca kostkę, by pokazać spód", centerView: "🔄 Obróć kostkę:", moveSlice: "🎯 Wiersz / Kolumna:", up: "↑ Góra", down: "↓ Dół",
      left: "← Lewo", right: "→ Prawo", selectedTile: "Wybrane pole:", clickTile: "Kliknij pole kostki",
      moveCol: "Kolumna:", moveRow: "Wiersz:", undo: "↩ Cofnij", moves: "ruchów", day: "dzień", days: "dni",
      timerReady: "⏸ Naciśnij Start, aby uruchomić czas", timerRunning: "⏱ W toku (co 24h +1 dzień)",
      timerFinished: "🏁 Ukończono — Czas zatrzymany", colorOk: "🎨 Kolor OK", colorPartial: (l) => `🎨 Kolory ściany ${l} OK`,
      colorNone: "🎨 Kolory ściany: brak OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} Unikalne ${lb} na ścianie ${l} OK`, itemsNone: (ic, lb) => `${ic} Unikalne ${lb} na ścianie: brak OK`,
      ringsOk: "🔄 Rzędy/Pierścienie OK", ringsPartial: (l) => `🔄 Rzędy bez powtórzeń: ${l} OK`,
      ringsNone: "🔄 Rzędy bez powtórzeń: brak OK", doneOk: "🏆 Ukończono OK", inProgress: "⏳ W trakcie",
      faces: ["1 · Góra", "2 · Dół", "3 · Lewo", "4 · Prawo", "5 · Przód", "6 · Tył"], topStar: () => `1 · ★ Góra `,
      themes: { frutas: "Owoce", tecnologia: "Technologia", animales: "Zwierzęta", personajes: "Postacie", navidad: "Boże Narodzenie", halloween: "Halloween", numeros: "Liczby", romanos: "Rzymskie", matematicos: "Symbole", griego: "Grecki" }
    },
    sv: {
      title: "🧊 Rubik-matris 4×4", langLabel: "🌐 Språk:", themeLabel: "Tema:", randomOption: "❓ Slumpmässig", turnsSuffix: "drag",
      scramble: "🔀 Blanda", start: "▶ Starta", reset: "♻ Återställ", showViews: "👁 Visa vyer", hideViews: "👁 Dölj vyer",
      showHelper: "🧊 Hjälpkuber", hideHelper: "🧊 Dölj hjälp", leftTitle: "🔄 Dolda sidoytor",
      leftSub: "Visar de 2 bakre sidorna", rightTitle: "🔃 Inverterad vy",
      rightSub: "Vänder kuben upp och ned", centerView: "🔄 Rotera kub:", moveSlice: "🎯 Rad / Kolumn:", up: "↑ Upp", down: "↓ Ner",
      left: "← Vänster", right: "→ Höger", selectedTile: "Vald ruta:", clickTile: "Klicka på en ruta",
      moveCol: "Kolumn:", moveRow: "Rad:", undo: "↩ Ångra", moves: "drag", day: "dag", days: "dagar",
      timerReady: "⏸ Tryck Starta för att starta tiden", timerRunning: "⏱ Igång (var 24:e timme +1 dag)",
      timerFinished: "🏁 Klart — Tiden stoppad", colorOk: "🎨 Färg OK", colorPartial: (l) => `🎨 Ytfärger ${l} OK`,
      colorNone: "🎨 Ytfärger: inga OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} Unika ${lb} på yta ${l} OK`, itemsNone: (ic, lb) => `${ic} Unika ${lb} på yta: inga OK`,
      ringsOk: "🔄 Rader/Ringar OK", ringsPartial: (l) => `🔄 Rader utan upprepning: ${l} OK`,
      ringsNone: "🔄 Rader utan upprepning: inga OK", doneOk: "🏆 Klart OK", inProgress: "⏳ Pågår",
      faces: ["1 · Upp", "2 · Ner", "3 · Vänster", "4 · Höger", "5 · Fram", "6 · Bak"], topStar: () => `1 · ★ Upp `,
      themes: { frutas: "Frukter", tecnologia: "Teknik", animales: "Djur", personajes: "Karaktärer", navidad: "Jul", halloween: "Halloween", numeros: "Siffror", romanos: "Romerska", matematicos: "Symboler", griego: "Grekiska" }
    },
    fa: {
      title: "🧊 ماتریس روبیک ۴×۴", langLabel: "🌐 زبان:", themeLabel: "موضوع:", randomOption: "❓ تصادفی", turnsSuffix: "حرکت",
      scramble: "🔀 به هم زدن", start: "▶ شروع", reset: "♻ بازنشانی", showViews: "👁 نمایش نماها", hideViews: "👁 پنهان کردن",
      showHelper: "🧊 مکعب‌های راهنما", hideHelper: "🧊 پنهان کردن راهنما", leftTitle: "🔄 وجه‌های جانبی پنهان",
      leftSub: "نمایش ۲ وجه پشتی پنهان", rightTitle: "🔃 نمای وارونه",
      rightSub: "برگرداندن مکعب برای دیدن پایین", centerView: "🔄 چرخش مکعب:", moveSlice: "🎯 حرکت ردیف / ستون:", up: "↑ بالا", down: "↓ پایین",
      left: "← چپ", right: "→ راست", selectedTile: "خانه انتخاب‌شده:", clickTile: "روی یک خانه کلیک کنید",
      moveCol: "ستون:", moveRow: "ردیف:", undo: "↩ واگرد", moves: "حرکت", day: "روز", days: "روز",
      timerReady: "⏸ برای شروع زمان، شروع را بزنید", timerRunning: "⏱ در حال اجرا (هر ۲۴ ساعت +۱ روز)",
      timerFinished: "🏁 تکمیل شد — زمان متوقف شد", colorOk: "🎨 رنگ تایید", colorPartial: (l) => `🎨 رنگ وجه ${l} تایید`,
      colorNone: "🎨 رنگ وجه: هیچ‌کدام", itemsOk: (ic, lb) => `${ic} ${lb} تایید`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} یکتا در وجه ${l} تایید`, itemsNone: (ic, lb) => `${ic} ${lb} یکتا در وجه: هیچ‌کدام`,
      ringsOk: "🔄 ردیف‌ها/حلقه‌ها تایید", ringsPartial: (l) => `🔄 ردیف‌های بدون تکرار: ${l} تایید`,
      ringsNone: "🔄 ردیف‌های بدون تکرار: هیچ‌کدام", doneOk: "🏆 تکمیل شد", inProgress: "⏳ در حال انجام",
      faces: ["1 · بالا", "2 · پایین", "3 · چپ", "4 · راست", "5 · جلو", "6 · عقب"], topStar: () => `1 · ★ بالا `,
      themes: { frutas: "میوه‌ها", tecnologia: "فناوری", animales: "حیوانات", personajes: "شخصیت‌ها", navidad: "کریسمس", halloween: "هالووین", numeros: "اعداد", romanos: "رومی", matematicos: "نمادها", griego: "یونانی" }
    },
    th: {
      title: "🧊 เมทริกซ์รูบิค 4×4", langLabel: "🌐 ภาษา:", themeLabel: "ธีม:", randomOption: "❓ สุ่ม", turnsSuffix: "ครั้ง",
      scramble: "🔀 สลับ", start: "▶ เริ่ม", reset: "♻ รีเซ็ต", showViews: "👁 แสดงมุมมอง", hideViews: "👁 ซ่อนมุมมอง",
      showHelper: "🧊 กล่องช่วยดู", hideHelper: "🧊 ซ่อนกล่องช่วยดู", leftTitle: "🔄 ด้านข้างที่ซ่อนอยู่",
      leftSub: "แสดง 2 ด้านหลังที่มองไม่เห็น", rightTitle: "🔃 มุมมองกลับหัว",
      rightSub: "พลิกรูบิคเพื่อดูด้านล่าง", centerView: "🔄 หมุนลูกบาศก์:", moveSlice: "🎯 เลื่อนแถว / คอลัมน์:", up: "↑ ขึ้น", down: "↓ ลง",
      left: "← ซ้าย", right: "→ ขวา", selectedTile: "ช่องที่เลือก:", clickTile: "คลิกที่ช่องรูบิค",
      moveCol: "เลื่อนคอลัมน์:", moveRow: "เลื่อนแถว:", undo: "↩ เลิกทำ", moves: "ครั้ง", day: "วัน", days: "วัน",
      timerReady: "⏸ กด เริ่ม เพื่อเริ่มจับเวลา", timerRunning: "⏱ กำลังจับเวลา (ทุก 24 ชม. +1 วัน)",
      timerFinished: "🏁 สำเร็จ — หยุดเวลาแล้ว", colorOk: "🎨 สีครบถ้วน", colorPartial: (l) => `🎨 สีหน้า ${l} ครบถ้วน`,
      colorNone: "🎨 สีหน้า: ยังไม่มี", itemsOk: (ic, lb) => `${ic} ${lb} ครบถ้วน`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} ไม่ซ้ำบนหน้า ${l} ครบถ้วน`, itemsNone: (ic, lb) => `${ic} ${lb} ไม่ซ้ำบนหน้า: ยังไม่มี`,
      ringsOk: "🔄 แถว/วงแหวน ครบถ้วน", ringsPartial: (l) => `🔄 แถวไม่ซ้ำ: ${l} ครบถ้วน`,
      ringsNone: "🔄 แถวไม่ซ้ำ: ยังไม่มี", doneOk: "🏆 สำเร็จเรียบร้อย", inProgress: "⏳ กำลังดำเนินการ",
      faces: ["1 · ด้านบน", "2 · ด้านล่าง", "3 · ด้านซ้าย", "4 · ด้านขวา", "5 · ด้านหน้า", "6 · ด้านหลัง"], topStar: () => `1 · ★ ด้านบน `,
      themes: { frutas: "ผลไม้", tecnologia: "เทคโนโลยี", animales: "สัตว์", personajes: "ตัวละคร", navidad: "คริสต์มาส", halloween: "ฮาโลวีน", numeros: "ตัวเลข", romanos: "เลขโรมัน", matematicos: "สัญลักษณ์", griego: "กรีก" }
    },
    id: {
      title: "🧊 Matriks Rubik 4×4", langLabel: "🌐 Bahasa:", themeLabel: "Tema:", randomOption: "❓ Acak", turnsSuffix: "putaran",
      scramble: "🔀 Acak", start: "▶ Mulai", reset: "♻ Atur Ulang", showViews: "👁 Tampilan", hideViews: "👁 Sembunyikan",
      showHelper: "🧊 Kubus Bantu", hideHelper: "🧊 Sembunyikan Bantu", leftTitle: "🔄 Sisi Samping Tersembunyi",
      leftSub: "Menampilkan 2 sisi belakang", rightTitle: "🔃 Tampilan Terbalik",
      rightSub: "Membalik kubus untuk melihat bawah", centerView: "🔄 Putar Kubus:", moveSlice: "🎯 Geser Baris / Kolom:", up: "↑ Atas", down: "↓ Bawah",
      left: "← Kiri", right: "→ Kanan", selectedTile: "Kotak terpilih:", clickTile: "Klik kotak kubus",
      moveCol: "Geser Kolom:", moveRow: "Geser Baris:", undo: "↩ Urungkan", moves: "langkah", day: "hari", days: "hari",
      timerReady: "⏸ Tekan Mulai untuk memulai waktu", timerRunning: "⏱ Berjalan (tiap 24 jam +1 hari)",
      timerFinished: "🏁 Selesai — Waktu dihentikan", colorOk: "🎨 Warna OK", colorPartial: (l) => `🎨 Warna sisi ${l} OK`,
      colorNone: "🎨 Warna sisi: belum ada", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} unik di sisi ${l} OK`, itemsNone: (ic, lb) => `${ic} ${lb} unik di sisi: belum ada`,
      ringsOk: "🔄 Baris/Cincin OK", ringsPartial: (l) => `🔄 Baris tanpa ulang: ${l} OK`,
      ringsNone: "🔄 Baris tanpa ulang: belum ada", doneOk: "🏆 Selesai OK", inProgress: "⏳ Berlangsung",
      faces: ["1 · Atas", "2 · Bawah", "3 · Kiri", "4 · Kanan", "5 · Depan", "6 · Belakang"], topStar: () => `1 · ★ Atas `,
      themes: { frutas: "Buah", tecnologia: "Teknologi", animales: "Hewan", personajes: "Karakter", navidad: "Natal", halloween: "Halloween", numeros: "Angka", romanos: "Romawi", matematicos: "Simbol", griego: "Yunani" }
    },
    uk: {
      title: "🧊 Матриця Рубіка 4×4", langLabel: "🌐 Мова:", themeLabel: "Тема:", randomOption: "❓ Випадково", turnsSuffix: "поворотів",
      scramble: "🔀 Перемішати", start: "▶ Старт", reset: "♻ Скинути", showViews: "👁 Види", hideViews: "👁 Сховати види",
      showHelper: "🧊 Допоміжні куби", hideHelper: "🧊 Сховати допомогу", leftTitle: "🔄 Приховані бічні грані",
      leftSub: "Показує 2 задні сторони", rightTitle: "🔃 Перевернутий вигляд",
      rightSub: "Перевертає куб для перегляду низу", centerView: "🔄 Обертати куб:", moveSlice: "🎯 Рядок / Стовпець:", up: "↑ Вгору", down: "↓ Вниз",
      left: "← Вліво", right: "→ Вправо", selectedTile: "Обрана клітинка:", clickTile: "Натисніть на клітинку",
      moveCol: "Стовпець:", moveRow: "Рядок:", undo: "↩ Скасувати", moves: "ходів", day: "день", days: "днів",
      timerReady: "⏸ Натисніть Старт для запуску таймера", timerRunning: "⏱ Триває (кожні 24 год +1 день)",
      timerFinished: "🏁 Завершено — Таймер зупинено", colorOk: "🎨 Колір OK", colorPartial: (l) => `🎨 Кольори грані ${l} OK`,
      colorNone: "🎨 Кольори грані: немає OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} Унікальні ${lb} на грані ${l} OK`, itemsNone: (ic, lb) => `${ic} Унікальні ${lb} на грані: немає OK`,
      ringsOk: "🔄 Ряди/Кільця OK", ringsPartial: (l) => `🔄 Ряди без повторів: ${l} OK`,
      ringsNone: "🔄 Ряди без повторів: немає OK", doneOk: "🏆 Завершено OK", inProgress: "⏳ У процесі",
      faces: ["1 · Верх", "2 · Низ", "3 · Ліво", "4 · Право", "5 · Перед", "6 · Зад"], topStar: () => `1 · ★ Верх `,
      themes: { frutas: "Фрукти", tecnologia: "Технології", animales: "Тварини", personajes: "Персонажі", navidad: "Різдво", halloween: "Хелловін", numeros: "Числа", romanos: "Римські", matematicos: "Символи", griego: "Грецька" }
    },
    el: {
      title: "🧊 Μήτρα Ρούμπικ 4×4", langLabel: "🌐 Γλώσσα:", themeLabel: "Θέμα:", randomOption: "❓ Τυχαίο", turnsSuffix: "στροφές",
      scramble: "🔀 Ανακάτεμα", start: "▶ Έναρξη", reset: "♻ Επαναφορά", showViews: "👁 Προβολές", hideViews: "👁 Απόκρυψη",
      showHelper: "🧊 Βοηθητικοί κύβοι", hideHelper: "🧊 Απόκρυψη βοήθειας", leftTitle: "🔄 Κρυφές πλευρικές όψεις",
      leftSub: "Εμφανίζει τις 2 πίσω πλευρές", rightTitle: "🔃 Ανεστραμμένη όψη",
      rightSub: "Αναποδογυρίζει τον κύβο", centerView: "🔄 Περιστροφή κύβου:", moveSlice: "🎯 Γραμμή / Στήλη:", up: "↑ Πάνω", down: "↓ Κάτω",
      left: "← Αριστερά", right: "→ Δεξιά", selectedTile: "Επιλεγμένο τετράγωνο:", clickTile: "Κάντε κλικ σε τετράγωνο",
      moveCol: "Στήλη:", moveRow: "Γραμμή:", undo: "↩ Αναίρεση", moves: "κινήσεις", day: "ημέρα", days: "ημέρες",
      timerReady: "⏸ Πατήστε Έναρξη για τον χρονοδιακόπτη", timerRunning: "⏱ Σε εξέλιξη (κάθε 24ω +1 ημέρα)",
      timerFinished: "🏁 Ολοκληρώθηκε — Διακοπή χρόνου", colorOk: "🎨 Χρώμα OK", colorPartial: (l) => `🎨 Χρώματα όψης ${l} OK`,
      colorNone: "🎨 Χρώματα όψης: κανένα OK", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} Μοναδικά ${lb} στην όψη ${l} OK`, itemsNone: (ic, lb) => `${ic} Μοναδικά ${lb} στην όψη: κανένα OK`,
      ringsOk: "🔄 Σειρές/Δακτύλιοι OK", ringsPartial: (l) => `🔄 Σειρές χωρίς επανάληψη: ${l} OK`,
      ringsNone: "🔄 Σειρές χωρίς επανάληψη: καμία OK", doneOk: "🏆 Ολοκληρώθηκε OK", inProgress: "⏳ Σε εξέλιξη",
      faces: ["1 · Πάνω", "2 · Κάτω", "3 · Αριστερά", "4 · Δεξιά", "5 · Μπροστά", "6 · Πίσω"], topStar: () => `1 · ★ Πάνω `,
      themes: { frutas: "Φρούτα", tecnologia: "Τεχνολογία", animales: "Ζώα", personajes: "Χαρακτήρες", navidad: "Χριστούγεννα", halloween: "Απόκριες", numeros: "Αριθμοί", romanos: "Ρωμαϊκά", matematicos: "Σύμβολα", griego: "Ελληνικά" }
    },
    he: {
      title: "🧊 מטריצת רוביק 4×4", langLabel: "🌐 שפה:", themeLabel: "ערכת נושא:", randomOption: "❓ אקראי", turnsSuffix: "סיבובים",
      scramble: "🔀 ערבוב", start: "▶ התחל", reset: "♻ איפוס", showViews: "👁 הצג תצוגות", hideViews: "👁 הסתר תצוגות",
      showHelper: "🧊 קוביות עזר", hideHelper: "🧊 הסתר עזר", leftTitle: "🔄 פאות צד מוסתרות",
      leftSub: "מציג 2 צדדים אחוריים", rightTitle: "🔃 תצוגה הפוכה",
      rightSub: "הופך את הקובייה להצגת התחתית", centerView: "🔄 סובב קובייה:", moveSlice: "🎯 הזז שורה / עמודה:", up: "↑ למעלה", down: "↓ למטה",
      left: "← שמאלה", right: "→ ימינה", selectedTile: "משבצת נבחרת:", clickTile: "לחץ על משבצת",
      moveCol: "עמודה:", moveRow: "שורה:", undo: "↩ בטל", moves: "מהלכים", day: "יום", days: "ימים",
      timerReady: "⏸ לחץ התחל להפעלת השעון", timerRunning: "⏱ פועל (כל 24 שעות +1 יום)",
      timerFinished: "🏁 הושלם — השעון נעצר", colorOk: "🎨 צבע תקין", colorPartial: (l) => `🎨 צבעי פאה ${l} תקינים`,
      colorNone: "🎨 צבעי פאה: אין", itemsOk: (ic, lb) => `${ic} ${lb} תקין`,
      itemsPartial: (ic, lb, l) => `${ic} ${lb} ייחודיים בפאה ${l} תקין`, itemsNone: (ic, lb) => `${ic} ${lb} ייחודיים בפאה: אין`,
      ringsOk: "🔄 שורות/טבעות תקין", ringsPartial: (l) => `🔄 שורות ללא כפילות: ${l} תקין`,
      ringsNone: "🔄 שורות ללא כפילות: אין", doneOk: "🏆 הושלם בהצלחה", inProgress: "⏳ בתהליך",
      faces: ["1 · עליון", "2 · תחתון", "3 · שמאל", "4 · ימין", "5 · קדמי", "6 · אחורי"], topStar: () => `1 · ★ עליון `,
      themes: { frutas: "פירות", tecnologia: "טכנולוגיה", animales: "חיות", personajes: "דמויות", navidad: "חג המולד", halloween: "ליל כל הקדושים", numeros: "מספרים", romanos: "רומיות", matematicos: "סמלים", griego: "יוונית" }
    },
    tl: {
      title: "🧊 Rubik Matrix 4×4", langLabel: "🌐 Wika:", themeLabel: "Tema:", randomOption: "❓ Random", turnsSuffix: "ikot",
      scramble: "🔀 Bal balasahin", start: "▶ Simulan", reset: "♻ I-reset", showViews: "👁 Ipakita ang views", hideViews: "👁 Itago ang views",
      showHelper: "🧊 Tulong na cube", hideHelper: "🧊 Itago ang tulong", leftTitle: "🔄 Nakatagong gilid",
      leftSub: "Ipinapakita ang 2 likurang gilid", rightTitle: "🔃 Baligtad na tingin",
      rightSub: "Binabaligtad ang cube para sa ibaba", centerView: "🔄 Ikutin ang Cube:", moveSlice: "🎯 Igalaw Hanay / Kolum:", up: "↑ Taas", down: "↓ Baba",
      left: "← Kaliwa", right: "→ Kanan", selectedTile: "Napiling parisukat:", clickTile: "I-click ang parisukat",
      moveCol: "Column:", moveRow: "Row:", undo: "↩ I-undo", moves: "galaw", day: "araw", days: "araw",
      timerReady: "⏸ Pindutin ang Simulan para mag-timer", timerRunning: "⏱ Tumatakbo (bawat 24h +1 araw)",
      timerFinished: "🏁 Tapos na — Huminto ang timer", colorOk: "🎨 Kulay OK", colorPartial: (l) => `🎨 Kulay ng mukha ${l} OK`,
      colorNone: "🎨 Kulay ng mukha: wala pa", itemsOk: (ic, lb) => `${ic} ${lb} OK`,
      itemsPartial: (ic, lb, l) => `${ic} Natatanging ${lb} sa mukha ${l} OK`, itemsNone: (ic, lb) => `${ic} Natatanging ${lb} sa mukha: wala pa`,
      ringsOk: "🔄 Hanay/Ring OK", ringsPartial: (l) => `🔄 Hanay na hindi nauulit: ${l} OK`,
      ringsNone: "🔄 Hanay na hindi nauulit: wala pa", doneOk: "🏆 Tapos na OK", inProgress: "⏳ Isinasagawa",
      faces: ["1 · Itaas", "2 · Ibaba", "3 · Kaliwa", "4 · Kanan", "5 · Harap", "6 · Likod"], topStar: () => `1 · ★ Itaas `,
      themes: { frutas: "Prutas", tecnologia: "Teknolohiya", animales: "Hayop", personajes: "Tauhan", navidad: "Pasko", halloween: "Halloween", numeros: "Numero", romanos: "Romano", matematicos: "Simbolo", griego: "Griyego" }
    }
  };

  const I18N = { ...LANG_PACKS };
  for (const [code, pack] of Object.entries(POPULAR_20_LANGS)) {
    I18N[code] = {
      ...LANG_PACKS.en,
      ...pack,
      themes: { ...LANG_PACKS.en.themes, ...(pack.themes || {}) }
    };
  }


  const EXTRA_LANG_STRINGS = {
    de: {
      langLabel: '🌐 Sprache:',
      winTitle: 'Du hast das Spiel erfolgreich abgeschlossen!',
      winPlayAgain: '♻ Nochmal spielen',
      winMovesText: (n) => `Abgeschlossen in ${n} ${n === 1 ? 'Zug' : 'Zügen'}`,
      winClose: 'Schließen',
      helpTitle: 'Spielanleitung',
      helpClose: 'Verstanden',
      helpPoints: ['Klicke auf ein beliebiges Feld des Würfels, um es auszuwählen (das gewählte Feld bleibt rot markiert).', 'Bei ausgewähltem Feld kannst du mit W/A/S/D, den Pfeiltasten oder den 4 farbigen Buttons unten (↑ Hoch blau, ↓ Runter lila, ← Links grün, → Rechts orange) die Zeile oder Spalte bewegen.', 'Klicke erneut auf das Feld oder außerhalb des Würfels, um die Auswahl aufzuheben und die Würfelansicht mit den Pfeiltasten oder Ansichtsbuttons zu drehen.', 'Über die obere Leiste wechselst du Themen, mischst den Würfel, blendest Ansichten oder Hilfswürfel ein/aus, machst bis zu 5 Züge rückgängig und verfolgst die Zeit bis alles passt.']
    },
    it: {
      langLabel: '🌐 Lingua:',
      winTitle: 'Hai completato il gioco con successo!',
      winPlayAgain: '♻ Gioca ancora',
      winMovesText: (n) => `Completato in ${n} ${n === 1 ? 'mossa' : 'mosse'}`,
      winClose: 'Chiudi',
      helpTitle: 'Come si gioca',
      helpClose: 'Capito',
      helpPoints: ['Clicca su una casella del cubo per selezionarla (la casella selezionata resta evidenziata in rosso).', 'Con una casella selezionata, usa W/A/S/D, le frecce o i 4 pulsanti colorati in basso (↑ Su blu, ↓ Giù viola, ← Sinistra verde, → Destra arancione) per muovere riga o colonna.', 'Clicca di nuovo sulla casella selezionata o fuori dal cubo per deselezionarla e ruotare la vista con frecce o pulsanti vista.', 'Dalla barra in alto puoi cambiare tema, mescolare, mostrare/nascondere viste o cubi di aiuto, annullare fino a 5 mosse e seguire il cronometro fino al completamento.']
    },
    zh: {
      langLabel: '🌐 语言:',
      winTitle: '你已成功完成游戏！',
      winPlayAgain: '♻ 再玩一次',
      winMovesText: (n) => `共 ${n} 步完成`,
      winClose: '关闭',
      helpTitle: '玩法说明',
      helpClose: '知道了',
      helpPoints: ['点击魔方上的任意色块将其选中（选中的色块会保持红色高亮）。', '选中色块后，使用 W/A/S/D、方向键或底部 4 个彩色按钮（↑ 上蓝色、↓ 下紫色、← 左绿色、→ 右橙色）移动所在行或列。', '再次点击已选色块或点击魔方外部可取消选中，之后可用方向键或视角按钮旋转魔方视角。', '使用顶部栏切换主题、打乱、显示/隐藏视图或辅助方块、撤销最多 5 步，并查看计时器直至全部完成。']
    },
    fr: {
      langLabel: '🌐 Langue:',
      winTitle: 'Vous avez terminé le jeu avec succès !',
      winPlayAgain: '♻ Rejouer',
      winMovesText: (n) => `Terminé en ${n} ${n === 1 ? 'coup' : 'coups'}`,
      winClose: 'Fermer',
      helpTitle: 'Comment jouer',
      helpClose: 'Compris',
      helpPoints: ['Cliquez sur une case du cube pour la sélectionner (la case sélectionnée reste mise en surbrillance en rouge).', 'Avec une case sélectionnée, utilisez W/A/S/D, les flèches ou les 4 boutons colorés en bas (↑ Haut bleu, ↓ Bas violet, ← Gauche vert, → Droite orange) pour déplacer sa ligne ou colonne.', 'Cliquez à nouveau sur la case sélectionnée ou en dehors du cube pour désélectionner et pivoter la vue avec les flèches ou les boutons de vue.', "Utilisez la barre supérieure pour changer de thème, mélanger, afficher/masquer les vues ou cubes d'aide, annuler jusqu'à 5 coups et suivre le chrono jusqu'à la réussite."]
    },
    pt: {
      langLabel: '🌐 Idioma:',
      winTitle: 'Você concluiu o jogo com sucesso!',
      winPlayAgain: '♻ Jogar novamente',
      winMovesText: (n) => `Concluído em ${n} ${n === 1 ? 'movimento' : 'movimentos'}`,
      winClose: 'Fechar',
      helpTitle: 'Como jogar',
      helpClose: 'Entendi',
      helpPoints: ['Clique em qualquer quadrado do cubo para selecioná-lo (a peça selecionada fica destacada em vermelho).', 'Com uma peça selecionada, use W/A/S/D, as setas ou os 4 botões coloridos na barra inferior (↑ Cima azul, ↓ Baixo roxo, ← Esq verde, → Dir laranja) para mover linha ou coluna.', 'Clique novamente na peça selecionada ou fora do cubo para desmarcar e girar a vista com as setas ou botões de visão.', 'Use a barra superior para trocar temas, embaralhar, alternar vistas ou cubos de ajuda, desfazer até 5 movimentos e acompanhar o cronômetro até concluir.']
    },
    ar: {
      langLabel: '🌐 اللغة:',
      winTitle: 'لقد أكملت اللعبة بنجاح!',
      winPlayAgain: '♻ العب مرة أخرى',
      winMovesText: (n) => `اكتمل في ${n} ${n === 1 ? 'حركة' : 'حركات'}`,
      winClose: 'إغلاق',
      helpTitle: 'كيفية اللعب',
      helpClose: 'فهمت',
      helpPoints: ['انقر على أي مربع في المكعب لتحديده (يبقى المربع المحدد مظللاً بالأحمر).', 'عند تحديد مربع، استخدم W/A/S/D أو الأسهم أو الأزرار الملونة الأربعة في الأسفل (↑ أعلى أزرق، ↓ أسفل بنفسجي، ← يسار أخضر، → يمين برتقالي) لتحريك الصف أو العمود.', 'انقر مرة أخرى على المربع المحدد أو خارج المكعب لإلغاء التحديد وتدوير العرض عبر الأسهم أو أزرار العرض.', 'استخدم الشريط العلوي لتغيير السمة أو الخلط أو إظهار/إخفاء المناظر والمكعبات المساعدة والتراجع حتى 5 حركات ومتابعة المؤقت حتى الاكتمال.']
    },
    ru: {
      langLabel: '🌐 Язык:',
      winTitle: 'Вы успешно прошли игру!',
      winPlayAgain: '♻ Играть снова',
      winMovesText: (n) => `Завершено за ${n} ${n === 1 ? 'ход' : 'ходов'}`,
      winClose: 'Закрыть',
      helpTitle: 'Как играть',
      helpClose: 'Понятно',
      helpPoints: ['Нажмите на любой квадрат куба, чтобы выбрать его (выбранный квадрат подсвечивается красным).', 'При выбранном квадрате используйте W/A/S/D, стрелки или 4 цветные кнопки снизу (↑ Вверх синий, ↓ Вниз фиолетовый, ← Влево зелёный, → Вправо оранжевый) для сдвига строки или столбца.', 'Нажмите на выбранный квадрат снова или вне куба, чтобы снять выбор и поворачивать вид стрелками или кнопками вида.', 'В верхней панели можно менять тему, перемешивать, показывать/скрывать виды и подсказки, отменять до 5 ходов и следить за таймером до победы.']
    },
    ja: {
      langLabel: '🌐 言語:',
      winTitle: 'ゲームを正常にクリアしました！',
      winPlayAgain: '♻ もう一度遊ぶ',
      winMovesText: (n) => `${n}手でクリア`,
      winClose: '閉じる',
      helpTitle: '遊び方',
      helpClose: '了解',
      helpPoints: ['キューブのマスをクリックして選択します（選択中のマスは赤色で強調表示されます）。', 'マス選択中に W/A/S/D、矢印キー、または下部の4色ボタン（↑ 上：青、↓ 下：紫、← 左：緑、→ 右：橙）で行や列を動かします。', '選択中のマスを再度クリックするかキューブの外をクリックすると選択解除され、矢印キーや視点ボタンで視点を回転できます。', '上部バーからテーマ変更、シャッフル、ビューや補助キューブの表示切替、最大5手の取り消し、タイマー確認ができます。']
    },
    ko: {
      langLabel: '🌐 언어:',
      winTitle: '게임을 성공적으로 완료했습니다!',
      winPlayAgain: '♻ 다시 하기',
      winMovesText: (n) => `${n}회 이동으로 완료`,
      winClose: '닫기',
      helpTitle: '게임 방법',
      helpClose: '확인',
      helpPoints: ['큐브의 칸을 클릭해 선택하세요(선택한 칸은 빨간색으로 표시됩니다).', '칸을 선택한 상태에서 W/A/S/D, 방향키 또는 아래 4가지 색상 버튼(↑ 위 파랑, ↓ 아래 보라, ← 왼쪽 초록, → 오른쪽 주황)으로 행이나 열을 이동하세요.', '선택한 칸을 다시 클릭하거나 큐브 바깥을 클릭해 선택을 해제하고 방향키나 보기 버튼으로 시점을 회전하세요.', '상단 바에서 테마 변경, 섞기, 보기/보조 큐브 전환, 최대 5회 실행 취소 및 타이머 확인이 가능합니다.']
    },
    hi: {
      langLabel: '🌐 भाषा:',
      winTitle: 'आपने खेल सफलतापूर्वक पूरा कर लिया है!',
      winPlayAgain: '♻ फिर से खेलें',
      winMovesText: (n) => `${n} ${n === 1 ? 'चाल' : 'चालों'} में पूरा किया गया`,
      winClose: 'बंद करें',
      helpTitle: 'कैसे खेलें',
      helpClose: 'समझ गया',
      helpPoints: ['चुनने के लिए क्यूब के किसी भी वर्ग पर क्लिक करें (चयनित वर्ग लाल रंग में दिखता है)।', 'वर्ग चुनने पर पंक्ति या कॉलम खिसकाने के लिए W/A/S/D, तीर कुंजियों या नीचे के 4 रंगीन बटनों (↑ ऊपर नीला, ↓ नीचे बैंगनी, ← बाएँ हरा, → दाएँ नारंगी) का उपयोग करें।', 'चयन हटाने के लिए उसी वर्ग या क्यूब के बाहर क्लिक करें और तीर कुंजियों या दृश्य बटनों से क्यूब घुमाएँ।', 'ऊपरी पट्टी से थीम बदलें, घुमाएँ, दृश्य या सहायक क्यूब दिखाएँ/छुपाएँ, 5 चालें पूर्ववत करें और टाइमर देखें।']
    },
    bn: {
      langLabel: '🌐 ভাষা:',
      winTitle: 'আপনি সফলভাবে গেমটি সম্পন্ন করেছেন!',
      winPlayAgain: '♻ আবার খেলুন',
      winMovesText: (n) => `${n} চালে সম্পন্ন হয়েছে`,
      winClose: 'বন্ধ করুন',
      helpTitle: 'কীভাবে খেলবেন',
      helpClose: 'বুঝেছি',
      helpPoints: ['নির্বাচন করতে কিউবের যেকোনো ঘরে ক্লিক করুন (নির্বাচিত ঘরটি লাল রঙে হাইলাইট থাকে)।', 'ঘর নির্বাচিত থাকলে সারি বা কলাম সরাতে W/A/S/D, অ্যারো কী বা নিচের ৪টি রঙিন বোতাম (↑ উপরে নীল, ↓ নিচে বেগুনি, ← বামে সবুজ, → ডানে কমলা) ব্যবহার করুন।', 'নির্বাচন বাতিল করতে একই ঘরে বা কিউবের বাইরে ক্লিক করুন এবং অ্যারো কী বা ভিউ বোতাম দিয়ে কিউব ঘোরান।', 'উপরের বার থেকে থিম বদলান, এলোমেলো করুন, ভিউ বা সহায়ক কিউব দেখান/লুকান, সর্বোচ্চ ৫টি চাল পূর্বাবস্থায় ফেরান এবং টাইমার দেখুন।']
    },
    tr: {
      langLabel: '🌐 Dil:',
      winTitle: 'Oyunu başarıyla tamamladınız!',
      winPlayAgain: '♻ Tekrar Oyna',
      winMovesText: (n) => `${n} hamlede tamamlandı`,
      winClose: 'Kapat',
      helpTitle: 'Nasıl oynanır',
      helpClose: 'Anladım',
      helpPoints: ['Seçmek için küpteki herhangi bir kareye tıklayın (seçili kare kırmızı vurgulanır).', 'Kare seçiliyken satır veya sütunu hareket ettirmek için W/A/S/D, yön tuşları veya alttaki 4 renkli düğmeyi (↑ Yukarı mavi, ↓ Aşağı mor, ← Sol yeşil, → Sağ turuncu) kullanın.', 'Seçimi kaldırmak için aynı kareye veya küp dışına tıklayın; görünümü yön tuşları veya görünüm düğmeleriyle döndürün.', 'Üst çubuktan tema değiştirin, karıştırın, görünümleri veya yardımcı küpleri açıp kapatın, en fazla 5 hamleyi geri alın ve süreyi takip edin.']
    },
    vi: {
      langLabel: '🌐 Ngôn ngữ:',
      winTitle: 'Bạn đã hoàn thành trò chơi thành công!',
      winPlayAgain: '♻ Chơi lại',
      winMovesText: (n) => `Hoàn thành sau ${n} bước`,
      winClose: 'Đóng',
      helpTitle: 'Cách chơi',
      helpClose: 'Đã hiểu',
      helpPoints: ['Nhấp vào một ô bất kỳ trên khối để chọn (ô được chọn sẽ nổi bật màu đỏ).', 'Khi đã chọn ô, dùng W/A/S/D, phím mũi tên hoặc 4 nút màu ở dưới (↑ Lên xanh dương, ↓ Xuống tím, ← Trái xanh lá, → Phải cam) để di chuyển hàng hoặc cột.', 'Nhấp lại vào ô đã chọn hoặc nhấp ra ngoài khối để bỏ chọn và xoay góc nhìn bằng phím mũi tên hoặc nút góc nhìn.', 'Dùng thanh trên cùng để đổi chủ đề, trộn khối, ẩn/hiện góc nhìn hoặc khối hỗ trợ, hoàn tác tối đa 5 bước và theo dõi đồng hồ.']
    },
    nl: {
      langLabel: '🌐 Taal:',
      winTitle: 'Je hebt het spel succesvol voltooid!',
      winPlayAgain: '♻ Opnieuw spelen',
      winMovesText: (n) => `Voltooid in ${n} ${n === 1 ? 'zet' : 'zetten'}`,
      winClose: 'Sluiten',
      helpTitle: 'Speluitleg',
      helpClose: 'Begrepen',
      helpPoints: ['Klik op een vakje op de kubus om het te selecteren (het geselecteerde vakje blijft rood gemarkeerd).', 'Met een geselecteerd vakje gebruik je W/A/S/D, pijltjestoetsen of de 4 gekleurde knoppen onderaan (↑ Omhoog blauw, ↓ Omlaag paars, ← Links groen, → Rechts oranje) voor rij of kolom.', 'Klik opnieuw op het vakje of buiten de kubus om te deselecteren en draai het aanzicht met pijltjestoetsen of weergaveknoppen.', "Gebruik de bovenbalk om thema's te wisselen, te mengen, weergaven of hulpkubussen te tonen/verbergen, tot 5 zetten ongedaan te maken en de timer te volgen."]
    },
    pl: {
      langLabel: '🌐 Język:',
      winTitle: 'Udało Ci się ukończyć grę!',
      winPlayAgain: '♻ Zagraj ponownie',
      winMovesText: (n) => `Ukończono w ${n} ${n === 1 ? 'ruchu' : 'ruchach'}`,
      winClose: 'Zamknij',
      helpTitle: 'Jak grać',
      helpClose: 'Rozumiem',
      helpPoints: ['Kliknij dowolne pole na kostce, aby je zaznaczyć (wybrane pole pozostaje podświetlone na czerwono).', 'Gdy pole jest zaznaczone, użyj W/A/S/D, strzałek lub 4 kolorowych przycisków na dole (↑ Góra niebieski, ↓ Dół fioletowy, ← Lewo zielony, → Prawo pomarańczowy), aby przesunąć wiersz lub kolumnę.', 'Kliknij ponownie to samo pole lub poza kostką, aby odznaczyć i obracać widok strzałkami lub przyciskami widoku.', 'Użyj górnego paska, aby zmienić motyw, pomieszać, przełączać widoki lub kostki pomocy, cofnąć do 5 ruchów i śledzić czas.']
    },
    sv: {
      langLabel: '🌐 Språk:',
      winTitle: 'Du har klarat spelet!',
      winPlayAgain: '♻ Spela igen',
      winMovesText: (n) => `Klarat på ${n} ${n === 1 ? 'drag' : 'drag'}`,
      winClose: 'Stäng',
      helpTitle: 'Så spelar du',
      helpClose: 'Jag förstår',
      helpPoints: ['Klicka på valfri ruta på kuben för att välja den (vald ruta markeras i rött).', 'När en ruta är vald använder du W/A/S/D, piltangenterna eller de 4 färgade knapparna nedtill (↑ Upp blå, ↓ Ner lila, ← Vänster grön, → Höger orange) för att flytta rad eller kolumn.', 'Klicka igen på rutan eller utanför kuben för att avmarkera och rotera vyn med piltangenter eller vyknappar.', 'Använd toppfältet för att byta tema, blanda, visa/dölja vyer eller hjälpkuber, ångra upp till 5 drag och följa timern.']
    },
    fa: {
      langLabel: '🌐 زبان:',
      winTitle: 'شما بازی را با موفقیت به پایان رساندید!',
      winPlayAgain: '♻ بازی دوباره',
      winMovesText: (n) => `در ${n} حرکت تکمیل شد`,
      winClose: 'بستن',
      helpTitle: 'راهنمای بازی',
      helpClose: 'متوجه شدم',
      helpPoints: ['برای انتخاب هر خانه روی مکعب کلیک کنید (خانه انتخاب\u200cشده به رنگ قرمز برجسته می\u200cماند).', 'وقتی خانه\u200cای انتخاب شده است، برای جابه\u200cجایی سطر یا ستون از W/A/S/D، کلیدهای جهت\u200cنما یا ۴ دکمه رنگی پایین (↑ بالا آبی، ↓ پایین بنفش، ← چپ سبز، → راست نارنجی) استفاده کنید.', 'برای لغو انتخاب دوباره روی همان خانه یا بیرون مکعب کلیک کنید و با کلیدهای جهت یا دکمه\u200cهای نما زاویه دید را بچرخانید.', 'از نوار بالا برای تغییر موضوع، به هم زدن، نمایش/مخفی کردن نماها یا مکعب\u200cهای راهنما، واگرد تا ۵ حرکت و مشاهده زمان\u200cسنج استفاده کنید.']
    },
    th: {
      langLabel: '🌐 ภาษา:',
      winTitle: 'คุณเล่นเกมสำเร็จเรียบร้อยแล้ว!',
      winPlayAgain: '♻ เล่นอีกครั้ง',
      winMovesText: (n) => `สำเร็จใน ${n} ครั้ง`,
      winClose: 'ปิด',
      helpTitle: 'วิธีเล่น',
      helpClose: 'เข้าใจแล้ว',
      helpPoints: ['คลิกที่ช่องใดก็ได้บนรูบิคเพื่อเลือก (ช่องที่เลือกจะเน้นเป็นสีแดง)', 'เมื่อเลือกช่องแล้ว ให้ใช้ W/A/S/D ปุ่มลูกศร หรือปุ่มสีทั้ง 4 ด้านล่าง (↑ ขึ้น สีฟ้า, ↓ ลง สีม่วง, ← ซ้าย สีเขียว, → ขวา สีส้ม) เพื่อเลื่อนแถวหรือคอลัมน์', 'คลิกซ้ำที่ช่องเดิมหรือคลิกนอกรูบิคเพื่อยกเลิกการเลือก และหมุนมุมมองด้วยปุ่มลูกศรหรือปุ่มมุมมอง', 'ใช้แถบด้านบนเพื่อเปลี่ยนธีม สลับ แสดง/ซ่อนมุมมองหรือกล่องช่วยดู เลิกทำได้สูงสุด 5 ครั้ง และดูตัวจับเวลา']
    },
    id: {
      langLabel: '🌐 Bahasa:',
      winTitle: 'Anda berhasil menyelesaikan permainan!',
      winPlayAgain: '♻ Main Lagi',
      winMovesText: (n) => `Selesai dalam ${n} langkah`,
      winClose: 'Tutup',
      helpTitle: 'Cara bermain',
      helpClose: 'Mengerti',
      helpPoints: ['Klik kotak mana pun pada kubus untuk memilihnya (kotak terpilih ditandai merah).', 'Saat kotak terpilih, gunakan W/A/S/D, tombol panah, atau 4 tombol warna di bawah (↑ Atas biru, ↓ Bawah ungu, ← Kiri hijau, → Kanan oranye) untuk menggeser baris atau kolom.', 'Klik lagi kotak terpilih atau di luar kubus untuk membatalkan pilihan dan memutar tampilan dengan panah atau tombol tampilan.', 'Gunakan bilah atas untuk mengganti tema, mengacak, menampilkan/menyembunyikan tampilan atau kubus bantu, membatalkan hingga 5 langkah, dan memantau waktu.']
    },
    uk: {
      langLabel: '🌐 Мова:',
      winTitle: 'Ви успішно завершили гру!',
      winPlayAgain: '♻ Грати знову',
      winMovesText: (n) => `Завершено за ${n} ${n === 1 ? 'хід' : 'ходів'}`,
      winClose: 'Закрити',
      helpTitle: 'Як грати',
      helpClose: 'Зрозуміло',
      helpPoints: ['Натисніть на будь-яку клітинку куба, щоб обрати її (обрана клітинка підсвічується червоним).', 'Коли клітинку обрано, використовуйте W/A/S/D, клавіші стрілок або 4 кольорові кнопки внизу (↑ Вгору синій, ↓ Вниз фіолетовий, ← Вліво зелений, → Вправо помаранчевий) для зсуву рядка чи стовпця.', 'Натисніть на обрану клітинку ще раз або поза кубом, щоб зняти вибір і повертати вигляд стрілками чи кнопками виду.', 'Використовуйте верхню панель для зміни теми, перемішування, показу/приховування видів або допоміжних кубів, скасування до 5 ходів і контролю часу.']
    },
    el: {
      langLabel: '🌐 Γλώσσα:',
      winTitle: 'Ολοκληρώσατε το παιχνίδι με επιτυχία!',
      winPlayAgain: '♻ Παίξτε ξανά',
      winMovesText: (n) => `Ολοκληρώθηκε σε ${n} ${n === 1 ? 'κίνηση' : 'κινήσεις'}`,
      winClose: 'Κλείσιμο',
      helpTitle: 'Πώς να παίξετε',
      helpClose: 'Κατάλαβα',
      helpPoints: ['Κάντε κλικ σε οποιοδήποτε τετράγωνο του κύβου για να το επιλέξετε (το επιλεγμένο τετράγωνο επισημαίνεται με κόκκινο).', 'Με επιλεγμένο τετράγωνο, χρησιμοποιήστε W/A/S/D, τα βέλη ή τα 4 χρωματιστά κουμπιά κάτω (↑ Πάνω μπλε, ↓ Κάτω μωβ, ← Αριστερά πράσινο, → Δεξιά πορτοκαλί) για μετακίνηση σειράς ή στήλης.', 'Κάντε ξανά κλικ στο επιλεγμένο τετράγωνο ή έξω από τον κύβο για αποεπιλογή και περιστροφή της προβολής με τα βέλη ή τα κουμπιά προβολής.', 'Χρησιμοποιήστε την επάνω μπάρα για αλλαγή θέματος, ανακάτεμα, εμφάνιση/απόκρυψη προβολών ή βοηθητικών κύβων, αναίρεση έως 5 κινήσεων και παρακολούθηση του χρονοδιακόπτη.']
    },
    he: {
      langLabel: '🌐 שפה:',
      winTitle: 'סיימת את המשחק בהצלחה!',
      winPlayAgain: '♻ שחק שוב',
      winMovesText: (n) => `הושלם ב-${n} ${n === 1 ? 'מהלך' : 'מהלכים'}`,
      winClose: 'סגור',
      helpTitle: 'איך משחקים',
      helpClose: 'הבנתי',
      helpPoints: ['לחץ על כל משבצת בקובייה כדי לבחור אותה (המשבצת הנבחרת מסומנת באדום).', 'כאשר משבצת נבחרה, השתמש ב-W/A/S/D, במקשי החצים או ב-4 הכפתורים הצבעוניים למטה (↑ למעלה כחול, ↓ למטה סגול, ← שמאלה ירוק, → ימינה כתום) להזזת שורה או עמודה.', 'לחץ שוב על המשבצת הנבחרת או מחוץ לקובייה לביטול הבחירה ולסיבוב המבט עם החצים או כפתורי המבט.', 'השתמש בסרגל העליון להחלפת ערכת נושא, ערבוב, הצגה/הסתרה של מבטים או קוביות עזר, ביטול עד 5 מהלכים ומעקב אחר השעון.']
    },
    tl: {
      langLabel: '🌐 Wika:',
      winTitle: 'Matagumpay mong natapos ang laro!',
      winPlayAgain: '♻ Maglaro Muli',
      winMovesText: (n) => `Natapos sa ${n} galaw`,
      winClose: 'Isara',
      helpTitle: 'Paano laruin',
      helpClose: 'Naintindihan',
      helpPoints: ['I-click ang anumang parisukat sa cube upang piliin ito (nananatiling naka-highlight sa pula ang napiling parisukat).', 'Kapag may napiling parisukat, gamitin ang W/A/S/D, arrow keys, o ang 4 may-kulay na button sa ibaba (↑ Taas asul, ↓ Baba lila, ← Kaliwa berde, → Kanan kahel) upang ilipat ang row o column.', 'I-click muli ang napiling parisukat o sa labas ng cube upang i-deselect at iikot ang tingin gamit ang arrow keys o view buttons.', 'Gamitin ang top bar para magpalit ng tema, mag-scramble, ipakita/itago ang views o helper cubes, mag-undo hanggang 5 galaw, at subaybayan ang timer.']
    }
  };

  for (const [code, extra] of Object.entries(EXTRA_LANG_STRINGS)) {
    if (I18N[code]) {
      I18N[code] = { ...I18N[code], ...extra };
    }
  }

  const MODE_I18N = {
    en: { modeLabel: "Mode:", modes: { matrix4: "🧩 Rubik Matrix 4×4", classic2: "🧊 Classic Rubik 2×2", classic3: "🧊 Classic Rubik 3×3", classic4: "🧊 Classic Rubik 4×4" } },
    es: { modeLabel: "Modo:", modes: { matrix4: "🧩 Matriz de Rubik 4×4", classic2: "🧊 Rubik Clásico 2×2", classic3: "🧊 Rubik Clásico 3×3", classic4: "🧊 Rubik Clásico 4×4" } },
    de: { modeLabel: "Modus:", modes: { matrix4: "🧩 Rubik-Matrix 4×4", classic2: "🧊 Klassischer Rubik 2×2", classic3: "🧊 Klassischer Rubik 3×3", classic4: "🧊 Klassischer Rubik 4×4" } },
    it: { modeLabel: "Modalità:", modes: { matrix4: "🧩 Matrice di Rubik 4×4", classic2: "🧊 Rubik Classico 2×2", classic3: "🧊 Rubik Classico 3×3", classic4: "🧊 Rubik Classico 4×4" } },
    zh: { modeLabel: "模式:", modes: { matrix4: "🧩 魔方矩阵 4×4", classic2: "🧊 经典魔方 2×2", classic3: "🧊 经典魔方 3×3", classic4: "🧊 经典魔方 4×4" } },
    fr: { modeLabel: "Mode:", modes: { matrix4: "🧩 Matrice Rubik 4×4", classic2: "🧊 Rubik Classique 2×2", classic3: "🧊 Rubik Classique 3×3", classic4: "🧊 Rubik Classique 4×4" } },
    pt: { modeLabel: "Modo:", modes: { matrix4: "🧩 Matriz Rubik 4×4", classic2: "🧊 Rubik Clássico 2×2", classic3: "🧊 Rubik Clássico 3×3", classic4: "🧊 Rubik Clássico 4×4" } },
    ar: { modeLabel: "الوضع:", modes: { matrix4: "🧩 مصفوفة روبيك 4×4", classic2: "🧊 روبيك كلاسيكي 2×2", classic3: "🧊 روبيك كلاسيكي 3×3", classic4: "🧊 روبيك كلاسيكي 4×4" } },
    ru: { modeLabel: "Режим:", modes: { matrix4: "🧩 Матрица Рубика 4×4", classic2: "🧊 Классический Рубик 2×2", classic3: "🧊 Классический Рубик 3×3", classic4: "🧊 Классический Рубик 4×4" } },
    ja: { modeLabel: "モード:", modes: { matrix4: "🧩 ルービックマトリックス 4×4", classic2: "🧊 クラシックルービック 2×2", classic3: "🧊 クラシックルービック 3×3", classic4: "🧊 クラシックルービック 4×4" } },
    ko: { modeLabel: "모드:", modes: { matrix4: "🧩 루빅 매트릭스 4×4", classic2: "🧊 클래식 루빅 2×2", classic3: "🧊 클래식 루빅 3×3", classic4: "🧊 클래식 루빅 4×4" } },
    hi: { modeLabel: "मोड:", modes: { matrix4: "🧩 रूबिक मैट्रिक्स 4×4", classic2: "🧊 क्लासिक रूबिक 2×2", classic3: "🧊 क्लासिक रूबिक 3×3", classic4: "🧊 क्लासिक रूबिक 4×4" } },
    bn: { modeLabel: "মোড:", modes: { matrix4: "🧩 রুবিক ম্যাট্রিক্স 4×4", classic2: "🧊 ক্লাসিক রूबিক 2×2", classic3: "🧊 ক্লাসিক রूबিক 3×3", classic4: "🧊 ক্লাসিক রूबিক 4×4" } },
    tr: { modeLabel: "Mod:", modes: { matrix4: "🧩 Rubik Matrisi 4×4", classic2: "🧊 Klasik Rubik 2×2", classic3: "🧊 Klasik Rubik 3×3", classic4: "🧊 Klasik Rubik 4×4" } },
    vi: { modeLabel: "Chế độ:", modes: { matrix4: "🧩 Ma Trận Rubik 4×4", classic2: "🧊 Rubik Cổ Điển 2×2", classic3: "🧊 Rubik Cổ Điển 3×3", classic4: "🧊 Rubik Cổ Điển 4×4" } },
    nl: { modeLabel: "Modus:", modes: { matrix4: "🧩 Rubik Matrix 4×4", classic2: "🧊 Klassieke Rubik 2×2", classic3: "🧊 Klassieke Rubik 3×3", classic4: "🧊 Klassieke Rubik 4×4" } },
    pl: { modeLabel: "Tryb:", modes: { matrix4: "🧩 Macierz Rubika 4×4", classic2: "🧊 Klasyczny Rubik 2×2", classic3: "🧊 Klasyczny Rubik 3×3", classic4: "🧊 Klasyczny Rubik 4×4" } },
    sv: { modeLabel: "Läge:", modes: { matrix4: "🧩 Rubik-matris 4×4", classic2: "🧊 Klassisk Rubik 2×2", classic3: "🧊 Klassisk Rubik 3×3", classic4: "🧊 Klassisk Rubik 4×4" } },
    fa: { modeLabel: "حالت:", modes: { matrix4: "🧩 ماتریس روبیک ۴×۴", classic2: "🧊 روبیک کلاسیک ۲×۲", classic3: "🧊 روبیک کلاسیک ۳×۳", classic4: "🧊 روبیک کلاسیک ۴×۴" } },
    th: { modeLabel: "โหมด:", modes: { matrix4: "🧩 เมทริกซ์รูบิค 4×4", classic2: "🧊 รูบิคคลาสสิก 2×2", classic3: "🧊 รูบิคคลาสสิก 3×3", classic4: "🧊 รูบิคคลาสสิก 4×4" } },
    id: { modeLabel: "Mode:", modes: { matrix4: "🧩 Matriks Rubik 4×4", classic2: "🧊 Rubik Klasik 2×2", classic3: "🧊 Rubik Klasik 3×3", classic4: "🧊 Rubik Klasik 4×4" } },
    uk: { modeLabel: "Режим:", modes: { matrix4: "🧩 Матриця Рубіка 4×4", classic2: "🧊 Класичний Рубік 2×2", classic3: "🧊 Класичний Рубік 3×3", classic4: "🧊 Класичний Рубік 4×4" } },
    el: { modeLabel: "Λειτουργία:", modes: { matrix4: "🧩 Μήτρα Ρούμπικ 4×4", classic2: "🧊 Κλασικό Ρούμπικ 2×2", classic3: "🧊 Κλασικό Ρούμπικ 3×3", classic4: "🧊 Κλασικό Ρούμπικ 4×4" } },
    he: { modeLabel: "מצב:", modes: { matrix4: "🧩 מטריצת רוביק 4×4", classic2: "🧊 רוביק קלאסי 2×2", classic3: "🧊 רוביק קלאסי 3×3", classic4: "🧊 רוביק קלאסי 4×4" } },
    tl: { modeLabel: "Mode:", modes: { matrix4: "🧩 Rubik Matrix 4×4", classic2: "🧊 Classic Rubik 2×2", classic3: "🧊 Classic Rubik 3×3", classic4: "🧊 Classic Rubik 4×4" } }
  };

  for (const [code, mPack] of Object.entries(MODE_I18N)) {
    if (I18N[code]) {
      I18N[code].modeLabel = mPack.modeLabel;
      I18N[code].modes = mPack.modes;
    }
  }


  const MUSIC_BTN_LABELS = {
    en: { on: "🎵 Music: ON", off: "🎵 Music: OFF" },
    es: { on: "🎵 Música: ON", off: "🎵 Música: OFF" },
    de: { on: "🎵 Musik: AN", off: "🎵 Musik: AUS" },
    it: { on: "🎵 Musica: ON", off: "🎵 Musica: OFF" },
    zh: { on: "🎵 音乐: 开", off: "🎵 音乐: 关" },
    fr: { on: "🎵 Musique : ON", off: "🎵 Musique : OFF" },
    pt: { on: "🎵 Música: ON", off: "🎵 Música: OFF" },
    ar: { on: "🎵 الموسيقى: تشغيل", off: "🎵 الموسيقى: إيقاف" },
    ru: { on: "🎵 Музыка: ВКЛ", off: "🎵 Музыка: ВЫКЛ" },
    ja: { on: "🎵 音楽: ON", off: "🎵 音楽: OFF" },
    ko: { on: "🎵 음악: 켜짐", off: "🎵 음악: 꺼짐" },
    hi: { on: "🎵 संगीत: चालू", off: "🎵 संगीत: बंद" },
    bn: { on: "🎵 সঙ্গীত: চালু", off: "🎵 সঙ্গীত: বন্ধ" },
    tr: { on: "🎵 Müzik: AÇIK", off: "🎵 Müzik: KAPALI" },
    vi: { on: "🎵 Nhạc: BẬT", off: "🎵 Nhạc: TẮT" },
    nl: { on: "🎵 Muziek: AAN", off: "🎵 Muziek: UIT" },
    pl: { on: "🎵 Muzyka: WŁ.", off: "🎵 Muzyka: WYŁ." },
    sv: { on: "🎵 Musik: PÅ", off: "🎵 Musik: AV" },
    fa: { on: "🎵 موسیقی: روشن", off: "🎵 موسیقی: خاموش" },
    th: { on: "🎵 เพลง: เปิด", off: "🎵 เพลง: ปิด" },
    id: { on: "🎵 Musik: NYALA", off: "🎵 Musik: MATI" },
    uk: { on: "🎵 Музика: УВІМК.", off: "🎵 Музика: ВИМК." },
    el: { on: "🎵 Μουσική: ΝΑΙ", off: "🎵 Μουσική: ΟΧΙ" },
    he: { on: "🎵 מוזיקה: פועל", off: "🎵 מוזיקה: כבוי" },
    tl: { on: "🎵 Musika: ON", off: "🎵 Musika: OFF" }
  };

  function updateMusicButtonLabel() {
    if (App.core.audio && typeof App.core.audio.updateMusicButtonLabel === 'function') {
      App.core.audio.updateMusicButtonLabel();
      return;
    }
    const btn = document.getElementById('btnMusic');
    if (!btn) return;
    const pack = MUSIC_BTN_LABELS[currentLang] || MUSIC_BTN_LABELS.en;
    const enabled = Boolean(App.state.bgMusicEnabled);
    btn.textContent = enabled ? pack.on : pack.off;
    btn.classList.toggle('success', enabled);
  }

  const NEW_GAME_I18N = {
    en: { btn: "🎮 New Game", ready: "⏸ Press New Game to begin the timer" },
    es: { btn: "🎮 Nueva Partida", ready: "⏸ Presiona Nueva Partida para comenzar" },
    de: { btn: "🎮 Neues Spiel", ready: "⏸ Neues Spiel drücken, um zu starten" },
    it: { btn: "🎮 Nuova Partita", ready: "⏸ Premi Nuova Partita per iniziare" },
    zh: { btn: "🎮 新游戏", ready: "⏸ 点击新游戏以启动计时" },
    fr: { btn: "🎮 Nouvelle Partie", ready: "⏸ Appuyez sur Nouvelle Partie pour démarrer" },
    pt: { btn: "🎮 Novo Jogo", ready: "⏸ Pressione Novo Jogo para começar" },
    ar: { btn: "🎮 لعبة جديدة", ready: "⏸ اضغط لعبة جديدة للبدء" },
    ru: { btn: "🎮 Новая игра", ready: "⏸ Нажмите Новая игра для старта" },
    ja: { btn: "🎮 新しいゲーム", ready: "⏸ 新しいゲームを押して開始" },
    ko: { btn: "🎮 새 게임", ready: "⏸ 새 게임을 눌러 시작하세요" },
    hi: { btn: "🎮 नया खेल", ready: "⏸ शुरू करने के लिए नया खेल दबाएँ" },
    bn: { btn: "🎮 নতুন গেম", ready: "⏸ শুরু করতে নতুন গেম চাপুন" },
    tr: { btn: "🎮 Yeni Oyun", ready: "⏸ Başlamak için Yeni Oyun'a basın" },
    vi: { btn: "🎮 Trò chơi mới", ready: "⏸ Nhấn Trò chơi mới để bắt đầu" },
    nl: { btn: "🎮 Nieuw spel", ready: "⏸ Druk op Nieuw spel om te starten" },
    pl: { btn: "🎮 Nowa gra", ready: "⏸ Naciśnij Nowa gra, aby rozpocząć" },
    sv: { btn: "🎮 Nytt spel", ready: "⏸ Tryck Nytt spel för att starta" },
    fa: { btn: "🎮 بازی جدید", ready: "⏸ برای شروع، بازی جدید را بزنید" },
    th: { btn: "🎮 เกมใหม่", ready: "⏸ กด เกมใหม่ เพื่อเริ่มเล่น" },
    id: { btn: "🎮 Permainan Baru", ready: "⏸ Tekan Permainan Baru untuk mulai" },
    uk: { btn: "🎮 Нова гра", ready: "⏸ Натисніть Нова гра для старту" },
    el: { btn: "🎮 Νέο παιχνίδι", ready: "⏸ Πατήστε Νέο παιχνίδι για έναρξη" },
    he: { btn: "🎮 משחק חדש", ready: "⏸ לחץ משחק חדש להתחלה" },
    tl: { btn: "🎮 Bagong Laro", ready: "⏸ Pindutin ang Bagong Laro para magsimula" }
  };
  for (const [code, ng] of Object.entries(NEW_GAME_I18N)) {
    if (I18N[code]) {
      I18N[code].start = ng.btn;
      I18N[code].timerReady = ng.ready;
    }
  }

  let currentLang = 'en';

  function t() {
    return I18N[currentLang] || I18N.en;
  }

  function getActiveModeTitle(tr, modeOverride) {
    const mMap = tr.modes || MODE_I18N.en.modes;
    const mode = modeOverride || App.state.cubeMode || 'matrix4';
    const raw = mMap[mode] || tr.title;
    return raw.replace(/^🧩\s*/, '🧊 ');
  }

  const SCRAMBLE_GO_MSGS = {"en": "🔥 Let's solve it! Show what you've got!", "es": "🔥 ¡A resolverlo! ¡Demuestra de qué estás hecho!", "de": "🔥 Auf geht's! Zeig, was du draufhast!", "it": "🔥 Andiamo! Facciamo vedere cosa sai fare!", "zh": "🔥 冲吧！展现你的实力，把它还原！", "fr": "🔥 C'est parti ! Montre ce dont tu es capable !", "pt": "🔥 Vamos nessa! Mostre do que você é capaz!", "ar": "🔥 هيا بنا! أرِنا مهارتك وحلّه!", "ru": "🔥 Погнали! Покажи класс и собери его!", "ja": "🔥 さあ挑戦！君の力で解き明かそう！", "ko": "🔥 가보자! 실력을 보여주고 맞춰봐!", "hi": "🔥 चलो हल करें! अपनी चाल दिखाओ!", "bn": "🔥 চলো মিলিয়ে ফেলি! তোমার দক্ষতা দেখাও!", "tr": "🔥 Hadi çözelim! Gücünü göster!", "vi": "🔥 Lên nào! Thể hiện bản lĩnh và giải ngay thôi!", "nl": "🔥 Aan de slag! Laat zien wat je kunt!", "pl": "🔥 Do dzieła! Pokaż, na co cię stać!", "sv": "🔥 Kör hårt! Visa vad du går för!", "fa": "🔥 بزن بریم! توانایی‌ات را نشان بده و حلش کن!", "th": "🔥 ลุยเลย! โชว์ฝีมือแล้วแก้ให้สำเร็จ!", "id": "🔥 Ayo pecahkan! Tunjukkan kemampuanmu!", "uk": "🔥 Погнали! Покажи, на що здатний!", "el": "🔥 Πάμε γερά! Δείξε τι αξίζεις και λύσε το!", "he": "🔥 יאללה! תראה מה אתה שווה ותפתור!", "tl": "🔥 Tara na! Ipakita ang husay at buuin iyan!"
  };

  function getLang() {
    return currentLang;
  }

  function setLang(code) {
    currentLang = code || 'en';
    App.state.currentLang = currentLang;
    return currentLang;
  }

  function applyLanguage() {
    const tr = t();
    App.state.currentLang = currentLang;
    const isEs = (currentLang === 'es');

    const titleEl = document.getElementById('appTitle');
    if (titleEl) {
      const activeInst = App.utils.getActiveGameInstance();
      if (activeInst && typeof activeInst.getTitle === 'function') {
        titleEl.textContent = activeInst.getTitle(tr, isEs);
      } else {
        titleEl.textContent = tr.title;
      }
    }

    document.documentElement.lang = currentLang;
    document.documentElement.dir = ['ar', 'fa', 'he'].includes(currentLang) ? 'rtl' : 'ltr';
    document.title = tr.title.replace(/^[^a-zA-ZÀ-ɏ0-9\u0600-\u06FF\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af\u0900-\u097f\u0980-\u09ff\u0e00-\u0e7f\u0370-\u03ff]+\s*/, '') || 'Rubik Matrix 4×4';

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el && text !== undefined) el.textContent = text;
    };

    setText('langLabel', '🌐 Language:');
    setText('themeLabel', tr.themeLabel);
    setText('btnScramble', tr.scramble);
    setText('btnStart', (NEW_GAME_I18N[currentLang] || NEW_GAME_I18N.en).btn);
    setText('btnReset', isEs ? '💡 Mostrar Solución' : '💡 Show Solution');
    setText('btnMenuGameOpts', isEs ? '⚙️ Opciones ▾' : '⚙️ Game Options ▾');
    setText('btnMenuHints', isEs ? '💡 Ayudas ▾' : '💡 Hints ▾');
    setText('btnMenuSettings', isEs ? '🔧 Ajustes ▾' : '🔧 Settings ▾');
    setText('btnNewSessionTop', isEs ? '✨ Nueva sesión' : '✨ New Session');

    // Opciones del selector de idioma y juegos
    const gameSel = document.getElementById('gameSelect');
    const winGameSel = document.getElementById('winGameSelect');
    [gameSel, winGameSel].forEach(sel => {
      if (!sel) return;
      Array.from(sel.options).forEach(opt => {
        if (opt.value === 'random') opt.textContent = tr.randomOption || (isEs ? '❓ Al azar' : '❓ Random');
        else if (opt.value === 'rubik') opt.textContent = isEs ? '🧊 Cubo Rubik' : '🧊 Rubik Cube';
        else if (opt.value === 'sudoku') opt.textContent = '🧩 Sudoku';
        else if (opt.value === 'sliding') opt.textContent = isEs ? '🔢 Puzzle Deslizante' : '🔢 Sliding Puzzle';
        else if (opt.value === 'solitaire') opt.textContent = isEs ? '♠ Solitario' : '♠ Solitaire';
      });
    });

    setText('gameSelectLabel', isEs ? 'Juego:' : 'Game:');
    setText('gameModeLabel', (tr.modeLabel || (isEs ? 'Modo:' : 'Mode:')));
    setText('difficultyLabel', isEs ? 'Dificultad:' : 'Difficulty:');
    setText('btnNewSession', isEs ? '✨ Nueva Sesión' : '✨ New Session');
    setText('btnResetGame', isEs ? '↺ Reiniciar Juego' : '↺ Reset Game');
    setText('btnRandomGame', isEs ? '❓ Juego Aleatorio' : '❓ Random Game');
    setText('btnSaveCode', isEs ? 'Guardar Juego' : 'Save Game');
    setText('btnLoadCode', isEs ? 'Cargar Juego' : 'Load Game');
    setText('lblShowSolutionComments', isEs ? '💬 Mostrar comentarios' : '💬 Show Comments');
    setText('lblSolutionSpeed', isEs ? 'Velocidad:' : 'Speed:');
    if (App.core.timer && typeof App.core.timer.updateSolutionPauseButtonsUI === 'function') {
      App.core.timer.updateSolutionPauseButtonsUI();
    }
    setText('lblSolutionSpeed', isEs ? 'Velocidad:' : 'Speed:');

    // Opciones de #themeSelect (solo si no contiene temas SVG de Sliding)
    const themeSel = document.getElementById('themeSelect');
    const THEMES_MAP = App.core.themes ? App.core.themes.THEMES : null;
    if (themeSel && THEMES_MAP && !themeSel.dataset.isSlidingThemes) {
      for (const opt of themeSel.options) {
        if (opt.value === 'random') {
          opt.textContent = tr.randomOption;
        } else if (THEMES_MAP[opt.value]) {
          const icon = THEMES_MAP[opt.value].badgeIcon;
          const tName = (tr.themes && tr.themes[opt.value]) || THEMES_MAP[opt.value].label;
          opt.textContent = `${icon} ${tName}`;
        }
      }
    }

    // Opciones de #scrambleCount (dificultad 1..5)
    const scrSel = document.getElementById('scrambleCount');
    if (scrSel) {
      for (const opt of scrSel.options) {
        if (opt.value === 'random') {
          opt.textContent = tr.randomOption;
        }
      }
    }

    const helpTitle = document.getElementById('helpTitle');
    if (helpTitle) helpTitle.textContent = tr.helpTitle || 'How to play';
    const helpBody = document.getElementById('helpBody');
    if (helpBody && Array.isArray(tr.helpPoints)) {
      helpBody.innerHTML = '<ul>' + tr.helpPoints.map(pt => `<li>${pt}</li>`).join('') + '</ul>';
    }
    const okHelp = document.getElementById('btnOkHelp');
    if (okHelp) okHelp.textContent = tr.helpClose || 'OK';

    const shareBtn = document.getElementById('btnWinShare');
    if (shareBtn) {
      shareBtn.textContent = isEs ? '🔗 Compartir sitio' : '🔗 Share site';
    }

    if (App.core.audio && typeof App.core.audio.updateMusicButtonLabel === 'function') {
      App.core.audio.updateMusicButtonLabel();
    }
    if (App.core.timer) {
      if (typeof App.core.timer.updatePauseGameButtonLabel === 'function') {
        App.core.timer.updatePauseGameButtonLabel();
      }
      if (typeof App.core.timer.updateTimerDisplay === 'function') {
        App.core.timer.updateTimerDisplay();
      }
    }

    // Notificar al módulo activo para que actualice sus etiquetas internas
    const activeInst = App.utils.getActiveGameInstance();
    if (activeInst && typeof activeInst.onLanguageChange === 'function') {
      activeInst.onLanguageChange(currentLang, tr);
    }
    App.utils.emit('languagechange', { lang: currentLang, tr });
  }

  App.core.i18n = {
    LANG_PACKS,
    POPULAR_20_LANGS,
    I18N,
    EXTRA_LANG_STRINGS,
    MODE_I18N,
    MUSIC_BTN_LABELS,
    NEW_GAME_I18N,
    SCRAMBLE_GO_MSGS,
    t,
    getLang,
    setLang,
    getActiveModeTitle,
    applyLanguage
  };
})(window.GamesApp);
