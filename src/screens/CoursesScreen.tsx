import { useRef, useState } from 'react';
import { BookOpen, FileArchive, Search, X } from 'lucide-react';
import type { Course, Task } from '../db';
import { plural } from '../lib/format';
import { IconBtn, Bar, PageHeader, Empty } from '../components/atoms';

/* ═══════════ Экран «Курсы» · чистые карточки HyperOS ═══════════ */
export function CoursesScreen({ courses, tasks, query, setQuery, onOpen, onImportZip }: {
  courses: Course[]; tasks: Task[]; query: string; setQuery: (s: string) => void;
  onOpen: (id: string) => void;
  onImportZip: (file: File) => Promise<void>;
}) {
  const zipRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const q = query.trim().toLowerCase();
  const shown = courses.filter(c => c.title.toLowerCase().includes(q));
  return (
    <div>
      <PageHeader
        title="Курсы"
        sub={`База знаний · ${courses.length} ${plural(courses.length, ['курс', 'курса', 'курсов'])}`}
        right={
          <button
            type="button"
            disabled={busy}
            onClick={() => zipRef.current?.click()}
            aria-label="Импорт ZIP"
            title="Импорт ZIP"
            className="w-10 h-10 rounded-full grid place-items-center bg-[var(--glass-bg)] text-[var(--text-secondary)] transition-transform duration-150 active:scale-[0.97] disabled:opacity-40"
          >
            <FileArchive size={19} className={busy ? 'pulse-dot' : ''}/>
          </button>
        }
      />
      <input ref={zipRef} type="file" accept=".zip,application/zip" className="hidden"
        onChange={async e => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file) return;
          setBusy(true);
          try { await onImportZip(file); } finally { setBusy(false); }
        }}/>

      <div className="relative">
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"/>
        <input value={query} onChange={e => setQuery(e.target.value)} aria-label="Поиск курса"
          placeholder="Поиск курса" className="field w-full h-11 pl-11 pr-10"/>
        {query && (
          <IconBtn icon={X} label="Очистить" onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 text-[var(--text-tertiary)] hover:bg-[var(--control-bg)]"/>
        )}
      </div>

      <div className="mt-4">
        {courses.length === 0 ? (
          <Empty icon={BookOpen} title="Курсов пока нет" sub="Нажмите +, чтобы создать первый курс."/>
        ) : shown.length === 0 ? (
          <p className="text-center text-[13px] text-[var(--text-tertiary)] py-16">Ничего не найдено по запросу «{query}»</p>
        ) : (
          <div className="space-y-3">
            {shown.map((c, i) => {
              const items = tasks.filter(t => t.courseId === c.id);
              const done = items.filter(t => t.isCompleted).length;
              return (
                <article
                  key={c.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpen(c.id)}
                  onKeyDown={e => { if (e.key === 'Enter') onOpen(c.id); }}
                  className="glass rounded-[20px] p-4 cursor-pointer transition-transform duration-150 active:scale-[0.97] rise-in"
                  style={{ animationDelay: `${Math.min(i * 40, 280)}ms` }}
                >
                  <p className="text-[16px] font-semibold leading-snug break-words text-[var(--text-primary)]">{c.title}</p>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 tabular-nums">
                    Пройдено: <span className="font-semibold text-[var(--text-primary)]">{done}</span> из {items.length}
                  </p>
                  <Bar value={items.length ? done / items.length : 0} className="mt-3"/>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
