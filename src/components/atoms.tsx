import type { MouseEventHandler, ReactNode } from 'react';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Course } from '../db';

/* ═══════════ Атомы UI ═══════════ */
export function IconBtn({ icon: IconC, label, onClick, className = '', s = 17, w = 1.8 }: {
  icon: LucideIcon; label: string; onClick?: MouseEventHandler<HTMLButtonElement>; className?: string; s?: number; w?: number;
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={`grid place-items-center rounded-full transition-all duration-200 active:scale-90 ${className}`}>
      <IconC size={s} strokeWidth={w}/>
    </button>
  );
}

export function Seg<T extends string>({ items, value, onChange, small = false, className = '' }: {
  items: { v: T; label: string }[]; value: T; onChange: (v: T) => void; small?: boolean; className?: string;
}) {
  return (
    <div className={`seg ${className}`}>
      {items.map(it => (
        <button key={it.v} type="button" onClick={() => onChange(it.v)}
          className={`${value === it.v ? 'on' : ''} ${small ? 'px-3 py-1 text-[12px]' : 'flex-1 py-1.5 text-[13px]'} transition-all active:scale-95`}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function CheckToggle({ done, onToggle, size = 26, label = 'Отметить выполнение' }: {
  done: boolean; onToggle: () => void; size?: number; label?: string;
}) {
  return (
    <button type="button" aria-pressed={done} aria-label={label} onClick={onToggle}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full grid place-items-center transition-all duration-200 active:scale-90 ${
        done ? 'bg-[var(--accent)] text-white shadow-[0_0_16px_rgba(0,122,255,0.25)]' 
             : 'border-[1.5px] border-[var(--text-tertiary)] bg-transparent text-transparent hover:border-[var(--text-secondary)]'}`}>
      {done && <Check size={Math.round(size * 0.55)} strokeWidth={2.8} className="check-pop"/>}
    </button>
  );
}

export const CourseTag = ({ course }: { course?: Course | null }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border)] px-2.5 py-[3px] text-[11px] font-medium text-[var(--text-secondary)] max-w-[140px]">
    <span className="w-1.5 h-1.5 rounded-full shrink-0"
      style={{ background: course ? course.color : 'var(--text-tertiary)', boxShadow: course ? `0 0 8px ${course.color}55` : 'none' }}/>
    <span className="truncate">{course ? course.title : 'Без курса'}</span>
  </span>
);

export const Bar = ({ value, className = '' }: { value: number; className?: string }) => (
  <div className={`h-1 rounded-full bg-[var(--glass-border)] overflow-hidden ${className}`}>
    <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
      style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }}/>
  </div>
);

export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={`w-[46px] h-[28px] rounded-full p-[3px] shrink-0 transition-colors duration-300 active:scale-95 ${on ? 'bg-[var(--accent)]' : 'bg-[var(--glass-border)]'}`}>
    <span className={`block w-[22px] h-[22px] rounded-full bg-white shadow transition-transform duration-300 ${on ? 'translate-x-[18px]' : 'translate-x-0'}`}/>
  </button>
);

export const Stepper = ({ value, onChange, min, max, step, unit = 'мин' }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step: number; unit?: string;
}) => (
  <div className="flex items-center gap-1.5">
    <IconBtn icon={Minus} label="Уменьшить" onClick={() => onChange(Math.max(min, value - step))}
      className={`w-8 h-8 btn-ghost text-[var(--text-secondary)] ${value <= min ? 'opacity-30 pointer-events-none' : ''}`}/>
    <span className="min-w-[62px] text-center text-[15px] font-semibold tabular-nums text-[var(--text-primary)]">{value} {unit}</span>
    <IconBtn icon={Plus} label="Увеличить" onClick={() => onChange(Math.min(max, value + step))}
      className={`w-8 h-8 btn-ghost text-[var(--text-secondary)] ${value >= max ? 'opacity-30 pointer-events-none' : ''}`}/>
  </div>
);

export const SectionTitle = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <h3 className={`text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] font-semibold px-1 mb-2 ${className}`}>{children}</h3>
);

export const PageHeader = ({ title, sub, onAdd, addLabel }: { title: string; sub?: string; onAdd?: () => void; addLabel?: string }) => (
  <header className="flex items-start justify-between pt-1">
    <div className="min-w-0">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">{title}</h1>
      {sub && <p className="text-[13px] text-[var(--text-tertiary)] mt-1 truncate">{sub}</p>}
    </div>
    {onAdd && (
      <button type="button" aria-label={addLabel} title={addLabel} onClick={onAdd}
        className="btn-primary w-11 h-11 rounded-full grid place-items-center shrink-0 transition-all duration-200 active:scale-90">
        <Plus size={22} strokeWidth={2.4}/>
      </button>
    )}
  </header>
);

export const Empty = ({ icon: IconC = Sparkles, title, sub, cta, onCta }: {
  icon?: LucideIcon; title: string; sub?: string; cta?: string; onCta?: () => void;
}) => (
  <div className="glass rounded-3xl p-6 text-center rise-in">
    <div className="w-14 h-14 rounded-full glass-soft grid place-items-center mx-auto text-[var(--text-tertiary)]"><IconC size={26}/></div>
    <p className="font-semibold text-[15px] mt-3 text-[var(--text-primary)]">{title}</p>
    {sub && <p className="text-[13px] text-[var(--text-tertiary)] mt-1 leading-relaxed">{sub}</p>}
    {cta && <button type="button" onClick={onCta} className="btn-primary h-11 px-6 rounded-full font-semibold text-[14px] mt-4 transition-all active:scale-95">{cta}</button>}
  </div>
);
