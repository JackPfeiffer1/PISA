import {useLayoutEffect, useRef, useState} from 'react';

// A deep link opens on its completed frame. A presenter moving between beats
// gets the full gesture. Reset cancels it and restores the opening immediately.
export function useReveal(revealed, duration, hold = 0) {
  const target = Number(revealed);
  const current = useRef(target);
  const [progress, setProgress] = useState(target);
  useLayoutEffect(() => {
    const from = current.current;
    if (from === target) return;
    const set = value => {
      current.current = value;
      setProgress(value);
    };
    if (!target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      set(target);
      return;
    }
    const start = performance.now() + (target ? hold : 0);
    const length = duration * Math.abs(target - from);
    let id;
    function frame(now) {
      const t = Math.max(0, Math.min(1, (now - start) / length));
      const ease = t * t * (3 - 2 * t);
      set(from + (target - from) * ease);
      if (t < 1) id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [target, duration, hold]);
  return progress;
}
