import { useRef } from "react";
export function useSwipe(move) {
  const origin = useRef(null);
  return {
    onTouchStart(e) {
      origin.current = e.touches.length === 1 ? e.touches[0] : null;
    },
    onTouchEnd(e) {
      const a = origin.current,
        b = e.changedTouches[0];
      origin.current = null;
      if (!a || !b || a.identifier !== b.identifier) return;
      const d = b.clientX - a.clientX;
      if (
        Math.abs(d) > 48 &&
        Math.abs(d) > 1.6 * Math.abs(b.clientY - a.clientY)
      )
        move(d < 0 ? 1 : -1);
    },
    onTouchCancel() {
      origin.current = null;
    },
  };
}
