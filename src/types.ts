import type { LucideIcon } from 'lucide-react';
import type { Course, Task, ActivityLog, Settings } from './db';

/* ═══════════ Локальные типы ═══════════ */
export interface QuizQuestion { question: string; options: string[]; correctIndex: number; explanation?: string }
export type Tab = 'today' | 'focus' | 'courses' | 'settings';
export type DayChoice = 'today' | 'tomorrow';
export type Filter = 'all' | 'active' | 'done';
export type TimerMode = 'work' | 'break';
export interface SanitizedBackup { courses: Course[]; tasks: Task[]; logs: ActivityLog[]; settings: Settings | null }
export type SheetState =
  | { type: 'task'; initial: Task | null; presetDay: DayChoice }
  | { type: 'course' }
  | { type: 'confirm'; icon: LucideIcon; title: string; message: string; label: string; onConfirm: () => void }
  | { type: 'import'; payload: SanitizedBackup }
  | { type: 'calendar' };
export interface ToastState { id: number; msg: string; action: { label: string; fn: () => void } | null; dur: number }
export interface ByDay { done: Record<string, Task[]>; planned: Record<string, Task[]>; missed: Record<string, Task[]> }
export interface TimerProps {
  mode: TimerMode; running: boolean; left: number; total: number;
  onStartPause: () => void; onReset: () => void; onMode: (m: TimerMode) => void;
  focusToday: number; sound: boolean; onSound: (v: boolean) => void;
}
