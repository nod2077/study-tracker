import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Layers, RefreshCw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Course, Task } from '../db';
import { IOS_COLORS } from '../db';
import { plural } from '../lib/format';
import type { DayChoice } from '../types';
import { Seg } from './atoms';

/* ═══════════ Формы и диалоги ═══════════ */
const Chip = ({ active, onClick, color, children }: { active: boolean; onClick: () => void; color: string | null; children: ReactNode }) => (
  <button type="button" onClick={onClick}
    className={`shrink-0 rounded-full px-3 py-2 text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-all active:scale-95 ${
      active ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] ring-1 ring-[var(--accent)]/30' : 'bg-[var(--glass-bg)] text-[var(--text-secondary)] border border-[var(--glass-border)] hover:text-[var(--text-primary)]'}`}>
    {color && <span className="w-1.5 h-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}55` }}/>}
    {children}
  </button>
);

const L = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <p className={`text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] font-semibold ${className}`}>{children}</p>
);

export function TaskForm({ initial, presetDay, courses, todayK, tomorrowK, onSubmit, onClose }: {
  initial: Task | null; presetDay: DayChoice; courses: Course[]; todayK: string; tomorrowK: string;
  onSubmit: (d: { title: string; courseId: string | null; date: string }) => void; onClose: () => void;
}) {
  const [title, setTitle] = useState(initial ? initial.title : '');
  const [courseId, setCourseId] = useState<string | null>(initial ? initial.courseId : null);
  const [day, setDay] = useState<DayChoice>(initial ? (initial.date === tomorrowK ? 'tomorrow' : 'today') : presetDay);
  const valid = title.trim().length > 0;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!valid) return;
    onSubmit({ title: title.trim(), courseId: courseId || null, date: day === 'today' ? todayK : tomorrowK });
  };
  return (
    <form onSubmit={submit}>
      <h2 className="text-xl font-bold tracking-tight mb-4 text-[var(--text-primary)]">{initial ? 'Редактировать задачу' : 'Новая задача'}</h2>
      <L>Название</L>
      <input autoFocus value={title} onChange={e => setTitle(e.target.value)} maxLength={140} aria-label="Название задачи"
        placeholder="Например: свёрстать макет карточки" className="field w-full px-4 py-3 mt-1.5"/>
      <L className="mt-4">Курс</L>
      <div className="flex gap-2 overflow-x-auto no-sb mt-1.5 pb-1 -mx-1 px-1">
        <Chip active={courseId === null} onClick={() => setCourseId(null)} color={null}>Без курса</Chip>
        {courses.map(c => <Chip key={c.id} active={courseId === c.id} onClick={() => setCourseId(c.id)} color={c.color}>{c.title}</Chip>)}
      </div>
      <L className="mt-3">Дата</L>
      <Seg className="mt-1.5" items={[{ v: 'today', label: 'Сегодня' }, { v: 'tomorrow', label: 'Завтра' }]} value={day} onChange={setDay}/>
      <button type="submit" disabled={!valid} className="btn-primary w-full h-12 rounded-2xl font-semibold text-[15px] mt-5 transition-all active:scale-[0.98]">
        {initial ? 'Сохранить' : 'Добавить задачу'}
      </button>
      <button type="button" onClick={onClose} className="btn-ghost w-full h-11 rounded-2xl text-[14px] text-[var(--text-secondary)] mt-2 transition-all active:scale-[0.98]">Отмена</button>
    </form>
  );
}

