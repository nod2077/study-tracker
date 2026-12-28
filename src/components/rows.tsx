import type { ReactNode } from 'react';
import { BookOpen, Check, Pencil, Trash2 } from 'lucide-react';
import type { Course, Task } from '../db';
import { IconBtn, CheckToggle, CourseTag } from './atoms';

/* ═══════════ Строки списков · HyperOS ═══════════ */
export function TaskRow({ task, course, onToggle, onEdit, onDelete, delay = 0 }: {
  task: Task; course?: Course; onToggle: () => void; onEdit: () => void; onDelete: () => void; delay?: number;
}) {
  return (
    <article className="glass rounded-[20px] p-4 flex items-start gap-3 rise-in" style={{ animationDelay: `${delay}ms` }}>
      <CheckToggle done={task.isCompleted} onToggle={onToggle}/>
      <div className="flex-1 min-w-0 pt-0.5">
        <p className={`text-[15px] font-medium leading-snug break-words line-clamp-2 transition-colors duration-300 text-[var(--text-primary)] ${
          task.isCompleted ? 'line-through opacity-40' : ''}`}>
          {task.title}
        </p>
        <div className="mt-2"><CourseTag course={course}/></div>
      </div>
      <div className="flex gap-0.5 shrink-0 -mr-1 -mt-0.5">
        <IconBtn
          icon={Pencil}
          label="Редактировать"
          onClick={onEdit}
          className="w-8 h-8 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--control-bg)]"
        />
        <IconBtn
          icon={Trash2}
          label="Удалить"
          onClick={onDelete}
          className="w-8 h-8 text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
        />
      </div>
    </article>
  );
}

export function ItemRow({ t, onToggle, onDelete }: { t: Task; onToggle: (id: string) => void; onDelete: (t: Task) => void }) {
  return (
    <div className="glass rounded-[16px] p-3.5 flex items-center gap-3 rise-in">
      <CheckToggle done={t.isCompleted} onToggle={() => onToggle(t.id)} size={24}/>
      {t.type === 'lesson' && <BookOpen size={15} className="text-[var(--text-tertiary)] shrink-0"/>}
      <p className={`flex-1 min-w-0 text-[14px] font-medium break-words line-clamp-2 transition-colors text-[var(--text-primary)] ${
        t.isCompleted ? 'line-through opacity-40' : ''}`}>
        {t.title}
      </p>
      <IconBtn
        icon={Trash2}
        label="Удалить пункт"
        onClick={() => onDelete(t)}
        className="w-8 h-8 text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] shrink-0"
      />
    </div>
  );
}

export function DayRow({ t, kind, course }: { t: Task; kind: 'done' | 'missed' | 'plan'; course?: Course }) {
  return (
    <div className="glass-soft rounded-[14px] px-3 py-2.5 flex items-center gap-2.5">
      {kind === 'done' && (
        <span className="w-5 h-5 rounded-full bg-[var(--accent)]/15 grid place-items-center shrink-0">
          <Check size={11} strokeWidth={3} className="text-[var(--accent)]"/>
        </span>
      )}
      {kind === 'missed' && <span className="w-1.5 h-1.5 rounded-full bg-[var(--danger)]/80 shrink-0 ml-1.5 mr-1"/>}
      {kind === 'plan' && <span className="w-4 h-4 rounded-full bg-[var(--control-bg)] shrink-0 ml-0.5"/>}
      <p className={`flex-1 min-w-0 text-[13px] truncate text-[var(--text-primary)] ${kind === 'missed' ? 'opacity-50' : ''}`}>{t.title}</p>
      {kind === 'missed'
        ? <span className="shrink-0 rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--danger)]">Пропущено</span>
        : <CourseTag course={course}/>}
    </div>
  );
}

export function SettingRow({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-[15px] text-[var(--text-primary)]">{title}</p>
        {sub && <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
