"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface DoctorInfo {
  id: number;
  name: string;
  specialization: string;
  profile_photo?: string | null;
}

interface User {
  account_id: number;
  email: string;
  role: 'admin' | 'doctor';
  doctor_id?: number | null; // Doctor ID at root level
  doctor?: DoctorInfo | null;
  token?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  getDoctorId: () => number | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Public routes that don't require authentication
  const publicRoutes = ['/login', '/appointment', '/', '/forgot-password', '/documents', '/reviews'];

  const isPatientPortalRoute = (path: string) =>
    path === '/' ||
    path.startsWith('/demo') ||
    path.startsWith('/appointment') ||
    path.startsWith('/documents') ||
    path.startsWith('/reviews');

  useEffect(() => {
    // Check if user is logged in (from localStorage)
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Failed to parse stored user:', error);
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // Redirect logic
    if (!loading) {
      const isPublicRoute =
        publicRoutes.some((route) => pathname === route) || isPatientPortalRoute(pathname);

      // Never redirect logged-in staff away from the patient booking portal
      if (isPatientPortalRoute(pathname)) {
        return;
      }

      if (!user && !isPublicRoute) {
        router.push('/login');
      } else if (user && pathname === '/login') {
        if (user.role === 'admin') {
          router.push('/admin');
        } else if (user.role === 'doctor') {
          router.push('/doctor');
        }
      }
    }
  }, [user, loading, pathname, router]);

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Login failed');
      }

      const userData = result.data;
      setUser(userData);
      
      // Store user data in localStorage
      localStorage.setItem('user', JSON.stringify(userData));
      
      // Store doctor_id separately for easy access
      if (userData.doctor_id) {
        localStorage.setItem('doctor_id', userData.doctor_id.toString());
      }
      
      // Store token separately
      if (userData.token) {
        localStorage.setItem('auth_token', userData.token);
      }

      // Redirect based on role
      if (userData.role === 'admin') {
        router.push('/admin');
      } else if (userData.role === 'doctor') {
        router.push('/doctor');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });

      setUser(null);
      localStorage.removeItem('user');
      localStorage.removeItem('doctor_id');
      localStorage.removeItem('auth_token');
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
      // Still clear local state even if API call fails
      setUser(null);
      localStorage.removeItem('user');
      localStorage.removeItem('doctor_id');
      localStorage.removeItem('auth_token');
      router.push('/login');
    }
  };

  const getDoctorId = (): number | null => {
    // First try to get from root level doctor_id
    if (user && user.doctor_id) {
      return user.doctor_id;
    }
    // Fallback to nested doctor.id
    if (user && user.role === 'doctor' && user.doctor) {
      return user.doctor.id;
    }
    // Also check localStorage directly
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        return parsed.doctor_id || parsed.doctor?.id || null;
      }
    } catch (error) {
      console.error('Error reading doctor_id from localStorage:', error);
    }
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user,
        getDoctorId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
