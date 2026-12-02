// Lightweight Web Audio API chimes for cozy cartoon feedback without external audio files
let audioCtx = null;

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
  const ctx = getAudioContext();
  if (!ctx) return;

  const vol = Math.min(0.18, ((settings.sfxVolume ?? 75) / 100) * 0.14);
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
    gain.gain.exponentialRampToValueAtTime(vol, now + idx * 0.055 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.055);
    osc.stop(now + idx * 0.055 + 0.15);
  });
}
