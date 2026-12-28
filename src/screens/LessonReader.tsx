import { useEffect, useState } from 'react';
import { Check, ChevronLeft, X } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Task } from '../db';

export function LessonReader({ lesson, onBack, onComplete }: {
  lesson: Task; onBack: () => void; onComplete: () => void;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const quiz = lesson.quiz ?? [];
  const answered = Object.keys(answers).length;
  const right = quiz.filter((q, i) => answers[i] === q.correctIndex).length;

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[data-sheet]')) onBack(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onBack]);

  return (
    <div data-reader className="absolute inset-0 z-20 push-in bg-[var(--bg-base)]">
      <div className="relative h-full overflow-y-auto">
        <div className="mx-auto max-w-md px-4 pb-10">
          <div className="sticky top-0 z-10 -mx-4 px-4 pb-3 bg-[var(--bg-base)]"
            style={{ paddingTop: 'calc(2.5rem + env(safe-area-inset-top))' }}>
            <button type="button" onClick={onBack}
              className="btn-ghost h-9 pl-2 pr-3.5 rounded-full flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)] transition-transform duration-150 active:scale-[0.97]">
              <ChevronLeft size={17}/>Назад
            </button>
          </div>

          <h1 className="page-title mt-2">{lesson.title}</h1>

          <article className="glass rounded-[20px] p-5 mt-4 md">
            {lesson.contentMarkdown?.trim() ? (
              <Markdown remarkPlugins={[remarkGfm]} components={{
                a: ({ node: _, ...p }) => <a {...p} target="_blank" rel="noreferrer"/>,
                table: ({ node: _, ...p }) => <div className="md-table"><table {...p}/></div>,
              }}>{lesson.contentMarkdown}</Markdown>
            ) : <p className="text-[var(--text-tertiary)]">У этого урока пока нет теории.</p>}
          </article>

          {quiz.length > 0 && <section className="mt-6">
            <h2 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">Проверка знаний</h2>
            {quiz.map((q, i) => {
              const picked = answers[i];
              const done = picked !== undefined;
              return (
                <div key={i} className="glass rounded-[20px] p-4 mt-3">
                  <p className="text-[15px] font-semibold">{i + 1}. {q.question}</p>
                  <div className="space-y-2 mt-3">
                    {q.options.map((o, j) => {
                      const good = done && j === q.correctIndex;
                      const bad = done && j === picked && !good;
                      return (
                        <button key={j} type="button" disabled={done} aria-pressed={picked === j}
                          onClick={() => setAnswers(a => ({ ...a, [i]: j }))}
                          className={`w-full flex items-center justify-between gap-2 text-left text-[14px] rounded-[12px] px-4 py-3 transition-transform duration-150 active:scale-[0.98] ${
                            good ? 'bg-[#30D158]/15' : bad ? 'bg-[#FF453A]/15' : 'bg-[var(--control-bg)]'}`}>
                          <span>{o}</span>
                          {good && <Check size={17} className="shrink-0 text-[#30D158]" aria-label="Верно"/>}
                          {bad && <X size={17} className="shrink-0 text-[#FF453A]" aria-label="Неверно"/>}
                        </button>
                      );
                    })}
                  </div>
                  {done && q.explanation && <p className="text-[13px] text-[var(--text-secondary)] mt-3 fade-in">{q.explanation}</p>}
                </div>
              );
            })}
            {answered === quiz.length && <div className="flex items-center justify-between mt-3 text-[14px]">
              <span>Результат: <b>{right} из {quiz.length}</b></span>
              <button type="button" onClick={() => setAnswers({})}
                className="bg-[var(--control-bg)] rounded-full px-4 py-2 text-[13px] font-medium transition-transform duration-150 active:scale-[0.97]">
                Пройти ещё раз
              </button>
            </div>}
          </section>}

          <button type="button" onClick={onComplete} disabled={lesson.isCompleted}
            className="btn-primary w-full h-12 mt-6 rounded-[16px] font-semibold flex items-center justify-center gap-2 transition-transform duration-150 active:scale-[0.97]">
            <Check size={18}/>{lesson.isCompleted ? 'Урок завершён' : 'Завершить урок'}
          </button>
        </div>
      </div>
    </div>
  );
}
