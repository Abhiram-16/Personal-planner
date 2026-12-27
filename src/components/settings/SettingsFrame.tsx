import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { SettingsNav, type SettingsPage } from "./SettingsNav";

type Props = {
  current: SettingsPage;
  intro: string;
  children: ReactNode;
};

/**
 * One frame for every Settings page: the same heading, width and tabs on each,
 * with only the line under the heading saying what this tab is for.
 */
export function SettingsFrame({ current, intro, children }: Props) {
  return (
    <AppShell current="settings" title="Settings">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-[18px]">
        <header>
          <h1 className="text-3xl lg:text-4xl">Settings.</h1>
          <p className="mt-1 text-mute">{intro}</p>
        </header>
        <SettingsNav current={current} />
        {children}
      </div>
    </AppShell>
  );
}
