import type { Metadata } from "next";
import { Suspense } from "react";
import { AppearanceLoader } from "@/components/settings/appearance/AppearanceLoader";
import { SettingsFrame } from "@/components/settings/SettingsFrame";

export const metadata: Metadata = { title: "Appearance · Settings · Summit" };

export default function AppearancePage() {
  return (
    <SettingsFrame
      current="appearance"
      title="Appearance."
      intro="Make Summit yours. Every option is checked to stay easy to read."
    >
      <Suspense fallback={<div className="card h-96 animate-pulse motion-reduce:animate-none" />}>
        <AppearanceLoader />
      </Suspense>
    </SettingsFrame>
  );
}
