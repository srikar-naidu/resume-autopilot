"use server";

import { signIn, signOut } from "@/auth";

export async function signInGithub() {
  await signIn("github", { redirectTo: "/app" });
}

export async function signInDev() {
  await signIn("dev", { redirectTo: "/app" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
