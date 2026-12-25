import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    accessToken: string;
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      role?: "admin" | "ai_admin";
    };
  }

  interface User {
    accessToken?: string;
    refreshToken?: string;
    expiresIn?: number;
    role?: "admin" | "ai_admin";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    accessTokenExpires?: number;
    sessionExpiresAt?: number;
    id?: string;
    role?: "admin" | "ai_admin";
    error?: "RefreshAccessTokenError";
  }
}
