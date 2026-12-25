import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { fmtClock } from '../lib/format';
import type { TimerProps } from '../types';
import { IconBtn, Seg, Bar } from './atoms';

/* ═══════════ Pomodoro-плитка ═══════════ */
export function TimerCard({ mode, running, left, total, onStartPause, onReset, onMode, focusToday, sound, onSound }: TimerProps) {
  return (
    <section className="glass rounded-3xl p-4 rise-in" aria-label="Pomodoro-таймер">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${running ? 'bg-[var(--accent)] pulse-dot' : 'bg-[var(--text-tertiary)]'}`}/>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-tertiary)] font-semibold">Pomodoro</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Seg small items={[{ v: 'work', label: 'Работа' }, { v: 'break', label: 'Отдых' }]} value={mode} onChange={onMode}/>
          <IconBtn icon={sound ? Volume2 : VolumeX} label={sound ? 'Выключить звук' : 'Включить звук'} onClick={() => onSound(!sound)}
            className={`w-8 h-8 hover:bg-[var(--glass-bg)] ${sound ? 'text-[var(--text-secondary)]' : 'text-[var(--text-tertiary)]'}`}/>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3 gap-3">
        <div>
          <div role="timer" className="text-[50px] leading-none font-light tabular-nums tracking-tight text-[var(--text-primary)]">{fmtClock(left)}</div>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-2">{mode === 'work' ? 'Фокус-сессия' : 'Перерыв'} · сегодня {focusToday} мин фокуса</p>
        </div>
        <div className="flex items-start gap-3 shrink-0">
          <div className="flex flex-col items-center gap-1">
            <IconBtn icon={RotateCcw} label="Сбросить таймер" onClick={onReset} s={19} className="w-11 h-11 btn-ghost text-[var(--text-secondary)]"/>
            <span className="text-[10px] text-[var(--text-tertiary)]">Сброс</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button type="button" aria-label={running ? 'Пауза' : 'Старт'} onClick={onStartPause}
              className="btn-primary w-14 h-14 rounded-full grid place-items-center transition-all duration-200 active:scale-90">
              {running ? <Pause size={24} fill="currentColor" strokeWidth={0}/> : <Play size={24} fill="currentColor" strokeWidth={0}/>}
            </button>
            <span className="text-[10px] text-[var(--text-tertiary)]">{running ? 'Пауза' : 'Старт'}</span>
          </div>
        </div>
      </div>
      <Bar value={total > 0 ? left / total : 0} className="mt-4"/>
    </section>
  );
}
