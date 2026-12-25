/* ============================================================================
   GamesApp — Core Audio Engine (Web Audio API, Victory Fanfare, 15 BG Tracks)
   Extracted verbatim from public/html_pages/rubik_matrix.html (100% fidelity)
   ============================================================================ */
((App) => {
  'use strict';

  const { refillBag, nextFromBag } = App.utils;

  // =========================================================================
  // SONIDO DE VICTORIA CON WEB AUDIO API ("TA-TA-TÁN" FANFARRIA)
  // =========================================================================
  let audioCtx = null;
  let hasPlayedWinFanfare = false;

  function ensureAudioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => {
        if (bgMusicEnabled) {
          restartBgMusicLoop();
        }
      }).catch(() => {});
    }
    return audioCtx;
  }

  function playTone(ctx, freq, startOffset, duration, volume = 0.16, type = 'triangle') {
    // Soporta tanto playTone(ctx, freq, offset, dur, vol, type) como playTone(freq, offset, dur, vol, type)
    if (typeof ctx === 'number') {
      type = (typeof volume === 'string') ? volume : 'triangle';
      volume = (typeof duration === 'number') ? duration : 0.16;
      duration = (typeof startOffset === 'number') ? startOffset : 0.08;
      startOffset = (typeof freq === 'number') ? freq : 0;
      freq = ctx;
      ctx = ensureAudioContext();
    }
    if (!ctx || typeof ctx.createOscillator !== 'function') return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + (startOffset || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playVictorySound() {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    // Melodía de celebración alegre (~2.15 segundos): arpegio festivo + cadencia triunfal
    const notes = [
      // Frase 1: impulso alegre (0.00s - 0.65s)
      { f: 523.25, t: 0.00, d: 0.16, v: 0.16, w: 'triangle' }, // C5
      { f: 659.25, t: 0.14, d: 0.16, v: 0.16, w: 'triangle' }, // E5
      { f: 783.99, t: 0.28, d: 0.18, v: 0.17, w: 'triangle' }, // G5
      { f: 1046.50, t: 0.44, d: 0.24, v: 0.18, w: 'triangle' }, // C6
      { f: 1318.51, t: 0.46, d: 0.24, v: 0.09, w: 'sine' },     // E6 brillo

      // Frase 2: rebote festivo (0.72s - 1.35s)
      { f: 880.00, t: 0.72, d: 0.15, v: 0.15, w: 'triangle' }, // A5
      { f: 987.77, t: 0.87, d: 0.15, v: 0.15, w: 'triangle' }, // B5
      { f: 1046.50, t: 1.02, d: 0.30, v: 0.18, w: 'triangle' }, // C6
      { f: 1567.98, t: 1.05, d: 0.32, v: 0.09, w: 'sine' },     // G6 brillo

      // Frase 3: acorde final de victoria (~2.15s total)
      { f: 523.25, t: 1.38, d: 0.75, v: 0.15, w: 'triangle' }, // C5
      { f: 659.25, t: 1.40, d: 0.75, v: 0.15, w: 'triangle' }, // E5
      { f: 783.99, t: 1.42, d: 0.75, v: 0.16, w: 'triangle' }, // G5
      { f: 1046.50, t: 1.44, d: 0.78, v: 0.18, w: 'sine' },     // C6
      { f: 1318.51, t: 1.56, d: 0.62, v: 0.10, w: 'sine' }      // E6 final
    ];

    for (const n of notes) {
      playTone(ctx, n.f, n.t, n.d, n.v, n.w);
    }
  }

  // =========================================================================
  // MÚSICA DE FONDO EN BUCLE (>= 65 SEGUNDOS DE DESARROLLO DISTINTO POR PISTA)
  // =========================================================================
  let bgMusicEnabled = false;
  let bgMusicTimer = null;
  let bgStep = 0;
  let musicMode = 'random';
  let melodyMode = 'fixed';
  let selectedMelodyPart = 'all';
  const MELODY_PARTS = ['all'];
  let bgMasterGain = 0.45;

  function pickRandomMelodyPart(avoidSame = true) {
    selectedMelodyPart = 'all';
    return 'all';
  }

  // Cada pista define su motivo principal (32 pasos) + variación (32 pasos) + puente B (32 pasos)
  // y el constructor `buildFull65SecTrack` expande 12 secciones (~384 pasos = 65 a 78 segundos continuos
  // de frases distintas, modulaciones y variaciones rítmicas antes de reiniciar el loop).
  const RAW_TRACK_SEEDS = [
    {
      // 0: Piano & Strings (basado en el audio de video_1.mp4 - Do menor / Fa menor / Sol menor)
      tempoMs: 195,
      melA: [
        523.25, 622.25, 783.99, 622.25,  523.25, 622.25, 783.99, 698.46,
        622.25, 587.33, 523.25, 466.16,  523.25, 587.33, 622.25, 0,
        466.16, 587.33, 698.46, 587.33,  466.16, 587.33, 698.46, 622.25,
        587.33, 523.25, 493.88, 392.00,  523.25, 0,      523.25, 0
      ],
      melB: [
        783.99, 0, 698.46, 0,  622.25, 0, 587.33, 0,
        523.25, 0, 466.16, 0,  392.00, 0, 349.23, 0,
        622.25, 0, 587.33, 0,  523.25, 0, 466.16, 0,
        392.00, 349.23, 311.13, 293.66, 261.63, 0, 0, 0
      ],
      harm: [
        261.63, 311.13, 392.00, 311.13,  261.63, 311.13, 392.00, 349.23,
        311.13, 293.66, 261.63, 233.08,  196.00, 246.94, 293.66, 246.94,
        233.08, 293.66, 349.23, 293.66,  233.08, 293.66, 349.23, 311.13,
        293.66, 261.63, 246.94, 196.00,  261.63, 0,      261.63, 0
      ],
      bass: [
        130.81, 0, 196.00, 0,  130.81, 0, 196.00, 0,
        130.81, 0, 116.54, 0,  98.00,  0, 146.83, 0,
        116.54, 0, 174.61, 0,  116.54, 0, 174.61, 0,
        98.00,  0, 146.83, 0,  130.81, 0, 130.81, 0
      ]
    },
    {
      // 1: That Special Day (Warm Piano - estilo balada luminosa en Do mayor)
      tempoMs: 210,
      melA: [
        783.99, 0, 659.25, 523.25,  587.33, 0, 659.25, 783.99,
        880.00, 0, 783.99, 659.25,  698.46, 0, 659.25, 587.33,
        659.25, 0, 523.25, 392.00,  587.33, 0, 659.25, 587.33,
        523.25, 0, 0,      0,       523.25, 0, 587.33, 659.25
      ],
      melB: [
        1046.50, 0, 987.77, 880.00,  783.99, 0, 880.00, 987.77,
        880.00,  0, 783.99, 698.46,  783.99, 0, 659.25, 587.33,
        659.25,  0, 783.99, 880.00,  783.99, 0, 659.25, 587.33,
        523.25,  0, 0,      0,       523.25, 0, 0,      0
      ],
      harm: [
        261.63, 329.63, 392.00, 329.63,  246.94, 293.66, 392.00, 293.66,
        220.00, 261.63, 329.63, 261.63,  174.61, 220.00, 261.63, 220.00,
        261.63, 329.63, 392.00, 329.63,  293.66, 349.23, 440.00, 349.23,
        196.00, 246.94, 293.66, 246.94,  261.63, 329.63, 392.00, 0
      ],
      bass: [
        130.81, 0, 196.00, 0,  123.47, 0, 196.00, 0,
        110.00, 0, 164.81, 0,  87.31,  0, 130.81, 0,
        130.81, 0, 196.00, 0,  146.83, 0, 220.00, 0,
        98.00,  0, 146.83, 0,  130.81, 0, 130.81, 0
      ]
    },
    {
      // 2: Puzzle Bounce (original)
      tempoMs: 185,
      melA: [
        523.25, 0,      659.25, 783.99,  659.25, 0,      587.33, 523.25,
        493.88, 0,      587.33, 698.46,  587.33, 0,      493.88, 392.00,
        440.00, 0,      523.25, 659.25,  523.25, 0,      440.00, 392.00,
        349.23, 0,      440.00, 523.25,  493.88, 523.25, 587.33, 0
      ],
      melB: [
        783.99, 659.25, 523.25, 659.25,  783.99, 880.00, 783.99, 659.25,
        698.46, 587.33, 493.88, 587.33,  698.46, 783.99, 698.46, 587.33,
        659.25, 523.25, 440.00, 523.25,  659.25, 783.99, 659.25, 523.25,
        587.33, 493.88, 440.00, 493.88,  523.25, 0,      523.25, 0
      ],
      harm: [
        0,      329.63, 0,      392.00,  0,      329.63, 0,      392.00,
        0,      293.66, 0,      349.23,  0,      293.66, 0,      349.23,
        0,      261.63, 0,      329.63,  0,      261.63, 0,      329.63,
        0,      220.00, 0,      261.63,  0,      246.94, 0,      293.66
      ],
      bass: [
        130.81, 0, 196.00, 0,  130.81, 0, 196.00, 0,
        98.00,  0, 146.83, 0,  98.00,  0, 146.83, 0,
        110.00, 0, 164.81, 0,  110.00, 0, 164.81, 0,
        87.31,  0, 130.81, 0,  98.00,  0, 146.83, 0
      ]
    },
    {
      // 3: Crystal Matrix (original)
      tempoMs: 170,
      melA: [
        659.25, 587.33, 523.25, 392.00,  440.00, 523.25, 587.33, 659.25,
        783.99, 659.25, 587.33, 493.88,  523.25, 587.33, 659.25, 783.99,
        880.00, 783.99, 659.25, 523.25,  587.33, 659.25, 783.99, 659.25,
        587.33, 523.25, 493.88, 392.00,  523.25, 0,      523.25, 0
      ],
      melB: [
        1046.50, 880.00, 783.99, 659.25, 783.99, 880.00, 1046.50, 783.99,
        987.77,  783.99, 659.25, 587.33, 659.25, 783.99, 987.77,  783.99,
        880.00,  659.25, 587.33, 523.25, 587.33, 659.25, 880.00,  659.25,
        783.99,  659.25, 587.33, 493.88, 523.25, 0,      0,       0
      ],
      harm: [
        261.63, 0, 329.63, 0,  261.63, 0, 329.63, 0,
        246.94, 0, 293.66, 0,  246.94, 0, 293.66, 0,
        220.00, 0, 261.63, 0,  220.00, 0, 261.63, 0,
        196.00, 0, 246.94, 0,  261.63, 0, 329.63, 0
      ],
      bass: [
        130.81, 0, 0, 130.81,  130.81, 0, 196.00, 0,
        123.47, 0, 0, 123.47,  123.47, 0, 146.83, 0,
        110.00, 0, 0, 110.00,  110.00, 0, 164.81, 0,
        98.00,  0, 146.83, 0,  130.81, 0, 196.00, 0
      ]
    },
    {
      // 4: Retro Chill (original)
      tempoMs: 215,
      melA: [
        392.00, 0,      493.88, 587.33,  0,      659.25, 587.33, 493.88,
        440.00, 0,      523.25, 659.25,  0,      587.33, 523.25, 440.00,
        349.23, 0,      440.00, 523.25,  0,      587.33, 523.25, 440.00,
        392.00, 440.00, 493.88, 587.33,  523.25, 0,      392.00, 0
      ],
      melB: [
        587.33, 0, 659.25, 783.99,  0, 659.25, 587.33, 493.88,
        523.25, 0, 659.25, 880.00,  0, 783.99, 659.25, 523.25,
        440.00, 0, 523.25, 698.46,  0, 659.25, 523.25, 440.00,
        493.88, 587.33, 659.25, 587.33, 523.25, 0, 0, 0
      ],
      harm: [
        196.00, 0, 246.94, 0,  196.00, 0, 246.94, 0,
        220.00, 0, 261.63, 0,  220.00, 0, 261.63, 0,
        174.61, 0, 220.00, 0,  174.61, 0, 220.00, 0,
        196.00, 0, 246.94, 0,  261.63, 0, 196.00, 0
      ],
      bass: [
        98.00,  0, 146.83, 0,  98.00,  0, 146.83, 0,
        110.00, 0, 164.81, 0,  110.00, 0, 164.81, 0,
        87.31,  0, 130.81, 0,  87.31,  0, 130.81, 0,
        98.00,  0, 146.83, 0,  130.81, 0, 98.00,  0
      ]
    },
    {
      // 5: Für Elise - Beethoven
      tempoMs: 175,
      melA: [
        659.25, 622.25, 659.25, 622.25, 659.25, 493.88, 587.33, 523.25,
        440.00, 0,      261.63, 329.63, 440.00, 493.88, 0,      329.63,
        415.30, 493.88, 523.25, 0,      329.63, 659.25, 622.25, 659.25,
        622.25, 659.25, 493.88, 587.33, 523.25, 440.00, 0,      0
      ],
      melB: [
        493.88, 523.25, 587.33, 659.25, 0, 392.00, 698.46, 659.25,
        587.33, 0,      349.23, 659.25, 587.33, 523.25, 0, 329.63,
        587.33, 523.25, 493.88, 0,      329.63, 659.25, 622.25, 659.25,
        622.25, 659.25, 493.88, 587.33, 523.25, 440.00, 0,      0
      ],
      harm: [
        220.00, 0, 220.00, 0, 220.00, 0, 220.00, 0,
        220.00, 0, 164.81, 0, 220.00, 0, 164.81, 0,
        164.81, 0, 220.00, 0, 164.81, 0, 220.00, 0,
        220.00, 0, 220.00, 0, 220.00, 0, 164.81, 0
      ],
      bass: [
        110.00, 0, 0, 0, 110.00, 0, 0, 0,
        110.00, 0, 0, 0, 110.00, 0, 0, 0,
        164.81, 0, 0, 0, 110.00, 0, 0, 0,
        110.00, 0, 0, 0, 110.00, 0, 0, 0
      ]
    },
    {
      // 6: Moonlight Sonata - Beethoven
      tempoMs: 210,
      melA: [
        329.63, 415.30, 493.88, 329.63, 415.30, 493.88, 329.63, 415.30,
        493.88, 329.63, 415.30, 493.88, 329.63, 440.00, 523.25, 329.63,
        440.00, 523.25, 329.63, 440.00, 523.25, 329.63, 440.00, 523.25,
        369.99, 440.00, 554.37, 369.99, 440.00, 554.37, 329.63, 392.00
      ],
      melB: [
        622.25, 0, 0, 622.25, 659.25, 0, 0, 554.37,
        587.33, 0, 0, 493.88, 523.25, 0, 440.00, 0,
        415.30, 493.88, 659.25, 622.25, 554.37, 493.88, 440.00, 415.30,
        369.99, 440.00, 493.88, 415.30, 329.63, 0, 0, 0
      ],
      harm: [
        246.94, 0, 0, 246.94, 0, 0, 246.94, 0,
        0, 246.94, 0, 0, 261.63, 0, 0, 261.63,
        0, 0, 261.63, 0, 0, 261.63, 0, 0,
        220.00, 0, 0, 220.00, 0, 0, 196.00, 0
      ],
      bass: [
        164.81, 0, 0, 0, 0, 0, 164.81, 0,
        0, 0, 0, 0, 164.81, 0, 0, 0,
        0, 0, 164.81, 0, 0, 0, 0, 0,
        146.83, 0, 0, 0, 0, 0, 130.81, 0
      ]
    },
    {
      // 7: Ode to Joy - Beethoven
      tempoMs: 215,
      melA: [
        659.25, 659.25, 698.46, 783.99,  783.99, 698.46, 659.25, 587.33,
        523.25, 523.25, 587.33, 659.25,  659.25, 0,      587.33, 587.33,
        659.25, 659.25, 698.46, 783.99,  783.99, 698.46, 659.25, 587.33,
        523.25, 523.25, 587.33, 659.25,  587.33, 0,      523.25, 523.25
      ],
      melB: [
        587.33, 587.33, 659.25, 523.25,  587.33, 659.25, 698.46, 659.25,
        523.25, 0,      587.33, 659.25,  698.46, 659.25, 587.33, 523.25,
        587.33, 392.00, 659.25, 0,       659.25, 659.25, 698.46, 783.99,
        783.99, 698.46, 659.25, 587.33,  523.25, 587.33, 523.25, 0
      ],
      harm: [
        392.00, 0, 392.00, 0,  392.00, 0, 392.00, 0,
        261.63, 0, 293.66, 0,  329.63, 0, 293.66, 0,
        392.00, 0, 392.00, 0,  392.00, 0, 392.00, 0,
        261.63, 0, 293.66, 0,  293.66, 0, 261.63, 0
      ],
      bass: [
        130.81, 0, 196.00, 0,  130.81, 0, 196.00, 0,
        130.81, 0, 196.00, 0,  98.00,  0, 146.83, 0,
        130.81, 0, 196.00, 0,  130.81, 0, 196.00, 0,
        130.81, 0, 98.00,  0,  130.81, 0, 261.63, 0
      ]
    },
    {
      // 8: Piano Sonata K.545 - Mozart
      tempoMs: 175,
      melA: [
        783.99, 0,      659.25, 523.25,  587.33, 659.25, 587.33, 523.25,
        493.88, 0,      493.88, 0,       523.25, 0,      523.25, 0,
        783.99, 0,      659.25, 523.25,  587.33, 659.25, 587.33, 493.88,
        523.25, 659.25, 783.99, 0,       523.25, 0,      0,      0
      ],
      melB: [
        880.00, 987.77, 1046.50, 987.77, 880.00, 783.99, 698.46, 659.25,
        698.46, 783.99, 880.00,  783.99, 698.46, 659.25, 587.33, 523.25,
        587.33, 659.25, 698.46,  783.99, 880.00, 783.99, 698.46, 587.33,
        659.25, 587.33, 523.25,  493.88, 523.25, 0,      0,      0
      ],
      harm: [
        261.63, 329.63, 392.00, 329.63,  261.63, 329.63, 392.00, 329.63,
        246.94, 293.66, 392.00, 293.66,  261.63, 329.63, 392.00, 329.63,
        261.63, 329.63, 392.00, 329.63,  246.94, 293.66, 392.00, 293.66,
        261.63, 329.63, 392.00, 0,       261.63, 0,      0,      0
      ],
      bass: [
        130.81, 0, 196.00, 0,  130.81, 0, 196.00, 0,
        98.00,  0, 146.83, 0,  130.81, 0, 196.00, 0,
        130.81, 0, 196.00, 0,  98.00,  0, 146.83, 0,
        130.81, 0, 196.00, 0,  130.81, 0, 0,      0
      ]
    },
    {
      // 9: Eine kleine Nachtmusik - Mozart
      tempoMs: 170,
      melA: [
        392.00, 0, 587.33, 0,  392.00, 0, 587.33, 0,
        783.99, 739.99, 698.46, 659.25,  622.25, 659.25, 587.33, 0,
        587.33, 0, 783.99, 0,  587.33, 0, 783.99, 0,
        880.00, 830.61, 783.99, 739.99,  698.46, 739.99, 783.99, 0
      ],
      melB: [
        987.77, 0, 783.99, 0,  880.00, 0, 659.25, 0,
        783.99, 698.46, 659.25, 587.33,  659.25, 587.33, 493.88, 0,
        587.33, 659.25, 739.99, 783.99,  880.00, 987.77, 1046.50, 987.77,
        880.00, 783.99, 739.99, 659.25,  783.99, 0,      0,       0
      ],
      harm: [
        196.00, 0, 293.66, 0,  196.00, 0, 293.66, 0,
        293.66, 0, 293.66, 0,  293.66, 0, 293.66, 0,
        293.66, 0, 392.00, 0,  293.66, 0, 392.00, 0,
        392.00, 0, 392.00, 0,  293.66, 0, 392.00, 0
      ],
      bass: [
        98.00,  0, 146.83, 0,  98.00,  0, 146.83, 0,
        146.83, 0, 98.00,  0,  146.83, 0, 98.00,  0,
        146.83, 0, 196.00, 0,  146.83, 0, 196.00, 0,
        196.00, 0, 146.83, 0,  146.83, 0, 98.00,  0
      ]
    },
    {
      // 10: Turkish March - Mozart
      tempoMs: 165,
      melA: [
        493.88, 440.00, 415.30, 440.00,  659.25, 0, 0, 0,
        739.99, 659.25, 622.25, 659.25,  783.99, 0, 0, 0,
        880.00, 783.99, 739.99, 659.25,  739.99, 659.25, 622.25, 659.25,
        587.33, 493.88, 523.25, 440.00,  329.63, 0, 0, 0
      ],
      melB: [
        659.25, 739.99, 783.99, 783.99,  880.00, 783.99, 739.99, 659.25,
        587.33, 659.25, 739.99, 739.99,  783.99, 739.99, 659.25, 587.33,
        493.88, 587.33, 659.25, 659.25,  739.99, 659.25, 587.33, 493.88,
        523.25, 493.88, 440.00, 415.30,  440.00, 0,      0,      0
      ],
      harm: [
        220.00, 0, 220.00, 0,  329.63, 0, 329.63, 0,
        246.94, 0, 246.94, 0,  329.63, 0, 329.63, 0,
        329.63, 0, 246.94, 0,  246.94, 0, 329.63, 0,
        246.94, 0, 220.00, 0,  164.81, 0, 0, 0
      ],
      bass: [
        110.00, 0, 110.00, 0,  164.81, 0, 164.81, 0,
        123.47, 0, 123.47, 0,  164.81, 0, 164.81, 0,
        164.81, 0, 123.47, 0,  123.47, 0, 164.81, 0,
        123.47, 0, 110.00, 0,  82.41,  0, 0, 0
      ]
    },
    {
      // 11: Spring - Vivaldi
      tempoMs: 170,
      melA: [
        659.25, 739.99, 739.99, 739.99,  659.25, 587.33, 987.77, 987.77,
        739.99, 659.25, 587.33, 493.88,  587.33, 659.25, 587.33, 493.88,
        659.25, 739.99, 739.99, 739.99,  659.25, 587.33, 987.77, 987.77,
        880.00, 739.99, 659.25, 587.33,  659.25, 0,      659.25, 0
      ],
      melB: [
        987.77, 880.00, 739.99, 880.00,  987.77, 1108.73, 987.77, 880.00,
        739.99, 659.25, 739.99, 880.00,  739.99, 659.25,  587.33, 493.88,
        587.33, 659.25, 739.99, 880.00,  987.77, 880.00,  739.99, 659.25,
        739.99, 659.25, 587.33, 493.88,  659.25, 0,       0,      0
      ],
      harm: [
        329.63, 0, 369.99, 0,  329.63, 0, 493.88, 0,
        369.99, 0, 293.66, 0,  293.66, 0, 246.94, 0,
        329.63, 0, 369.99, 0,  329.63, 0, 493.88, 0,
        440.00, 0, 329.63, 0,  329.63, 0, 329.63, 0
      ],
      bass: [
        164.81, 0, 0, 0,  164.81, 0, 0, 0,
        185.00, 0, 0, 0,  146.83, 0, 0, 0,
        164.81, 0, 0, 0,  164.81, 0, 0, 0,
        220.00, 0, 164.81, 0, 164.81, 0, 0, 0
      ]
    },
    {
      // 12: Canon in D - Pachelbel
      tempoMs: 210,
      melA: [
        739.99, 0, 659.25, 0,  587.33, 0, 554.37, 0,
        493.88, 0, 440.00, 0,  493.88, 0, 554.37, 0,
        587.33, 0, 554.37, 0,  493.88, 0, 440.00, 0,
        440.00, 0, 659.25, 0,  587.33, 0, 554.37, 0
      ],
      melB: [
        587.33, 739.99, 880.00, 739.99,  659.25, 880.00, 1108.73, 880.00,
        739.99, 987.77, 1174.66, 987.77, 659.25, 880.00, 1108.73, 880.00,
        493.88, 587.33, 783.99, 587.33,  587.33, 739.99, 880.00,  739.99,
        493.88, 587.33, 783.99, 587.33,  659.25, 880.00, 1108.73, 880.00
      ],
      harm: [
        369.99, 0, 329.63, 0,  293.66, 0, 277.18, 0,
        246.94, 0, 220.00, 0,  246.94, 0, 277.18, 0,
        293.66, 0, 277.18, 0,  246.94, 0, 220.00, 0,
        220.00, 0, 329.63, 0,  293.66, 0, 277.18, 0
      ],
      bass: [
        146.83, 0, 0, 0,  110.00, 0, 0, 0,
        123.47, 0, 0, 0,  82.41,  0, 0, 0,
        98.00,  0, 0, 0,  73.42,  0, 0, 0,
        98.00,  0, 0, 0,  110.00, 0, 0, 0
      ]
    },
    {
      // 13: Minuet in G - Bach
      tempoMs: 195,
      melA: [
        783.99, 0, 587.33, 659.25, 698.46, 739.99,  783.99, 0, 587.33, 0, 587.33, 0,
        880.00, 0, 659.25, 698.46, 739.99, 783.99,  880.00, 0, 739.99, 0, 587.33, 0,
        987.77, 0, 783.99, 880.00, 987.77, 739.99,  783.99, 0, 587.33, 0, 392.00, 0
      ],
      melB: [
        987.77, 0, 783.99, 880.00, 987.77, 783.99,  880.00, 0, 659.25, 739.99, 880.00, 659.25,
        783.99, 0, 587.33, 659.25, 783.99, 587.33,  739.99, 0, 587.33, 659.25, 739.99, 0,
        587.33, 659.25, 739.99, 783.99, 880.00, 987.77, 783.99, 0, 587.33, 0, 392.00, 0
      ],
      harm: [
        293.66, 0, 0, 329.63, 0, 0,  293.66, 0, 0, 0, 293.66, 0,
        329.63, 0, 0, 349.23, 0, 0,  293.66, 0, 0, 0, 293.66, 0,
        392.00, 0, 0, 369.99, 0, 0,  293.66, 0, 0, 0, 196.00, 0
      ],
      bass: [
        196.00, 0, 0, 0, 0, 0,  196.00, 0, 0, 0, 146.83, 0,
        164.81, 0, 0, 0, 0, 0,  146.83, 0, 0, 0, 146.83, 0,
        196.00, 0, 0, 0, 0, 0,  146.83, 0, 0, 0, 98.00,  0
      ]
    },
    {
      // 14: Clair de Lune - Debussy
      tempoMs: 225,
      melA: [
        622.25, 0, 554.37, 0,  622.25, 466.16, 415.30, 0,
        369.99, 0, 415.30, 0,  466.16, 554.37, 622.25, 0,
        739.99, 0, 622.25, 0,  554.37, 466.16, 415.30, 369.99,
        415.30, 0, 466.16, 0,  415.30, 0,      369.99, 0
      ],
      melB: [
        830.61, 0, 739.99, 0,  622.25, 554.37, 466.16, 0,
        554.37, 0, 622.25, 0,  739.99, 830.61, 932.33, 0,
        830.61, 739.99, 622.25, 554.37, 466.16, 415.30, 369.99, 311.13,
        369.99, 0, 415.30, 0,  369.99, 0,      311.13, 0
      ],
      harm: [
        277.18, 0, 233.08, 0,  277.18, 0, 207.65, 0,
        185.00, 0, 207.65, 0,  233.08, 0, 277.18, 0,
        311.13, 0, 277.18, 0,  233.08, 0, 207.65, 0,
        207.65, 0, 233.08, 0,  207.65, 0, 185.00, 0
      ],
      bass: [
        138.59, 0, 0, 0,  116.54, 0, 0, 0,
        92.50,  0, 0, 0,  116.54, 0, 0, 0,
        155.56, 0, 0, 0,  116.54, 0, 0, 0,
        103.83, 0, 0, 0,  92.50,  0, 0, 0
      ]
    }
  ];

  // Expande cada semilla a un arreglo sinfónico largo (> 65 segundos distintos antes de repetir el loop)
  function buildExtendedTrack(seed) {
    const mel = [];
    const harm = [];
    const bass = [];

    // Estructura de 12 secciones (~384-432 pasos -> entre 67 y 85 segundos distintos antes de reiniciar):
    // 0: Intro suave (melA sin bajo)
    // 1: Tema A completo
    // 2: Tema A' (ornamentado en octava alta en tiempos fuertes)
    // 3: Puente lírico B
    // 4: Variación B' (modulada / respuesta)
    // 5: Desarrollo C (inversión rítmica + arpegio activo)
    // 6: Puente intermedio D (registro cálido medio)
    // 7: Clímax A + B combinado
    // 8: Variación contrapuntística (armonía destacada)
    // 9: Sección contemplativa (tempo espaciado)
    // 10: Reexposición brillante A'
    // 11: Coda resolutiva antes de volver al inicio
    const targetSteps = Math.ceil(66000 / seed.tempoMs); // Garantiza >= 66 segundos por ciclo
    const baseLen = seed.melA.length;
    const totalSections = Math.max(12, Math.ceil(targetSteps / baseLen));

    for (let sec = 0; sec < totalSections; sec++) {
      const variant = sec % 12;
      for (let i = 0; i < baseLen; i++) {
        let m = (variant === 3 || variant === 4 || variant === 7 || variant === 8)
          ? seed.melB[i]
          : seed.melA[i];
        let h = seed.harm[i];
        let b = seed.bass[i];

        if (variant === 0) {
          // Intro delicada: solo melodía y armonía suave
          b = 0;
        } else if (variant === 2 || variant === 10) {
          // Variación brillante en octava superior en notas acentuadas
          if (m > 0 && i % 4 === 0 && m < 700) m *= 2;
        } else if (variant === 4) {
          // Variación en quinta / respuesta melódica
          if (m > 0 && i % 2 === 1) m *= 1.12246; // +1 tono cálido de paso
        } else if (variant === 5) {
          // Desarrollo arpegiado: intercala nota de armonía cuando hay silencio melódico
          if (m === 0 && h > 0) m = h * 2;
        } else if (variant === 6) {
          // Registro cálido grave
          if (m > 500) m *= 0.5;
        } else if (variant === 8) {
          // Contrapunto: armonía en octava superior
          if (h > 0) h *= 2;
        } else if (variant === 9) {
          // Pasaje tranquilo: deja respirar las frases pares
          if (i % 4 === 2) m = 0;
        } else if (variant === 11 && i >= baseLen - 4) {
          // Coda final antes de reiniciar el loop de > 65s
          m = (i === baseLen - 4) ? seed.melA[0] : 0;
        }

        mel.push(m);
        harm.push(h);
        bass.push(b);
      }
    }

    return { tempoMs: seed.tempoMs, melody: mel, harmony: harm, bass };
  }

  const BG_TRACKS = RAW_TRACK_SEEDS.map(buildExtendedTrack);
  const ALL_TRACK_INDICES = BG_TRACKS.map((_, idx) => idx);
  const musicBagState = { bag: [] };
  let currentTrackIndex = nextFromBag(musicBagState, ALL_TRACK_INDICES, null);

  function pickRandomMusicTrack(avoidSame = true) {
    if (BG_TRACKS.length <= 1) return 0;
    currentTrackIndex = nextFromBag(musicBagState, ALL_TRACK_INDICES, avoidSame ? currentTrackIndex : null);
    bgStep = 0;
    return currentTrackIndex;
  }

  function playBgStep() {
    if (!bgMusicEnabled) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (bgMusicEnabled) restartBgMusicLoop();
      }).catch(() => {});
      return;
    }

    const track = BG_TRACKS[currentTrackIndex] || BG_TRACKS[0];
    const len = track.melody.length;
    const idx = bgStep % len;
    const volScale = Math.max(0, Math.min(1, bgMasterGain));

    if (volScale > 0.005) {
      let mFreq = track.melody[idx];
      let hFreq = track.harmony[idx];
      let bFreq = track.bass[idx];

      if (selectedMelodyPart === 'melA') {
        mFreq = track.melody[idx % Math.max(1, Math.floor(len / 2))];
        hFreq = 0;
        bFreq = 0;
      } else if (selectedMelodyPart === 'melB') {
        const half = Math.max(1, Math.floor(len / 2));
        mFreq = track.melody[half + (idx % half)];
        hFreq = 0;
        bFreq = 0;
      } else if (selectedMelodyPart === 'arpeggio') {
        mFreq = 0;
        bFreq = 0;
      } else if (selectedMelodyPart === 'bass') {
        mFreq = 0;
        hFreq = 0;
      }

      if (mFreq > 0) {
        playTone(ctx, mFreq, 0, 0.25, 0.078 * volScale, 'triangle');
      }
      if (hFreq > 0) {
        playTone(ctx, hFreq, 0, 0.23, 0.042 * volScale, 'sine');
      }
      if (bFreq > 0) {
        playTone(ctx, bFreq, 0, 0.29, 0.088 * volScale, 'sine');
      }
    }

    bgStep++;
  }

  function restartBgMusicLoop() {
    if (bgMusicTimer) {
      clearInterval(bgMusicTimer);
      bgMusicTimer = null;
    }
    if (bgMusicEnabled) {
      const ctx = ensureAudioContext();
      const track = BG_TRACKS[currentTrackIndex] || BG_TRACKS[0];
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
          if (bgMusicEnabled) {
            playBgStep();
          }
        }).catch(() => {});
      } else {
        playBgStep();
      }
      bgMusicTimer = setInterval(playBgStep, track.tempoMs);
    }
  }

  function setBgMusic(enabled) {
    bgMusicEnabled = Boolean(enabled);
    if (bgMusicEnabled) {
      ensureAudioContext();
      restartBgMusicLoop();
    } else if (bgMusicTimer) {
      clearInterval(bgMusicTimer);
      bgMusicTimer = null;
    }
    updateMusicButtonLabel();
  }

  function stopBgMusicOnWin() {
    bgMusicEnabled = false;
    if (bgMusicTimer) {
      clearInterval(bgMusicTimer);
      bgMusicTimer = null;
    }
    updateMusicButtonLabel();
  }

  function updateMusicButtonLabel() {
    const btn = document.getElementById('btnMusic');
    if (!btn) return;
    const lang = App.core.i18n ? App.core.i18n.getLang() : App.state.currentLang;
    const labels = App.core.i18n ? App.core.i18n.MUSIC_BTN_LABELS : {};
    const pack = labels[lang] || labels.en || { on: '🎵 Music: ON', off: '🎵 Music: OFF' };
    btn.textContent = bgMusicEnabled ? pack.on : pack.off;
    btn.classList.toggle('success', bgMusicEnabled);
  }

  function startMusicOnGameplayStart() {
    bgMusicEnabled = true;
    App.state.bgMusicEnabled = true;
    updateMusicButtonLabel();
    const ctx = ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (bgMusicEnabled) restartBgMusicLoop();
      }).catch(() => {});
    } else if (bgMusicEnabled) {
      if (!bgMusicTimer) {
        restartBgMusicLoop();
      }
    }
  }

  function bindAutoUnlock() {
    ['pointerdown', 'keydown', 'touchstart'].forEach(evtName => {
      document.addEventListener(evtName, () => {
        if (bgMusicEnabled) {
          const ctx = ensureAudioContext();
          if (ctx && ctx.state === 'suspended') {
            ctx.resume().then(() => {
              if (bgMusicEnabled) restartBgMusicLoop();
            }).catch(() => {});
          } else if (!bgMusicTimer) {
            restartBgMusicLoop();
          }
        }
      }, { passive: true });
    });
  }

  function clearMusicTimer() {
    if (bgMusicTimer) {
      clearInterval(bgMusicTimer);
      bgMusicTimer = null;
    }
  }

  App.core.audio = {
    MELODY_PARTS,
    BG_TRACKS,
    ALL_TRACK_INDICES,
    ensureAudioContext,
    playTone,
    playVictorySound,
    playVictoryFanfare: playVictorySound,
    markFanfarePlayed: () => { hasPlayedWinFanfare = true; },
    resetFanfare: () => { hasPlayedWinFanfare = false; },
    hasPlayedWinFanfare: () => hasPlayedWinFanfare,
    pickRandomMelodyPart,
    pickRandomMusicTrack,
    playBgStep,
    restartBgMusicLoop,
    setBgMusic,
    stopBgMusicOnWin,
    updateMusicButtonLabel,
    startMusicOnGameplayStart,
    bindAutoUnlock,
    clearMusicTimer,
    getBgMusicEnabled: () => bgMusicEnabled,
    setBgMusicEnabled: (v) => { bgMusicEnabled = Boolean(v); App.state.bgMusicEnabled = bgMusicEnabled; },
    isTimerRunning: () => Boolean(bgMusicTimer),
    getMusicMode: () => musicMode,
    setMusicMode: (m) => { musicMode = m; App.state.musicMode = m; },
    getMelodyMode: () => melodyMode,
    setMelodyMode: (m) => { melodyMode = m; App.state.melodyMode = m; },
    getSelectedMelodyPart: () => selectedMelodyPart,
    setSelectedMelodyPart: (p) => { selectedMelodyPart = p; App.state.selectedMelodyPart = p; bgStep = 0; },
    getCurrentTrackIndex: () => currentTrackIndex,
    setCurrentTrackIndex: (i) => { currentTrackIndex = i; bgStep = 0; },
    getMasterGain: () => bgMasterGain,
    setMasterGain: (g) => { bgMasterGain = g; },
    resetFanfare: () => { hasPlayedWinFanfare = false; },
    hasPlayedFanfare: () => hasPlayedWinFanfare
  };
})(window.GamesApp);
