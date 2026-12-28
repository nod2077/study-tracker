import { Settings as SettingsIcon, Timer } from 'lucide-react';
import { BookOpen, ListChecks } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Tab } from '../types';

/* ═══════════ Нижняя навигация HyperOS · 4 нативные вкладки ═══════════ */
const NAV: { v: Tab; icon: LucideIcon; label: string }[] = [
  { v: 'today', icon: ListChecks, label: 'Задачи' },
  { v: 'focus', icon: Timer, label: 'Фокус' },
  { v: 'courses', icon: BookOpen, label: 'Курсы' },
  { v: 'settings', icon: SettingsIcon, label: 'Настройки' },
];

export const Nav = ({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) => (
  <nav
    className="fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-base)]"
    style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    aria-label="Основная навигация"
  >
    <div className="mx-auto max-w-md px-2 h-[62px] grid grid-cols-4 items-center">
      {NAV.map(n => {
        const on = tab === n.v;
        const IconC = n.icon;
        return (
          <button
            key={n.v}
            type="button"
            onClick={() => setTab(n.v)}
            aria-current={on ? 'page' : undefined}
            className={`h-full flex flex-col items-center justify-center gap-1 transition-transform duration-150 active:scale-[0.97] ${
              on ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            <IconC size={23} strokeWidth={2.2}/>
            <span className={`text-[10px] leading-none ${on ? 'font-semibold' : 'font-medium'}`}>
              {n.label}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
