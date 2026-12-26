// src/db.ts
import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { QuizQuestion } from './types';

/* ── Типы (схема из spec.md, готова к v2: Markdown-уроки, ZIP-импорт) ── */
export interface Course { id: string; title: string; color: string; createdAt: number }
export type TaskType = 'todo' | 'lesson';
export interface Task {
  id: string; courseId: string | null; title: string; date: string; // YYYY-MM-DD
  isCompleted: boolean; completedAt: number | null; type: TaskType;
  contentMarkdown?: string | null;
  quiz?: QuizQuestion[];
  order?: number; // порядок урока из ZIP
}
export interface ActivityLog { date: string; completedCount: number; focusMinutes: number }
export interface Settings { workMin: number; breakMin: number; sound: boolean }

class StudyDB extends Dexie {
  courses!: Table<Course, string>;
  tasks!: Table<Task, string>;
  activityLogs!: Table<ActivityLog, string>;
  constructor() {
    super('StudyTodoTrackerDB');
    this.version(1).stores({
      courses: 'id, title, createdAt',
      tasks: 'id, courseId, date, type', // isCompleted/completedAt/contentMarkdown — поля без индекса
      activityLogs: 'date',
    });
    // v2: quiz и order не индексируются, данные v1 сохраняются как есть
    this.version(2).stores({
      courses: 'id, title, createdAt',
      tasks: 'id, courseId, date, type',
      activityLogs: 'date',
    });
  }
}

let db: StudyDB | null = null;
try { db = new StudyDB(); } catch { db = null; }
let storageOk = false;

const guard = (fn: () => Promise<unknown>) => {
  if (!storageOk || !db) return;
  try { fn().catch(console.warn); } catch (e) { console.warn(e); }
};

export const sPutCourse = (c: Course) => guard(() => db!.courses.put(c));
export const sPutTask = (t: Task) => guard(() => db!.tasks.put(t));
export const sPutLog = (l: ActivityLog) => guard(() => db!.activityLogs.put(l));
export const sDelCourse = (id: string) => guard(() => db!.courses.delete(id));
export const sDelTask = (id: string) => guard(() => db!.tasks.delete(id));
export const sBulkCourses = (a: Course[]) => { if (a.length) guard(() => db!.courses.bulkPut(a)); };
export const sBulkTasks = (a: Task[]) => { if (a.length) guard(() => db!.tasks.bulkPut(a)); };
export const sBulkLogs = (a: ActivityLog[]) => { if (a.length) guard(() => db!.activityLogs.bulkPut(a)); };
/** Курс и уроки одной транзакцией; ошибка пробрасывается вызывающему. */
export async function sImportCourse(c: Course, t: Task[]) {
  if (!storageOk || !db) return;
  await db.transaction('rw', db.courses, db.tasks, async () => {
    await db!.courses.put(c);
    await db!.tasks.bulkPut(t);
  });
}
/** Атомарная замена всех данных: при ошибке транзакция откатывается. */
export const sReplaceAll = (c: Course[], t: Task[], l: ActivityLog[]) =>
  guard(() => db!.transaction('rw', db!.courses, db!.tasks, db!.activityLogs, async () => {
    await Promise.all([db!.courses.clear(), db!.tasks.clear(), db!.activityLogs.clear()]);
    await Promise.all([db!.courses.bulkPut(c), db!.tasks.bulkPut(t), db!.activityLogs.bulkPut(l)]);
  }));

export async function loadAll(): Promise<{ courses: Course[]; tasks: Task[]; logs: ActivityLog[] }> {
  if (!db) throw new Error('IndexedDB unavailable');
  await Promise.race([
    db.open(),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('storage timeout')), 3000)),
  ]);
  const [courses, tasks, logs] = await Promise.all([
    db.courses.toArray(), db.tasks.toArray(), db.activityLogs.toArray(),
  ]);
  storageOk = true;
  return { courses, tasks, logs };
}

/* ── Настройки ── */
export const DEF_SETTINGS: Settings = { workMin: 25, breakMin: 5, sound: true };
export const clampSettings = (s: Partial<Settings>): Settings => ({
  workMin: Math.min(90, Math.max(5, Math.round(+(s.workMin ?? 25)) || 25)),
  breakMin: Math.min(30, Math.max(1, Math.round(+(s.breakMin ?? 5)) || 5)),
  sound: s.sound !== false,
});
export const loadSettings = (): Settings => {
  try { return clampSettings({ ...DEF_SETTINGS, ...JSON.parse(localStorage.getItem('st_settings') || '{}') }); }
  catch { return { ...DEF_SETTINGS }; }
};

