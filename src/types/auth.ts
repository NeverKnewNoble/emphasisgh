import type { ReactNode } from "react";

export type AuthMode = "login" | "sign-up";

export interface AuthFormProps {
  mode: AuthMode;
}

export interface FieldProps {
  label: string;
  hint?: string;
  htmlFor: string;
  /* content on the right of the label, e.g. "Forgot password?" */
  aside?: ReactNode;
  children: ReactNode;
}

export interface PasswordInputProps {
  id: string;
  autoComplete: string;
  describedBy?: string;
}
