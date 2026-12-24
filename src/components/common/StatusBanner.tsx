import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

interface StatusBannerProps {
  variant: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  message: string;
  action?: React.ReactNode;
}

export const StatusBanner: React.FC<StatusBannerProps> = ({
  variant,
  title,
  message,
  action,
}) => {
  const styles = {
    info: {
      box: 'border-cream/15 bg-navy-800/80 text-cream',
      icon: <Info className="h-5 w-5 text-gold shrink-0" />,
    },
    success: {
      box: 'border-emerald/40 bg-emerald/10 text-cream',
      icon: <CheckCircle2 className="h-5 w-5 text-emerald shrink-0" />,
    },
    warning: {
      box: 'border-gold/40 bg-gold/10 text-cream',
      icon: <AlertTriangle className="h-5 w-5 text-gold shrink-0" />,
    },
    error: {
      box: 'border-rose-500/40 bg-rose-500/10 text-rose-100',
      icon: <XCircle className="h-5 w-5 text-rose-400 shrink-0" />,
    },
  }[variant];

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 ${styles.box}`}>
      <div className="flex items-start gap-3">
        {styles.icon}
        <div>
          {title && <p className="text-sm font-heading font-semibold">{title}</p>}
          <p className="text-xs sm:text-sm opacity-90 leading-relaxed">{message}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
