import { type RefObject, useEffect, useRef } from "react";

/** Lleva el foco al primer campo con error cada vez que llega una respuesta. */
export function useFocusFirstError(
  response: unknown,
): RefObject<HTMLFormElement | null> {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [response]);
  return form;
}
