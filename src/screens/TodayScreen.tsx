import { Flame } from 'lucide-react';
import type { Course, Task } from '../db';
import { keyToDate } from '../db';
import { MONTHS_GEN, WD_FULL, cap, plural } from '../lib/format';
import type { DayChoice, Filter, TimerProps } from '../types';
import { Seg, Bar, PageHeader, Empty } from '../components/atoms';
import { TaskRow } from '../components/rows';
import { TimerCard } from '../components/TimerCard';

/* ═══════════ Экран «Сегодня» ═══════════ */
interface TodayProps {
  day: DayChoice; setDay: (d: DayChoice) => void; todayK: string; tomorrowK: string;
  tasks: Task[]; courseMap: Map<string, Course>; filter: Filter; setFilter: (f: Filter) => void;
  streak: number; onAdd: () => void; onEdit: (t: Task) => void; onDelete: (t: Task) => void;
  onToggle: (id: string) => void; timer: TimerProps;
}
export function TodayScreen({ day, setDay, todayK, tomorrowK, tasks, courseMap, filter, setFilter, streak, onAdd, onEdit, onDelete, onToggle, timer }: TodayProps) {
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
