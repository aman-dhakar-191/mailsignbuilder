import { useCallback, useEffect, useRef, useState } from 'react';

export type Tone = 'ok' | 'error';

interface ToastState {
  message: string;
  tone: Tone;
  /** Distinguishes repeats of the same message so the timer restarts. */
  key: number;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number>();

  const notify = useCallback((message: string, tone: Tone = 'ok') => {
    setToast({ message, tone, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), toast.tone === 'error' ? 6000 : 3000);
    return () => window.clearTimeout(timer.current);
  }, [toast]);

  const element = toast ? (
    <div className={`toast${toast.tone === 'error' ? ' toast-error' : ''}`} role="status">
      {toast.message}
    </div>
  ) : null;

  return { notify, toast: element };
}
