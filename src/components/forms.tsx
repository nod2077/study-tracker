import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Check, Layers, RefreshCw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Course, Task } from '../db';
import { IOS_COLORS } from '../db';
import { plural } from '../lib/format';
import type { DayChoice } from '../types';
import { Seg } from './atoms';

/* ═══════════ Формы и диалоги · HyperOS ═══════════ */
const Chip = ({ active, onClick, color, children }: { active: boolean; onClick: () => void; color: string | null; children: ReactNode }) => (
  <button type="button" onClick={onClick}
    className={`shrink-0 rounded-full px-3.5 py-2 text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-transform duration-150 active:scale-[0.97] ${
      active
        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
        : 'bg-[var(--control-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
    {color && <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }}/>}
    {children}
  </button>
);

const L = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <p className={`text-[12px] text-[var(--text-secondary)] font-semibold tracking-[0.01em] ${className}`}>{children}</p>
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
      <h2 className="text-[22px] leading-tight font-bold tracking-[-0.02em] mb-4 text-[var(--text-primary)]">
        {initial ? 'Редактировать задачу' : 'Новая задача'}
      </h2>
      <L>Название</L>
      <input autoFocus value={title} onChange={e => setTitle(e.target.value)} maxLength={140} aria-label="Название задачи"
        placeholder="Например: свёрстать макет карточки" className="field w-full px-4 py-3 mt-1.5 border-none"/>
      <L className="mt-4">Курс</L>
      <div className="flex gap-2 overflow-x-auto no-sb mt-2 pb-1 -mx-1 px-1">
        <Chip active={courseId === null} onClick={() => setCourseId(null)} color={null}>Без курса</Chip>
        {courses.map(c => <Chip key={c.id} active={courseId === c.id} onClick={() => setCourseId(c.id)} color={c.color}>{c.title}</Chip>)}
      </div>
      <L className="mt-4">Дата</L>
      <Seg className="mt-2" items={[{ v: 'today', label: 'Сегодня' }, { v: 'tomorrow', label: 'Завтра' }]} value={day} onChange={setDay}/>
      <button type="submit" disabled={!valid}
        className="btn-primary w-full h-12 rounded-[16px] font-semibold text-[15px] mt-5 transition-transform duration-150 active:scale-[0.97]">
        {initial ? 'Сохранить' : 'Добавить задачу'}
      </button>
      <button type="button" onClick={onClose}
        className="btn-ghost w-full h-11 rounded-[16px] text-[14px] font-medium text-[var(--text-secondary)] mt-2 transition-transform duration-150 active:scale-[0.97]">
        Отмена
      </button>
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
      <h2 className="text-[22px] leading-tight font-bold tracking-[-0.02em] mb-4 text-[var(--text-primary)]">Новый курс</h2>
      <L>Название</L>
      <input autoFocus value={title} onChange={e => setTitle(e.target.value)} maxLength={60} aria-label="Название курса"
        placeholder="Например: Веб-разработка" className="field w-full px-4 py-3 mt-1.5 border-none"/>
      <L className="mt-4">Цвет метки</L>
      <div className="flex items-center justify-between gap-1.5 flex-nowrap mt-3">
        {IOS_COLORS.map(c => (
          <button key={c.v} type="button" aria-label={c.name} title={c.name} onClick={() => setColor(c.v)}
            className={`relative w-7 h-7 shrink-0 rounded-full grid place-items-center transition-transform duration-150 active:scale-[0.97] ${
              color === c.v ? 'scale-110' : 'opacity-80 hover:opacity-100'}`}
            style={{ background: c.v }}>
            {color === c.v && <Check size={14} strokeWidth={3} className="text-white"/>}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 mt-6">
        <button type="button" onClick={onClose}
          className="btn-ghost h-12 rounded-[16px] text-[14px] font-medium text-[var(--text-secondary)] transition-transform duration-150 active:scale-[0.97]">
          Отмена
        </button>
        <button type="submit" disabled={!valid}
          className="btn-primary h-12 rounded-[16px] font-semibold text-[15px] transition-transform duration-150 active:scale-[0.97]">
          Создать курс
        </button>
      </div>
    </form>
  );
}

export const ConfirmView = ({ icon: IconC, title, message, label, onConfirm, onClose }: {
  icon: LucideIcon; title: string; message: string; label: string; onConfirm: () => void; onClose: () => void;
}) => (
  <div className="text-center">
    <div className="w-12 h-12 rounded-[16px] btn-danger grid place-items-center mx-auto"><IconC size={22}/></div>
    <h2 className="text-[20px] leading-tight font-bold tracking-[-0.02em] mt-3 text-[var(--text-primary)]">{title}</h2>
    <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">{message}</p>
    <button type="button" onClick={onConfirm}
      className="btn-danger-solid w-full h-12 rounded-[16px] font-semibold text-[15px] mt-5 transition-transform duration-150 active:scale-[0.97]">
      {label}
    </button>
    <button type="button" onClick={onClose}
      className="btn-ghost w-full h-11 rounded-[16px] text-[14px] font-medium text-[var(--text-secondary)] mt-2 transition-transform duration-150 active:scale-[0.97]">
      Отмена
    </button>
  </div>
);

export const ImportView = ({ counts, onPick, onClose }: {
  counts: { c: number; t: number }; onPick: (m: 'merge' | 'replace') => void; onClose: () => void;
}) => (
  <div>
    <h2 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-[var(--text-primary)]">Импорт бэкапа</h2>
    <p className="text-[13px] text-[var(--text-secondary)] mt-1">
      В файле: <span className="tabular-nums">{counts.c}</span> {plural(counts.c, ['курс', 'курса', 'курсов'])} ·{' '}
      <span className="tabular-nums">{counts.t}</span> {plural(counts.t, ['задача', 'задачи', 'задач'])}
    </p>
    <div className="space-y-2.5 mt-4">
      <button type="button" onClick={() => onPick('merge')}
        className="glass-soft w-full rounded-[16px] p-4 flex items-center gap-3 text-left transition-transform duration-150 active:scale-[0.97]">
        <span className="w-10 h-10 rounded-[12px] bg-[var(--glass-bg)] grid place-items-center shrink-0 text-[var(--accent)]"><Layers size={19}/></span>
        <span>
          <span className="block font-semibold text-[14px] text-[var(--text-primary)]">Объединить</span>
          <span className="block text-[12px] text-[var(--text-secondary)] mt-0.5">Добавить к текущим данным, совпадения обновятся</span>
        </span>
      </button>
      <button type="button" onClick={() => onPick('replace')}
        className="glass-soft w-full rounded-[16px] p-4 flex items-center gap-3 text-left transition-transform duration-150 active:scale-[0.97]">
        <span className="w-10 h-10 rounded-[12px] bg-[var(--danger-soft)] text-[var(--danger)] grid place-items-center shrink-0"><RefreshCw size={19}/></span>
        <span>
          <span className="block font-semibold text-[14px] text-[var(--text-primary)]">Перезаписать</span>
          <span className="block text-[12px] text-[var(--text-secondary)] mt-0.5">Полностью заменить текущие данные файлом</span>
        </span>
      </button>
    </div>
    <button type="button" onClick={onClose}
      className="btn-ghost w-full h-11 rounded-[16px] text-[14px] font-medium text-[var(--text-secondary)] mt-3 transition-transform duration-150 active:scale-[0.97]">
      Отмена
    </button>
  </div>
);
