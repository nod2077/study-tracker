import type { Course, Task, ActivityLog, Settings } from '../db';
import { clampSettings } from '../db';
import type { SanitizedBackup } from '../types';

/* ═══ Экспорт и проверка бэкапов ═══ */
export function downloadBackup(data: object, todayK: string) {
  const payload = { app: 'study-todo-tracker', version: 1, exportedAt: new Date().toISOString(), ...data };
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = `todo-tracker-backup-${todayK}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const sanitize = (p: Record<string, unknown>, todayK: string): SanitizedBackup => {
  const hex = /^#[0-9a-fA-F]{6}$/, dateRe = /^\d{4}-\d{2}-\d{2}$/;
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const rawCourses: any[] = Array.isArray(p.courses) ? p.courses : [];
  const rawTasks: any[] = Array.isArray(p.tasks) ? p.tasks : [];
  const rawLogs: any[] = Array.isArray(p.activityLogs) ? p.activityLogs : [];
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const cs: Course[] = rawCourses.filter(c => c && c.id && c.title).map(c => ({
    id: String(c.id), title: String(c.title).slice(0, 60),
    color: typeof c.color === 'string' && hex.test(c.color) ? c.color : '#0A84FF',
    createdAt: Number(c.createdAt) || Date.now(),
  }));
  const ts: Task[] = rawTasks.filter(t => t && t.id && t.title).map(t => ({
    id: String(t.id), courseId: t.courseId ? String(t.courseId) : null, title: String(t.title).slice(0, 140),
    date: typeof t.date === 'string' && dateRe.test(t.date) ? t.date : todayK,
    isCompleted: !!t.isCompleted, completedAt: Number(t.completedAt) || null,
    type: t.type === 'lesson' ? 'lesson' : 'todo',
    contentMarkdown: typeof t.contentMarkdown === 'string' ? t.contentMarkdown : null,
  }));
  const ls: ActivityLog[] = rawLogs.filter(l => l && typeof l.date === 'string' && dateRe.test(l.date)).map(l => ({
    date: l.date as string,
    completedCount: Math.max(0, Math.round(Number(l.completedCount)) || 0),
    focusMinutes: Math.max(0, Math.round(Number(l.focusMinutes)) || 0),
  }));
  return { courses: cs, tasks: ts, logs: ls, settings: p.settings && typeof p.settings === 'object' ? clampSettings(p.settings as Partial<Settings>) : null };
};
