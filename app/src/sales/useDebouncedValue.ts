import { useEffect, useState } from 'react';

/** El valor, pero recién cuando deja de cambiar por `delay` ms (para buscar mientras se escribe). */
export function useDebouncedValue<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
