import { useRef, useState } from 'react';
import { BookOpen, FileArchive, ChevronRight, Search, Trash2, X } from 'lucide-react';
import type { Course, Task } from '../db';
import { plural } from '../lib/format';
import { IconBtn, Bar, PageHeader, Empty } from '../components/atoms';

/* ═══════════ Экран «Курсы» ═══════════ */
export function CoursesScreen({ courses, tasks, query, setQuery, onAdd, onOpen, onDelete, onImportZip }: {
  courses: Course[]; tasks: Task[]; query: string; setQuery: (s: string) => void;
  onAdd: () => void; onOpen: (id: string) => void; onDelete: (c: Course) => void;
  onImportZip: (file: File) => Promise<void>;
}) {
  const zipRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const q = query.trim().toLowerCase();
  const shown = courses.filter(c => c.title.toLowerCase().includes(q));
  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <PageHeader title="Курсы" sub={`База знаний · ${courses.length} ${plural(courses.length, ['курс', 'курса', 'курсов'])}`} onAdd={onAdd} addLabel="Новый курс"/>
        </div>
        <button type="button" disabled={busy} onClick={() => zipRef.current?.click()} aria-label="Импорт ZIP" title="Импорт ZIP"
          className="glass w-10 h-10 shrink-0 rounded-full grid place-items-center transition-all active:scale-95 disabled:opacity-40">
          <FileArchive size={18} className={busy ? 'pulse-dot' : ''}/>
        </button>
        <input ref={zipRef} type="file" accept=".zip,application/zip" className="hidden"
          onChange={async e => {
            const file = e.target.files?.[0]; e.target.value = '';
            if (!file) return;
            setBusy(true);
            try { await onImportZip(file); } finally { setBusy(false); }
          }}/>
      </div>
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
