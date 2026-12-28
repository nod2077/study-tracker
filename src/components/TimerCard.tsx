import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { fmtClock } from '../lib/format';
import type { TimerProps } from '../types';
import { Seg } from './atoms';

/* ═══════════ Pomodoro · круговой таймер в стиле Xiaomi Часы ═══════════ */
const R = 100;
const CIRC = 2 * Math.PI * R;

export function TimerCard({ mode, running, left, total, onStartPause, onReset, onMode, focusToday, sound, onSound }: TimerProps) {
  const isWork = mode === 'work';
  const progress = total > 0 ? Math.min(1, Math.max(0, left / total)) : 0;
  const ringColor = isWork ? 'var(--warm)' : 'var(--accent)';

  return (
    <section className="flex flex-col items-center rise-in" aria-label="Pomodoro-таймер">
      <Seg small items={[{ v: 'work', label: 'Работа' }, { v: 'break', label: 'Отдых' }]} value={mode} onChange={onMode}/>

      <div className="relative mt-10 w-[264px] h-[264px] grid place-items-center">
        <svg viewBox="0 0 240 240" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="120" cy="120" r={R}
            fill="none"
            stroke="var(--track-bg)"
            strokeWidth="14"
          />
          <circle
            cx="120" cy="120" r={R}
            fill="none"
            stroke={ringColor}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - progress)}
            className="transition-[stroke-dashoffset,stroke] duration-500 ease-[var(--ease-spring)]"
          />
        </svg>
        <div className="relative flex flex-col items-center">
          <div
            role="timer"
            className="text-6xl leading-none font-medium tabular-nums tracking-[-0.02em] text-[var(--text-primary)]"
          >
            {fmtClock(left)}
          </div>
          <p className="text-[13px] text-[var(--text-tertiary)] mt-2.5">
            {isWork ? 'Фокус-сессия' : 'Перерыв'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-8 mt-10">
        <button
          type="button"
          aria-label="Сбросить таймер"
          title="Сбросить таймер"
          onClick={onReset}
          className="w-14 h-14 rounded-full grid place-items-center bg-[var(--control-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-transform duration-150 active:scale-[0.97]"
        >
          <RotateCcw size={22} strokeWidth={2}/>
        </button>
        <button
          type="button"
          aria-label={running ? 'Пауза' : 'Старт'}
          title={running ? 'Пауза' : 'Старт'}
          onClick={onStartPause}
          className="w-[76px] h-[76px] rounded-full grid place-items-center bg-[var(--warm)] text-white shadow-[0_12px_28px_-10px_rgba(255,105,0,0.6)] transition-transform duration-150 active:scale-[0.97]"
        >
          {running
            ? <Pause size={30} fill="currentColor" strokeWidth={0}/>
            : <Play size={30} fill="currentColor" strokeWidth={0} className="translate-x-[3px]"/>}
        </button>
      </div>

      <div className="flex items-center gap-3 mt-7">
        <button
          type="button"
          aria-label={sound ? 'Выключить звук' : 'Включить звук'}
          title={sound ? 'Выключить звук' : 'Включить звук'}
          onClick={() => onSound(!sound)}
          className={`w-9 h-9 rounded-full grid place-items-center bg-[var(--control-bg)] transition-transform duration-150 active:scale-[0.97] ${
            sound ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]'}`}
        >
          {sound ? <Volume2 size={17}/> : <VolumeX size={17}/>}
        </button>
        <p className="text-[13px] text-[var(--text-secondary)]">
          Сегодня <span className="font-semibold tabular-nums text-[var(--warm)]">{focusToday}</span> мин фокуса
        </p>
      </div>
    </section>
  );
}
