import type { ReactNode } from "react";
import { Logo } from "./logo";

/** Las pantallas del panel que se ven sin sesión. */
export function AuthPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="login">
      <Logo className="login-logo" />
      <h1>{title}</h1>
      {children}
    </main>
  );
}
