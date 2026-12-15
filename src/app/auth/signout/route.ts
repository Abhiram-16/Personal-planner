import { type NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/server/db/server";

export async function POST(request: NextRequest) {
  const db = await createSupabaseServerClient();
  await db.auth.signOut();
  // 303 turns the POST into a GET of the login page.
  return NextResponse.redirect(new URL("/login", request.nextUrl.origin), 303);
}
