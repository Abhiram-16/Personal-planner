import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { SettingsNav } from "./SettingsNav";

type Props = {
  current: "areas" | "appearance";
  title: string;
  intro: string;
  children: ReactNode;
};

/** One frame for every Settings page, so the heading and tabs never move between them. */
export function SettingsFrame({ current, title, intro, children }: Props) {
  return (
    <AppShell current="settings" title="Settings">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-[18px]">
        <header>
          <h1 className="text-3xl lg:text-4xl">{title}</h1>
          <p className="mt-1 text-mute">{intro}</p>
        </header>
        <SettingsNav current={current} />
        {children}
      </div>
    </AppShell>
  );
}
