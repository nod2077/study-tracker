import { AlertTriangle, Check, Download, Trash2, Upload } from 'lucide-react';
import type { Settings } from '../db';
import { Seg, Switch, Stepper, SectionTitle, PageHeader } from '../components/atoms';
import { SettingRow } from '../components/rows';
import type { Theme } from '../hooks/useTheme';

/* ═══════════ Экран «Настройки» ═══════════ */
export function SettingsScreen({ settings, onSettings, stats, storageOk, onExport, onImport, onReset, theme, setTheme }: {
  settings: Settings; onSettings: (s: Settings) => void;
  stats: { courses: number; tasks: number; focus: number }; storageOk: boolean;
  onExport: () => void; onImport: () => void; onReset: () => void;
  theme: Theme; setTheme: (t: Theme) => void;
}) {
  return (
    <div>
      <PageHeader title="Настройки" sub="Бэкап, таймер и данные"/>
      {!storageOk && (
        <div className="rounded-3xl p-4 mt-4 flex gap-3 items-start bg-[#FFD60A]/[0.08] border border-[#FFD60A]/20">
          <AlertTriangle size={20} className="text-[#FFD60A]/90 shrink-0 mt-0.5"/>
          <p className="text-[13px] text-[#FFD60A]/90 leading-relaxed">Хранилище браузера недоступно. Данные живут только до перезагрузки страницы — сделайте экспорт бэкапа.</p>
        </div>
      )}
      
      <SectionTitle className="mt-5">Внешний вид</SectionTitle>
      <div className="glass rounded-3xl px-4">
        <SettingRow title="Тема оформления" sub="Светлая, темная или системная">
          <Seg 
            small 
            items={[{ v: 'light', label: '☀️' }, { v: 'system', label: 'Auto' }, { v: 'dark', label: '🌙' }]} 
            value={theme} 
            onChange={(v) => setTheme(v as Theme)} 
          />
        </SettingRow>
      </div>

      <SectionTitle className="mt-6">Таймер</SectionTitle>
      <div className="glass rounded-3xl px-4">
        <SettingRow title="Работа" sub="Длительность фокус-сессии">
          <Stepper value={settings.workMin} min={5} max={90} step={5} onChange={v => onSettings({ ...settings, workMin: v })}/>
        </SettingRow>
        <SettingRow title="Отдых" sub="Перерыв между сессиями">
          <Stepper value={settings.breakMin} min={1} max={30} step={1} onChange={v => onSettings({ ...settings, breakMin: v })}/>
        </SettingRow>
        <SettingRow title="Звук" sub="Мягкий сигнал по окончании сессии">
          <Switch on={settings.sound} onChange={v => onSettings({ ...settings, sound: v })} label="Звук таймера"/>
        </SettingRow>
      </div>

      <SectionTitle className="mt-6">Данные</SectionTitle>
      <div className="glass rounded-3xl p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[{ n: stats.courses, l: 'курсов' }, { n: stats.tasks, l: 'задач' }, { n: stats.focus, l: 'мин фокуса' }].map(s => (
            <div key={s.l}><p className="text-xl font-semibold tabular-nums text-[var(--text-primary)]">{s.n}</p><p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{s.l}</p></div>
          ))}
        </div>
        <div className="space-y-2.5 mt-4 pt-4 border-t border-[var(--glass-border)]">
          <button type="button" onClick={onExport} className="btn-primary w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-semibold text-[15px] transition-all active:scale-[0.98]">
            <Download size={19} strokeWidth={2}/>Экспортировать бэкап (JSON)
          </button>
          <button type="button" onClick={onImport} className="btn-ghost w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-medium text-[15px] text-[var(--text-secondary)] transition-all active:scale-[0.98]">
            <Upload size={19}/>Импортировать бэкап (JSON)
          </button>
          <button type="button" onClick={onReset} className="btn-danger w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-medium text-[15px] transition-all active:scale-[0.98]">
            <Trash2 size={18}/>Стереть все данные
          </button>
        </div>
      </div>

      <SectionTitle className="mt-6">О приложении</SectionTitle>
      <div className="glass rounded-3xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-[14px] glass-soft grid place-items-center shrink-0"><Check size={22} strokeWidth={2.4}/></div>
          <div><p className="font-semibold text-[15px] text-[var(--text-primary)]">Учебный To-Do трекер</p><p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">MVP v1.0 · офлайн · данные на устройстве</p></div>
        </div>
        <p className="text-[12px] text-[var(--text-tertiary)] leading-relaxed mt-3">Совет: добавьте трекер на главный экран — Safari → «Поделиться» → «На экран „Домой“». Так он откроется как обычное приложение, без адресной строки.</p>
      </div>
      <p className="text-center text-[11px] text-[var(--text-tertiary)] mt-6">React · Dexie.js · Liquid Glass UI</p>
    </div>
  );
}
