import { useCallback, useRef } from "react";
import { type Blocker, useBeforeUnload, useBlocker } from "react-router";

/** Pregunta antes de salir de la pantalla si hay cambios sin guardar. */
export function useUnsavedChanges(hasChanges: boolean): {
  blocker: Blocker;
  /** Deja recargar sin preguntar: la persona ya dijo que los descarta. */
  allowUnload: () => void;
} {
  const isUnloadAllowed = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges && currentLocation.pathname !== nextLocation.pathname,
  );
  useBeforeUnload(
    useCallback(
      (event) => {
        if (hasChanges && !isUnloadAllowed.current) event.preventDefault();
      },
      [hasChanges],
    ),
  );
  const allowUnload = () => {
    isUnloadAllowed.current = true;
  };
  return { blocker, allowUnload };
}
