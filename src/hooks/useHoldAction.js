import { useCallback, useEffect, useRef } from 'react';

function extractCoords(event) {
  if (!event) return null;
  if (
    typeof event.clientX === 'number' &&
    typeof event.clientY === 'number' &&
    (event.clientX !== 0 || event.clientY !== 0)
  ) {
    return { x: event.clientX, y: event.clientY };
  }
  const rect = event.currentTarget?.getBoundingClientRect?.();
  if (rect) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.35 };
  }
  return null;
}

/**
 * 长按连点 Hook（解锁「解放鼠标」科技后启用，同时透传点击坐标供 Phase 5 飘字特效定位）
 */
export function useHoldAction(enabled) {
  const intervalRef = useRef(null);
  const activeFnRef = useRef(null);
  const lastCoordsRef = useRef(null);
  const skipClickRef = useRef(false);

  const stopHold = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    activeFnRef.current = null;
  }, []);

  useEffect(() => {
    if (!enabled) {
      stopHold();
    }
  }, [enabled, stopHold]);

  useEffect(() => {
    window.addEventListener('blur', stopHold);
    window.addEventListener('pointerup', stopHold);
    return () => {
      window.removeEventListener('blur', stopHold);
      window.removeEventListener('pointerup', stopHold);
      stopHold();
    };
  }, [stopHold]);

  const getHoldProps = useCallback(
    (actionFn, disabled = false) => ({
      onPointerDown: (e) => {
        if (!enabled || disabled) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        stopHold();
        skipClickRef.current = true;
        activeFnRef.current = actionFn;
        lastCoordsRef.current = extractCoords(e);
        actionFn(lastCoordsRef.current);
        intervalRef.current = window.setInterval(() => {
          if (activeFnRef.current) {
            activeFnRef.current(lastCoordsRef.current);
          }
        }, 75);
      },
      onPointerMove: (e) => {
        if (intervalRef.current !== null) {
          lastCoordsRef.current = extractCoords(e) || lastCoordsRef.current;
        }
      },
      onPointerUp: stopHold,
      onPointerLeave: stopHold,
      onPointerCancel: stopHold,
      onClick: (e) => {
        if (skipClickRef.current) {
          skipClickRef.current = false;
          return;
        }
        if (disabled) return;
        actionFn(extractCoords(e));
      },
    }),
    [enabled, stopHold]
  );

  return { getHoldProps, stopHold };
}
