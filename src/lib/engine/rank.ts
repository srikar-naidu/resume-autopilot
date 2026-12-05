import type { CareerEntity } from "@prisma/client";

export type RankedEntity = CareerEntity & { score: number };

export function rankEntities(entities: CareerEntity[], targetRole = ""): RankedEntity[] {
  const keywords = targetRole
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((w) => w.length > 2);

  return entities
    .filter((e) => e.includeInResume && e.approvalStatus === "approved")
    .map((e) => ({ ...e, score: scoreEntity(e, keywords) }))
    .sort((a, b) => b.score - a.score || b.priority - a.priority);
}

function scoreEntity(e: CareerEntity, keywords: string[]) {
  if (!e.includeInResume) return 0;
  const recency = recencyScore(e.endDate || e.startDate);
  const evidence = e.verificationStatus === "verified" || e.evidenceUrl ? 1 : 0.35;
  const strength = Math.min(1, (e.description?.length || 0) / 180);
  const blob = `${e.title} ${e.description} ${e.organization}`.toLowerCase();
  const hits = keywords.filter((k) => blob.includes(k)).length;
  const relevance = keywords.length ? hits / keywords.length : 1;
  const userPriority = Math.min(1, Math.max(0, e.priority) / 10);
  return 0.3 * recency + 0.25 * evidence + 0.2 * strength + 0.15 * relevance + 0.1 * userPriority;
}

function recencyScore(date: string) {
  const year = Number((date.match(/(19|20)\d{2}/) || [])[0]);
  if (!year) return 0.4;
  const age = Math.max(0, new Date().getFullYear() - year);
  return Math.max(0.15, Math.exp(-age / 4));
}

export type FitAction = {
  entityId: string;
  action: "keep" | "shorten" | "exclude";
  reason: string;
};

export function planOnePageFit(ranked: RankedEntity[], maxItems = 12): {
  keep: RankedEntity[];
  drops: RankedEntity[];
  actions: FitAction[];
} {
  const keep: RankedEntity[] = [];
  const drops: RankedEntity[] = [];
  const actions: FitAction[] = [];

  for (const item of ranked) {
    const essential = item.type === "EDUCATION" || item.type === "PROFILE_FIELD" || item.priority >= 8;
    if (keep.length < maxItems || essential) {
      keep.push(item);
      const long = (item.description || "").length > 280;
      actions.push({
        entityId: item.id,
        action: long ? "shorten" : "keep",
        reason: long ? "Shorten bullet to fit one page" : "Included",
      });
    } else {
      drops.push(item);
      actions.push({
        entityId: item.id,
        action: "exclude",
        reason: "Lower ranked than items that fit on one page",
      });
    }
  }
  return { keep, drops, actions };
}

export function shortenText(text: string, max = 180) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const last = Math.max(cut.lastIndexOf(";"), cut.lastIndexOf(","), cut.lastIndexOf("."));
  return `${(last > 80 ? cut.slice(0, last) : cut).trim()}…`;
}
