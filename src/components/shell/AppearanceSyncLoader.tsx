import { getCurrentProfile } from "@/server/auth";
import { AppearanceSync } from "./AppearanceSync";

/** Reads the saved look for AppearanceSync. */
export async function AppearanceSyncLoader() {
  const profile = await getCurrentProfile();
  return <AppearanceSync saved={profile.appearance} />;
}
