// src/App.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, MouseEventHandler, ReactNode } from 'react';
import {
  AlertTriangle, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Clock,
  Download, Flame, Layers, ListChecks, Minus, Pause, Pencil, Play, Plus, RefreshCw,
  RotateCcw, Search, Settings as SettingsIcon, Sparkles, Trash2, Upload, Volume2, VolumeX, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  IOS_COLORS, addDays, buildSeed, clampSettings, fmtKey, keyToDate, loadAll, loadSettings,
  sBulkCourses, sBulkLogs, sBulkTasks, sClearAll, sDelCourse, sDelTask, sPutCourse, sPutLog, sPutTask, uid,
} from './db';
import type { ActivityLog, Course, Settings, Task, TaskType } from './db';

/* ═══════════ Theme Hook ═══════════ */
type Theme = 'light' | 'dark' | 'system';
function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') return (localStorage.getItem('theme') as Theme) || 'system';
    return 'system';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && systemDark);
    
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    
    localStorage.setItem('theme', theme);
  }, [theme]);

  return { theme, setTheme };
}

/* ═══════════ Константы и утилиты UI ═══════════ */
const MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const MONTHS_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const WD = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const WD_FULL = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, f: [string, string, string]) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return f[2];
  if (b > 1 && b < 5) return f[1];
  if (b === 1) return f[0];
  return f[2];
};
const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/* Звук завершения сессии */
let AC: AudioContext | null = null;
const ensureAudio = () => {
  try {
    if (!AC) { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (C) AC = new C(); }
    if (AC && AC.state === 'suspended') void AC.resume();
  } catch { /* без звука */ }
};
const chime = (soft: boolean) => {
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

/* Блокировка скролла body */
let locks = 0;
const lockScroll = () => { locks++; document.body.style.overflow = 'hidden'; };
const unlockScroll = () => { locks = Math.max(0, locks - 1); if (!locks) document.body.style.overflow = ''; };

/* ═══════════ Локальные типы ═══════════ */
type Tab = 'today' | 'courses' | 'calendar' | 'settings';
type DayChoice = 'today' | 'tomorrow';
type Filter = 'all' | 'active' | 'done';
type TimerMode = 'work' | 'break';
interface SanitizedBackup { courses: Course[]; tasks: Task[]; logs: ActivityLog[]; settings: Settings | null }
type SheetState =
  | { type: 'task'; initial: Task | null; presetDay: DayChoice }
  | { type: 'course' }
  | { type: 'confirm'; icon: LucideIcon; title: string; message: string; label: string; onConfirm: () => void }
  | { type: 'import'; payload: SanitizedBackup };
interface ToastState { id: number; msg: string; action: { label: string; fn: () => void } | null; dur: number }
interface ByDay { done: Record<string, Task[]>; planned: Record<string, Task[]>; missed: Record<string, Task[]> }
interface TimerProps {
  mode: TimerMode; running: boolean; left: number; total: number;
  onStartPause: () => void; onReset: () => void; onMode: (m: TimerMode) => void;
  focusToday: number; sound: boolean; onSound: (v: boolean) => void;
}

/* ═══════════ Атомы UI ═══════════ */
function IconBtn({ icon: IconC, label, onClick, className = '', s = 17, w = 1.8 }: {
  icon: LucideIcon; label: string; onClick?: MouseEventHandler<HTMLButtonElement>; className?: string; s?: number; w?: number;
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={`grid place-items-center rounded-full transition-all duration-200 active:scale-90 ${className}`}>
      <IconC size={s} strokeWidth={w}/>
    </button>
  );
}

function Seg<T extends string>({ items, value, onChange, small = false, className = '' }: {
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

function CheckToggle({ done, onToggle, size = 26, label = 'Отметить выполнение' }: {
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

const CourseTag = ({ course }: { course?: Course | null }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border)] px-2.5 py-[3px] text-[11px] font-medium text-[var(--text-secondary)] max-w-[140px]">
    <span className="w-1.5 h-1.5 rounded-full shrink-0"
      style={{ background: course ? course.color : 'var(--text-tertiary)', boxShadow: course ? `0 0 8px ${course.color}55` : 'none' }}/>
    <span className="truncate">{course ? course.title : 'Без курса'}</span>
  </span>
);

const Bar = ({ value, className = '' }: { value: number; className?: string }) => (
  <div className={`h-1 rounded-full bg-[var(--glass-border)] overflow-hidden ${className}`}>
    <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
      style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }}/>
  </div>
);

const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={`w-[46px] h-[28px] rounded-full p-[3px] shrink-0 transition-colors duration-300 active:scale-95 ${on ? 'bg-[var(--accent)]' : 'bg-[var(--glass-border)]'}`}>
    <span className={`block w-[22px] h-[22px] rounded-full bg-white shadow transition-transform duration-300 ${on ? 'translate-x-[18px]' : 'translate-x-0'}`}/>
  </button>
);

