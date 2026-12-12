import type { NextAuthConfig } from "next-auth";

const authConfig = {
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user, account }) {
      if (user) token.sub = user.id;
      if (account?.provider === "github" && account.access_token) token.githubLinked = true;
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
    authorized({ auth, request }) {
      if (request.nextUrl.pathname.startsWith("/app")) return Boolean(auth);
      return true;
    },
  },
} satisfies NextAuthConfig;

export default authConfig;
