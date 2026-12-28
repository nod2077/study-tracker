import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { lockScroll, unlockScroll } from '../lib/scroll';

/* ═══════════ Bottom Sheet · HyperOS ═══════════ */
export function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    lockScroll();
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => { unlockScroll(); window.removeEventListener('keydown', h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true" data-sheet="true">
      <div className="absolute inset-0 bg-[var(--sheet-overlay)] fade-in" onClick={onClose}/>
      <div
        className="relative w-full max-w-md sheet-up sheet-panel rounded-t-[28px] px-5 pt-2.5 max-h-[88dvh] overflow-y-auto"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
      >
        <div className="sticky top-0 -mx-5 px-5 pt-1 pb-3 bg-[var(--sheet-bg)] z-10">
          <div className="w-9 h-1.5 rounded-full bg-[var(--sheet-handle)] mx-auto"/>
        </div>
        {children}
      </div>
    </div>
  );
}
