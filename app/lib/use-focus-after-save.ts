import { useEffect, useRef } from "react";
import { useNavigation } from "react-router";

/**
 * Lleva el foco a donde sigue el trabajo cuando llega la respuesta: el botón
 * que lo tenía pudo moverse o desaparecer. Recibe los selectores, en orden de
 * preferencia, y usa el primero que se pueda enfocar.
 */
export function useFocusAfterSave(): (...selectors: string[]) => void {
  const pending = useRef<string[]>([]);
  const isIdle = useNavigation().state === "idle";
  useEffect(() => {
    if (!isIdle) return;
    const target = pending.current
      .map((selector) =>
        document.querySelector<HTMLElement>(`${selector}:not(:disabled)`),
      )
      .find((element) => element !== null);
    pending.current = [];
    target?.focus();
  }, [isIdle]);
  return (...selectors) => {
    pending.current = selectors;
  };
}
