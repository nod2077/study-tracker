import type { MouseEventHandler, ReactNode } from 'react';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Course } from '../db';

/* ═══════════ Атомы UI · HyperOS ═══════════ */
export function IconBtn({ icon: IconC, label, onClick, className = '', s = 17, w = 1.8 }: {
  icon: LucideIcon; label: string; onClick?: MouseEventHandler<HTMLButtonElement>; className?: string; s?: number; w?: number;
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={`grid place-items-center rounded-full transition-transform duration-150 active:scale-[0.97] ${className}`}>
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
          className={`${value === it.v ? 'on' : ''} ${small ? 'px-3 py-1 text-[12px]' : 'flex-1 py-1.5 text-[13px]'}`}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function CheckToggle({ done, onToggle, size = 24, label = 'Отметить выполнение' }: {
  done: boolean; onToggle: () => void; size?: number; label?: string;
}) {
  return (
    <button type="button" aria-pressed={done} aria-label={label} onClick={onToggle}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full grid place-items-center transition-[transform,background-color] duration-150 active:scale-[0.97] ${
        done ? 'bg-[var(--accent)] text-white' : 'bg-[var(--control-bg)] text-transparent'
      }`}>
      {done && <Check size={Math.round(size * 0.55)} strokeWidth={2.8} className="check-pop"/>}
    </button>
  );
}

export const CourseTag = ({ course }: { course?: Course | null }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--control-bg)] px-2.5 py-[3px] text-[11px] font-medium text-[var(--text-secondary)] max-w-[160px]">
    <span className="w-1.5 h-1.5 rounded-full shrink-0"
      style={{ background: course ? course.color : 'var(--text-tertiary)' }}/>
    <span className="truncate">{course ? course.title : 'Без курса'}</span>
  </span>
);

export const Bar = ({ value, className = '', tone = 'accent' }: {
  value: number; className?: string; tone?: 'accent' | 'warm';
}) => (
  <div className={`h-1.5 rounded-full bg-[var(--track-bg)] overflow-hidden ${className}`}>
    <div className="h-full rounded-full transition-[width] duration-500 ease-[var(--ease-spring)]"
      style={{
        width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`,
        background: tone === 'warm' ? 'var(--warm)' : 'var(--accent)',
      }}/>
  </div>
);

/* Системный свитч Xiaomi HyperOS: w-11 h-6 */
export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={`w-11 h-6 rounded-full p-[2px] shrink-0 transition-[background-color,transform] duration-150 active:scale-[0.97] ${
      on ? 'bg-[var(--accent)]' : 'bg-[var(--control-bg)]'}`}>
    <span className={`block w-5 h-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)] transition-transform duration-300 ease-[var(--ease-spring)] ${
      on ? 'translate-x-5' : 'translate-x-0'}`}/>
  </button>
);

export const Stepper = ({ value, onChange, min, max, step, unit = 'мин' }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step: number; unit?: string;
}) => (
  <div className="flex items-center gap-1">
    <IconBtn icon={Minus} label="Уменьшить" onClick={() => onChange(Math.max(min, value - step))}
      className={`w-8 h-8 btn-ghost text-[var(--text-secondary)] ${value <= min ? 'opacity-30 pointer-events-none' : ''}`}/>
    <span className="min-w-[62px] text-center text-[15px] font-semibold tabular-nums text-[var(--text-primary)]">{value} {unit}</span>
    <IconBtn icon={Plus} label="Увеличить" onClick={() => onChange(Math.min(max, value + step))}
      className={`w-8 h-8 btn-ghost text-[var(--text-secondary)] ${value >= max ? 'opacity-30 pointer-events-none' : ''}`}/>
  </div>
);

export const SectionTitle = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <h3 className={`text-[13px] text-[var(--text-secondary)] font-semibold px-1 mb-2 ${className}`}>{children}</h3>
);

/* Шапка экрана в стиле Xiaomi One-Handed UI */
export const PageHeader = ({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) => (
  <header className="flex items-start justify-between pt-10 pb-4 gap-3">
    <div className="min-w-0">
      <h1 className="page-title">{title}</h1>
      {sub && <p className="text-[13px] text-[var(--text-secondary)] mt-1 truncate">{sub}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </header>
);

/* Пустое состояние без карточек-заглушек: иконка и текст прямо на фоне */
export const Empty = ({ icon: IconC = Sparkles, title, sub, cta, onCta }: {
  icon?: LucideIcon; title: string; sub?: string; cta?: string; onCta?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center py-16 text-center rise-in">
    <IconC size={56} strokeWidth={1.2} className="text-[var(--text-tertiary)] opacity-30"/>
    <p className="font-medium text-[15px] mt-3 text-[var(--text-tertiary)]">{title}</p>
    {sub && <p className="text-[13px] text-[var(--text-tertiary)] opacity-80 mt-1 leading-relaxed max-w-[260px]">{sub}</p>}
    {cta && (
      <button type="button" onClick={onCta}
        className="mt-4 h-10 px-5 rounded-[14px] bg-[var(--accent)] text-white font-semibold text-[14px] transition-transform duration-150 active:scale-[0.97]">
        {cta}
      </button>
    )}
  </div>
);
