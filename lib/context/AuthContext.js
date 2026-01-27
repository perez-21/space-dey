'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { storeganiseAPI } from '@/lib/storeganise-api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    try {
      const token = storeganiseAPI.getToken();
      if (token) {
        const response = await storeganiseAPI.getCurrentUser();
        // Handle both response.user and direct user object
        setUser(response.user || response);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      storeganiseAPI.clearToken();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  async function login(email, password) {
    try {
      const data = await storeganiseAPI.login(email, password);
      // Handle different response formats
      const user = data.user || data.data || data;
      setUser(user);
      return { success: true, user };
    } catch (error) {
      console.error('Login failed:', error);
      return { success: false, error: error.message || 'Login failed. Please check your credentials.' };
    }
  }

  function logout() {
    storeganiseAPI.logout();
    setUser(null);
    setLoading(false);
  }

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
