import type { Metadata } from "next";
import { Suspense } from "react";
import { ApiKeysLoader } from "@/components/settings/connections/ApiKeysLoader";
import { SettingsFrame } from "@/components/settings/SettingsFrame";

export const metadata: Metadata = { title: "Connections · Settings · Summit" };

export default function ConnectionsPage() {
  return (
    <SettingsFrame
      current="connections"
      intro="Let other apps, like Claude, work with your planner."
    >
      <Suspense fallback={<div className="card h-64 animate-pulse motion-reduce:animate-none" />}>
        <ApiKeysLoader />
      </Suspense>
    </SettingsFrame>
  );
}
