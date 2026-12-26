import type { Metadata } from "next";
import { Suspense } from "react";
import { AreaSettingsLoader, AreaSettingsSkeleton } from "@/components/settings/AreaSettingsLoader";
import { AccountCard } from "@/components/settings/AccountCard";
import { SettingsFrame } from "@/components/settings/SettingsFrame";

export const metadata: Metadata = { title: "Settings · Summit" };

export default function SettingsPage() {
  return (
    <SettingsFrame
      current="areas"
      title="Settings."
      intro="Shape your areas and habits. Today follows."
    >
      <Suspense fallback={<AreaSettingsSkeleton />}>
        <AreaSettingsLoader />
      </Suspense>
      <AccountCard />
    </SettingsFrame>
  );
}
