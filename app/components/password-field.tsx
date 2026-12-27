import { useId } from "react";

interface PasswordFieldProps {
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  error?: string | undefined;
}

/** Un campo de contraseña con su error, que también se lee en voz alta. */
export function PasswordField({
  name,
  label,
  autoComplete,
  error,
}: PasswordFieldProps) {
  const errorId = useId();
  return (
    <div className="password-field">
      <label>
        {label}
        <input
          name={name}
          type="password"
          autoComplete={autoComplete}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </label>
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
