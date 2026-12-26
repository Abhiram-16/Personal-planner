import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { AreaSettingsLoader, AreaSettingsSkeleton } from "@/components/settings/AreaSettingsLoader";
import { AccountCard } from "@/components/settings/AccountCard";

export const metadata: Metadata = { title: "Settings · Summit" };

export default function SettingsPage() {
  return (
    <AppShell current="settings" title="Settings">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-[18px]">
        <header>
          <h1 className="text-3xl lg:text-4xl">Settings.</h1>
          <p className="mt-1 text-mute">Shape your areas and habits. Today follows.</p>
        </header>
        <Suspense fallback={<AreaSettingsSkeleton />}>
          <AreaSettingsLoader />
        </Suspense>
        <AccountCard />
      </div>
    </AppShell>
  );
}
