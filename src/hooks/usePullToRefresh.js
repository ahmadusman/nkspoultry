import { useEffect, useRef, useState } from "react";

export default function usePullToRefresh(onRefresh) {
  const [pulling, setPulling] = useState(false);
  const startY = useRef(0);

  useEffect(() => {
    const onTouchStart = (e) => { startY.current = e.touches[0].clientY; };
    const onTouchEnd = (e) => {
      const dy = e.changedTouches[0].clientY - startY.current;
      if (dy > 80 && window.scrollY === 0) {
        setPulling(true);
        Promise.resolve(onRefresh()).finally(() => setPulling(false));
      }
    };
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchend", onTouchEnd);
    };
  }, [onRefresh]);

  return pulling;
}