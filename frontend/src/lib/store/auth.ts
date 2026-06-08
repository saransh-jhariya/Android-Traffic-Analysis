import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setAuthenticated: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: typeof window !== 'undefined' ? !!localStorage.getItem('traffiq_token') : false,

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  setAuthenticated: (value) => set({ isAuthenticated: value }),

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('traffiq_token');
    }
    set({ user: null, isAuthenticated: false });
  },
}));
