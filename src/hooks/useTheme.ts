import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'system';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try { return (localStorage.getItem('theme') as Theme | null) ?? 'system'; } catch { return 'system'; }
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && mq.matches));
    apply();
    try { localStorage.setItem('theme', theme); } catch { /* приватный режим */ }
    mq.addEventListener('change', apply); // реакция на смену системной темы
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  return { theme, setTheme };
}
