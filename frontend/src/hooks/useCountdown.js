import { useState, useEffect, useRef, useCallback } from 'react';

export const useCountdown = (onExpire) => {
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef(null);
  const onExpireRef = useRef(onExpire);

  // Keep callback reference updated without triggering re-runs
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback((seconds) => {
    stop();
    setTimeLeft(seconds);
  }, [stop]);

  useEffect(() => {
    if (timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stop();
            if (onExpireRef.current) {
              onExpireRef.current();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => stop();
  }, [timeLeft, stop]);

  const formatTime = useCallback(() => {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, [timeLeft]);

  return { timeLeft, setTimeLeft, start, stop, formatTime };
};
export default useCountdown;