export function CourseForm({ defaultColor, onSubmit, onClose }: {
  defaultColor: string; onSubmit: (d: { title: string; color: string }) => void; onClose: () => void;
}) {
  const [title, setTitle] = useState('');
  const [color, setColor] = useState(defaultColor);
  const valid = title.trim().length > 0;
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!valid) return; onSubmit({ title: title.trim(), color }); };
  return (
    <form onSubmit={submit}>
      <h2 className="text-xl font-bold tracking-tight mb-4 text-[var(--text-primary)]">Новый курс</h2>
      <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] font-semibold">Название</p>
      <input autoFocus value={title} onChange={e => setTitle(e.target.value)} maxLength={60} aria-label="Название курса"
        placeholder="Например: Веб-разработка" className="field w-full px-4 py-3 mt-1.5"/>
      <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] font-semibold mt-4">Цвет метки</p>
      <div className="flex gap-2.5 flex-wrap mt-2.5">
        {IOS_COLORS.map(c => (
          <button key={c.v} type="button" aria-label={c.name} title={c.name} onClick={() => setColor(c.v)}
            className={`w-9 h-9 rounded-full transition-all active:scale-90 ${color === c.v ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-base)] scale-110' : 'opacity-80 hover:opacity-100'}`}
            style={{ background: c.v, boxShadow: `0 0 14px ${c.v}44` }}/>
        ))}
      </div>
      <button type="submit" disabled={!valid} className="btn-primary w-full h-12 rounded-2xl font-semibold text-[15px] mt-6 transition-all active:scale-[0.98]">Создать курс</button>
      <button type="button" onClick={onClose} className="btn-ghost w-full h-11 rounded-2xl text-[14px] text-[var(--text-secondary)] mt-2 transition-all active:scale-[0.98]">Отмена</button>
    </form>
  );
}

export const ConfirmView = ({ icon: IconC, title, message, label, onConfirm, onClose }: {
  icon: LucideIcon; title: string; message: string; label: string; onConfirm: () => void; onClose: () => void;
}) => (
  <div className="text-center">
    <div className="w-12 h-12 rounded-full btn-danger grid place-items-center mx-auto"><IconC size={22}/></div>
    <h2 className="text-lg font-bold mt-3 text-[var(--text-primary)]">{title}</h2>
    <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">{message}</p>
    <button type="button" onClick={onConfirm} className="btn-danger-solid w-full h-12 rounded-2xl font-semibold text-[15px] mt-5 transition-all active:scale-[0.98]">{label}</button>
    <button type="button" onClick={onClose} className="btn-ghost w-full h-11 rounded-2xl text-[14px] text-[var(--text-secondary)] mt-2 transition-all active:scale-[0.98]">Отмена</button>
  </div>
);

export const ImportView = ({ counts, onPick, onClose }: {
  counts: { c: number; t: number }; onPick: (m: 'merge' | 'replace') => void; onClose: () => void;
}) => (
  <div>
    <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">Импорт бэкапа</h2>
    <p className="text-[13px] text-[var(--text-tertiary)] mt-1">В файле: {counts.c} {plural(counts.c, ['курс', 'курса', 'курсов'])} · {counts.t} {plural(counts.t, ['задача', 'задачи', 'задач'])}</p>
    <div className="space-y-2.5 mt-4">
      <button type="button" onClick={() => onPick('merge')} className="glass-soft w-full rounded-2xl p-4 flex items-center gap-3 text-left transition-all active:scale-[0.98]">
        <span className="w-10 h-10 rounded-full bg-[var(--glass-bg)] grid place-items-center shrink-0"><Layers size={19}/></span>
        <span><span className="block font-semibold text-[14px] text-[var(--text-primary)]">Объединить</span><span className="block text-[12px] text-[var(--text-tertiary)] mt-0.5">Добавить к текущим данным, совпадения обновятся</span></span>
      </button>
      <button type="button" onClick={() => onPick('replace')} className="glass-soft w-full rounded-2xl p-4 flex items-center gap-3 text-left transition-all active:scale-[0.98]">
        <span className="w-10 h-10 rounded-full bg-[#FF453A]/15 text-[#ff8a80] grid place-items-center shrink-0"><RefreshCw size={19}/></span>
        <span><span className="block font-semibold text-[14px] text-[var(--text-primary)]">Перезаписать</span><span className="block text-[12px] text-[var(--text-tertiary)] mt-0.5">Полностью заменить текущие данные файлом</span></span>
      </button>
    </div>
    <button type="button" onClick={onClose} className="btn-ghost w-full h-11 rounded-2xl text-[14px] text-[var(--text-secondary)] mt-3 transition-all active:scale-[0.98]">Отмена</button>
  </div>
);
