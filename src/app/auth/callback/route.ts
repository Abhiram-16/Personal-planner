import { type NextRequest, NextResponse } from "next/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { createSupabaseServerClient } from "@/server/db/server";
import { setTimezone } from "@/server/domain/profile";
import { seedStarterPlanner } from "@/server/domain/starter";

/** Google sends the user back here with a one-time code, swapped for a session. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (!code) return NextResponse.redirect(new URL("/login?error=missing_code", origin));

  const db = await createSupabaseServerClient();
  const { data, error } = await db.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL("/login?error=auth", origin));

  const ctx = { userId: data.user.id, db };

  const timezone = searchParams.get("tz");
  if (timezone) {
    // Not worth failing sign-in over; the default (UTC) still works.
    await setTimezone(ctx, { timezone }).catch(() => undefined);
  }

  // First sign-in only. If it fails, the next sign-in tries again.
  await seedStarterPlanner(ctx).catch(() => undefined);

  return NextResponse.redirect(new URL(next, origin));
}
