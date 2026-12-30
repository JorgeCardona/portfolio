/* ============================================================================
   GamesApp — Solitaire Module: Themes, Royal Fantasy SVGs, Animal/Fruit Icons
   Includes fix for FRUIT_ICONS['♠']['3'] -> '🍇'.
   ============================================================================ */
((App) => {
  'use strict';

  const solNS = App.games.solitaire = App.games.solitaire || {};

  const SOLITAIRE_MODES = ['klondike', 'spider', 'freecell', 'tripeaks', 'pyramid'];

  const SOLITAIRE_THEMES = [
    { key: 'alt',             icon: '🎨', labelEs: 'Alterno (4 col.)', labelEn: 'Alternate (4-color)' },
    { key: 'royal',           icon: '👑', labelEs: 'Royal Fantasy',    labelEn: 'Royal Fantasy' },
    { key: 'animals',         icon: '🐾', labelEs: 'Animales',         labelEn: 'Animals' },
    { key: 'fruits',          icon: '🍓', labelEs: 'Frutas',           labelEn: 'Fruits' },
    { key: 'classic',         icon: '🃏', labelEs: 'Clásico',          labelEn: 'Classic' },
    { key: 'pastel-pink',     icon: '🌸', labelEs: 'Rosa',          labelEn: 'Pink Pastel' },
    { key: 'pastel-blue',     icon: '💙', labelEs: 'Azul',          labelEn: 'Blue Pastel' },
    { key: 'pastel-mint',     icon: '🍃', labelEs: 'Menta',         labelEn: 'Mint Pastel' },
    { key: 'pastel-lavender', icon: '💜', labelEs: 'Lavanda',       labelEn: 'Lavender Pastel' },
    { key: 'pastel-peach',    icon: '🍑', labelEs: 'Durazno',       labelEn: 'Peach Pastel' },
    { key: 'pastel-cream',    icon: '💛', labelEs: 'Crema',         labelEn: 'Cream Pastel' }
  ];
  const SOLITAIRE_THEMES_LIST = SOLITAIRE_THEMES.map(t => t.key);

  const MODE_LABELS = {
    klondike: { es: '♠ Solitario Klondike',  en: '♠ Klondike Solitaire' },
    spider:   { es: '🕷 Solitario Spider',    en: '🕷 Spider Solitaire' },
    freecell: { es: '🃏 Solitario FreeCell',  en: '🃏 FreeCell Solitaire' },
    tripeaks: { es: '⛰ Solitario TriPeaks',  en: '⛰ TriPeaks Solitaire' },
    pyramid:  { es: '🔺 Solitario Pirámide',  en: '🔺 Pyramid Solitaire' }
  };

  function isRed(suit) { return suit === '♥' || suit === '♦'; }

  function populateSolitaireThemeSelects(S) {
    const isEs = (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
    const opts = [
      `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
      ...SOLITAIRE_THEMES.map(t => `<option value="${t.key}">${t.icon} ${isEs ? t.labelEs : t.labelEn}</option>`)
    ].join('');

    const themeMode = App.core.themes ? App.core.themes.getThemeMode() : (App.state.themeMode || 'random');
    const mainSel = document.getElementById('themeSelect');
    if (mainSel) {
      if (App.state.activeGame === 'solitaire') {
        mainSel.dataset.isSolitaireThemes = '1';
        mainSel.innerHTML = opts;
        mainSel.value = (S && S.themeMode) ? S.themeMode : 'royal';
      } else if (App.core.themes && typeof App.core.themes.restoreStandardThemeSelectOptions === 'function') {
        App.core.themes.restoreStandardThemeSelectOptions(mainSel, themeMode);
      }
    }

    const winSel = document.getElementById('winThemeSelect');
    if (winSel && (App.state.activeGame === 'solitaire' || (document.getElementById('winGameSelect') && document.getElementById('winGameSelect').value === 'solitaire'))) {
      winSel.dataset.isSolitaireThemes = '1';
      winSel.innerHTML = opts;
      winSel.value = (S && S.themeMode) ? S.themeMode : 'random';
    }
  }

  function getRoyalCardCenter(card) {
    const s = card.suit;
    const red = isRed(s);
    const suitColor = red ? '#e62e62' : '#2e1f52';

    const royalPalette = {
      '♠': { cape: '#334155', tunic: '#3b82f6', hair: '#2c1e16', trim: '#cbd5e1', gem: '#38bdf8', dress1: '#60a5fa', dress2: '#1e3a8a', hat1: '#1e40af', hat2: '#93c5fd', tower: '#cbd5e1', roof: '#1e3a8a', accent: '#38bdf8' },
      '♥': { cape: '#b91c1c', tunic: '#ef4444', hair: '#8b4513', trim: '#fde68a', gem: '#f43f5e', dress1: '#f472b6', dress2: '#be123c', hat1: '#e11d48', hat2: '#fda4af', tower: '#fecdd3', roof: '#be123c', accent: '#fb7185' },
      '♦': { cape: '#c2410c', tunic: '#f59e0b', hair: '#d97706', trim: '#fef08a', gem: '#fb923c', dress1: '#fcd34d', dress2: '#b45309', hat1: '#ea580c', hat2: '#fed7aa', tower: '#fef3c7', roof: '#d97706', accent: '#f59e0b' },
      '♣': { cape: '#166534', tunic: '#10b981', hair: '#451a03', trim: '#bbf7d0', gem: '#34d399', dress1: '#6ee7b7', dress2: '#065f46', hat1: '#059669', hat2: '#a7f3d0', tower: '#d1fae5', roof: '#047857', accent: '#10b981' }
    };
    const p = royalPalette[s] || royalPalette['♠'];

    if (card.rank === 'K') {
      if (s === '♠') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M24 48 L12 69 L28 67 Z" fill="${p.cape}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M27 49 L53 49 L56 68 L24 68 Z" fill="${p.tunic}" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>
          <path d="M36 49 L44 49 L42 68 L38 68 Z" fill="${p.trim}"/>
          <line x1="62" y1="22" x2="62" y2="66" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/>
          <polygon points="62,10 56,24 68,24" fill="#e2e8f0" stroke="#334155" stroke-width="1.4"/>
          <rect x="56" y="24" width="12" height="3.5" rx="1.5" fill="#fbbf24"/>
          <ellipse cx="40" cy="38" rx="16" ry="14" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.8"/>
          <path d="M24 40 Q40 54 56 40 Q52 50 40 51 Q28 50 24 40 Z" fill="${p.hair}"/>
          <circle cx="33" cy="37" r="3.2" fill="#1e293b"/><circle cx="47" cy="37" r="3.2" fill="#1e293b"/>
          <circle cx="32" cy="36" r="1.2" fill="#fff"/><circle cx="46" cy="36" r="1.2" fill="#fff"/>
          <path d="M21 26 L18 11 L30 19 L40 6 L50 19 L62 11 L59 26 Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="40" cy="20" r="2.8" fill="${p.gem}"/>
        </svg>`;
      }
      if (s === '♥') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M25 49 L14 68 L30 66 Z" fill="${p.cape}" stroke="#7f1d1d" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M27 50 L53 50 L56 68 L24 68 Z" fill="${p.tunic}" stroke="#7f1d1d" stroke-width="2" stroke-linejoin="round"/>
          <path d="M36 50 L44 50 L42 68 L38 68 Z" fill="#fde047"/>
          <rect x="28" y="67" width="9" height="6" rx="3" fill="#5d1a1a"/><rect x="43" y="67" width="9" height="6" rx="3" fill="#5d1a1a"/>
          <ellipse cx="40" cy="39" rx="17" ry="15" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.8"/>
          <path d="M22 36 Q24 23 40 23 Q56 23 58 36 Q52 29 44 30 Q36 27 22 36 Z" fill="${p.hair}"/>
          <circle cx="33" cy="39" r="3.6" fill="#2c5364"/><circle cx="47" cy="39" r="3.6" fill="#2c5364"/>
          <circle cx="32" cy="37.8" r="1.3" fill="#fff"/><circle cx="46" cy="37.8" r="1.3" fill="#fff"/>
          <path d="M36 45 Q40 48.5 44 45" fill="none" stroke="#8d5524" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M21 26 L18 11 L30 19 L40 6 L50 19 L62 11 L59 26 Z" fill="#ffd54f" stroke="#9e7410" stroke-width="2" stroke-linejoin="round"/>
          <path d="M40 16 C37 12 33 15 37 20 L40 23 L43 20 C47 15 43 12 40 16 Z" fill="${p.gem}"/>
        </svg>`;
      }
      if (s === '♦') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M24 49 L14 68 L56 68 L66 68 L54 49 Z" fill="${p.cape}" stroke="#7c2d12" stroke-width="1.6"/>
          <path d="M28 49 L52 49 L55 69 L25 69 Z" fill="${p.tunic}" stroke="#92400e" stroke-width="2"/>
          <polygon points="40,51 34,59 40,67 46,59" fill="#fef08a" stroke="#92400e" stroke-width="1.2"/>
          <ellipse cx="40" cy="38" rx="16.5" ry="14.5" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.8"/>
          <path d="M23 36 Q26 22 40 22 Q54 22 57 36 Q48 28 40 29 Q32 28 23 36 Z" fill="${p.hair}"/>
          <path d="M32 45 Q40 42 48 45" fill="none" stroke="${p.hair}" stroke-width="3" stroke-linecap="round"/>
          <circle cx="33" cy="37" r="3.2" fill="#451a03"/><circle cx="47" cy="37" r="3.2" fill="#451a03"/>
          <circle cx="32" cy="36" r="1.2" fill="#fff"/><circle cx="46" cy="36" r="1.2" fill="#fff"/>
          <polygon points="22,26 28,12 40,20 52,12 58,26" fill="#fbbf24" stroke="#92400e" stroke-width="1.8"/>
          <polygon points="40,6 35,14 40,22 45,14" fill="#fb923c" stroke="#7c2d12" stroke-width="1.2"/>
        </svg>`;
      }
      return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
        <path d="M24 49 L13 68 L29 66 Z" fill="${p.cape}" stroke="#14532d" stroke-width="1.8"/>
        <path d="M27 50 L53 50 L56 68 L24 68 Z" fill="${p.tunic}" stroke="#065f46" stroke-width="2"/>
        <line x1="60" y1="26" x2="60" y2="68" stroke="#92400e" stroke-width="3.2"/>
        <circle cx="60" cy="24" r="5" fill="#ffd54f" stroke="#065f46" stroke-width="1.4"/>
        <ellipse cx="40" cy="39" rx="16" ry="14" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.8"/>
        <path d="M24 38 Q26 24 40 24 Q54 24 56 38 Q48 31 40 31 Q32 31 24 38 Z" fill="${p.hair}"/>
        <circle cx="33" cy="38" r="3.4" fill="#064e3b"/><circle cx="47" cy="38" r="3.4" fill="#064e3b"/>
        <circle cx="32" cy="36.8" r="1.2" fill="#fff"/><circle cx="46" cy="36.8" r="1.2" fill="#fff"/>
        <path d="M23 27 Q20 12 40 12 Q60 12 57 27 Z" fill="#10b981" stroke="#065f46" stroke-width="1.8"/>
        <rect x="22" y="23" width="36" height="5" rx="2" fill="#ffd54f" stroke="#92400e" stroke-width="1.4"/>
        <circle cx="40" cy="18" r="2.6" fill="#fef08a"/>
      </svg>`;
    }

    if (card.rank === 'Q') {
      if (s === '♠') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M20 34 Q12 54 22 69 L58 69 Q68 54 60 34 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.8"/>
          <path d="M28 50 L52 50 L62 72 L18 72 Z" fill="${p.dress1}" stroke="${p.dress2}" stroke-width="1.8"/>
          <path d="M35 50 L45 50 L42 72 L38 72 Z" fill="#e2e8f0"/>
          <ellipse cx="40" cy="39" rx="16" ry="14" fill="#ffe3ca" stroke="#9e5e32" stroke-width="1.8"/>
          <path d="M23 35 Q28 22 40 24 Q52 22 57 35 Q48 27 40 30 Q32 27 23 35 Z" fill="#334155"/>
          <circle cx="33" cy="39" r="3.4" fill="#1e3a8a"/><circle cx="47" cy="39" r="3.4" fill="#1e3a8a"/>
          <circle cx="32" cy="37.8" r="1.2" fill="#fff"/><circle cx="46" cy="37.8" r="1.2" fill="#fff"/>
          <path d="M36 45 Q40 48 44 45" fill="none" stroke="#9e5e32" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M26 26 L30 14 L40 20 L50 14 L54 26 Z" fill="#93c5fd" stroke="#1e3a8a" stroke-width="1.6"/>
          <circle cx="40" cy="11" r="3" fill="#e2e8f0" stroke="#1e3a8a" stroke-width="1.2"/>
        </svg>`;
      }
      if (s === '♥') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M20 34 Q14 55 24 68 L56 68 Q66 55 60 34 Z" fill="#e58e4d" stroke="#8d461d" stroke-width="1.8"/>
          <path d="M28 50 L52 50 L62 72 L18 72 Z" fill="${p.dress1}" stroke="${p.dress2}" stroke-width="1.8"/>
          <path d="M28 50 L40 54 L26 70 L18 68 Z" fill="#fb7185" stroke="#9f1239" stroke-width="1.4"/>
          <path d="M52 50 L40 54 L54 70 L62 68 Z" fill="#fb7185" stroke="#9f1239" stroke-width="1.4"/>
          <ellipse cx="40" cy="39" rx="16.5" ry="14.5" fill="#ffe3ca" stroke="#9e5e32" stroke-width="1.8"/>
          <path d="M22 36 Q26 22 40 24 Q54 22 58 36 Q50 28 40 31 Q30 28 22 36 Z" fill="#f29f58" stroke="#8d461d" stroke-width="1.4"/>
          <circle cx="33" cy="39" r="3.6" fill="#be123c"/><circle cx="47" cy="39" r="3.6" fill="#be123c"/>
          <circle cx="32" cy="37.6" r="1.3" fill="#fff"/><circle cx="46" cy="37.6" r="1.3" fill="#fff"/>
          <path d="M36 45.5 Q40 50 44 45.5 Z" fill="#ff6b81" stroke="#a8283b" stroke-width="1"/>
          <path d="M27 25 Q24 12 40 12 Q56 12 53 25 Z" fill="#d81b60" stroke="#9e7410" stroke-width="1.8"/>
          <rect x="26" y="22" width="28" height="4.5" rx="2" fill="#ffd54f" stroke="#9e7410" stroke-width="1.4"/>
        </svg>`;
      }
      if (s === '♦') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M19 35 Q12 52 24 68 L56 68 Q68 52 61 35 Z" fill="#f59e0b" stroke="#92400e" stroke-width="1.8"/>
          <path d="M27 50 L53 50 L64 72 L16 72 Z" fill="${p.dress1}" stroke="${p.dress2}" stroke-width="1.8"/>
          <polygon points="40,52 33,61 40,70 47,61" fill="#fef08a" stroke="#b45309" stroke-width="1.3"/>
          <ellipse cx="40" cy="39" rx="16" ry="14" fill="#ffe3ca" stroke="#9e5e32" stroke-width="1.8"/>
          <path d="M22 36 Q26 21 40 23 Q54 21 58 36 Q48 27 40 30 Q32 27 22 36 Z" fill="#fde047" stroke="#b45309" stroke-width="1.3"/>
          <circle cx="33" cy="39" r="3.4" fill="#b45309"/><circle cx="47" cy="39" r="3.4" fill="#b45309"/>
          <circle cx="32" cy="37.8" r="1.2" fill="#fff"/><circle cx="46" cy="37.8" r="1.2" fill="#fff"/>
          <path d="M36 45 Q40 48.5 44 45" fill="none" stroke="#9e5e32" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M24 26 L32 10 L40 20 L48 10 L56 26 Z" fill="#fbbf24" stroke="#92400e" stroke-width="1.7"/>
          <polygon points="40,5 36,12 40,19 44,12" fill="#ea580c"/>
        </svg>`;
      }
      return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
        <path d="M20 34 Q14 55 24 68 L56 68 Q66 55 60 34 Z" fill="#7c2d12" stroke="#451a03" stroke-width="1.8"/>
        <path d="M28 50 L52 50 L62 72 L18 72 Z" fill="${p.dress1}" stroke="${p.dress2}" stroke-width="1.8"/>
        <circle cx="40" cy="60" r="5" fill="#fef08a" stroke="#065f46" stroke-width="1.2"/>
        <ellipse cx="40" cy="39" rx="16" ry="14" fill="#ffe3ca" stroke="#9e5e32" stroke-width="1.8"/>
        <path d="M22 36 Q26 22 40 24 Q54 22 58 36 Q50 28 40 31 Q30 28 22 36 Z" fill="#92400e"/>
        <circle cx="33" cy="39" r="3.4" fill="#065f46"/><circle cx="47" cy="39" r="3.4" fill="#065f46"/>
        <circle cx="32" cy="37.8" r="1.2" fill="#fff"/><circle cx="46" cy="37.8" r="1.2" fill="#fff"/>
        <path d="M36 45 Q40 48.5 44 45" fill="none" stroke="#9e5e32" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M24 26 Q40 8 56 26 Z" fill="#10b981" stroke="#065f46" stroke-width="1.7"/>
        <circle cx="32" cy="21" r="2.6" fill="#fef08a"/><circle cx="40" cy="17" r="2.8" fill="#fef08a"/><circle cx="48" cy="21" r="2.6" fill="#fef08a"/>
      </svg>`;
    }

    if (card.rank === 'J') {
      if (s === '♠') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M26 49 L54 49 L58 70 L22 70 Z" fill="#334155" stroke="#0f172a" stroke-width="1.8"/>
          <path d="M36 49 L44 49 L42 70 L38 70 Z" fill="${p.hat1}"/>
          <ellipse cx="40" cy="39" rx="14" ry="12.5" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.6"/>
          <path d="M23 32 Q25 14 40 14 Q55 14 57 32 Z" fill="#64748b" stroke="#0f172a" stroke-width="1.8"/>
          <rect x="24" y="29" width="32" height="5" rx="2" fill="#1e3a8a"/>
          <path d="M40 14 Q50 6 58 14 Q48 16 40 14 Z" fill="#38bdf8"/>
          <circle cx="34.5" cy="38" r="2.5" fill="#0f172a"/><circle cx="45.5" cy="38" r="2.5" fill="#0f172a"/>
          <path d="M35 43 Q40 46 45 43" fill="none" stroke="#8d5524" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
      }
      if (s === '♥') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M22 30 Q18 14 34 22 Q40 8 46 22 Q62 14 58 30 Z" fill="${p.hat1}" stroke="#7f1d1d" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M34 22 Q40 8 46 22 L40 29 Z" fill="#ffd54f" stroke="#92400e" stroke-width="1.4"/>
          <circle cx="18" cy="14" r="3" fill="#ffd54f"/><circle cx="40" cy="8" r="3" fill="#ffd54f"/><circle cx="62" cy="14" r="3" fill="#ffd54f"/>
          <path d="M28 49 L52 49 L56 70 L24 70 Z" fill="#e11d48" stroke="#7f1d1d" stroke-width="1.8"/>
          <polygon points="40,49 28,57 40,62 52,57" fill="#ffd54f" stroke="#9e7410" stroke-width="1.2"/>
          <ellipse cx="40" cy="39" rx="14" ry="12.5" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.6"/>
          <circle cx="34.5" cy="38" r="2.4" fill="#2e1f52"/><circle cx="45.5" cy="38" r="2.4" fill="#2e1f52"/>
          <path d="M35 43 Q40 47.5 45 43" fill="none" stroke="#8d5524" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
      }
      if (s === '♦') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M26 49 L54 49 L58 70 L22 70 Z" fill="#ea580c" stroke="#7c2d12" stroke-width="1.8"/>
          <polygon points="40,51 32,60 40,69 48,60" fill="#fde047" stroke="#92400e" stroke-width="1.2"/>
          <ellipse cx="40" cy="39" rx="14" ry="12.5" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.6"/>
          <path d="M20 30 Q30 12 48 16 Q60 18 58 30 Z" fill="#f59e0b" stroke="#92400e" stroke-width="1.8"/>
          <path d="M52 18 Q62 8 68 18 Q58 22 52 18 Z" fill="#fb7185"/>
          <circle cx="34.5" cy="38" r="2.4" fill="#451a03"/><circle cx="45.5" cy="38" r="2.4" fill="#451a03"/>
          <path d="M35 43 Q40 47 45 43" fill="none" stroke="#8d5524" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
      }
      return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
        <path d="M22 30 Q18 14 34 22 Q40 8 46 22 Q62 14 58 30 Z" fill="#10b981" stroke="#065f46" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M34 22 Q40 8 46 22 L40 29 Z" fill="#a7f3d0" stroke="#065f46" stroke-width="1.4"/>
        <circle cx="18" cy="14" r="3" fill="#fef08a"/><circle cx="40" cy="8" r="3" fill="#fef08a"/><circle cx="62" cy="14" r="3" fill="#fef08a"/>
        <path d="M28 49 L52 49 L56 70 L24 70 Z" fill="#059669" stroke="#065f46" stroke-width="1.8"/>
        <polygon points="40,49 28,57 40,62 52,57" fill="#fef08a" stroke="#065f46" stroke-width="1.2"/>
        <ellipse cx="40" cy="39" rx="14" ry="12.5" fill="#ffe0c2" stroke="#8d5524" stroke-width="1.6"/>
        <circle cx="34.5" cy="38" r="2.4" fill="#064e3b"/><circle cx="45.5" cy="38" r="2.4" fill="#064e3b"/>
        <path d="M35 43 Q40 47.5 45 43" fill="none" stroke="#8d5524" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`;
    }

    if (card.rank === 'A') {
      if (s === '♠') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <rect x="20" y="24" width="40" height="46" fill="${p.tower}" stroke="#1e293b" stroke-width="1.8"/>
          <polygon points="16,24 40,6 64,24" fill="${p.roof}" stroke="#0f172a" stroke-width="1.6"/>
          <path d="M18 30 H26 V40 H18 Z M30 30 H38 V40 H30 Z M42 30 H50 V40 H42 Z M54 30 H62 V40 H54 Z" fill="#334155" opacity="0.25"/>
          <path d="M32 70 L32 54 Q40 46 48 54 L48 70 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="1.8"/>
          <text x="40" y="42" text-anchor="middle" font-size="18" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      }
      if (s === '♥') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <rect x="14" y="34" width="14" height="36" fill="${p.tower}" stroke="#9f1239" stroke-width="1.8"/>
          <rect x="52" y="34" width="14" height="36" fill="${p.tower}" stroke="#9f1239" stroke-width="1.8"/>
          <polygon points="12,34 21,18 30,34" fill="${p.roof}" stroke="#7f1d1d" stroke-width="1.6"/>
          <polygon points="50,34 59,18 68,34" fill="${p.roof}" stroke="#7f1d1d" stroke-width="1.6"/>
          <rect x="28" y="28" width="24" height="42" fill="#ffe4e6" stroke="#9f1239" stroke-width="1.8"/>
          <polygon points="25,28 40,8 55,28" fill="${p.roof}" stroke="#7f1d1d" stroke-width="1.6"/>
          <path d="M33 70 L33 56 Q40 48 47 56 L47 70 Z" fill="#ffd54f" stroke="#9e7410" stroke-width="1.8"/>
          <text x="40" y="45" text-anchor="middle" font-size="18" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      }
      if (s === '♦') {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <polygon points="40,8 66,34 66,68 14,68 14,34" fill="${p.tower}" stroke="#b45309" stroke-width="1.8"/>
          <polygon points="40,8 66,34 14,34" fill="${p.roof}" stroke="#92400e" stroke-width="1.6"/>
          <polygon points="40,46 31,57 40,68 49,57" fill="#fb923c" stroke="#7c2d12" stroke-width="1.6"/>
          <text x="40" y="30" text-anchor="middle" font-size="16" font-weight="800" fill="#fef08a">${s}</text>
        </svg>`;
      }
      return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
        <rect x="16" y="38" width="48" height="32" fill="${p.tower}" stroke="#065f46" stroke-width="1.8"/>
        <circle cx="24" cy="30" r="10" fill="${p.roof}" stroke="#064e3b" stroke-width="1.6"/>
        <circle cx="56" cy="30" r="10" fill="${p.roof}" stroke="#064e3b" stroke-width="1.6"/>
        <circle cx="40" cy="22" r="12" fill="#10b981" stroke="#064e3b" stroke-width="1.6"/>
        <path d="M33 70 L33 55 Q40 48 47 55 L47 70 Z" fill="#fef08a" stroke="#065f46" stroke-width="1.8"/>
        <text x="40" y="42" text-anchor="middle" font-size="18" font-weight="800" fill="${suitColor}">${s}</text>
      </svg>`;
    }

    // Iconos SVG bonitos y únicos para las cartas numéricas (2 al 10) en Royal Fantasy
    const numIcons = {
      '2': () => {
        const c = red ? '#f43f5e' : '#38bdf8';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M40 16 L40 60" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>
          <path d="M22 62 Q40 54 58 62" stroke="#d4af37" stroke-width="4" fill="none" stroke-linecap="round"/>
          <circle cx="24" cy="30" r="10" fill="${c}" stroke="#2b1d45" stroke-width="1.6"/>
          <circle cx="56" cy="30" r="10" fill="${c}" stroke="#2b1d45" stroke-width="1.6"/>
          <circle cx="24" cy="30" r="4" fill="#fff" opacity="0.5"/>
          <circle cx="56" cy="30" r="4" fill="#fff" opacity="0.5"/>
          <text x="40" y="75" text-anchor="middle" font-size="14" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '3': () => {
        const c1 = red ? '#fb7185' : '#60a5fa';
        const c2 = red ? '#f43f5e' : '#3b82f6';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M40 14 L52 38 L40 62 L28 38 Z" fill="${c2}" stroke="#2b1d45" stroke-width="1.5"/>
          <path d="M24 28 L34 46 L24 60 L14 46 Z" fill="${c1}" stroke="#2b1d45" stroke-width="1.4"/>
          <path d="M56 28 L66 46 L56 60 L46 46 Z" fill="${c1}" stroke="#2b1d45" stroke-width="1.4"/>
          <circle cx="40" cy="38" r="5" fill="#fef08a"/>
          <text x="40" y="75" text-anchor="middle" font-size="13" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '4': () => {
        const c = red ? '#f43f5e' : '#10b981';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="28" cy="28" r="13" fill="${c}" stroke="#2b1d45" stroke-width="1.6"/>
          <circle cx="52" cy="28" r="13" fill="${c}" stroke="#2b1d45" stroke-width="1.6"/>
          <circle cx="28" cy="52" r="13" fill="${c}" stroke="#2b1d45" stroke-width="1.6"/>
          <circle cx="52" cy="52" r="13" fill="${c}" stroke="#2b1d45" stroke-width="1.6"/>
          <circle cx="40" cy="40" r="8" fill="#ffd54f" stroke="#92400e" stroke-width="1.5"/>
          <text x="40" y="45" text-anchor="middle" font-size="12" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '5': () => {
        const c = red ? '#fb923c' : '#a78bfa';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <polygon points="40,10 47,29 67,29 51,41 57,60 40,48 23,60 29,41 13,29 33,29" fill="#ffd54f" stroke="#92400e" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="40" cy="37" r="9" fill="${c}" stroke="#2b1d45" stroke-width="1.4"/>
          <text x="40" y="42" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${s}</text>
          <text x="40" y="75" text-anchor="middle" font-size="13" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '6': () => {
        const c = red ? '#e11d48' : '#2563eb';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <polygon points="40,10 66,24 66,54 40,68 14,54 14,24" fill="${p.tower}" stroke="${suitColor}" stroke-width="2"/>
          <polygon points="40,18 58,28 58,50 40,60 22,50 22,28" fill="${c}" opacity="0.22"/>
          <path d="M40 16 L40 62 M20 28 L60 50 M60 28 L20 50" stroke="${suitColor}" stroke-width="1.2" opacity="0.35"/>
          <text x="40" y="46" text-anchor="middle" font-size="22" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '7': () => {
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M18 54 Q40 20 62 54" fill="none" stroke="#f43f5e" stroke-width="5" stroke-linecap="round"/>
          <path d="M23 54 Q40 27 57 54" fill="none" stroke="#fbbf24" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M28 54 Q40 34 52 54" fill="none" stroke="#34d399" stroke-width="4" stroke-linecap="round"/>
          <circle cx="20" cy="56" r="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.4"/>
          <circle cx="60" cy="56" r="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.4"/>
          <text x="40" y="72" text-anchor="middle" font-size="16" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '8': () => {
        const c = red ? '#e11d48' : '#1e3a8a';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <rect x="22" y="14" width="36" height="50" rx="6" fill="#fef3c7" stroke="#92400e" stroke-width="2.2"/>
          <path d="M26 20 L54 20 L40 39 Z" fill="${c}" opacity="0.85"/>
          <path d="M26 58 L54 58 L40 39 Z" fill="#ffd54f" opacity="0.9"/>
          <rect x="18" y="11" width="44" height="5" rx="2" fill="#d4af37" stroke="#78350f" stroke-width="1.3"/>
          <rect x="18" y="62" width="44" height="5" rx="2" fill="#d4af37" stroke="#78350f" stroke-width="1.3"/>
          <text x="40" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '9': () => {
        const c = red ? '#f43f5e' : '#3b82f6';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M18 46 L14 22 L30 34 L40 16 L50 34 L66 22 L62 46 Z" fill="#ffd54f" stroke="#92400e" stroke-width="2" stroke-linejoin="round"/>
          <rect x="18" y="45" width="44" height="8" rx="3" fill="#f59e0b" stroke="#92400e" stroke-width="1.6"/>
          <circle cx="28" cy="49" r="2.6" fill="#fff"/>
          <circle cx="40" cy="49" r="3" fill="${c}"/>
          <circle cx="52" cy="49" r="2.6" fill="#fff"/>
          <text x="40" y="71" text-anchor="middle" font-size="18" font-weight="800" fill="${suitColor}">${s}</text>
        </svg>`;
      },
      '10': () => {
        const c = red ? '#fb7185' : '#38bdf8';
        return `<svg class="royal-svg" viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="38" r="25" fill="${c}" stroke="#d4af37" stroke-width="3.5"/>
          <circle cx="40" cy="38" r="19" fill="#fffdf7" stroke="#92400e" stroke-width="1.5"/>
          <circle cx="40" cy="38" r="13" fill="none" stroke="${suitColor}" stroke-width="1.6" stroke-dasharray="4 3"/>
          <text x="40" y="45" text-anchor="middle" font-size="20" font-weight="800" fill="${suitColor}">${s}</text>
          <text x="40" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">★ 10 ★</text>
        </svg>`;
      }
    };

    if (numIcons[card.rank]) return numIcons[card.rank]();
    return `<span style="font-size: calc(var(--card-w) * 0.62); color: ${suitColor}; line-height: 1;">${s}</span>`;
  }

  const ANIMAL_ICONS = {
    '♠': { A:'🐺', '2':'🐱', '3':'🐶', '4':'🐻', '5':'🐼', '6':'🐨', '7':'🦊', '8':'🐯', '9':'🐴', '10':'🦓', J:'🦉', Q:'🦚', K:'🦁' },
    '♥': { A:'🦢', '2':'🐰', '3':'🐹', '4':'🐤', '5':'🐥', '6':'🐿️', '7':'🦔', '8':'🦩', '9':'🐬', '10':'🦄', J:'🦋', Q:'🦌', K:'🦅' },
    '♦': { A:'🐙', '2':'🐸', '3':'🐢', '4':'🦎', '5':'🦀', '6':'🐠', '7':'🐡', '8':'🦈', '9':'🐊', '10':'🦒', J:'🐒', Q:'🐆', K:'🐘' },
    '♣': { A:'🐝', '2':'🐞', '3':'🐌', '4':'🐜', '5':'🦜', '6':'🐧', '7':'🦇', '8':'🦘', '9':'🦬', '10':'🦛', J:'🦝', Q:'🦙', K:'🦍' }
  };

  const FRUIT_ICONS = {
    '♠': { A:'🫐', '2':'🍇', '3':'🍇', '4':'🍆', '5':'🫒', '6':'🌰', '7':'🥥', '8':'🥑', '9':'🥝', '10':'🍐', J:'🍈', Q:'🥭', K:'🍍' },
    '♥': { A:'🍓', '2':'🍒', '3':'🍎', '4':'🍉', '5':'🍅', '6':'🌶️', '7':'🍑', '8':'🌺', '9':'🍧', '10':'🧁', J:'🍦', Q:'🍰', K:'🎂' },
    '♦': { A:'🍊', '2':'🍋', '3':'🍌', '4':'🍍', '5':'🥭', '6':'🍑', '7':'🥕', '8':'🌽', '9':'🍯', '10':'🥞', J:'🥐', Q:'🧀', K:'👑' },
    '♣': { A:'🍏', '2':'🍐', '3':'🥝', '4':'🥑', '5':'🍈', '6':'🥦', '7':'🥒', '8':'🥬', '9':'🫛', '10':'🌿', J:'🍀', Q:'🌴', K:'🌳' }
  };

  function getAnimalCardCenter(card) {
    const icon = (ANIMAL_ICONS[card.suit] && ANIMAL_ICONS[card.suit][card.rank]) || card.suit;
    return `<span class="emoji-center">${icon}</span>`;
  }

  function getFruitCardCenter(card) {
    const icon = (FRUIT_ICONS[card.suit] && FRUIT_ICONS[card.suit][card.rank]) || card.suit;
    return `<span class="emoji-center">${icon}</span>`;
  }


  function getCardCenterHtml(card, theme) {
    if (!card) return '';
    if (theme === 'royal') return getRoyalCardCenter(card);
    if (theme === 'animals') return getAnimalCardCenter(card);
    if (theme === 'fruits') return getFruitCardCenter(card);
    if (theme === 'alt') {
      const altColors = { '♥': '#dc2626', '♠': '#9333ea', '♦': '#2563eb', '♣': '#16a34a' };
      return `<span class="classic-suit-center" style="color:${altColors[card.suit] || '#1e293b'};">${card.suit}</span>`;
    }
    const suitColor = isRed(card.suit) ? '#e62e62' : '#1e293b';
    return `<span class="classic-suit-center" style="color:${suitColor};">${card.suit}</span>`;
  }

  function applyCardThemeClasses(el, theme) {
    if (!el) return;
    Array.from(el.classList).forEach(cls => {
      if (cls.startsWith('theme-')) el.classList.remove(cls);
    });
    if (!theme || theme === 'classic') return;
    if (theme.startsWith('pastel-')) {
      el.classList.add('theme-pastel', `theme-${theme}`);
    } else {
      el.classList.add(`theme-${theme}`);
    }
  }

  function populateCardThemeSelectsForGame(gameId, S) {
    const isEs = (App.core.i18n ? App.core.i18n.getLang() : (App.state.currentLang || 'en')) === 'es';
    const opts = [
      `<option value="random">${isEs ? '❓ Al azar' : '❓ Random'}</option>`,
      ...SOLITAIRE_THEMES.map(t => `<option value="${t.key}">${t.icon} ${isEs ? t.labelEs : t.labelEn}</option>`)
    ].join('');
    const mainSel = document.getElementById('themeSelect');
    if (mainSel && App.state.activeGame === gameId) {
      mainSel.dataset.isSolitaireThemes = '1';
      delete mainSel.dataset.isSlidingThemes;
      mainSel.innerHTML = opts;
      mainSel.value = (S && S.themeMode) ? S.themeMode : 'royal';
    }
    const winSel = document.getElementById('winThemeSelect');
    const winGameSel = document.getElementById('winGameSelect');
    if (winSel && (App.state.activeGame === gameId || (winGameSel && winGameSel.value === gameId))) {
      winSel.dataset.isSolitaireThemes = '1';
      delete winSel.dataset.isSlidingThemes;
      winSel.innerHTML = opts;
      winSel.value = (S && S.themeMode) ? S.themeMode : 'random';
    }
  }

  solNS.SOLITAIRE_MODES = SOLITAIRE_MODES;
  solNS.SOLITAIRE_THEMES = SOLITAIRE_THEMES;
  solNS.SOLITAIRE_THEMES_LIST = SOLITAIRE_THEMES_LIST;
  solNS.MODE_LABELS = MODE_LABELS;
  solNS.isRed = isRed;
  solNS.populateSolitaireThemeSelects = populateSolitaireThemeSelects;
  solNS.populateCardThemeSelectsForGame = populateCardThemeSelectsForGame;
  solNS.applyCardThemeClasses = applyCardThemeClasses;
  solNS.getCardCenterHtml = getCardCenterHtml;
  solNS.getRoyalCardCenter = getRoyalCardCenter;
  solNS.getAnimalCardCenter = getAnimalCardCenter;
  solNS.getFruitCardCenter = getFruitCardCenter;
  solNS.ANIMAL_ICONS = ANIMAL_ICONS;
  solNS.FRUIT_ICONS = FRUIT_ICONS;
})(window.GamesApp);
