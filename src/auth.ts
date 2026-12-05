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
