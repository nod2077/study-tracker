import type { TimerProps } from '../types';
import { PageHeader } from '../components/atoms';
import { TimerCard } from '../components/TimerCard';

/* ═══════════ Экран «Фокус» · Pomodoro в стиле Xiaomi Часы ═══════════ */
export function FocusScreen({ timer }: { timer: TimerProps }) {
  return (
    <div>
      <PageHeader title="Фокус"/>
      <div className="pt-2">
        <TimerCard {...timer}/>
      </div>
    </div>
  );
}
