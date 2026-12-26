import { requireContext } from "@/server/auth";
import { getAreaSettings } from "@/server/domain/areas";
import { AreasEditor } from "./AreasEditor";

/** Reads the user's areas and habits, then hands them to the editor. */
export async function AreaSettingsLoader() {
  const settings = await getAreaSettings(await requireContext());
  return <AreasEditor settings={settings} />;
}

export function AreaSettingsSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true" aria-label="Loading areas">
      {[0, 1, 2].map((i) => (
        <div key={i} className="card h-40 animate-pulse motion-reduce:animate-none" />
      ))}
    </div>
  );
}
