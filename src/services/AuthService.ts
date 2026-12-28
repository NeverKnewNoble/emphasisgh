import type { AdminSession } from "@/types/admin";
import { apiClient, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type {
  ChangePasswordInput, ForgotPasswordInput, GoogleSignInInput, PublicUser, ResetPasswordInput,
  SignInInput, SignUpInput, StaffSignInInput,
} from "@/types/services";

export class AuthService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* POST /api/auth/sign-up → sets the session cookie */
  async signUp(input: SignUpInput): Promise<PublicUser> {
    try {
      const { user } = await this.api.post<{ user: PublicUser }>("/api/auth/sign-up", input);
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.signUp");
    }
  }

  /* POST /api/auth/login  { login: email or phone, password, remember? } */
  async login(input: SignInInput): Promise<PublicUser> {
    try {
      const { user } = await this.api.post<{ user: PublicUser }>("/api/auth/login", input);
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.login");
    }
  }

  /* POST /api/auth/google { next? } → the Google page to send the browser to */
  async googleSignIn(input: GoogleSignInInput): Promise<string> {
    try {
      const { url } = await this.api.post<{ url: string }>("/api/auth/google", input);
      return url;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.googleSignIn");
    }
  }

  /* POST /api/admin/auth/login: 403 for customer accounts */
  async staffLogin(input: StaffSignInInput): Promise<AdminSession & { id: string }> {
    try {
      const { user } = await this.api.post<{ user: AdminSession & { id: string } }>("/api/admin/auth/login", input);
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.staffLogin");
    }
  }

  /* POST /api/auth/logout → 204 */
  async logout(): Promise<void> {
    try {
      await this.api.post<void>("/api/auth/logout");
    } catch (err) {
      throw errorManager.handle(err, "AuthService.logout");
    }
  }

  /* GET /api/auth/session → the signed-in user or null */
  async getSession(signal?: AbortSignal): Promise<PublicUser | null> {
    try {
      const { user } = await this.api.get<{ user: PublicUser | null }>("/api/auth/session", { signal });
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.getSession");
    }
  }

  /* POST /api/auth/forgot-password → always succeeds (202), never says whether the account exists */
  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    try {
      await this.api.post<{ ok: true }>("/api/auth/forgot-password", input);
    } catch (err) {
      throw errorManager.handle(err, "AuthService.forgotPassword");
    }
  }

  /* POST /api/auth/reset-password { token, password } → 204; 422 fields.token if expired */
  async resetPassword(input: ResetPasswordInput): Promise<void> {
    try {
      await this.api.post<void>("/api/auth/reset-password", input);
    } catch (err) {
      throw errorManager.handle(err, "AuthService.resetPassword");
    }
  }

  /* POST /api/auth/change-password { current, next } → 204; other sessions are signed out */
  async changePassword(input: ChangePasswordInput): Promise<void> {
    try {
      await this.api.post<void>("/api/auth/change-password", input);
    } catch (err) {
      throw errorManager.handle(err, "AuthService.changePassword");
    }
  }
}
