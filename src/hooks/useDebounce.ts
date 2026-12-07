"use client";

import { useEffect, useState } from "react";

/** Vraća vrednost tek kada se ne menja `delay` ms (npr. pretraga dok korisnik kuca). */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
