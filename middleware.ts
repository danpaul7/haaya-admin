import { withAuth } from "next-auth/middleware";

export default withAuth({
  callbacks: {
    authorized: ({ token }) =>
      Boolean(token?.accessToken) && token?.error !== "RefreshAccessTokenError",
  },
});

export const config = {
  matcher: ["/((?!login|api/auth).*)"],
};
