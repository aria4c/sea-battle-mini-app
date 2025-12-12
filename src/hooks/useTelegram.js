import { useEffect, useState } from 'react';

export function useTelegram() {
  const [tg, setTg] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const w = typeof window !== 'undefined' ? window : null;
    const t = w?.Telegram?.WebApp;
    if (t) {
      try {
        t.ready();
        setTg(t);
        setUser(t.initDataUnsafe?.user ?? null);
        t.expand?.();
      } catch {
        setTg(t);
      }
    }
  }, []);

  return { tg, user };
}

