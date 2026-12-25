import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { apiClient } from "./api-client";
import { AI_ADMIN_SESSION_MS, isAiAdminRole, isAiAdminSessionExpired, isConsoleRole } from "./roles";

const REFRESH_BUFFER_MS = 60_000;
const useSecureCookies =
  process.env.NODE_ENV === "production" || Boolean(process.env.NEXTAUTH_URL?.startsWith("https://"));

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        try {
          const result = await apiClient.adminLogin(
            credentials.email,
            credentials.password,
          );

          if (!isConsoleRole(result.user.role)) return null;

          return {
            id: result.user.id,
            email: result.user.email,
            name: result.user.displayName ?? (result.user.role === "ai_admin" ? "AI Admin" : "Admin"),
            role: result.user.role,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            expiresIn: result.expiresIn,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.accessTokenExpires = Date.now() + (user.expiresIn ?? 900) * 1000;
        token.id = user.id;
        token.role = user.role;
        if (isAiAdminRole(user.role)) {
          token.sessionExpiresAt = Date.now() + AI_ADMIN_SESSION_MS;
        } else {
          delete token.sessionExpiresAt;
        }
        delete token.error;
        return token;
      }

      if (isAiAdminRole(token.role) && isAiAdminSessionExpired(token.sessionExpiresAt)) {
        if (token.refreshToken) {
          await apiClient.logout(token.refreshToken).catch(() => undefined);
        }
        return {
          ...token,
          accessToken: undefined,
          refreshToken: undefined,
          error: "RefreshAccessTokenError",
        };
      }

      if (
        token.accessToken &&
        token.accessTokenExpires &&
        Date.now() < token.accessTokenExpires - REFRESH_BUFFER_MS
      ) {
        return token;
      }

      if (!token.refreshToken) {
        return { ...token, accessToken: undefined, error: "RefreshAccessTokenError" };
      }

      try {
        const refreshed = await apiClient.refresh(token.refreshToken);
        return {
          ...token,
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken,
          accessTokenExpires: Date.now() + refreshed.expiresIn * 1000,
          error: undefined,
        };
      } catch {
        return {
          ...token,
          accessToken: undefined,
          refreshToken: undefined,
          error: "RefreshAccessTokenError",
        };
      }
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken ?? "";
      session.user.id = token.id as string;
      session.user.role = token.role;
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      if (token?.refreshToken) {
        await apiClient.logout(token.refreshToken).catch(() => undefined);
      }
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  useSecureCookies,
  secret: process.env.NEXTAUTH_SECRET,
};