const Stepper = ({ value, onChange, min, max, step, unit = 'мин' }: {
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

const SectionTitle = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <h3 className={`text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] font-semibold px-1 mb-2 ${className}`}>{children}</h3>
);

const PageHeader = ({ title, sub, onAdd, addLabel }: { title: string; sub?: string; onAdd?: () => void; addLabel?: string }) => (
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

const Empty = ({ icon: IconC = Sparkles, title, sub, cta, onCta }: {
  icon?: LucideIcon; title: string; sub?: string; cta?: string; onCta?: () => void;
}) => (
  <div className="glass rounded-3xl p-6 text-center rise-in">
    <div className="w-14 h-14 rounded-full glass-soft grid place-items-center mx-auto text-[var(--text-tertiary)]"><IconC size={26}/></div>
    <p className="font-semibold text-[15px] mt-3 text-[var(--text-primary)]">{title}</p>
    {sub && <p className="text-[13px] text-[var(--text-tertiary)] mt-1 leading-relaxed">{sub}</p>}
    {cta && <button type="button" onClick={onCta} className="btn-primary h-11 px-6 rounded-full font-semibold text-[14px] mt-4 transition-all active:scale-95">{cta}</button>}
  </div>
);

/* ═══════════ Строки списков ═══════════ */
function TaskRow({ task, course, onToggle, onEdit, onDelete, delay = 0 }: {
  task: Task; course?: Course; onToggle: () => void; onEdit: () => void; onDelete: () => void; delay?: number;
}) {
  return (
    <article className="glass rounded-3xl p-4 flex items-start gap-3 rise-in" style={{ animationDelay: `${delay}ms` }}>
      <CheckToggle done={task.isCompleted} onToggle={onToggle}/>
      <div className="flex-1 min-w-0 pt-0.5">
        <p className={`text-[15px] font-medium leading-snug break-words line-clamp-2 transition-colors duration-300 text-[var(--text-primary)] ${task.isCompleted ? 'line-through opacity-40' : ''}`}>{task.title}</p>
        <div className="mt-1.5"><CourseTag course={course}/></div>
      </div>
      <div className="flex gap-0.5 shrink-0 -mr-1 -mt-0.5">
        <IconBtn icon={Pencil} label="Редактировать" onClick={onEdit} className="w-8 h-8 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg)]"/>
        <IconBtn icon={Trash2} label="Удалить" onClick={onDelete} className="w-8 h-8 text-[var(--text-tertiary)] hover:text-[#ff8a80] hover:bg-[var(--glass-bg)]"/>
      </div>
    </article>
  );
}

function ItemRow({ t, onToggle, onDelete }: { t: Task; onToggle: (id: string) => void; onDelete: (t: Task) => void }) {
  return (
    <div className="glass rounded-2xl p-3.5 flex items-center gap-3 rise-in">
      <CheckToggle done={t.isCompleted} onToggle={() => onToggle(t.id)} size={24}/>
      {t.type === 'lesson' && <BookOpen size={15} className="text-[var(--text-tertiary)] shrink-0"/>}
      <p className={`flex-1 min-w-0 text-[14px] font-medium break-words line-clamp-2 transition-colors text-[var(--text-primary)] ${t.isCompleted ? 'line-through opacity-40' : ''}`}>{t.title}</p>
      <IconBtn icon={Trash2} label="Удалить пункт" onClick={() => onDelete(t)} className="w-8 h-8 text-[var(--text-tertiary)] hover:text-[#ff8a80] hover:bg-[var(--glass-bg)] shrink-0"/>
    </div>
  );
}

function DayRow({ t, kind, course }: { t: Task; kind: 'done' | 'missed' | 'plan'; course?: Course }) {
  return (
    <div className="glass-soft rounded-xl px-3 py-2.5 flex items-center gap-2.5">
      {kind === 'done' && <span className="w-5 h-5 rounded-full bg-[var(--accent)]/15 grid place-items-center shrink-0"><Check size={11} strokeWidth={3} className="text-[var(--accent)]"/></span>}
      {kind === 'missed' && <span className="w-1.5 h-1.5 rounded-full bg-[#FF453A]/80 shrink-0 ml-1.5 mr-1"/>}
      {kind === 'plan' && <span className="w-4 h-4 rounded-full border-[1.5px] border-[var(--text-tertiary)] shrink-0 ml-0.5"/>}
      <p className={`flex-1 min-w-0 text-[13px] truncate text-[var(--text-primary)] ${kind === 'missed' ? 'opacity-50' : ''}`}>{t.title}</p>
      {kind === 'missed'
        ? <span className="shrink-0 rounded-full bg-[#FF453A]/10 border border-[#FF453A]/20 px-2 py-0.5 text-[10px] text-[#ff8a80]">Пропущено</span>
        : <CourseTag course={course}/>}
    </div>
  );
}

function SettingRow({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5 border-b border-[var(--glass-border)] last:border-0">
      <div className="min-w-0"><p className="text-[14px] text-[var(--text-primary)]">{title}</p>{sub && <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">{sub}</p>}</div>
      {children}
    </div>
  );
}

/* ═══════════ Pomodoro-плитка ═══════════ */
function TimerCard({ mode, running, left, total, onStartPause, onReset, onMode, focusToday, sound, onSound }: TimerProps) {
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

/* ═══════════ Экран «Сегодня» ═══════════ */
interface TodayProps {
  day: DayChoice; setDay: (d: DayChoice) => void; todayK: string; tomorrowK: string;
  tasks: Task[]; courseMap: Map<string, Course>; filter: Filter; setFilter: (f: Filter) => void;
  streak: number; onAdd: () => void; onEdit: (t: Task) => void; onDelete: (t: Task) => void;
  onToggle: (id: string) => void; timer: TimerProps;
}
function TodayScreen({ day, setDay, todayK, tomorrowK, tasks, courseMap, filter, setFilter, streak, onAdd, onEdit, onDelete, onToggle, timer }: TodayProps) {
  const dateK = day === 'today' ? todayK : tomorrowK;
  const d = keyToDate(dateK);
  const dayTasks = tasks.filter(t => t.type === 'todo' && t.date === dateK);
  const done = dayTasks.filter(t => t.isCompleted).length;
  const shown = [...dayTasks]
    .filter(t => filter === 'all' ? true : filter === 'active' ? !t.isCompleted : t.isCompleted)
    .sort((a, b) => (a.isCompleted ? 1 : 0) - (b.isCompleted ? 1 : 0));
  const chips: { v: Filter; label: string; n: number }[] = [
    { v: 'all', label: 'Все', n: dayTasks.length },
    { v: 'active', label: 'Активные', n: dayTasks.length - done },
    { v: 'done', label: 'Готово', n: done },
  ];
  return (
    <div>
      <PageHeader title="Сегодня" sub={`${cap(WD_FULL[d.getDay()])}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`} onAdd={onAdd} addLabel="Новая задача"/>
      <Seg className="mt-4" items={[{ v: 'today', label: 'Сегодня' }, { v: 'tomorrow', label: 'Завтра' }]} value={day} onChange={setDay}/>

      <div className="glass rounded-3xl p-4 mt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] font-semibold">{day === 'today' ? 'Выполнено сегодня' : 'План на завтра'}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]" title="Серия продуктивных дней">
            <Flame size={13} className="text-[var(--accent)]"/>{streak} {plural(streak, ['день', 'дня', 'дней'])}
          </span>
        </div>
        <div className="flex items-center gap-3 mt-2.5">
          <span className="text-[22px] font-semibold tabular-nums leading-none text-[var(--text-primary)]">{done}<span className="text-[var(--text-tertiary)] text-[15px] font-normal"> из {dayTasks.length}</span></span>
          <Bar value={dayTasks.length ? done / dayTasks.length : 0} className="flex-1"/>
          <span className="text-[12px] text-[var(--text-tertiary)] tabular-nums w-9 text-right">{dayTasks.length ? Math.round(done / dayTasks.length * 100) : 0}%</span>
        </div>
      </div>

      <div className="flex gap-2 mt-4 overflow-x-auto no-sb -mx-1 px-1">
        {chips.map(c => (
          <button key={c.v} type="button" onClick={() => setFilter(c.v)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all active:scale-95 ${
              filter === c.v ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] ring-1 ring-[var(--accent)]/20' : 'glass-soft text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
            {c.label} <span className={filter === c.v ? 'opacity-70' : 'opacity-50'}>{c.n}</span>
          </button>
        ))}
      </div>

      <div className="space-y-3 mt-3">
        {dayTasks.length === 0 ? (
          <Empty title={day === 'today' ? 'На сегодня всё чисто' : 'Завтра пока свободно'}
            sub="Добавьте задачу — и она появится в этом списке." cta="Новая задача" onCta={onAdd}/>
        ) : shown.length === 0 ? (
          <p className="text-center text-[13px] text-[var(--text-tertiary)] py-5">{filter === 'done' ? 'Пока нет выполненных задач' : 'Все задачи выполнены — отличная работа!'}</p>
        ) : shown.map((t, i) => (
          <TaskRow key={t.id} task={t} course={courseMap.get(t.courseId ?? '')} delay={Math.min(i * 45, 300)}
            onToggle={() => onToggle(t.id)} onEdit={() => onEdit(t)} onDelete={() => onDelete(t)}/>
        ))}
        <TimerCard {...timer}/>
      </div>
    </div>
  );
}

/* ═══════════ Экран «Курсы» ═══════════ */
function CoursesScreen({ courses, tasks, query, setQuery, onAdd, onOpen, onDelete }: {
  courses: Course[]; tasks: Task[]; query: string; setQuery: (s: string) => void;
  onAdd: () => void; onOpen: (id: string) => void; onDelete: (c: Course) => void;
}) {
  const q = query.trim().toLowerCase();
  const shown = courses.filter(c => c.title.toLowerCase().includes(q));
  return (
    <div>
      <PageHeader title="Курсы" sub={`База знаний · ${courses.length} ${plural(courses.length, ['курс', 'курса', 'курсов'])}`} onAdd={onAdd} addLabel="Новый курс"/>
      <div className="relative mt-4">
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"/>
        <input value={query} onChange={e => setQuery(e.target.value)} aria-label="Поиск курса"
          placeholder="Поиск курса" className="field w-full h-11 pl-11 pr-10"/>
        {query && <IconBtn icon={X} label="Очистить" onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 text-[var(--text-tertiary)] hover:bg-[var(--glass-bg)]"/>}
      </div>
      <div className="space-y-3 mt-4">
        {courses.length === 0 ? (
          <Empty icon={BookOpen} title="Курсов пока нет" sub="Создайте первый предмет — материалы и прогресс будут жить здесь." cta="Создать курс" onCta={onAdd}/>
        ) : shown.length === 0 ? (
          <p className="text-center text-[13px] text-[var(--text-tertiary)] py-6">Ничего не найдено по запросу «{query}»</p>
        ) : shown.map((c, i) => {
          const items = tasks.filter(t => t.courseId === c.id);
          const done = items.filter(t => t.isCompleted).length;
          return (
            <article key={c.id} role="button" tabIndex={0} onClick={() => onOpen(c.id)}
              onKeyDown={e => { if (e.key === 'Enter') onOpen(c.id); }}
              className="glass rounded-3xl p-4 flex items-center gap-3 cursor-pointer transition-all duration-200 active:scale-[0.98] rise-in"
              style={{ animationDelay: `${Math.min(i * 45, 300)}ms` }}>
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.color, boxShadow: `0 0 12px ${c.color}66` }}/>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold truncate text-[var(--text-primary)]">{c.title}</p>
                <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">Пройдено: {done} из {items.length}</p>
                <Bar value={items.length ? done / items.length : 0} className="mt-2"/>
              </div>
              <IconBtn icon={Trash2} label={`Удалить курс ${c.title}`} onClick={e => { e.stopPropagation(); onDelete(c); }}
                className="w-8 h-8 text-[var(--text-tertiary)] hover:text-[#ff8a80] hover:bg-[var(--glass-bg)] shrink-0"/>
              <ChevronRight size={18} className="text-[var(--text-tertiary)] shrink-0"/>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════ Экран курса (push-оверлей) ═══════════ */
function CourseDetail({ course, tasks, onBack, onToggle, onDeleteItem, onAddItem, onDeleteCourse }: {
  course: Course; tasks: Task[]; onBack: () => void; onToggle: (id: string) => void;
  onDeleteItem: (t: Task) => void; onAddItem: (courseId: string, title: string, type: TaskType) => void;
  onDeleteCourse: (c: Course) => void;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TaskType>('lesson');
  useEffect(() => {
    lockScroll();
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[data-sheet]')) onBack(); };
    window.addEventListener('keydown', h);
    return () => { unlockScroll(); window.removeEventListener('keydown', h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const items = tasks.filter(t => t.courseId === course.id);
  const done = items.filter(t => t.isCompleted).length;
  const lessons = items.filter(t => t.type === 'lesson').sort((a, b) => (a.isCompleted ? 1 : 0) - (b.isCompleted ? 1 : 0));
  const todos = items.filter(t => t.type === 'todo').sort((a, b) => (a.isCompleted ? 1 : 0) - (b.isCompleted ? 1 : 0));
  const valid = title.trim().length > 0;
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!valid) return; onAddItem(course.id, title.trim(), type); setTitle(''); };
  return (
    <div className="fixed inset-0 z-50 push-in">
      <div className="bg-scene" style={{ position: 'absolute' }}/>
      <div className="orb orb-b" style={{ position: 'absolute' }}/>
      <div className="relative h-full overflow-y-auto">
        <div className="mx-auto max-w-md px-4 pb-12">
          <div className="sticky top-0 z-10 -mx-4 px-4 py-3 bg-[var(--bg-base)]/80 backdrop-blur-2xl border-b border-[var(--glass-border)] flex items-center justify-between"
            style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}>
            <button type="button" onClick={onBack} className="btn-ghost h-9 pl-2 pr-3.5 rounded-full flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)] transition-all active:scale-95">
              <ChevronLeft size={17}/>Курсы
            </button>
            <IconBtn icon={Trash2} label="Удалить курс" onClick={() => onDeleteCourse(course)} className="w-9 h-9 btn-ghost text-[var(--text-secondary)] hover:text-[#ff8a80]"/>
          </div>

          <div className="flex items-center gap-3 mt-5">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: course.color, boxShadow: `0 0 16px ${course.color}80` }}/>
            <h1 className="text-[26px] font-bold tracking-tight truncate text-[var(--text-primary)]">{course.title}</h1>
          </div>
          <p className="text-[13px] text-[var(--text-tertiary)] mt-1 ml-6">{lessons.length} {plural(lessons.length, ['материал', 'материала', 'материалов'])} · {todos.length} {plural(todos.length, ['задача', 'задачи', 'задач'])}</p>

          <div className="glass rounded-3xl p-4 mt-4">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[var(--text-secondary)]">Пройдено: <span className="text-[var(--text-primary)] font-semibold tabular-nums">{done} из {items.length}</span></span>
              <span className="text-[var(--text-tertiary)] tabular-nums">{items.length ? Math.round(done / items.length * 100) : 0}%</span>
            </div>
            <Bar value={items.length ? done / items.length : 0} className="mt-2.5"/>
          </div>

          <form onSubmit={submit} className="glass rounded-3xl p-4 mt-3">
            <input value={title} onChange={e => setTitle(e.target.value)} maxLength={140}
              placeholder={type === 'lesson' ? 'Новый материал: тема или урок' : 'Новая задача по курсу'} aria-label="Название пункта"
              className="field w-full px-4 py-3"/>
            <div className="flex items-center justify-between gap-2 mt-3">
              <Seg small items={[{ v: 'lesson', label: 'Урок' }, { v: 'todo', label: 'Задача' }]} value={type} onChange={setType}/>
              <button type="submit" disabled={!valid} className="btn-primary h-10 px-5 rounded-full font-semibold text-[13px] flex items-center gap-1.5 transition-all active:scale-95">
                <Plus size={16} strokeWidth={2.4}/>Добавить
              </button>
            </div>
          </form>

          {lessons.length > 0 && <div className="mt-5">
            <SectionTitle>Материалы · {lessons.length}</SectionTitle>
            <div className="space-y-2">{lessons.map(t => <ItemRow key={t.id} t={t} onToggle={onToggle} onDelete={onDeleteItem}/>)}</div>
          </div>}
          {todos.length > 0 && <div className="mt-5">
            <SectionTitle>Задачи · {todos.length}</SectionTitle>
            <div className="space-y-2">{todos.map(t => <ItemRow key={t.id} t={t} onToggle={onToggle} onDelete={onDeleteItem}/>)}</div>
          </div>}
          {items.length === 0 && <div className="mt-5"><Empty icon={BookOpen} title="В курсе пока пусто" sub="Добавьте первый материал или задачу через форму выше."/></div>}
        </div>
      </div>
    </div>
  );
}

/* ═══════════ Экран «Календарь» ═══════════ */
function CalendarScreen({ month, setMonth, selDate, setSelDate, logs, byDay, greenSet, todayK, courseMap }: {
  month: { y: number; m: number }; setMonth: (m: { y: number; m: number }) => void;
  selDate: string; setSelDate: (s: string) => void; logs: Record<string, ActivityLog>;
  byDay: ByDay; greenSet: Set<string>; todayK: string; courseMap: Map<string, Course>;
}) {
  const { y, m } = month;
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array.from({ length: offset }, () => null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  const now = new Date();
  const isCurMonth = now.getFullYear() === y && now.getMonth() === m;
  const prefix = fmtKey(new Date(y, m, 1)).slice(0, 7);
  const monthLogs = Object.values(logs).filter(l => l.date.startsWith(prefix));
  const activeDays = monthLogs.filter(l => l.completedCount > 0 || l.focusMinutes > 0).length;
  const focusSum = monthLogs.reduce((s, l) => s + l.focusMinutes, 0);
  const shift = (n: number) => { const d = new Date(y, m + n, 1); setMonth({ y: d.getFullYear(), m: d.getMonth() }); };
  const jumpToday = () => { setMonth({ y: now.getFullYear(), m: now.getMonth() }); setSelDate(todayK); };

  const sel = keyToDate(selDate);
  const log = logs[selDate];
  const doneList = byDay.done[selDate] ?? [];
  const missedList = byDay.missed[selDate] ?? [];
  const plannedList = selDate >= todayK ? (byDay.planned[selDate] ?? []).filter(t => !t.isCompleted) : [];

  return (
    <div>
      <header className="flex items-center justify-between pt-1 gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">Календарь</h1>
        <div className="glass-soft rounded-full flex items-center gap-0.5 px-1.5 py-1">
          <IconBtn icon={ChevronLeft} label="Предыдущий месяц" onClick={() => shift(-1)} className="w-8 h-8 text-[var(--text-secondary)] hover:bg-[var(--glass-bg)]"/>
          <span className="text-[13px] font-semibold min-w-[108px] text-center tabular-nums text-[var(--text-primary)]">{MONTHS[m]} {y}</span>
          <IconBtn icon={ChevronRight} label="Следующий месяц" onClick={() => shift(1)} className="w-8 h-8 text-[var(--text-secondary)] hover:bg-[var(--glass-bg)]"/>
        </div>
      </header>

      <div className="flex items-center justify-between mt-3 px-1">
        <p className="text-[12px] text-[var(--text-tertiary)]">Активных дней: <span className="text-[var(--text-secondary)] tabular-nums">{activeDays}</span> · фокус: <span className="text-[var(--text-secondary)] tabular-nums">{focusSum}</span> мин</p>
        {!isCurMonth && <button type="button" onClick={jumpToday} className="btn-ghost rounded-full px-3 py-1 text-[12px] text-[var(--text-secondary)] transition-all active:scale-95">Сегодня</button>}
      </div>

      <div className="glass rounded-3xl p-3 mt-3">
        <div className="grid grid-cols-7 mb-1">
          {WD.map(w => <span key={w} className="text-center text-[11px] font-medium text-[var(--text-tertiary)] py-1">{w}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (d === null) return <div key={'b' + i}/>;
            const key = fmtKey(new Date(y, m, d));
            const isToday = key === todayK, isSel = key === selDate, future = key > todayK;
            const green = greenSet.has(key);
            const missed = !future && !green && (byDay.missed[key] ?? []).length > 0;
            return (
              <button key={key} type="button" onClick={() => setSelDate(key)} aria-label={`${d} ${MONTHS_GEN[m]}`}
                className={`relative h-12 rounded-2xl flex flex-col items-center justify-center gap-[3px] transition-all duration-200 active:scale-90 ${
                  isSel ? 'bg-[var(--nav-active-bg)] ring-1 ring-[var(--accent)]/25' : isToday ? 'bg-[var(--glass-bg)]' : 'hover:bg-[var(--glass-bg)]'}`}>
                <span className={`text-[14px] tabular-nums leading-none ${
                  isToday ? 'w-6 h-6 grid place-items-center rounded-full bg-[var(--accent)] text-white font-semibold'
                    : future ? 'text-[var(--text-tertiary)]' : 'text-[var(--text-secondary)]'}`}>{d}</span>
                <span className={`w-[5px] h-[5px] rounded-full ${
                  green ? 'bg-[#30D158] shadow-[0_0_6px_rgba(48,209,88,0.8)]' : missed ? 'bg-[#FF453A]/80' : 'bg-transparent'}`}/>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-4 mt-3 px-2">
        <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]"><span className="w-[5px] h-[5px] rounded-full bg-[#30D158]"/>Продуктивный день</span>
        <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]"><span className="w-[5px] h-[5px] rounded-full bg-[#FF453A]/80"/>Пропущенный</span>
      </div>

      <div key={selDate} className="glass rounded-3xl p-4 mt-3 rise-in">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">{sel.getDate()} {MONTHS_GEN[sel.getMonth()]}</h2>
          <span className="text-[12px] text-[var(--text-tertiary)]">{WD_FULL[sel.getDay()]}</span>
        </div>
        {log && (log.completedCount > 0 || log.focusMinutes > 0) && (
          <div className="flex gap-2 mt-2.5 flex-wrap">
            <span className="glass-soft rounded-full px-2.5 py-1 text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5"><Check size={12} strokeWidth={2.6}/>Выполнено: {log.completedCount}</span>
            <span className="glass-soft rounded-full px-2.5 py-1 text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5"><Clock size={12}/>Фокус: {log.focusMinutes} мин</span>
          </div>
        )}
        {doneList.length > 0 && <div className="mt-3"><SectionTitle className="!mb-1.5 !px-0">Выполнено</SectionTitle><div className="space-y-1.5">{doneList.map(t => <DayRow key={t.id} t={t} kind="done" course={courseMap.get(t.courseId ?? '')}/>)}</div></div>}
        {missedList.length > 0 && <div className="mt-3"><SectionTitle className="!mb-1.5 !px-0">Пропущено</SectionTitle><div className="space-y-1.5">{missedList.map(t => <DayRow key={t.id} t={t} kind="missed"/>)}</div></div>}
        {plannedList.length > 0 && <div className="mt-3"><SectionTitle className="!mb-1.5 !px-0">В планах</SectionTitle><div className="space-y-1.5">{plannedList.map(t => <DayRow key={t.id} t={t} kind="plan" course={courseMap.get(t.courseId ?? '')}/>)}</div></div>}
        {doneList.length === 0 && missedList.length === 0 && plannedList.length === 0 && (
          <p className="text-center text-[13px] text-[var(--text-tertiary)] py-5">{selDate > todayK ? 'День ещё не наступил' : 'Нет активности в этот день'}</p>
        )}
      </div>
    </div>
  );
}

/* ═══════════ Экран «Настройки» ═══════════ */
function SettingsScreen({ settings, onSettings, stats, storageOk, onExport, onImport, onReset, theme, setTheme }: {
  settings: Settings; onSettings: (s: Settings) => void;
  stats: { courses: number; tasks: number; focus: number }; storageOk: boolean;
  onExport: () => void; onImport: () => void; onReset: () => void;
  theme: Theme; setTheme: (t: Theme) => void;
}) {
  return (
    <div>
      <PageHeader title="Настройки" sub="Бэкап, таймер и данные"/>
      {!storageOk && (
        <div className="rounded-3xl p-4 mt-4 flex gap-3 items-start bg-[#FFD60A]/[0.08] border border-[#FFD60A]/20">
          <AlertTriangle size={20} className="text-[#FFD60A]/90 shrink-0 mt-0.5"/>
          <p className="text-[13px] text-[#FFD60A]/90 leading-relaxed">Хранилище браузера недоступно. Данные живут только до перезагрузки страницы — сделайте экспорт бэкапа.</p>
        </div>
      )}
      
      <SectionTitle className="mt-5">Внешний вид</SectionTitle>
      <div className="glass rounded-3xl px-4">
        <SettingRow title="Тема оформления" sub="Светлая, темная или системная">
          <Seg 
            small 
            items={[{ v: 'light', label: '☀️' }, { v: 'system', label: 'Auto' }, { v: 'dark', label: '🌙' }]} 
            value={theme} 
            onChange={(v) => setTheme(v as Theme)} 
          />
        </SettingRow>
      </div>

      <SectionTitle className="mt-6">Таймер</SectionTitle>
      <div className="glass rounded-3xl px-4">
        <SettingRow title="Работа" sub="Длительность фокус-сессии">
          <Stepper value={settings.workMin} min={5} max={90} step={5} onChange={v => onSettings({ ...settings, workMin: v })}/>
        </SettingRow>
        <SettingRow title="Отдых" sub="Перерыв между сессиями">
          <Stepper value={settings.breakMin} min={1} max={30} step={1} onChange={v => onSettings({ ...settings, breakMin: v })}/>
        </SettingRow>
        <SettingRow title="Звук" sub="Мягкий сигнал по окончании сессии">
          <Switch on={settings.sound} onChange={v => onSettings({ ...settings, sound: v })} label="Звук таймера"/>
        </SettingRow>
      </div>

      <SectionTitle className="mt-6">Данные</SectionTitle>
      <div className="glass rounded-3xl p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[{ n: stats.courses, l: 'курсов' }, { n: stats.tasks, l: 'задач' }, { n: stats.focus, l: 'мин фокуса' }].map(s => (
            <div key={s.l}><p className="text-xl font-semibold tabular-nums text-[var(--text-primary)]">{s.n}</p><p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{s.l}</p></div>
          ))}
        </div>
        <div className="space-y-2.5 mt-4 pt-4 border-t border-[var(--glass-border)]">
          <button type="button" onClick={onExport} className="btn-primary w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-semibold text-[15px] transition-all active:scale-[0.98]">
            <Download size={19} strokeWidth={2}/>Экспортировать бэкап (JSON)
          </button>
          <button type="button" onClick={onImport} className="btn-ghost w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-medium text-[15px] text-[var(--text-secondary)] transition-all active:scale-[0.98]">
            <Upload size={19}/>Импортировать бэкап (JSON)
          </button>
          <button type="button" onClick={onReset} className="btn-danger w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-medium text-[15px] transition-all active:scale-[0.98]">
            <Trash2 size={18}/>Стереть все данные
          </button>
        </div>
      </div>

      <SectionTitle className="mt-6">О приложении</SectionTitle>
      <div className="glass rounded-3xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-[14px] glass-soft grid place-items-center shrink-0"><Check size={22} strokeWidth={2.4}/></div>
          <div><p className="font-semibold text-[15px] text-[var(--text-primary)]">Учебный To-Do трекер</p><p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">MVP v1.0 · офлайн · данные на устройстве</p></div>
        </div>
        <p className="text-[12px] text-[var(--text-tertiary)] leading-relaxed mt-3">Совет: добавьте трекер на главный экран — Safari → «Поделиться» → «На экран „Домой“». Так он откроется как обычное приложение, без адресной строки.</p>
      </div>
      <p className="text-center text-[11px] text-[var(--text-tertiary)] mt-6">React · Dexie.js · Liquid Glass UI</p>
    </div>
  );
}

/* ═══════════ Нижняя парящая навигация (Theme-Aware True Glass) ═══════════ */
const NAV: { v: Tab; icon: LucideIcon; label: string }[] = [
  { v: 'today', icon: ListChecks, label: 'Сегодня' },
  { v: 'courses', icon: BookOpen, label: 'Курсы' },
  { v: 'calendar', icon: CalendarDays, label: 'Календарь' },
  { v: 'settings', icon: SettingsIcon, label: 'Настройки' },
];

const Nav = ({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) => (
  <nav 
    className="fixed z-40 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[416px] pointer-events-none"
    style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }} 
    aria-label="Основная навигация"
  >
    {/* 
      Капсула: используем CSS-переменные вместо хардкода.
      В светлой теме: bg-black/5 + blur → текст черный
      В темной теме: bg-white/10 + blur → текст белый
    */}
    <div className="pointer-events-auto flex gap-1 p-1.5 rounded-full
                    bg-[var(--glass-bg)] 
                    backdrop-blur-xl saturate-150 
                    border border-[var(--glass-border)] 
                    shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]
                    transition-all duration-300">
      {NAV.map(n => {
        const on = tab === n.v;
        const IconC = n.icon;
        return (
          <button 
            key={n.v} 
            type="button" 
            onClick={() => setTab(n.v)} 
            aria-current={on ? 'page' : undefined}
            className={`
              flex-1 h-[54px] rounded-full flex flex-col items-center justify-center gap-0.5 
              transition-all duration-300 active:scale-95
              ${on 
                ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] shadow-sm' 
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }
            `}
          >
            <IconC size={21} strokeWidth={on ? 2.2 : 1.8}/>
            <span className="text-[10px] font-semibold leading-none">{n.label}</span>
          </button>
        );
      })}
    </div>
  </nav>
);

/* ═══════════ Bottom Sheet ═══════════ */
function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    lockScroll();
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => { unlockScroll(); window.removeEventListener('keydown', h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true" data-sheet="true">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[6px] fade-in" onClick={onClose}/>
      <div className="relative w-full max-w-md sheet-up glass-strong rounded-t-[28px] px-5 pt-3 max-h-[88dvh] overflow-y-auto"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4"/>
        {children}
      </div>
    </div>
  );
}

/* ═══════════ Формы и диалоги ═══════════ */
function TaskForm({ initial, presetDay, courses, todayK, tomorrowK, onSubmit, onClose }: {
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

function CourseForm({ defaultColor, onSubmit, onClose }: {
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

const ConfirmView = ({ icon: IconC, title, message, label, onConfirm, onClose }: {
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

const ImportView = ({ counts, onPick, onClose }: {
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

/* ═══════════ Приложение ═══════════ */
export default function App() {
  const [ready, setReady] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<Record<string, ActivityLog>>({});
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [tab, setTab] = useState<Tab>(() => {
    const t = localStorage.getItem('st_tab');
    return (['today', 'courses', 'calendar', 'settings'] as const).includes(t as Tab) ? (t as Tab) : 'today';
  });
  const [todayK, setTodayK] = useState(() => fmtKey(new Date()));
  const tomorrowK = useMemo(() => fmtKey(addDays(keyToDate(todayK), 1)), [todayK]);
  const [day, setDay] = useState<DayChoice>('today');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  const [selDate, setSelDate] = useState(() => fmtKey(new Date()));
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  
  // Theme hook integration
  const { theme, setTheme } = useTheme();

  /* Таймер живёт в App — не сбрасывается при смене вкладок */
  const [tMode, setTMode] = useState<TimerMode>('work');
  const [tRun, setTRun] = useState(false);
  const [tLeft, setTLeft] = useState(() => loadSettings().workMin * 60);
  const endsRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const completeRef = useRef<() => void>(() => {});
  const tTotal = (tMode === 'work' ? settings.workMin : settings.breakMin) * 60;

  const showToast = (msg: string, action: ToastState['action'] = null, dur = 4000) =>
    setToast({ id: Date.now() + Math.random(), msg, action, dur });
  const bumpLog = (date: string, dC: number, dF: number) => {
    const cur = logs[date] ?? { date, completedCount: 0, focusMinutes: 0 };
    const next: ActivityLog = { ...cur, completedCount: Math.max(0, cur.completedCount + dC), focusMinutes: Math.max(0, cur.focusMinutes + dF) };
    setLogs({ ...logs, [date]: next }); sPutLog(next);
  };

  /* Инициализация БД + сид (StrictMode-safe) */
  useEffect(() => {
    let dead = false;
    (async () => {
      let data: { courses: Course[]; tasks: Task[]; logs: ActivityLog[] } = { courses: [], tasks: [], logs: [] };
      let ok = true;
      try { data = await loadAll(); } catch { ok = false; }
      if (dead) return;
      const empty = data.courses.length === 0 && data.tasks.length === 0;
      if ((ok && empty && !localStorage.getItem('st_seeded')) || !ok) {
        const s = buildSeed(); data = s;
        if (ok) { sBulkCourses(s.courses); sBulkTasks(s.tasks); sBulkLogs(s.logs); localStorage.setItem('st_seeded', '1'); }
      }
      setCourses(data.courses); setTasks(data.tasks);
      setLogs(Object.fromEntries(data.logs.map(l => [l.date, l] as const)));
      setStorageOk(ok); setReady(true);
      if (!ok) showToast('Хранилище недоступно — данные только до перезагрузки', null, 6000);
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* PWA-мета и манифест (best-effort, без правки index.html) */
  useEffect(() => {
    try {
      if (document.querySelector('link[rel="manifest"]')) return;
      const icon = 'data:image/svg+xml,' + encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='24' fill='#15151b'/><path d='M30 52l14 14 26-30' stroke='#fff' stroke-width='9' fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>");
      const manifest = {
        name: 'Учебный To-Do трекер', short_name: 'To-Do', start_url: location.href.split('#')[0],
        display: 'standalone', background_color: '#0e0e12', theme_color: '#0e0e12',
        icons: [{ src: icon, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      };
      const addLink = (rel: string, href: string) => { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.appendChild(l); };
      addLink('manifest', 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(manifest)));
      addLink('icon', icon); addLink('apple-touch-icon', icon);
      const meta = (name: string, content: string) => {
        if (document.querySelector(`meta[name="${name}"]`)) return;
        const m = document.createElement('meta'); m.name = name; m.content = content; document.head.appendChild(m);
      };
      meta('theme-color', '#0e0e12'); meta('mobile-web-app-capable', 'yes');
      meta('apple-mobile-web-app-capable', 'yes'); meta('apple-mobile-web-app-status-bar-style', 'black-translucent');
      meta('apple-mobile-web-app-title', 'To-Do');
      const vp = document.querySelector('meta[name="viewport"]');
      if (vp && !(vp.getAttribute('content') ?? '').includes('viewport-fit'))
        vp.setAttribute('content', (vp.getAttribute('content') ?? '') + ', viewport-fit=cover');
    } catch { /* noop */ }
  }, []);

  /* Персист настроек / вкладки, смена суток, заголовок, тост */
  useEffect(() => { try { localStorage.setItem('st_settings', JSON.stringify(settings)); } catch { /* noop */ } }, [settings]);
  useEffect(() => { try { localStorage.setItem('st_tab', tab); } catch { /* noop */ } }, [tab]);
  useEffect(() => {
    const iv = setInterval(() => { const k = fmtKey(new Date()); setTodayK(p => (p === k ? p : k)); }, 30000);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    document.title = tRun ? `${fmtClock(tLeft)} · ${tMode === 'work' ? 'Фокус' : 'Отдых'} — To-Do` : 'Учебный To-Do трекер';
  }, [tLeft, tRun, tMode]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.dur);
    return () => clearTimeout(t);
  }, [toast]);

  /* Логика таймера */
  completeRef.current = () => {
    setTRun(false);
    if (tMode === 'work') {
      bumpLog(todayK, 0, settings.workMin);
      if (settings.sound) chime(false);
      showToast(`Фокус-сессия завершена · +${settings.workMin} мин`);
      setTMode('break'); setTLeft(settings.breakMin * 60);
    } else {
      if (settings.sound) chime(true);
      showToast('Перерыв окончен — время за работу');
      setTMode('work'); setTLeft(settings.workMin * 60);
    }
  };
  useEffect(() => {
    if (!tRun) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil(((endsRef.current ?? Date.now()) - Date.now()) / 1000));
      setTLeft(left);
      if (left <= 0 && !doneRef.current) { doneRef.current = true; clearInterval(iv); completeRef.current(); }
    };
    const iv = setInterval(tick, 250); tick();
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', tick); };
  }, [tRun]);
  useEffect(() => {
    if (!tRun) { doneRef.current = false; setTLeft(tTotal); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.workMin, settings.breakMin]);

  const timerStartPause = () => {
    if (tRun) {
      setTRun(false);
      setTLeft(Math.max(0, Math.ceil(((endsRef.current ?? Date.now()) - Date.now()) / 1000)));
    } else {
      ensureAudio(); doneRef.current = false;
      const base = tLeft > 0 ? tLeft : tTotal;
      setTLeft(base); endsRef.current = Date.now() + base * 1000; setTRun(true);
    }
  };
  const timerReset = () => { setTRun(false); doneRef.current = false; setTLeft(tTotal); };
  const timerMode = (m: TimerMode) => {
    if (m === tMode) return;
    setTRun(false); doneRef.current = false; setTMode(m);
    setTLeft((m === 'work' ? settings.workMin : settings.breakMin) * 60);
  };

  /* Производные данные */
  const courseMap = useMemo(() => new Map(courses.map(c => [c.id, c] as const)), [courses]);
  const byDay = useMemo<ByDay>(() => {
    const done: Record<string, Task[]> = {}, planned: Record<string, Task[]> = {}, missed: Record<string, Task[]> = {};
    tasks.forEach(t => {
      if (t.completedAt) { const k = fmtKey(new Date(t.completedAt)); (done[k] = done[k] ?? []).push(t); }
      if (t.type === 'todo') {
        (planned[t.date] = planned[t.date] ?? []).push(t);
        if (!t.isCompleted && t.date < todayK) (missed[t.date] = missed[t.date] ?? []).push(t);
      }
    });
    return { done, planned, missed };
  }, [tasks, todayK]);
  const greenSet = useMemo(() => {
    const s = new Set<string>();
    Object.values(logs).forEach(l => { if (l.completedCount > 0 || l.focusMinutes > 0) s.add(l.date); });
    Object.keys(byDay.done).forEach(k => s.add(k));
    return s;
  }, [logs, byDay]);
  const streak = useMemo(() => {
    let n = 0, d = new Date();
    if (!greenSet.has(fmtKey(d))) d = addDays(d, -1);
    while (greenSet.has(fmtKey(d)) && n < 400) { n++; d = addDays(d, -1); }
    return n;
  }, [greenSet, todayK]);
  const openCourse = openCourseId ? courses.find(c => c.id === openCourseId) : null;
  const closeSheet = () => setSheet(null);

  /* Мутации: задачи */
  const addTask = (data: { title: string; courseId: string | null; date: string }) => {
    const t: Task = { id: uid(), ...data, isCompleted: false, completedAt: null, type: 'todo', contentMarkdown: null };
    setTasks(p => [...p, t]); sPutTask(t);
  };
  const toggleTask = (id: string) => {
    const t = tasks.find(x => x.id === id); if (!t) return;
    const now = Date.now();
    let nt: Task;
    if (!t.isCompleted) { nt = { ...t, isCompleted: true, completedAt: now }; bumpLog(todayK, 1, 0); }
    else { const k = t.completedAt ? fmtKey(new Date(t.completedAt)) : todayK; nt = { ...t, isCompleted: false, completedAt: null }; bumpLog(k, -1, 0); }
    setTasks(p => p.map(x => (x.id === id ? nt : x))); sPutTask(nt);
  };
  const deleteTask = (t: Task) => {
    setTasks(p => p.filter(x => x.id !== t.id)); sDelTask(t.id);
    showToast('Задача удалена', { label: 'Отменить', fn: () => { setTasks(p => [...p, t]); sPutTask(t); showToast('Задача восстановлена'); } }, 6000);
  };
  const submitTask = (data: { title: string; courseId: string | null; date: string }) => {
    if (sheet && sheet.type === 'task' && sheet.initial) {
      const nt: Task = { ...sheet.initial, ...data };
      setTasks(p => p.map(x => (x.id === nt.id ? nt : x))); sPutTask(nt); showToast('Задача обновлена');
    } else { addTask(data); showToast('Задача добавлена'); }
    closeSheet();
  };
  const addItem = (courseId: string, title: string, type: TaskType) => {
    const t: Task = { id: uid(), courseId, title, date: todayK, type, isCompleted: false, completedAt: null, contentMarkdown: null };
    setTasks(p => [...p, t]); sPutTask(t);
    showToast(type === 'lesson' ? 'Материал добавлен' : 'Задача добавлена');
  };

  /* Мутации: курсы */
  const addCourse = ({ title, color }: { title: string; color: string }) => {
    const c: Course = { id: uid(), title, color, createdAt: Date.now() };
    setCourses(p => [...p, c]); sPutCourse(c); closeSheet(); showToast('Курс создан');
  };
  const requestDeleteCourse = (c: Course) => {
    const n = tasks.filter(t => t.courseId === c.id).length;
    setSheet({
      type: 'confirm', icon: Trash2, title: `Удалить курс «${c.title}»?`,
      message: `Вместе с курсом будут удалены его пункты: ${n} ${plural(n, ['пункт', 'пункта', 'пунктов'])}. Сразу после удаления действие можно отменить.`,
      label: 'Удалить курс', onConfirm: () => deleteCourse(c),
    });
  };
  const deleteCourse = (c: Course) => {
    const items = tasks.filter(t => t.courseId === c.id);
    setCourses(p => p.filter(x => x.id !== c.id)); setTasks(p => p.filter(t => t.courseId !== c.id));
    sDelCourse(c.id); items.forEach(t => sDelTask(t.id));
    if (openCourseId === c.id) setOpenCourseId(null);
    closeSheet();
    showToast(`Курс «${c.title}» удалён`, {
      label: 'Отменить', fn: () => {
        setCourses(p => [...p, c]); setTasks(p => [...p, ...items]);
        sPutCourse(c); sBulkTasks(items); showToast('Курс восстановлен');
      },
    }, 6000);
  };

  /* Бэкапы */
  const doExport = () => {
    const payload = { app: 'study-todo-tracker', version: 1, exportedAt: new Date().toISOString(), settings, courses, tasks, activityLogs: Object.values(logs) };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `todo-tracker-backup-${todayK}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Бэкап сохранён в загрузки');
  };
  const sanitize = (p: Record<string, unknown>): SanitizedBackup => {
    const hex = /^#[0-9a-fA-F]{6}$/, dateRe = /^\d{4}-\d{2}-\d{2}$/;
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const rawCourses: any[] = Array.isArray(p.courses) ? p.courses : [];
    const rawTasks: any[] = Array.isArray(p.tasks) ? p.tasks : [];
    const rawLogs: any[] = Array.isArray(p.activityLogs) ? p.activityLogs : [];
    /* eslint-enable @typescript-eslint/no-explicit-any */
    const cs: Course[] = rawCourses.filter(c => c && c.id && c.title).map(c => ({
      id: String(c.id), title: String(c.title).slice(0, 60),
      color: typeof c.color === 'string' && hex.test(c.color) ? c.color : '#0A84FF',
      createdAt: Number(c.createdAt) || Date.now(),
    }));
    const ts: Task[] = rawTasks.filter(t => t && t.id && t.title).map(t => ({
      id: String(t.id), courseId: t.courseId ? String(t.courseId) : null, title: String(t.title).slice(0, 140),
      date: typeof t.date === 'string' && dateRe.test(t.date) ? t.date : todayK,
      isCompleted: !!t.isCompleted, completedAt: Number(t.completedAt) || null,
      type: t.type === 'lesson' ? 'lesson' : 'todo',
      contentMarkdown: typeof t.contentMarkdown === 'string' ? t.contentMarkdown : null,
    }));
    const ls: ActivityLog[] = rawLogs.filter(l => l && typeof l.date === 'string' && dateRe.test(l.date)).map(l => ({
      date: l.date as string,
      completedCount: Math.max(0, Math.round(Number(l.completedCount)) || 0),
      focusMinutes: Math.max(0, Math.round(Number(l.focusMinutes)) || 0),
    }));
    return { courses: cs, tasks: ts, logs: ls, settings: p.settings && typeof p.settings === 'object' ? clampSettings(p.settings as Partial<Settings>) : null };
  };
  const onImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text()) as Record<string, unknown>;
      if (!raw || typeof raw !== 'object' || (!Array.isArray(raw.courses) && !Array.isArray(raw.tasks))) throw new Error('bad');
      const p = sanitize(raw);
      if (p.courses.length === 0 && p.tasks.length === 0) { showToast('В файле нет данных для импорта'); return; }
      setSheet({ type: 'import', payload: p });
    } catch { showToast('Не удалось прочитать файл бэкапа'); }
  };
  const applyImport = (mode: 'merge' | 'replace') => {
    if (!sheet || sheet.type !== 'import') return;
    const p = sheet.payload;
    let nc: Course[], nt: Task[], nl: ActivityLog[];
    if (mode === 'replace') {
      nc = p.courses; nt = p.tasks; nl = p.logs;
      sClearAll(); sBulkCourses(nc); sBulkTasks(nt); sBulkLogs(nl);
    } else {
      const cm = new Map(courses.map(c => [c.id, c] as const)); p.courses.forEach(c => cm.set(c.id, c)); nc = [...cm.values()];
      const tm = new Map(tasks.map(t => [t.id, t] as const)); p.tasks.forEach(t => tm.set(t.id, t)); nt = [...tm.values()];
      const lm: Record<string, ActivityLog> = { ...logs };
      p.logs.forEach(l => {
        const cur = lm[l.date];
        lm[l.date] = cur
          ? { date: l.date, completedCount: Math.max(cur.completedCount, l.completedCount), focusMinutes: Math.max(cur.focusMinutes, l.focusMinutes) }
          : l;
      });
      nl = Object.values(lm);
      sBulkCourses(nc); sBulkTasks(nt); sBulkLogs(nl);
    }
    setCourses(nc); setTasks(nt); setLogs(Object.fromEntries(nl.map(l => [l.date, l] as const)));
    if (p.settings) setSettings(p.settings);
    try { localStorage.setItem('st_seeded', '1'); } catch { /* noop */ }
    closeSheet();
    showToast(`Бэкап ${mode === 'replace' ? 'восстановлен' : 'объединён'}: ${nc.length} ${plural(nc.length, ['курс', 'курса', 'курсов'])}, ${nt.length} ${plural(nt.length, ['задача', 'задачи', 'задач'])}`);
  };
  const requestReset = () => setSheet({
    type: 'confirm', icon: AlertTriangle, title: 'Стереть все данные?',
    message: 'Все курсы, задачи и история календаря будут удалены с этого устройства. Рекомендуем сначала сделать бэкап. Сразу после очистки действие можно отменить.',
    label: 'Стереть всё',
    onConfirm: () => {
      const snap = { c: courses, t: tasks, l: logs };
      sClearAll(); setCourses([]); setTasks([]); setLogs({});
      try { localStorage.setItem('st_seeded', '1'); } catch { /* noop */ }
      closeSheet();
      showToast('Все данные стёрты', {
        label: 'Отменить', fn: () => {
          setCourses(snap.c); setTasks(snap.t); setLogs(snap.l);
          sBulkCourses(snap.c); sBulkTasks(snap.t); sBulkLogs(Object.values(snap.l));
          showToast('Данные восстановлены');
        },
      }, 6000);
    },
  });

  const timerProps: TimerProps = {
    mode: tMode, running: tRun, left: tLeft, total: tTotal,
    onStartPause: timerStartPause, onReset: timerReset, onMode: timerMode,
    focusToday: logs[todayK]?.focusMinutes ?? 0,
    sound: settings.sound, onSound: v => setSettings(s => ({ ...s, sound: v })),
  };

  return (
    <>
      <div className="bg-scene"/>
      <div className="orb orb-a"/><div className="orb orb-b"/><div className="orb orb-c"/>
      <div className="grain"/>

      <div className="relative z-10 mx-auto max-w-md px-4 pb-28 min-h-screen"
        style={{ paddingTop: 'calc(1.5rem + env(safe-area-inset-top))' }}>
        {!ready ? (
          <div className="boot"><div className="boot-inner">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl glass grid place-items-center"><Check size={24} strokeWidth={2.4}/></div>
            <p className="text-[13px] text-[var(--text-tertiary)]">Загружаем ваши данные…</p>
          </div></div>
        ) : (
          <main key={tab} className="screen-in">
            {tab === 'today' && <TodayScreen day={day} setDay={setDay} todayK={todayK} tomorrowK={tomorrowK}
              tasks={tasks} courseMap={courseMap} filter={filter} setFilter={setFilter} streak={streak}
              onAdd={() => setSheet({ type: 'task', initial: null, presetDay: day })}
              onEdit={t => setSheet({ type: 'task', initial: t, presetDay: day })}
              onDelete={deleteTask} onToggle={toggleTask} timer={timerProps}/>}
            {tab === 'courses' && <CoursesScreen courses={courses} tasks={tasks} query={query} setQuery={setQuery}
              onAdd={() => setSheet({ type: 'course' })} onOpen={setOpenCourseId} onDelete={requestDeleteCourse}/>}
            {tab === 'calendar' && <CalendarScreen month={month} setMonth={setMonth} selDate={selDate} setSelDate={setSelDate}
              logs={logs} byDay={byDay} greenSet={greenSet} todayK={todayK} courseMap={courseMap}/>}
            {tab === 'settings' && <SettingsScreen settings={settings} onSettings={setSettings} storageOk={storageOk}
              stats={{ courses: courses.length, tasks: tasks.length, focus: Object.values(logs).reduce((s, l) => s + l.focusMinutes, 0) }}
              onExport={doExport} onImport={() => fileRef.current?.click()} onReset={requestReset}
              theme={theme} setTheme={setTheme}/>}
          </main>
        )}
      </div>

      {ready && <Nav tab={tab} setTab={setTab}/>}

      {openCourse && <CourseDetail course={openCourse} tasks={tasks}
        onBack={() => setOpenCourseId(null)} onToggle={toggleTask} onDeleteItem={deleteTask}
        onAddItem={addItem} onDeleteCourse={requestDeleteCourse}/>}

      {sheet && <Sheet onClose={closeSheet}>
        {sheet.type === 'task' && <TaskForm initial={sheet.initial} presetDay={sheet.presetDay} courses={courses}
          todayK={todayK} tomorrowK={tomorrowK} onSubmit={submitTask} onClose={closeSheet}/>}
        {sheet.type === 'course' && <CourseForm defaultColor={IOS_COLORS[courses.length % IOS_COLORS.length].v} onSubmit={addCourse} onClose={closeSheet}/>}
        {sheet.type === 'confirm' && <ConfirmView icon={sheet.icon} title={sheet.title} message={sheet.message} label={sheet.label} onConfirm={sheet.onConfirm} onClose={closeSheet}/>}
        {sheet.type === 'import' && <ImportView counts={{ c: sheet.payload.courses.length, t: sheet.payload.tasks.length }} onPick={applyImport} onClose={closeSheet}/>}
      </Sheet>}

      {toast && (
        <div key={toast.id} role="status"
          className="fixed z-[70] left-1/2 toast-in w-[calc(100%-2.5rem)] max-w-sm glass-strong rounded-2xl px-4 py-3 flex items-center gap-3"
          style={{ bottom: 'calc(6.5rem + env(safe-area-inset-bottom))', transform: 'translateX(-50%)' }}>
          <p className="flex-1 text-[13px] text-white/85 leading-snug">{toast.msg}</p>
          {toast.action && <button type="button" onClick={() => { toast.action!.fn(); setToast(null); }}
            className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold text-white transition-all active:scale-95 hover:bg-white/25">{toast.action.label}</button>}
          <IconBtn icon={X} label="Закрыть" s={14} onClick={() => setToast(null)} className="w-7 h-7 text-white/40 hover:bg-white/10 shrink-0"/>
        </div>
      )}

      <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onImportFile}/>
    </>
  );
}