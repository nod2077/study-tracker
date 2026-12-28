import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AlertTriangle, Check, Plus, Trash2, X } from 'lucide-react';
import type { Course, TaskType, Task, ActivityLog, Settings } from './db';
import { sPutCourse, sPutTask, sPutLog, sDelCourse, sDelTask, sBulkCourses, sBulkTasks, sBulkLogs, sReplaceAll, sImportCourse, loadAll, loadSettings, fmtKey, addDays, keyToDate, uid, IOS_COLORS, buildSeed } from './db';
import { plural } from './lib/format';
import type { Tab, DayChoice, SheetState, ToastState, ByDay, TimerProps } from './types';
import { IconBtn } from './components/atoms';
import { TodayScreen } from './screens/TodayScreen';
import { FocusScreen } from './screens/FocusScreen';
import { CoursesScreen } from './screens/CoursesScreen';
import { CourseDetail } from './screens/CourseDetail';
import { CalendarScreen } from './screens/CalendarScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { Nav } from './components/Nav';
import { Sheet } from './components/Sheet';
import { TaskForm, CourseForm, ConfirmView, ImportView } from './components/forms';
import { downloadBackup, sanitize } from './lib/backup';
import { readCourseZip, parseQuiz, ZipImportError } from './lib/importZip';
import { useTheme } from './hooks/useTheme';
import { usePomodoro } from './hooks/usePomodoro';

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
    return (['today', 'focus', 'courses', 'settings'] as const).includes(t as Tab) ? (t as Tab) : 'today';
  });
  const [todayK, setTodayK] = useState(() => fmtKey(new Date()));
  const tomorrowK = useMemo(() => fmtKey(addDays(keyToDate(todayK), 1)), [todayK]);
  const [day, setDay] = useState<DayChoice>('today');
  const [query, setQuery] = useState('');
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  const [selDate, setSelDate] = useState(() => fmtKey(new Date()));
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  
  // Theme hook integration
  const { theme, setTheme } = useTheme();

  const showToast = (msg: string, action: ToastState['action'] = null, dur = 4000) =>
    setToast({ id: Date.now() + Math.random(), msg, action, dur });
  const bumpLog = (date: string, dC: number, dF: number) =>
    setLogs(prev => {
      const cur = prev[date] ?? { date, completedCount: 0, focusMinutes: 0 };
      const next: ActivityLog = { date, completedCount: Math.max(0, cur.completedCount + dC), focusMinutes: Math.max(0, cur.focusMinutes + dF) };
      sPutLog(next); // идемпотентно, безопасно в StrictMode
      return { ...prev, [date]: next };
    });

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

  /* Персист настроек / вкладки, смена суток, заголовок, тост */
  useEffect(() => { try { localStorage.setItem('st_settings', JSON.stringify(settings)); } catch { /* noop */ } }, [settings]);
  useEffect(() => { try { localStorage.setItem('st_tab', tab); } catch { /* noop */ } }, [tab]);
  useEffect(() => {
    const iv = setInterval(() => { const k = fmtKey(new Date()); setTodayK(p => (p === k ? p : k)); }, 30000);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.dur);
    return () => clearTimeout(t);
  }, [toast]);

  /* Таймер живёт в App — не сбрасывается при смене вкладок */
  const timer = usePomodoro(settings, mode => {
    if (mode === 'work') {
      bumpLog(todayK, 0, settings.workMin);
      showToast(`Фокус-сессия завершена · +${settings.workMin} мин`);
    } else showToast('Перерыв окончен — время за работу');
  });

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
    let n = 0, d = keyToDate(todayK);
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

  /* Импорт курса из ZIP */
  const importZip = async (file: File) => {
    try {
      const color = IOS_COLORS[courses.length % IOS_COLORS.length].v;
      const { course, lessons, skipped } = await readCourseZip(file, color, todayK);
      await sImportCourse(course, lessons);
      setCourses(p => [...p, course]); setTasks(p => [...p, ...lessons]); setQuery('');
      const n = lessons.length;
      showToast(`Курс «${course.title}» импортирован: ${n} ${plural(n, ['урок', 'урока', 'уроков'])}`
        + (skipped.length ? `. Пропущены с ошибками: ${skipped.join(', ')}` : ''), null, 6000);
    } catch (e) {
      console.warn(e);
      showToast(e instanceof ZipImportError ? e.message : 'Не удалось сохранить курс из архива', null, 6000);
    }
  };

  /* Бэкапы */
  const doExport = () => {
    downloadBackup({ settings, courses, tasks, activityLogs: Object.values(logs) }, todayK);
    showToast('Бэкап сохранён в загрузки');
  };
  const onImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text()) as Record<string, unknown>;
      if (!raw || typeof raw !== 'object' || (!Array.isArray(raw.courses) && !Array.isArray(raw.tasks))) throw new Error('bad');
      const p = sanitize(raw, todayK);
      // возвращаем поля уроков, которые sanitize может не переносить
      const src = new Map((Array.isArray(raw.tasks) ? raw.tasks as Partial<Task>[] : []).map(t => [t?.id, t] as const));
      p.tasks = p.tasks.map(t => {
        const r = src.get(t.id); if (!r) return t;
        const quiz = parseQuiz(r.quiz);
        return {
          ...t,
          ...(typeof r.contentMarkdown === 'string' && { contentMarkdown: r.contentMarkdown }),
          ...(quiz.length > 0 && { quiz }),
          ...(typeof r.order === 'number' && { order: r.order }),
        };
      });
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
      sReplaceAll(nc, nt, nl);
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
      sReplaceAll([], [], []); setCourses([]); setTasks([]); setLogs({});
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
    ...timer,
    focusToday: logs[todayK]?.focusMinutes ?? 0,
    sound: settings.sound, onSound: v => setSettings(s => ({ ...s, sound: v })),
  };

  return (
    <>
      <div className="relative z-10 mx-auto max-w-md px-4 pb-32 min-h-[100dvh]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        {!ready ? (
          <div className="boot"><div className="boot-inner">
            <div className="w-14 h-14 mx-auto mb-3 rounded-[16px] glass grid place-items-center"><Check size={24} strokeWidth={2.4}/></div>
            <p className="text-[13px] text-[var(--text-tertiary)]">Загружаем ваши данные…</p>
          </div></div>
        ) : (
          <main key={tab} className="screen-in">
            {tab === 'today' && <TodayScreen day={day} setDay={setDay} todayK={todayK} tomorrowK={tomorrowK}
              tasks={tasks} courseMap={courseMap} streak={streak}
              onEdit={t => setSheet({ type: 'task', initial: t, presetDay: day })}
              onDelete={deleteTask} onToggle={toggleTask}
              onOpenCalendar={() => setSheet({ type: 'calendar' })}/>}
            {tab === 'focus' && <FocusScreen timer={timerProps}/>}
            {tab === 'courses' && <CoursesScreen courses={courses} tasks={tasks} query={query} setQuery={setQuery}
              onOpen={setOpenCourseId} onImportZip={importZip}/>}
            {tab === 'settings' && <SettingsScreen settings={settings} onSettings={setSettings} storageOk={storageOk}
              stats={{ courses: courses.length, tasks: tasks.length, focus: Object.values(logs).reduce((s, l) => s + l.focusMinutes, 0) }}
              onExport={doExport} onImport={() => fileRef.current?.click()} onReset={requestReset}
              theme={theme} setTheme={setTheme}/>}
          </main>
        )}
      </div>

      {/* обёртка на весь экран: fixed-панель внутри сохраняет своё положение и уезжает вместе с ней */}
      {ready && <div className={`fixed inset-0 z-40 pointer-events-none [&>*]:pointer-events-auto transition-[translate,opacity,visibility] duration-300 ${
        openCourse ? 'translate-y-28 opacity-0 invisible [&>*]:!pointer-events-none' : 'translate-y-0 opacity-100'}`}>
        <Nav tab={tab} setTab={setTab}/>
      </div>}

      {ready && !openCourse && !sheet && (tab === 'today' || tab === 'courses') && (
        <button
          type="button"
          aria-label={tab === 'today' ? 'Новая задача' : 'Новый курс'}
          title={tab === 'today' ? 'Новая задача' : 'Новый курс'}
          onClick={() => setSheet(tab === 'today'
            ? { type: 'task', initial: null, presetDay: day }
            : { type: 'course' })}
          className="fixed bottom-[84px] right-5 z-40 w-14 h-14 rounded-full bg-[var(--accent)] text-white grid place-items-center shadow-[0_10px_26px_-8px_rgba(13,132,255,0.65)] transition-transform duration-150 active:scale-[0.97]"
        >
          <Plus size={26} strokeWidth={2.4}/>
        </button>
      )}

      {openCourse && <CourseDetail course={openCourse} tasks={tasks}
        onBack={() => setOpenCourseId(null)} onToggle={toggleTask} onDeleteItem={deleteTask}
        onAddItem={addItem} onDeleteCourse={requestDeleteCourse}/>}

      {sheet && <Sheet onClose={closeSheet}>
        {sheet.type === 'task' && <TaskForm initial={sheet.initial} presetDay={sheet.presetDay} courses={courses}
          todayK={todayK} tomorrowK={tomorrowK} onSubmit={submitTask} onClose={closeSheet}/>}
        {sheet.type === 'course' && <CourseForm defaultColor={IOS_COLORS[courses.length % IOS_COLORS.length].v} onSubmit={addCourse} onClose={closeSheet}/>}
        {sheet.type === 'confirm' && <ConfirmView icon={sheet.icon} title={sheet.title} message={sheet.message} label={sheet.label} onConfirm={sheet.onConfirm} onClose={closeSheet}/>}
        {sheet.type === 'import' && <ImportView counts={{ c: sheet.payload.courses.length, t: sheet.payload.tasks.length }} onPick={applyImport} onClose={closeSheet}/>}
        {sheet.type === 'calendar' && <CalendarScreen month={month} setMonth={setMonth} selDate={selDate} setSelDate={setSelDate}
          logs={logs} byDay={byDay} greenSet={greenSet} todayK={todayK} courseMap={courseMap}/>}
      </Sheet>}

      {toast && (
        <div key={toast.id} role="status"
          className="fixed z-[70] left-1/2 toast-in w-[calc(100%-2.5rem)] max-w-sm glass-strong rounded-[16px] px-4 py-3 flex items-center gap-3"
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
