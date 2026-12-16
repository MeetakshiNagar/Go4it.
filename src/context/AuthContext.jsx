import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnreadCount = useCallback(async (currentUser) => {
    if (!currentUser) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const data = await apiRequest('/api/workspace/notifications');
      setUnreadNotifications(data.unreadCount || 0);

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted' &&
        localStorage.getItem('go4it_browser_alerts') === 'true'
      ) {
        const seenKey = 'go4it_notified_ids';
        let seenIds = [];
        try {
          seenIds = JSON.parse(sessionStorage.getItem(seenKey) || '[]');
        } catch {
          seenIds = [];
        }
        const seenSet = new Set(seenIds);
        const dueReminders = (data.notifications || []).filter(
          (n) => !n.isRead && n.type === 'DEADLINE_REMINDER' && !seenSet.has(n.id)
        );
        for (const rem of dueReminders) {
          seenSet.add(rem.id);
          try {
            new window.Notification(rem.title, { body: rem.message });
          } catch {
            // Ignore browser Notification constructor errors in restricted iframes
          }
        }
        try {
          sessionStorage.setItem(seenKey, JSON.stringify(Array.from(seenSet).slice(-50)));
        } catch {
          // Ignore storage errors
        }
      }
    } catch {
      setUnreadNotifications(0);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest('/api/auth/me');
      setUser(data.user || null);
      await refreshUnreadCount(data.user || null);
    } catch {
      setUser(null);
      setUnreadNotifications(0);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: credentials,
    });
    setUser(data.user);
    await refreshUnreadCount(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
    setUser(data.user);
    await refreshUnreadCount(data.user);
    return data.user;
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        unreadNotifications,
        refreshUser,
        refreshUnreadCount: () => refreshUnreadCount(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