/* ── Утилиты дат / id / палитра iOS ── */
const p2 = (n: number) => String(n).padStart(2, '0');
export const fmtKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const keyToDate = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const uid = (): string =>
  (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

export const IOS_COLORS = [
  { name: 'Синий', v: '#0A84FF' }, { name: 'Голубой', v: '#64D2FF' },
  { name: 'Зелёный', v: '#30D158' }, { name: 'Жёлтый', v: '#FFD60A' },
  { name: 'Оранжевый', v: '#FF9F0A' }, { name: 'Красный', v: '#FF453A' },
  { name: 'Фиолетовый', v: '#BF5AF2' }, { name: 'Розовый', v: '#FF375F' },
];

/* ── Стартовые данные (первый запуск) ── */
export function buildSeed(): { courses: Course[]; tasks: Task[]; logs: ActivityLog[] } {
  const now = new Date();
  const K = (o: number) => fmtKey(addDays(now, o));
  const at = (o: number, h = 18) => { const d = addDays(now, o); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0).getTime(); };
  const courses: Course[] = [
    { id: uid(), title: 'Веб-разработка', color: '#0A84FF', createdAt: at(-14, 10) },
    { id: uid(), title: 'Английский язык', color: '#30D158', createdAt: at(-14, 10) },
    { id: uid(), title: 'Математика', color: '#BF5AF2', createdAt: at(-13, 10) },
    { id: uid(), title: 'Дизайн интерфейсов', color: '#FF375F', createdAt: at(-12, 10) },
  ];
  const [web, eng, math, design] = courses.map(c => c.id);
  const T = (courseId: string | null, title: string, o: number, done: 0 | 1, type: TaskType = 'todo'): Task => ({
    id: uid(), courseId, title, date: K(o), type,
    isCompleted: !!done, completedAt: done ? (o === 0 ? Date.now() : at(o)) : null, contentMarkdown: null,
  });
  const tasks: Task[] = [
    T(web, 'Flexbox и Grid: практика', -6, 1, 'lesson'), T(web, 'React: компоненты и props', -5, 1, 'lesson'),
    T(web, 'React: хуки useState и useEffect', -2, 1, 'lesson'), T(web, 'TypeScript: базовые типы', -1, 1, 'lesson'),
    T(web, 'Dexie.js и IndexedDB', -1, 0, 'lesson'), T(web, 'Vite: сборка и деплой', 0, 0, 'lesson'),
    T(web, 'REST API и fetch', 0, 0, 'lesson'), T(web, 'PWA и service workers', 0, 0, 'lesson'),
    T(eng, 'Unit 4: IT Vocabulary', -7, 1, 'lesson'), T(eng, 'Present Perfect vs Past Simple', -4, 1, 'lesson'),
    T(eng, 'Аудирование: подкаст о стартапах', -12, 1, 'lesson'), T(eng, 'Unit 5: Job Interview', 0, 0, 'lesson'),
    T(eng, 'Эссе: My career in IT', 0, 0, 'lesson'), T(eng, 'Phrasal verbs: work & study', 0, 0, 'lesson'),
    T(math, 'Производные: правила', -9, 1, 'lesson'), T(math, 'Интегралы: введение', -10, 1, 'lesson'),
    T(math, 'Пределы функций', 0, 0, 'lesson'), T(math, 'Тригонометрия: формулы', 0, 0, 'lesson'), T(math, 'Задачи на оптимизацию', 0, 0, 'lesson'),
    T(design, 'Цвет и контраст в UI', -2, 1, 'lesson'), T(design, 'Глассморфизм: теория', -1, 1, 'lesson'),
    T(design, 'Прототип в Figma', 0, 0, 'lesson'), T(design, 'Анимации и микровзаимодействия', 0, 0, 'lesson'),
    T(web, 'Свёрстать hero-секцию лендинга', -1, 1), T(eng, 'Выучить 20 слов: IT-лексика', -2, 1),
    T(math, 'Решить 10 задач на производные', -4, 1), T(design, 'Сделать мудборд для проекта', -6, 1),
    T(web, 'Подготовить конспект по React', -3, 0), T(eng, 'Домашка: эссе на английском', -8, 0),
    T(web, 'Свёрстать карточку товара на Tailwind', 0, 0), T(web, 'Практика: 30 минут TypeScript', 0, 0),
    T(eng, 'Выучить 15 новых слов', 0, 1), T(math, 'Разобрать задачу по интегралам', 0, 0),
    T(design, 'Нарисовать иконки для трекера', 0, 1),
    T(web, 'Доделать секцию отзывов', 1, 0), T(null, 'Созвон с ментором в 18:00', 1, 0), T(eng, 'Повторить слова (карточки)', 1, 0),
  ];
  const focus: Record<string, number> = {
    [K(-1)]: 50, [K(-2)]: 25, [K(-4)]: 25, [K(-5)]: 50, [K(-6)]: 25,
    [K(-7)]: 25, [K(-9)]: 50, [K(-10)]: 25, [K(-12)]: 25, [K(0)]: 25,
  };
  const counts: Record<string, number> = {};
  tasks.forEach(t => { if (t.completedAt) { const k = fmtKey(new Date(t.completedAt)); counts[k] = (counts[k] || 0) + 1; } });
  const keys = new Set([...Object.keys(counts), ...Object.keys(focus)]);
  const logs: ActivityLog[] = [...keys].map(date => ({ date, completedCount: counts[date] || 0, focusMinutes: focus[date] || 0 }));
  return { courses, tasks, logs };
}
