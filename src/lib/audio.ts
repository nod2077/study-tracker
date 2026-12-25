/* Звук завершения сессии */
let AC: AudioContext | null = null;
export const ensureAudio = () => {
  try {
    if (!AC) { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (C) AC = new C(); }
    if (AC && AC.state === 'suspended') void AC.resume();
  } catch { /* без звука */ }
};
export const chime = (soft: boolean) => {
  try {
    if (!AC) return;
    const t0 = AC.currentTime, notes = soft ? [523.25, 659.25] : [659.25, 880];
    notes.forEach((f, i) => {
      const o = AC!.createOscillator(), g = AC!.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const st = t0 + i * 0.14;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.16, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.7);
      o.connect(g); g.connect(AC!.destination); o.start(st); o.stop(st + 0.75);
    });
  } catch { /* без звука */ }
};
