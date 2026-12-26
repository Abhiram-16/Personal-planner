import { getCurrentProfile } from "@/server/auth";
import { AppearanceEditor } from "./AppearanceEditor";

/** Reads the user's saved look, then hands it to the editor. */
export async function AppearanceLoader() {
  const profile = await getCurrentProfile();
  return <AppearanceEditor saved={profile.appearance} />;
}
