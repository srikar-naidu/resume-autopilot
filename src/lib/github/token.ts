import { prisma } from "@/lib/db";

const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
/** Refresh slightly before the real expiry so we never race the clock. */
const EXPIRY_SKEW_MS = 60_000;

export type GithubAccessToken =
  | { ok: true; token: string }
  | { ok: false; code: "reauth_required"; message: string };

type RefreshResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  error?: string;
};

/**
 * Returns a usable GitHub access token for the user, refreshing it when needed.
 *
 * GitHub OAuth Apps can be configured to expire user tokens (8 hours by default).
 * Auth.js stores the returned refresh token but never uses it, so once the access
 * token expires every GitHub API call fails with 401. We refresh here and persist
 * the rotated tokens back onto the Account row.
 */
export async function getGithubAccessToken(userId: string): Promise<GithubAccessToken> {
  const account = await prisma.account.findFirst({ where: { userId, provider: "github" } });
  if (!account?.access_token) {
    return { ok: false, code: "reauth_required", message: "Connect GitHub with OAuth before syncing." };
  }

  const expiresAtMs = account.expires_at ? account.expires_at * 1000 : null;
  const isExpired = expiresAtMs !== null && expiresAtMs - EXPIRY_SKEW_MS <= Date.now();
  if (!isExpired) return { ok: true, token: account.access_token };

  if (!account.refresh_token) {
    return { ok: false, code: "reauth_required", message: "GitHub authorization expired. Reconnect GitHub." };
  }

  const res = await fetch(GITHUB_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: process.env.AUTH_GITHUB_ID,
      client_secret: process.env.AUTH_GITHUB_SECRET,
      grant_type: "refresh_token",
      refresh_token: account.refresh_token,
    }),
  }).catch(() => null);

  const body = (res ? await res.json().catch(() => null) : null) as RefreshResponse | null;
  if (!res?.ok || !body?.access_token) {
    return { ok: false, code: "reauth_required", message: "GitHub authorization expired. Reconnect GitHub." };
  }

  await prisma.account.update({
    where: { id: account.id },
    data: {
      access_token: body.access_token,
      refresh_token: body.refresh_token ?? account.refresh_token,
      expires_at: body.expires_in ? Math.floor(Date.now() / 1000) + body.expires_in : account.expires_at,
    },
  });

  return { ok: true, token: body.access_token };
}
