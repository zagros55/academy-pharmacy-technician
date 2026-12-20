import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-950/90 px-4 py-2.5 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur-xl"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
      <span>حالت آفلاین — محتوای ذخیره‌شده نمایش داده می‌شود</span>
    </div>
  );
};
