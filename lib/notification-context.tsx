"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface NotificationOptions {
  title?: string;
  description?: string;
  duration?: number;
}

interface NotificationItem {
  id: string;
  type: NotificationType;
  message: string;
  title?: string;
  description?: string;
}

interface NotificationActions {
  showNotification: (type: NotificationType, message: string, options?: NotificationOptions) => void;
  success: (message: string, options?: NotificationOptions) => void;
  error: (message: string, options?: NotificationOptions) => void;
  warning: (message: string, options?: NotificationOptions) => void;
  info: (message: string, options?: NotificationOptions) => void;
}

interface NotificationContextType extends NotificationActions {
  notifications: NotificationItem[];
  removeNotification: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const showNotification = useCallback((
    type: NotificationType,
    message: string,
    options?: NotificationOptions
  ) => {
    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const duration = options?.duration ?? (type === 'error' ? 7000 : 5000);

    setNotifications((prev) => [...prev, {
      id,
      type,
      message,
      title: options?.title,
      description: options?.description,
    }]);

    if (duration > 0) {
      setTimeout(() => {
        removeNotification(id);
      }, duration);
    }
  }, [removeNotification]);

  const success = useCallback((message: string, options?: NotificationOptions) => {
    showNotification('success', message, { ...options, title: options?.title ?? 'Success' });
  }, [showNotification]);

  const error = useCallback((message: string, options?: NotificationOptions) => {
    showNotification('error', message, { ...options, title: options?.title ?? 'Error', duration: options?.duration ?? 7000 });
  }, [showNotification]);

  const warning = useCallback((message: string, options?: NotificationOptions) => {
    showNotification('warning', message, { ...options, title: options?.title ?? 'Warning' });
  }, [showNotification]);

  const info = useCallback((message: string, options?: NotificationOptions) => {
    showNotification('info', message, { ...options, title: options?.title ?? 'Info' });
  }, [showNotification]);

  return (
    <NotificationContext.Provider value={{
      notifications,
      removeNotification,
      showNotification,
      success,
      error,
      warning,
      info,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification(): NotificationActions {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return {
    showNotification: context.showNotification,
    success: context.success,
    error: context.error,
    warning: context.warning,
    info: context.info,
  };
}

export function useNotificationState() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotificationState must be used within a NotificationProvider');
  }
  return {
    notifications: context.notifications,
    removeNotification: context.removeNotification,
  };
}
