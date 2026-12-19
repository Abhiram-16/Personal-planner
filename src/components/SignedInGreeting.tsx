import { TodayGreeting } from "@/components/TodayGreeting";
import { getCurrentProfile } from "@/server/auth";

/** The greeting with the signed-in user's first name. */
export async function SignedInGreeting() {
  const profile = await getCurrentProfile();
  return <TodayGreeting name={profile.firstName ?? undefined} />;
}
