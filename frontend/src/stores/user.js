import { defineStore } from 'pinia';
import api from '../services/api';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    profile: null,
    loading: false,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.token),
    isAdmin: (state) => state.profile?.role === 'admin',
  },
  actions: {
    setToken(token) {
      this.token = token;
      if (token) {
        localStorage.setItem('token', token);
      } else {
        localStorage.removeItem('token');
      }
    },
    async login(credentials) {
      this.loading = true;
      try {
        const { data } = await api.post('/auth/login', credentials);
        this.setToken(data.token);
        this.profile = data.user; // 修复：后端返回的是 user，不是 student
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async register(payload) {
      this.loading = true;
      try {
        const { data } = await api.post('/auth/register', payload);
        this.setToken(data.token);
        this.profile = data.user; // 修复：后端返回的是 user，不是 student
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async fetchProfile() {
      if (!this.token) return;
      try {
        const { data } = await api.get('/auth/me');
        this.profile = data;
      } catch (error) {
        this.logout();
        throw error;
      }
    },
    logout() {
      this.profile = null;
      this.setToken('');
    },
  },
});


