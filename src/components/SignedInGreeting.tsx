import { TodayGreeting } from "@/components/TodayGreeting";
import { requireContext } from "@/server/auth";
import { getProfile } from "@/server/domain/profile";

/** The greeting with the signed-in user's first name. */
export async function SignedInGreeting() {
  const profile = await getProfile(await requireContext());
  return <TodayGreeting name={profile.firstName ?? undefined} />;
}
