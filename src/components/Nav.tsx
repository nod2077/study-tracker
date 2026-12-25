import { Settings as SettingsIcon } from 'lucide-react';
import { BookOpen, CalendarDays, ListChecks } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Tab } from '../types';

/* ═══════════ Нижняя парящая навигация (Theme-Aware True Glass) ═══════════ */
const NAV: { v: Tab; icon: LucideIcon; label: string }[] = [
  { v: 'today', icon: ListChecks, label: 'Сегодня' },
  { v: 'courses', icon: BookOpen, label: 'Курсы' },
  { v: 'calendar', icon: CalendarDays, label: 'Календарь' },
  { v: 'settings', icon: SettingsIcon, label: 'Настройки' },
];

export const Nav = ({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) => (
  <nav 
    className="fixed z-40 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[416px] pointer-events-none"
    style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }} 
    aria-label="Основная навигация"
  >
    {/* 
      Капсула: используем CSS-переменные вместо хардкода.
      В светлой теме: bg-black/5 + blur → текст черный
      В темной теме: bg-white/10 + blur → текст белый
    */}
    <div className="pointer-events-auto flex gap-1 p-1.5 rounded-full
                    bg-[var(--glass-bg)] 
                    backdrop-blur-xl saturate-150 
                    border border-[var(--glass-border)] 
                    shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]
                    transition-all duration-300">
      {NAV.map(n => {
        const on = tab === n.v;
        const IconC = n.icon;
        return (
          <button 
            key={n.v} 
            type="button" 
            onClick={() => setTab(n.v)} 
            aria-current={on ? 'page' : undefined}
            className={`
              flex-1 h-[54px] rounded-full flex flex-col items-center justify-center gap-0.5 
              transition-all duration-300 active:scale-95
              ${on 
                ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] shadow-sm' 
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }
            `}
          >
            <IconC size={21} strokeWidth={on ? 2.2 : 1.8}/>
            <span className="text-[10px] font-semibold leading-none">{n.label}</span>
          </button>
        );
      })}
    </div>
  </nav>
);
