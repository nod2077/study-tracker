import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Settings } from '../db';
import type { TimerMode } from '../types';
import { chime, ensureAudio } from '../lib/audio';
import { fmtClock } from '../lib/format';

export function usePomodoro(settings: Settings, onComplete: (finished: TimerMode) => void) {
  const secondsFor = (m: TimerMode) => (m === 'work' ? settings.workMin : settings.breakMin) * 60;
  const [mode, setMode] = useState<TimerMode>('work');
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(() => settings.workMin * 60);
  const endsAt = useRef(0);
  const total = secondsFor(mode);
  const remaining = () => Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));

  const complete = useEffectEvent(() => {
    const next: TimerMode = mode === 'work' ? 'break' : 'work';
    setRunning(false); setMode(next); setLeft(secondsFor(next));
    if (settings.sound) chime(mode === 'break');
    onComplete(mode);
  });

  useEffect(() => {
    if (!running) return;
    let done = false;
    const tick = () => {
      const s = remaining();
      setLeft(s);
      if (s === 0 && !done) { done = true; complete(); }
    };
    const iv = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', tick); };
  }, [running]);

  const resetLeft = useEffectEvent(() => { if (!running) setLeft(total); });
  useEffect(() => { resetLeft(); }, [settings.workMin, settings.breakMin]);

  useEffect(() => {
    document.title = running ? `${fmtClock(left)} · ${mode === 'work' ? 'Фокус' : 'Отдых'} — To-Do` : 'Учебный To-Do трекер';
  }, [left, running, mode]);

  return {
    mode, running, left, total,
    onStartPause: () => {
      if (running) { setLeft(remaining()); setRunning(false); return; }
      ensureAudio();
      const base = left > 0 ? left : total;
      endsAt.current = Date.now() + base * 1000;
      setLeft(base); setRunning(true);
    },
    onReset: () => { setRunning(false); setLeft(total); },
    onMode: (m: TimerMode) => { if (m !== mode) { setRunning(false); setMode(m); setLeft(secondsFor(m)); } },
  };
}
