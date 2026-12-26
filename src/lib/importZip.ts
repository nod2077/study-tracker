import JSZip from 'jszip';
import { uid, IOS_COLORS } from '../db';
import type { Course, Task } from '../db';
import type { QuizQuestion } from '../types';

export class ZipImportError extends Error {}

/** Оставляет только корректные вопросы. */
export function parseQuiz(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((q): q is QuizQuestion =>
    !!q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length > 1
    && q.options.every((o: unknown) => typeof o === 'string')
    && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < q.options.length
    && (q.explanation === undefined || typeof q.explanation === 'string'));
}

const baseName = (p: string) => p.split('/').pop()!.replace(/\.[^.]+$/, '');

/* Имена файлов без UTF-8 флага: пробуем UTF-8, иначе кодировка русской Windows */
const decodeFileName = (bytes: unknown) => {
  const b = bytes as Uint8Array;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); }
  catch { return new TextDecoder('ibm866').decode(b); }
};

export async function readCourseZip(file: File, fallbackColor: string, date: string) {
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer(), { decodeFileName }); }
  catch { throw new ZipImportError('Архив повреждён или это не ZIP-файл'); }

  let paths = Object.keys(zip.files).filter(p =>
    !zip.files[p].dir && !p.startsWith('__MACOSX/') && !p.split('/').some(s => s.startsWith('.')));
  // архив мог быть создан из папки целиком: убираем общий корневой каталог
  const root = paths[0]?.includes('/') ? paths[0].split('/')[0] + '/' : '';
  const strip = root && !/^(lessons|quizzes)\/$/i.test(root) && paths.every(p => p.startsWith(root)) ? root.length : 0;
  const entries = new Map(paths.map(p => [p.slice(strip), zip.files[p]] as const));
  paths = [...entries.keys()];

  const skipped: string[] = [];
  const text = async (p: string) => (await entries.get(p)!.async('string')).replace(/^\uFEFF/, '');
  const json = async (p: string): Promise<any> => {
    try { return JSON.parse(await text(p)); } catch { skipped.push(p); return null; }
  };

  let mdPaths = paths.filter(p => /^lessons\/.+\.md$/i.test(p));
  if (!mdPaths.length) mdPaths = paths.filter(p => /^[^/]+\.md$/i.test(p) && !/^readme\.md$/i.test(p));
  if (!mdPaths.length) throw new ZipImportError('В архиве нет уроков: добавьте .md файлы в корень или папку lessons/');
  mdPaths.sort((a, b) => baseName(a).localeCompare(baseName(b), 'ru', { numeric: true }));

  const meta = paths.includes('course.json') ? await json('course.json') : null;
  const course: Course = {
    id: uid(),
    title: (typeof meta?.title === 'string' && meta.title.trim()) || file.name.replace(/\.zip$/i, ''),
    color: /^#[0-9a-f]{6}$/i.test(meta?.color) ? meta.color : fallbackColor || IOS_COLORS[0].v,
    createdAt: Date.now(),
  };

  // общий quizzes.json: объект { "имя-урока": [...] } или массив вопросов
  const common = paths.includes('quizzes.json') ? await json('quizzes.json') : null;

  const lessons: Task[] = [];
  for (const [i, path] of mdPaths.entries()) {
    const name = baseName(path);
    let content: string;
    try { content = await text(path); }
    catch { throw new ZipImportError(`Архив повреждён: не читается ${path}`); }
    const heading = content.match(/^\s*#[ \t]+(.+?)[ \t#]*(\r?\n|$)/);
    if (heading) content = content.slice(heading[0].length);

    const own = paths.find(p => p.toLowerCase() === `quizzes/${name.toLowerCase()}.json`);
    let raw: unknown = own ? await json(own) : null;
    if (!own && common) {
      // вопросы без поля "lesson" из общего массива идут итоговым тестом в последний урок
      raw = Array.isArray(common)
        ? common.filter(q => q?.lesson ? q.lesson === name : i === mdPaths.length - 1)
        : common[name];
    }
    const quiz = parseQuiz(raw);
    if (own && raw !== null && (!Array.isArray(raw) || quiz.length < raw.length)) skipped.push(own);

    lessons.push({
      id: uid(), courseId: course.id, title: heading?.[1].trim() || name, date,
      isCompleted: false, completedAt: null, type: 'lesson',
      contentMarkdown: content, order: i, ...(quiz.length && { quiz }),
    });
  }
  return { course, lessons, skipped };
}
