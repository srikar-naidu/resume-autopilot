const FIXED_KEYS = [
  "fullName",
  "email",
  "phone",
  "location",
  "website",
  "linkedin",
  "github",
  "college",
  "degree",
  "graduationYear",
] as const;

export type FixedKey = (typeof FIXED_KEYS)[number];

export function isFixedKey(key: string): key is FixedKey {
  return (FIXED_KEYS as readonly string[]).includes(key);
}

export function assertExplicitProfileEdit(via: "profile-form" | "entity-patch") {
  if (via !== "profile-form") {
    throw new Error("Fixed profile fields can only change through an explicit profile edit.");
  }
}
