/* eslint-disable react-refresh/only-export-components */
import { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, XCircle, Info } from '@phosphor-icons/react';

const MotionDiv = motion.div;

let nextId = 0;

export function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, message, duration) => {
    const id = ++nextId;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
  }, []);

  const toast = {
    success: (msg) => addToast('success', msg, 3500),
    error:   (msg) => addToast('error',   msg, 5000),
    info:    (msg) => addToast('info',    msg, 4000),
  };

  return { toasts, toast };
}

/* Linear design: surface-1 panel, hairline border, lavender accent */
const CONFIGS = {
  success: {
    Icon: CheckCircle,
    iconColor: '#27a644',
    borderColor: 'rgba(39,166,68,0.25)',
    accentBar: '#27a644',
  },
  error: {
    Icon: XCircle,
    iconColor: '#e5484d',
    borderColor: 'rgba(229,72,77,0.25)',
    accentBar: '#e5484d',
  },
  info: {
    Icon: Info,
    iconColor: '#5e6ad2',
    borderColor: 'rgba(94,106,210,0.25)',
    accentBar: '#5e6ad2',
  },
};

function ToastItem({ t }) {
  const cfg = CONFIGS[t.type] || CONFIGS.info;
  const { Icon } = cfg;

  return (
    <MotionDiv
      role={t.type === 'error' ? 'alert' : 'status'}
      aria-live={t.type === 'error' ? 'assertive' : 'polite'}
      initial={{ opacity: 0, x: 56, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 56, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        padding: '11px 14px',
        background: 'var(--lin-surface-1, #0f1011)',
        border: `1px solid ${cfg.borderColor}`,
        borderLeft: `3px solid ${cfg.accentBar}`,
        borderRadius: '8px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.28), 0 1px 4px rgba(0,0,0,0.16)',
        fontSize: '13px',
        fontFamily: "'Plus Jakarta Sans', 'SF Pro Text', -apple-system, sans-serif",
        fontWeight: 500,
        color: 'var(--lin-ink, #f7f8f8)',
        maxWidth: 340,
        wordBreak: 'break-word',
        pointerEvents: 'none',
        lineHeight: 1.4,
      }}
    >
      <Icon
        size={16}
        weight="fill"
        style={{ color: cfg.iconColor, flexShrink: 0, marginTop: 1 }}
      />
      <span style={{ flex: 1 }}>{t.message}</span>
    </MotionDiv>
  );
}

export function Toaster({ toasts }) {
  return (
    <div
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      aria-atomic="false"
      style={{
        position: 'fixed',
        bottom: 20,
        right: 20,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        pointerEvents: 'none',
      }}
    >
      <AnimatePresence>
        {toasts.map(t => <ToastItem key={t.id} t={t} />)}
      </AnimatePresence>
    </div>
  );
}
