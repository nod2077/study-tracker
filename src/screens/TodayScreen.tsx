import { CalendarDays, ClipboardList, Flame } from 'lucide-react';
import type { Course, Task } from '../db';
import { keyToDate } from '../db';
import { MONTHS_GEN, WD_FULL, cap, plural } from '../lib/format';
import type { DayChoice } from '../types';
import { Bar, PageHeader } from '../components/atoms';
import { TaskRow } from '../components/rows';

/* ═══════════ Экран «Задачи» · в стиле Xiaomi Заметки ═══════════ */
interface TodayProps {
  day: DayChoice; setDay: (d: DayChoice) => void; todayK: string; tomorrowK: string;
  tasks: Task[]; courseMap: Map<string, Course>; streak: number;
  onEdit: (t: Task) => void; onDelete: (t: Task) => void;
  onToggle: (id: string) => void; onOpenCalendar: () => void;
}
export function TodayScreen({ day, setDay, todayK, tomorrowK, tasks, courseMap, streak, onEdit, onDelete, onToggle, onOpenCalendar }: TodayProps) {
  const dateK = day === 'today' ? todayK : tomorrowK;
  const d = keyToDate(dateK);
  const dayTasks = tasks.filter(t => t.type === 'todo' && t.date === dateK);
  const done = dayTasks.filter(t => t.isCompleted).length;
  const shown = [...dayTasks].sort((a, b) => (a.isCompleted ? 1 : 0) - (b.isCompleted ? 1 : 0));

  const tabs: { v: DayChoice; label: string }[] = [
    { v: 'today', label: 'Сегодня' },
    { v: 'tomorrow', label: 'Завтра' },
  ];

  return (
    <div>
      <PageHeader
        title="Задачи"
        sub={`${cap(WD_FULL[d.getDay()])}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`}
        right={
          <button
            type="button"
            aria-label="Календарь активности"
            title="Календарь активности"
            onClick={onOpenCalendar}
            className="w-10 h-10 rounded-full grid place-items-center bg-[var(--glass-bg)] text-[var(--text-primary)] transition-transform duration-150 active:scale-[0.97]"
          >
            <CalendarDays size={21} strokeWidth={2}/>
          </button>
        }
      />

      {/* Минималистичные текстовые табы с синей полоской-индикатором */}
      <div className="flex items-center gap-7">
        {tabs.map(t => {
          const on = day === t.v;
          return (
            <button
              key={t.v}
              type="button"
              onClick={() => setDay(t.v)}
              aria-pressed={on}
              className={`relative pb-2 text-[16px] leading-none transition-colors duration-200 active:scale-[0.97] ${
                on ? 'font-semibold text-[var(--text-primary)]' : 'font-medium text-[var(--text-tertiary)]'
              }`}
            >
              {t.label}
              <span
                className={`absolute left-0 right-0 bottom-0 h-[3px] rounded-full bg-[var(--accent)] origin-left transition-[transform,opacity] duration-300 ease-[var(--ease-spring)] ${
                  on ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Компактная строка прогресса за день */}
      {dayTasks.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="text-[var(--text-secondary)]">
              Прогресс <span className="font-semibold tabular-nums text-[var(--text-primary)]">{done} из {dayTasks.length}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--warm)]">
              <Flame size={14} fill="currentColor" strokeWidth={0}/>
              <span className="tabular-nums">{streak}</span>
              <span className="font-normal text-[var(--text-secondary)]">{plural(streak, ['день', 'дня', 'дней'])}</span>
            </span>
          </div>
          <Bar value={dayTasks.length ? done / dayTasks.length : 0} className="mt-2.5"/>
        </div>
      )}

      <div className="mt-4">
        {dayTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-[var(--text-tertiary)] rise-in">
            <ClipboardList size={60} strokeWidth={1.1} className="opacity-25"/>
            <p className="text-[15px] font-medium mt-3 opacity-70">Задач пока нет</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {shown.map((t, i) => (
              <TaskRow key={t.id} task={t} course={courseMap.get(t.courseId ?? '')} delay={Math.min(i * 40, 280)}
                onToggle={() => onToggle(t.id)} onEdit={() => onEdit(t)} onDelete={() => onDelete(t)}/>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
