import { useEffect, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import { LessonReader } from './LessonReader';
import { BookOpen, ChevronLeft, Plus, Trash2 } from 'lucide-react';
import type { Course, TaskType, Task } from '../db';
import { plural } from '../lib/format';
import { lockScroll, unlockScroll } from '../lib/scroll';
import { IconBtn, Seg, Bar, SectionTitle, Empty } from '../components/atoms';
import { ItemRow } from '../components/rows';

/* ═══════════ Экран курса (push-оверлей) ═══════════ */
export function CourseDetail({ course, tasks, onBack, onToggle, onDeleteItem, onAddItem, onDeleteCourse }: {
  course: Course; tasks: Task[]; onBack: () => void; onToggle: (id: string) => void;
  onDeleteItem: (t: Task) => void; onAddItem: (courseId: string, title: string, type: TaskType) => void;
  onDeleteCourse: (c: Course) => void;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TaskType>('lesson');
  const [readId, setReadId] = useState<string | null>(null);
  useEffect(() => {
    lockScroll();
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[data-sheet], [data-reader]')) onBack(); };
    window.addEventListener('keydown', h);
    return () => { unlockScroll(); window.removeEventListener('keydown', h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const items = tasks.filter(t => t.courseId === course.id);
  const done = items.filter(t => t.isCompleted).length;
  const lessons = items.filter(t => t.type === 'lesson').sort((a, b) => a.order != null && b.order != null ? a.order - b.order : (a.isCompleted ? 1 : 0) - (b.isCompleted ? 1 : 0));
  const reading = lessons.find(t => t.id === readId);
  const openLesson = (e: MouseEvent, id: string) => {
    // чекбокс и кнопка удаления внутри строки не открывают урок
    if (!(e.target as HTMLElement).closest('button, input, label, a')) setReadId(id);
  };
  const todos = items.filter(t => t.type === 'todo').sort((a, b) => (a.isCompleted ? 1 : 0) - (b.isCompleted ? 1 : 0));
  const valid = title.trim().length > 0;
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (!valid) return; onAddItem(course.id, title.trim(), type); setTitle(''); };
  return (
    <div className="fixed inset-0 z-50 push-in">
      <div className="bg-scene" style={{ position: 'absolute' }}/>
      <div className="orb orb-b" style={{ position: 'absolute' }}/>
      <div className="relative h-full overflow-y-auto">
        <div className="mx-auto max-w-md px-4 pb-8">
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
            <div className="space-y-2">{lessons.map(t => (
              <div key={t.id} role="button" tabIndex={0} aria-label={`Открыть урок ${t.title}`} className="cursor-pointer"
                onClick={e => openLesson(e, t.id)}
                onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) setReadId(t.id); }}>
                <ItemRow t={t} onToggle={onToggle} onDelete={onDeleteItem}/>
              </div>
            ))}</div>
          </div>}
          {todos.length > 0 && <div className="mt-5">
            <SectionTitle>Задачи · {todos.length}</SectionTitle>
            <div className="space-y-2">{todos.map(t => <ItemRow key={t.id} t={t} onToggle={onToggle} onDelete={onDeleteItem}/>)}</div>
          </div>}
          {items.length === 0 && <div className="mt-5"><Empty icon={BookOpen} title="В курсе пока пусто" sub="Добавьте первый материал или задачу через форму выше."/></div>}
        </div>
      </div>
      {reading && <LessonReader key={reading.id} lesson={reading} onBack={() => setReadId(null)}
        onComplete={() => { if (!reading.isCompleted) onToggle(reading.id); }}/>}
    </div>
  );
}
