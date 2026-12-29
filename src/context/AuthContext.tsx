import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo, ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { clearUserScopedState } from '../utils/clearUserScopedState';
import { saveTokens } from '../utils/tokenStorage';
import { authAPI } from '../services/authService';
import apiClient from '../services/apiClient';
import { subscriptionAPI, SubscriptionData } from '../services/subscriptionService';

interface User {
  id: string;
  email: string;
  unique_id: string | null;
  full_name: string;
  role: string;
  avatar_url: string | null;
  is_email_verified: boolean;
  must_change_password: boolean;
  onboarding_completed: boolean;
  onboarding_step: number; // 0–5
  gender: string | null;
  center_info: any | null;
  state_id: string | null;
  state_name: string | null;
  lga_id: string | null;
  lga_name: string | null;
  date_joined: string;
  accessToken: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  subscription: SubscriptionData | null;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<any>;
  logout: () => Promise<void>;
  loginWithTokens: (userData: any, accessToken: string, refreshToken?: string) => void;
  routeAfterLogin: (user: any) => string;
  refreshSubscription: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const INACTIVITY_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const lastActivityRef = useRef<number>(Date.now());
  const logoutRef = useRef<() => Promise<void>>(() => Promise.resolve());

  const resetActivityTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  const clearPreviousUserState = useCallback(() => {
    clearUserScopedState(queryClient);
  }, [queryClient]);

