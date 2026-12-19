import { redirect } from "next/navigation";
import { cache } from "react";
import { createSupabaseServerClient } from "@/server/db/server";
import type { Ctx } from "@/server/domain/context";
import { getProfile, type Profile } from "@/server/domain/profile";

/** The signed-in user's context for this request, or null. Cached per request. */
export const getRequestContext = cache(async (): Promise<Ctx | null> => {
  const db = await createSupabaseServerClient();
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  return typeof userId === "string" ? { userId, db } : null;
});

/** Like getRequestContext, but sends signed-out visitors to /login. */
export async function requireContext(): Promise<Ctx> {
  const ctx = await getRequestContext();
  if (!ctx) redirect("/login");
  return ctx;
}

/** The signed-in user's profile, read once per request however many components ask. */
export const getCurrentProfile = cache(async (): Promise<Profile> =>
  getProfile(await requireContext()),
);
