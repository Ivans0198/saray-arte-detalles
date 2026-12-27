import { useLocation, useNavigation } from "react-router";

/** Si se está enviando el formulario de esta pantalla, y no saliendo de ella. */
export function useIsSaving(): boolean {
  const { formAction } = useNavigation();
  const { pathname } = useLocation();
  return formAction?.split("?")[0] === pathname;
}
