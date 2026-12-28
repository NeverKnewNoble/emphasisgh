import type { ReactNode } from "react";

export type AuthMode = "login" | "sign-up";

export interface AuthFormProps {
  mode: AuthMode;
  /* show "Continue with Google" (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set) */
  googleEnabled?: boolean;
}

export interface FieldProps {
  label: string;
  hint?: string;
  htmlFor: string;
  /* content on the right of the label, e.g. "Forgot password?" */
  aside?: ReactNode;
  /* the server's message for this field (ApiError.fields) */
  error?: string;
  children: ReactNode;
}

export interface PasswordInputProps {
  id: string;
  autoComplete: string;
  describedBy?: string;
  /* defaults to "password" */
  name?: string;
  invalid?: boolean;
}

/* the form-level error line (wrong password, network…); hidden when null */
export interface FormErrorProps {
  message: string | null;
}
