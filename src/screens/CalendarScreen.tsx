import { Check, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import type { Course, ActivityLog } from '../db';
import { fmtKey, keyToDate } from '../db';
import { MONTHS, MONTHS_GEN, WD, WD_FULL } from '../lib/format';
import type { ByDay } from '../types';
import { IconBtn, SectionTitle } from '../components/atoms';
import { DayRow } from '../components/rows';

/* ═══════════ Календарь активности · содержимое нижней шторки ═══════════ */
export function CalendarScreen({ month, setMonth, selDate, setSelDate, logs, byDay, greenSet, todayK, courseMap }: {
  month: { y: number; m: number }; setMonth: (m: { y: number; m: number }) => void;
  selDate: string; setSelDate: (s: string) => void; logs: Record<string, ActivityLog>;
  byDay: ByDay; greenSet: Set<string>; todayK: string; courseMap: Map<string, Course>;
}) {
  const { y, m } = month;
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array.from({ length: offset }, () => null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  const now = new Date();
  const isCurMonth = now.getFullYear() === y && now.getMonth() === m;
  const prefix = fmtKey(new Date(y, m, 1)).slice(0, 7);
  const monthLogs = Object.values(logs).filter(l => l.date.startsWith(prefix));
  const activeDays = monthLogs.filter(l => l.completedCount > 0 || l.focusMinutes > 0).length;
  const focusSum = monthLogs.reduce((s, l) => s + l.focusMinutes, 0);
  const shift = (n: number) => { const d = new Date(y, m + n, 1); setMonth({ y: d.getFullYear(), m: d.getMonth() }); };
  const jumpToday = () => { setMonth({ y: now.getFullYear(), m: now.getMonth() }); setSelDate(todayK); };

  const sel = keyToDate(selDate);
  const log = logs[selDate];
  const doneList = byDay.done[selDate] ?? [];
  const missedList = byDay.missed[selDate] ?? [];
  const plannedList = selDate >= todayK ? (byDay.planned[selDate] ?? []).filter(t => !t.isCompleted) : [];

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">Календарь</h2>
        <div className="flex items-center gap-0.5 bg-[var(--control-bg)] rounded-full p-1">
          <IconBtn icon={ChevronLeft} label="Предыдущий месяц" onClick={() => shift(-1)} className="w-8 h-8 text-[var(--text-secondary)]"/>
          <span className="text-[13px] font-semibold min-w-[104px] text-center tabular-nums text-[var(--text-primary)]">{MONTHS[m]} {y}</span>
          <IconBtn icon={ChevronRight} label="Следующий месяц" onClick={() => shift(1)} className="w-8 h-8 text-[var(--text-secondary)]"/>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3">
        <p className="text-[12px] text-[var(--text-tertiary)]">
          Активных дней: <span className="text-[var(--text-secondary)] tabular-nums">{activeDays}</span> · фокус: <span className="text-[var(--text-secondary)] tabular-nums">{focusSum}</span> мин
        </p>
        {!isCurMonth && (
          <button type="button" onClick={jumpToday}
            className="rounded-full px-3 py-1 text-[12px] font-medium bg-[var(--control-bg)] text-[var(--accent)] transition-transform duration-150 active:scale-[0.97]">
            Сегодня
          </button>
        )}
      </div>

      <div className="glass rounded-[22px] p-3 mt-3">
        <div className="grid grid-cols-7 mb-1">
          {WD.map(w => <span key={w} className="text-center text-[11px] font-medium text-[var(--text-tertiary)] py-1">{w}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (d === null) return <div key={'b' + i}/>;
            const key = fmtKey(new Date(y, m, d));
            const isToday = key === todayK, isSel = key === selDate, future = key > todayK;
            const green = greenSet.has(key);
            const missed = !future && !green && (byDay.missed[key] ?? []).length > 0;
            return (
              <button key={key} type="button" onClick={() => setSelDate(key)} aria-label={`${d} ${MONTHS_GEN[m]}`}
                className={`relative h-12 rounded-[16px] flex flex-col items-center justify-center gap-[3px] transition-[transform,background-color] duration-150 active:scale-[0.97] ${
                  isSel ? 'bg-[var(--accent-soft)]' : 'bg-transparent'}`}>
                <span className={`text-[14px] tabular-nums leading-none ${
                  isToday ? 'w-6 h-6 grid place-items-center rounded-full bg-[var(--accent)] text-white font-semibold'
                    : future ? 'text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'}`}>{d}</span>
                <span className={`w-[5px] h-[5px] rounded-full ${
                  green ? 'bg-[#30D158]' : missed ? 'bg-[var(--danger)]/80' : 'bg-transparent'}`}/>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-4 mt-3 px-2">
        <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]"><span className="w-[5px] h-[5px] rounded-full bg-[#30D158]"/>Продуктивный день</span>
        <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]"><span className="w-[5px] h-[5px] rounded-full bg-[var(--danger)]/80"/>Пропущенный</span>
      </div>

      <div key={selDate} className="glass rounded-[22px] p-4 mt-3 rise-in">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{sel.getDate()} {MONTHS_GEN[sel.getMonth()]}</h3>
          <span className="text-[12px] text-[var(--text-tertiary)]">{WD_FULL[sel.getDay()]}</span>
        </div>
        {log && (log.completedCount > 0 || log.focusMinutes > 0) && (
          <div className="flex gap-2 mt-2.5 flex-wrap">
            <span className="bg-[var(--control-bg)] rounded-full px-2.5 py-1 text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
              <Check size={12} strokeWidth={2.6}/>Выполнено: <span className="tabular-nums">{log.completedCount}</span>
            </span>
            <span className="bg-[var(--control-bg)] rounded-full px-2.5 py-1 text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
              <Clock size={12}/>Фокус: <span className="tabular-nums">{log.focusMinutes}</span> мин
            </span>
          </div>
        )}
        {doneList.length > 0 && <div className="mt-3"><SectionTitle className="!mb-1.5 !px-0">Выполнено</SectionTitle><div className="space-y-1.5">{doneList.map(t => <DayRow key={t.id} t={t} kind="done" course={courseMap.get(t.courseId ?? '')}/>)}</div></div>}
        {missedList.length > 0 && <div className="mt-3"><SectionTitle className="!mb-1.5 !px-0">Пропущено</SectionTitle><div className="space-y-1.5">{missedList.map(t => <DayRow key={t.id} t={t} kind="missed"/>)}</div></div>}
        {plannedList.length > 0 && <div className="mt-3"><SectionTitle className="!mb-1.5 !px-0">В планах</SectionTitle><div className="space-y-1.5">{plannedList.map(t => <DayRow key={t.id} t={t} kind="plan" course={courseMap.get(t.courseId ?? '')}/>)}</div></div>}
        {doneList.length === 0 && missedList.length === 0 && plannedList.length === 0 && (
          <p className="text-center text-[13px] text-[var(--text-tertiary)] py-5">{selDate > todayK ? 'День ещё не наступил' : 'Нет активности в этот день'}</p>
        )}
      </div>
    </div>
  );
}
