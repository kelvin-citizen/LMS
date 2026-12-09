import { ApiError } from "./api/api-error";
import type { MessageResponse, Permission } from "@/types/api/common";
import { BaseService } from "./api/base-service";
import type { LoginInput, LoginResponse, Me, SetPasswordInput } from "@/types/api/auth";

/** Sign-in, sign-out and passwords: /auth/*. */
export class AuthService extends BaseService {
  async login(input: LoginInput): Promise<LoginResponse> {
    try {
      return await this.api.post<LoginResponse>("/auth/login", input);
    } catch (error) {
      throw this.fail(error, "Could not sign you in.");
    }
  }

  async logout(): Promise<void> {
    try {
      await this.api.post<void>("/auth/logout");
    } catch (error) {
      // Already signed out is fine.
      if (error instanceof ApiError && error.isUnauthorized) return;
      throw this.fail(error, "Could not sign you out.");
    }
  }

  async me(): Promise<Me> {
    try {
      return await this.api.get<Me>("/auth/me");
    } catch (error) {
      throw this.fail(error, "Could not load your account.");
    }
  }

  /** Like me(), but returns null when nobody is signed in instead of throwing. */
  async currentUser(): Promise<Me | null> {
    try {
      return await this.api.get<Me>("/auth/me");
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) return null;
      throw this.fail(error, "Could not load your account.");
    }
  }

  async forgotPassword(email: string): Promise<MessageResponse> {
    try {
      return await this.api.post<MessageResponse>("/auth/forgot-password", { email });
    } catch (error) {
      throw this.fail(error, "Could not send the reset link.");
    }
  }

  /** Finish an invite or a reset with the token from the link. */
  async setPassword(input: SetPasswordInput): Promise<void> {
    try {
      await this.api.post<void>("/auth/set-password", input);
    } catch (error) {
      throw this.fail(error, "Could not set your password.");
    }
  }

  /** Can this person use a permission? Administrators can use all of them. */
  static can(me: Me | null, permission: Permission): boolean {
    if (!me) return false;
    return me.permissions === "all" || me.permissions.includes(permission);
  }
}

export const authService = new AuthService();
