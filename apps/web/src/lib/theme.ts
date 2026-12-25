import { create } from 'zustand';

type Theme = 'light' | 'dark';
export const useTheme = create<{ theme: Theme; toggle: () => void }>((set, get) => ({
  theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  toggle: () => {
    const theme: Theme = get().theme === 'light' ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try { localStorage.setItem('routiva-theme', theme); } catch { /* storage unavailable */ }
    set({ theme });
  },
}));
