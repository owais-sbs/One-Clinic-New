"use client";

import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NotificationType, useNotificationState } from '@/lib/notification-context';

interface NotificationItemProps {
  id: string;
  type: NotificationType;
  message: string;
  title?: string;
  description?: string;
  onClose: () => void;
}

const notificationConfig = {
  success: {
    icon: CheckCircle,
    bgColor: 'bg-[#2CBFAE]/10',
    borderColor: 'border-[#2CBFAE]/30',
    iconColor: 'text-[#2CBFAE]',
    titleColor: 'text-[#1F2D2B]',
  },
  error: {
    icon: XCircle,
    bgColor: 'bg-[#EF6A6A]/10',
    borderColor: 'border-[#EF6A6A]/30',
    iconColor: 'text-[#EF6A6A]',
    titleColor: 'text-[#1F2D2B]',
  },
  warning: {
    icon: AlertTriangle,
    bgColor: 'bg-[#F4B860]/10',
    borderColor: 'border-[#F4B860]/30',
    iconColor: 'text-[#F4B860]',
    titleColor: 'text-[#1F2D2B]',
  },
  info: {
    icon: Info,
    bgColor: 'bg-[#5AA9E6]/10',
    borderColor: 'border-[#5AA9E6]/30',
    iconColor: 'text-[#5AA9E6]',
    titleColor: 'text-[#1F2D2B]',
  },
};

function NotificationItem({ id, type, message, title, description, onClose }: NotificationItemProps) {
  const config = notificationConfig[type];
  const Icon = config.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.95 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={cn(
        'relative flex items-start gap-3 w-full max-w-[400px] p-4 rounded-xl border shadow-lg backdrop-blur-sm',
        config.bgColor,
        config.borderColor,
        'bg-white/95',
        'pointer-events-auto'
      )}
    >
      <div className={cn('flex-shrink-0 mt-0.5', config.iconColor)}>
        <Icon className="w-5 h-5" />
      </div>
      
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm font-semibold', config.titleColor)}>
          {title}
        </p>
        <p className="mt-1 text-sm text-[#5F6F6D] leading-relaxed">
          {description || message}
        </p>
      </div>
      
      <button
        onClick={onClose}
        className="flex-shrink-0 p-1 rounded-md hover:bg-black/5 transition-colors text-[#8A9A98] hover:text-[#1F2D2B]"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

export function NotificationContainer() {
  const { notifications, removeNotification } = useNotificationState();

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            {...notification}
            onClose={() => removeNotification(notification.id)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

export { notificationConfig };
export type { NotificationItemProps };
