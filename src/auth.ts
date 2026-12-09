import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";

const devMode = process.env.AUTH_DEV_MODE === "true";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  session: { strategy: "jwt" },
  providers: [
    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET
      ? [
          GitHub({
            clientId: process.env.AUTH_GITHUB_ID,
            clientSecret: process.env.AUTH_GITHUB_SECRET,
            allowDangerousEmailAccountLinking: true,
            // GitHub now appends `iss=https://github.com/login/oauth` to the
            // OAuth callback. The `@auth/core` version pinned by
            // next-auth@5.0.0-beta.28 omits `issuer` from the GitHub provider,
            // so Auth.js falls back to "https://authjs.dev" and rejects the
            // callback with a `Configuration` error. Declaring the issuer here
            // (deep-merged into the provider at init) makes the `iss` check pass.
            issuer: "https://github.com/login/oauth",
          }),
        ]
      : []),
    ...(devMode
      ? [
          Credentials({
            id: "dev",
            name: "Development",
            credentials: {},
            async authorize() {
              if (process.env.AUTH_DEV_MODE !== "true") return null;
              const email = "dev@localhost";
              const user = await prisma.user.upsert({
                where: { email },
                update: {},
                create: { email, name: "Dev User" },
              });
              return { id: user.id, email: user.email, name: user.name };
            },
          }),
        ]
      : []),
  ],
  events: {
    /**
     * Auth.js only writes provider tokens onto the Account row during the
     * *first* link; subsequent sign-ins leave the stored tokens untouched.
     * GitHub OAuth Apps with "Expire user authorization tokens" enabled rotate
     * the refresh token on every exchange, so a re-authorization must overwrite
     * the stored tokens — otherwise signing in again leaves the dead tokens in
     * place and every sync keeps failing with 401.
     */
    async signIn({ user, account }) {
      if (account?.provider !== "github" || !account.access_token) return;
      await prisma.account.updateMany({
        where: { userId: user.id, provider: "github" },
        data: {
          access_token: account.access_token,
          refresh_token: account.refresh_token ?? undefined,
          expires_at: account.expires_at ?? null,
          token_type: account.token_type ?? undefined,
          scope: account.scope ?? undefined,
        },
      });
    },
  },
  callbacks: {
    jwt({ token, user, account }) {
      if (user) token.sub = user.id;
      if (account?.provider === "github" && account.access_token) {
        token.githubLinked = true;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
    authorized({ auth, request }) {
      if (request.nextUrl.pathname.startsWith("/app")) return !!auth;
      return true;
    },
  },
});