  // Activity event listeners to reset the timer
  useEffect(() => {
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    
    const handleActivity = () => {
      if (user && accessToken) {
        lastActivityRef.current = Date.now();
      }
    };

    events.forEach(event => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity);
      });
    };
  }, [user, accessToken]);

  // Check for inactivity and auto-logout
  useEffect(() => {
    if (!user || !accessToken) return;

    const checkInactivity = () => {
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed >= INACTIVITY_TIMEOUT) {
        logoutRef.current();
      }
    };

    const intervalId = setInterval(checkInactivity, 60 * 1000); // Check every minute

    return () => clearInterval(intervalId);
  }, [user, accessToken]);

  useEffect(() => {
    const restoreSession = async () => {
      const refresh = localStorage.getItem('refresh_token');

      // A rotated access token may be absent or expired while the refresh
      // token is still valid. Let apiClient refresh it once while loading /me.
      if (!refresh) {
        localStorage.removeItem('access_token');
        setIsLoading(false);
        return;
      }

      try {
        const response = await apiClient.get('/auth/me/');
        const payload = response.data.data ?? response.data;
        setUser(payload);
        setAccessToken(localStorage.getItem('access_token'));
        if (payload.role === 'patient' || payload.role === 'direct_patient') {
          try { setSubscription(await subscriptionAPI.getStatus()); } catch {}
        }
      } catch {
        // The API interceptor owns refresh and clears tokens only when the
        // refresh token is rejected. Keep stored tokens on network/server
        // errors so a temporary outage does not destroy a valid session.
        setUser(null);
        setAccessToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    const handleAuthExpired = () => {
      clearPreviousUserState();
      setUser(null);
      setAccessToken(null);
      setSubscription(null);
      setIsLoading(false);
    };

    window.addEventListener('auth-expired', handleAuthExpired);

    restoreSession();

    return () => {
      window.removeEventListener('auth-expired', handleAuthExpired);
    };
  }, [clearPreviousUserState]);

  const login = async (credentials: { email: string; password: string }) => {
    const data = await authAPI.login(credentials);
    clearPreviousUserState();
    await saveTokens(data.data.access, data.data.refresh);
    
    setAccessToken(data.data.access);
    
    const user = data.data.user;
    setUser({
      id: user.id,
      email: user.email,
      unique_id: user.unique_id,
      full_name: user.full_name,
      role: user.role,
      avatar_url: user.avatar_url,
      is_email_verified: user.is_email_verified,
      must_change_password: user.must_change_password || false,
      onboarding_completed: user.onboarding_completed,
      onboarding_step: user.onboarding_step,
      gender: user.gender || null,
      center_info: user.center_info,
      state_id: user.state_id ?? null,
      state_name: user.state_name ?? null,
      lga_id: user.lga_id ?? null,
      lga_name: user.lga_name ?? null,
      date_joined: user.date_joined,
      accessToken: data.data.access
    });
    if (user.role === 'patient' || user.role === 'direct_patient') {
      try { setSubscription(await subscriptionAPI.getStatus()); } catch {}
    }
    resetActivityTimer();
    return data;
  };

  const routeAfterLogin = (user: any) => {
    if (!user.is_email_verified) return '/verify-email';
    if (user.must_change_password) return '/change-password';
    
    // Admin role - check is_staff or is_superuser flag
    if (user.is_staff || user.is_superuser || user.role === 'admin') {
      return '/system-admin/dashboard';
    }
    
    // Gov admin roles (lga_admin, state_admin) → gov-admin portal
    if (['lga_admin', 'state_admin'].includes(user.role)) {
      return '/gov-admin/dashboard';
    }

    // STH roles → STH portal
    if (['sth_admin', 'sth_staff'].includes(user.role)) {
      return '/sth/dashboard';
    }

    // STTH roles → STTH portal
    if (['stth_admin', 'stth_staff'].includes(user.role)) {
      return '/stth/dashboard';
    }

    if (!['clinician', 'patient', 'fhc_staff', 'fhc_admin', 'fth_staff', 'fth_admin', 'hcc_staff', 'hcc_admin', 'lga_admin', 'state_admin', 'sth_admin', 'sth_staff', 'stth_admin', 'stth_staff', 'hmo_staff', 'hmo_admin', 'clinic_staff', 'clinic_admin', 'pvt_staff', 'pvt_admin', 'ptth_staff', 'ptth_admin'].includes(user.role)) return '/role-mismatch';

    // FMC roles
    if (user.role === 'fhc_staff' || user.role === 'fhc_admin') {
      return '/fmc/dashboard';
    }

    // FTH roles
    if (user.role === 'fth_staff' || user.role === 'fth_admin') {
      return '/fth/dashboard';
    }

    // PHC roles
    if (user.role === 'hcc_staff' || user.role === 'hcc_admin') {
      return '/phc/dashboard';
    }

    // HMO roles
    if (user.role === 'hmo_staff' || user.role === 'hmo_admin') {
      return '/hmo/dashboard';
    }

    // Clinic roles
    if (user.role === 'clinic_staff' || user.role === 'clinic_admin') {
      return '/clinic/dashboard';
    }

    // Private hospital roles
    if (user.role === 'pvt_staff' || user.role === 'pvt_admin') {
      return '/pvt/dashboard';
    }

    // Private teaching hospital roles
    if (user.role === 'ptth_staff' || user.role === 'ptth_admin') {
      return '/ptth/dashboard';
    }
    
    // Clinician role
    if (user.role === 'clinician') {
      if (!user.center_info || !user.center_info.is_verified) {
        return '/clinician/pending-verification';
      }
      return '/clinician/dashboard';
    }
    
    // Patient role
    if (user.role === 'patient') {
      if (!user.onboarding_completed) {
        return '/onboarding';
      }
      return '/dashboard';
    }
    
    return '/dashboard';
  };

  const logout = async () => {
    const refresh = localStorage.getItem('refresh_token');
    try {
      if (refresh) await authAPI.logout(refresh);
    } catch (error) {
      console.warn('Server logout failed; clearing the local session.', error);
    } finally {
      clearPreviousUserState();
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      setUser(null);
      setAccessToken(null);
      setSubscription(null);
    }
    
    // Trigger auth-expired event to ensure all components update
    window.dispatchEvent(new CustomEvent('auth-expired'));
  };

  // Keep ref updated with latest logout function
  logoutRef.current = logout;

  const loginWithTokens = (userData: any, accessToken: string, refreshToken?: string) => {
    clearPreviousUserState();
    // Several staff portals read this cached profile during routing.
    localStorage.setItem('user', JSON.stringify(userData));
    setAccessToken(accessToken);
    localStorage.setItem('access_token', accessToken);
    
    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken);
    }

    setUser({
      id: userData.id,
      email: userData.email,
      unique_id: userData.unique_id || null,
      full_name: userData.full_name,
      role: userData.role,
      avatar_url: userData.avatar_url,
      is_email_verified: userData.is_email_verified,
      must_change_password: userData.must_change_password || false,
      onboarding_completed: userData.onboarding_completed,
      onboarding_step: userData.onboarding_step,
      gender: userData.gender || null,
      center_info: userData.center_info,
      state_id: userData.state_id || null,
      state_name: userData.state_name || null,
      lga_id: userData.lga_id || null,
      lga_name: userData.lga_name || null,
      date_joined: userData.date_joined,
      accessToken: accessToken
    });
    resetActivityTimer();
  };

  const refreshSubscription = async () => {
    try { setSubscription(await subscriptionAPI.getStatus()); } catch {}
  };

  const refreshUser = async () => {
    try {
      const response = await apiClient.get('/auth/me/');
      const payload = response.data.data ?? response.data;
      setUser(payload);
    } catch {}
  };


  const value = useMemo(() => ({
    user, accessToken, subscription, isLoading,
    login, logout, loginWithTokens, routeAfterLogin,
    refreshSubscription, refreshUser
  }), [user, accessToken, subscription, isLoading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
