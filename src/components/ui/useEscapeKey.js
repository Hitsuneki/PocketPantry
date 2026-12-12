import { useEffect, useRef } from 'react';

/**
 * Calls `handler` when the Escape key is pressed while `active` is true.
 * Only the most recently registered active listener fires, so stacked
 * overlays close one at a time (top-most first).
 */
const stack = [];

export default function useEscapeKey(handler, active = true) {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!active) return undefined;
    const token = {};
    stack.push(token);

    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      if (stack[stack.length - 1] !== token) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.tagName === 'INPUT' && target.value) return;
      event.stopPropagation();
      handlerRef.current?.(event);
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const index = stack.indexOf(token);
      if (index !== -1) stack.splice(index, 1);
    };
  }, [active]);
}
