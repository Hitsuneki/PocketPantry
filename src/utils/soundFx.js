// Short action-specific clips live in public/audio/sfx. Legacy actions without
// a dedicated clip continue to use the lightweight Web Audio fallback below.
const FILE_SFX = {
  'clean-sweep': 'clean-sweep.wav',
  'till-land': 'till-land.wav',
  'water-fertilizer': 'water-fertilizer.wav',
  'game-mode-switch': 'game-mode switch.wav',
  claim: 'claim.wav',
  'hud-open': 'hud open.wav',
  'level-up': 'level up.wav',
  'brew-reveal': 'brew reveal.wav',
  'cook-bake-reveal': 'cook_bake reveal.wav',
  'rune-reveal': 'rune reveal.wav',
  'central-rune-totem': 'central rune totem placement.wav',
  'item-click': 'item click.wav',
  'workstation-click': 'workstation click.wav',
  'failed-discovery': 'failed discovery.wav',
  'return-item': "'X'.wav",
  'appliance-process': 'appliance process.wav',
  collection: 'collection.wav',
  'hud-back': 'general hud back sfx.wav',
};

let audioCtx = null;
const MAX_SFX_POOL = 6;
const sfxPool = new Map(); // url -> HTMLAudioElement (bounded LRU pool)

function playPooledAudio(url, volume) {
  let audio = sfxPool.get(url);
  if (audio) {
    // Refresh LRU order
    sfxPool.delete(url);
    sfxPool.set(url, audio);
    audio.pause();
    audio.currentTime = 0;
  } else {
    if (sfxPool.size >= MAX_SFX_POOL) {
      const oldestKey = sfxPool.keys().next().value;
      const oldestAudio = sfxPool.get(oldestKey);
      if (oldestAudio) {
        oldestAudio.pause();
        oldestAudio.removeAttribute('src');
        oldestAudio.load();
      }
      sfxPool.delete(oldestKey);
    }
    audio = new Audio(url);
    audio.preload = 'none';
    sfxPool.set(url, audio);
  }
  audio.volume = volume;
  audio.play().catch(() => {});
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSfx(type, settings) {
  if (!settings?.sfxEnabled || (settings?.sfxVolume ?? 0) <= 0) return;

  const volume = Math.min(1, (settings.sfxVolume ?? 75) / 100);
  const file = FILE_SFX[type];
  if (file && typeof Audio !== 'undefined') {
    playPooledAudio(`/audio/sfx/${encodeURIComponent(file)}`, volume);
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const fallbackVolume = Math.min(0.18, volume * 0.14);
  const now = ctx.currentTime;
  const tones = {
    pop: [520, 680],
    rotate: [440, 587],
    cook: [392, 523, 659],
    collect: [587, 784, 988],
    upgrade: [523, 659, 784, 1046],
    sparkle: [880, 1174],
    error: [260, 210],
  }[type] || [520];

  tones.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'error' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.055);
    gain.gain.setValueAtTime(0.001, now + idx * 0.055);
    gain.gain.exponentialRampToValueAtTime(fallbackVolume, now + idx * 0.055 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.055);
    osc.stop(now + idx * 0.055 + 0.15);
  });
}
