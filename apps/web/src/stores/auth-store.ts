import { create } from 'zustand';
import api from '@/lib/api';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

interface Tenant {
  id: string;
  name: string;
  npsn?: string;
  logoUrl?: string;
}

interface AuthState {
  user: User | null;
  tenant: Tenant | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (data: { schoolName: string; email: string; password: string; fullName: string }) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  tenant: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const data = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    set({
      user: data.user,
      tenant: data.tenant,
      token: data.token,
      isAuthenticated: true,
    });
  },

  register: async (formData) => {
    const data = await api.post('/api/auth/register', formData);
    localStorage.setItem('token', data.token);
    set({
      user: data.user,
      tenant: data.tenant,
      token: data.token,
      isAuthenticated: true,
    });
  },

  logout: () => {
    localStorage.removeItem('token');
    set({
      user: null,
      tenant: null,
      token: null,
      isAuthenticated: false,
    });
  },

  loadUser: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ isLoading: false, isAuthenticated: false });
      return;
    }

    try {
      const data = await api.get('/api/auth/me');
      set({
        user: data.user,
        tenant: data.tenant,
        token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      localStorage.removeItem('token');
      set({
        user: null,
        tenant: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },
}));
