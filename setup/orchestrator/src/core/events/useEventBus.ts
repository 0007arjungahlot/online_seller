import { useCallback, useEffect, useRef } from 'react';
import type { UIEventMap } from '../../types/events';
import { eventBus, type UnsubscribeFn } from './EventBus';

export interface UseEventBusResult {
  emit: <K extends keyof UIEventMap>(event: K, payload: UIEventMap[K]) => void;
  on: <K extends keyof UIEventMap>(
    event: K,
    handler: (payload: UIEventMap[K]) => void | Promise<void>,
  ) => void;
}

/**
 * React hook giving a component `emit`/`on` bound to the shared EventBus
 * singleton. Every subscription made through the `on()` returned here is
 * tracked and automatically unsubscribed when the component unmounts, so
 * plugin components never need to manage EventBus cleanup by hand.
 */
export function useEventBus(): UseEventBusResult {
  const unsubscribesRef = useRef<UnsubscribeFn[]>([]);

  useEffect(() => {
    return () => {
      for (const unsubscribe of unsubscribesRef.current) unsubscribe();
      unsubscribesRef.current = [];
    };
  }, []);

  const emit = useCallback(<K extends keyof UIEventMap>(event: K, payload: UIEventMap[K]) => {
    eventBus.emit(event, payload);
  }, []);

  const on = useCallback(
    <K extends keyof UIEventMap>(
      event: K,
      handler: (payload: UIEventMap[K]) => void | Promise<void>,
    ) => {
      const unsubscribe = eventBus.on(event, handler);
      unsubscribesRef.current.push(unsubscribe);
    },
    [],
  );

  return { emit, on };
}
