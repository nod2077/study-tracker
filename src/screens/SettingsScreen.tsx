import type { ReactNode } from 'react';
import {
  AlertTriangle, Check, ChevronRight, Coffee, Download, Info, Palette,
  Timer, Trash2, Upload, Volume2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Settings } from '../db';
import { Seg, Switch, Stepper, PageHeader } from '../components/atoms';
import type { Theme } from '../hooks/useTheme';

/* ═══════════ Экран «Настройки» · 1-в-1 системные настройки HyperOS ═══════════ */
const Divider = () => <div className="ml-12 h-px bg-[var(--divider)]"/>;

function RowIcon({ icon: IconC, color }: { icon: LucideIcon; color: string }) {
  return (
    <span className="w-7 h-7 rounded-[8px] grid place-items-center text-white shrink-0" style={{ background: color }}>
      <IconC size={16} strokeWidth={2.2}/>
    </span>
  );
}

function SettingItem({ icon, color, title, sub, children }: {
  icon: LucideIcon; color: string; title: string; sub?: string; children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <RowIcon icon={icon} color={color}/>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] leading-tight text-[var(--text-primary)]">{title}</p>
        {sub && <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">{sub}</p>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}

function ActionRow({ icon, color, title, sub, onClick }: {
  icon: LucideIcon; color: string; title: string; sub?: string; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}
      className="w-full flex items-center gap-3 py-3.5 text-left transition-transform duration-150 active:scale-[0.98]">
      <RowIcon icon={icon} color={color}/>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] leading-tight text-[var(--text-primary)]">{title}</p>
        {sub && <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">{sub}</p>}
      </div>
      <ChevronRight size={18} className="text-[var(--text-tertiary)] shrink-0"/>
    </button>
  );
}

export function SettingsScreen({ settings, onSettings, stats, storageOk, onExport, onImport, onReset, theme, setTheme }: {
  settings: Settings; onSettings: (s: Settings) => void;
  stats: { courses: number; tasks: number; focus: number }; storageOk: boolean;
  onExport: () => void; onImport: () => void; onReset: () => void;
  theme: Theme; setTheme: (t: Theme) => void;
}) {
  return (
    <div className="pb-4">
      <PageHeader title="Настройки"/>

      {!storageOk && (
        <div className="rounded-[22px] p-4 mb-4 flex gap-3 items-start bg-[#FFD60A]/[0.12]">
          <AlertTriangle size={20} className="text-[#E5A400] shrink-0 mt-0.5"/>
          <p className="text-[13px] text-[var(--text-primary)]/80 leading-relaxed">
            Хранилище браузера недоступно. Данные живут только до перезагрузки страницы — сделайте экспорт бэкапа.
          </p>
        </div>
      )}

      <section>
        <p className="px-4 pb-2 text-[13px] font-medium text-[var(--text-secondary)]">Внешний вид</p>
        <div className="glass rounded-[22px] px-4">
          <SettingItem icon={Palette} color="#0D84FF" title="Тема">
            <Seg
              small
              items={[{ v: 'light', label: 'Светлая' }, { v: 'system', label: 'Авто' }, { v: 'dark', label: 'Тёмная' }]}
              value={theme}
              onChange={(v) => setTheme(v as Theme)}
            />
          </SettingItem>
        </div>
      </section>

      <section className="mt-5">
        <p className="px-4 pb-2 text-[13px] font-medium text-[var(--text-secondary)]">Таймер</p>
        <div className="glass rounded-[22px] px-4">
          <SettingItem icon={Timer} color="#FF6900" title="Работа" sub="Фокус-сессия">
            <Stepper value={settings.workMin} min={5} max={90} step={5} onChange={v => onSettings({ ...settings, workMin: v })}/>
          </SettingItem>
          <Divider/>
          <SettingItem icon={Coffee} color="#AF52DE" title="Отдых" sub="Перерыв">
            <Stepper value={settings.breakMin} min={1} max={30} step={1} onChange={v => onSettings({ ...settings, breakMin: v })}/>
          </SettingItem>
          <Divider/>
          <SettingItem icon={Volume2} color="#30D158" title="Звук" sub="Сигнал по окончании сессии">
            <Switch on={settings.sound} onChange={v => onSettings({ ...settings, sound: v })} label="Звук таймера"/>
          </SettingItem>
        </div>
      </section>

      <section className="mt-5">
        <p className="px-4 pb-2 text-[13px] font-medium text-[var(--text-secondary)]">Данные</p>
        <div className="glass rounded-[22px] p-4 grid grid-cols-3 gap-2 text-center">
          {[
            { n: stats.courses, l: 'курсов' },
            { n: stats.tasks, l: 'задач' },
            { n: stats.focus, l: 'мин фокуса' },
          ].map(s => (
            <div key={s.l}>
              <p className="text-[22px] leading-none font-semibold tabular-nums text-[var(--text-primary)]">{s.n}</p>
              <p className="text-[11px] text-[var(--text-tertiary)] mt-1.5">{s.l}</p>
            </div>
          ))}
        </div>

        <div className="glass rounded-[22px] px-4 mt-3">
          <ActionRow icon={Download} color="#0D84FF" title="Экспортировать бэкап" sub="Сохранить данные в JSON" onClick={onExport}/>
          <Divider/>
          <ActionRow icon={Upload} color="#30D158" title="Импортировать бэкап" sub="Восстановить из JSON-файла" onClick={onImport}/>
        </div>

        <div className="glass rounded-[22px] mt-3">
          <button type="button" onClick={onReset}
            className="w-full py-3.5 flex items-center justify-center gap-2 text-[15px] font-medium text-[#FF453A] transition-transform duration-150 active:scale-[0.98]">
            <Trash2 size={17}/>Стереть все данные
          </button>
        </div>
      </section>

      <section className="mt-5">
        <p className="px-4 pb-2 text-[13px] font-medium text-[var(--text-secondary)]">О приложении</p>
        <div className="glass rounded-[22px] px-4">
          <div className="flex items-center gap-3 py-3.5">
            <span className="w-10 h-10 rounded-[12px] bg-[var(--accent)] text-white grid place-items-center shrink-0">
              <Check size={22} strokeWidth={2.4}/>
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-[15px] text-[var(--text-primary)]">Учебный To-Do трекер</p>
              <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">MVP v1.0 · офлайн · данные на устройстве</p>
            </div>
          </div>
          <Divider/>
          <div className="flex items-start gap-3 py-3.5">
            <RowIcon icon={Info} color="#8E8E93"/>
            <p className="flex-1 text-[12px] text-[var(--text-secondary)] leading-relaxed">
              Совет: установите трекер как PWA или Android-приложение — так он откроется в полноэкранном режиме, без адресной строки, и будет работать офлайн.
            </p>
          </div>
        </div>
      </section>

      <p className="text-center text-[11px] text-[var(--text-tertiary)] mt-6">React · Dexie.js · HyperOS Style</p>
    </div>
  );
}
