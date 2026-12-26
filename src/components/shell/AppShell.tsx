import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { AppearanceSyncLoader } from "./AppearanceSyncLoader";
import { Commands } from "./Commands";
import { Rail } from "./Rail";
import type { Section } from "./sections";
import { TabBar } from "./TabBar";
import { ThemeSwitch } from "./ThemeSwitch";

/**
 * The signed-in app: one calm frame inset from the page, with the section
 * rail on laptop, a top bar (search, New, theme, settings), and a floating
 * tab bar on phone.
 */
export function AppShell({
  current,
  title,
  children,
}: {
  current: Section["id"] | "settings";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="frame">
        <Rail current={current} />
        <div className="relative flex min-w-0 flex-col gap-[18px] px-4 pt-3.5 pb-28 lg:px-[26px] lg:pt-[18px] lg:pb-10">
          <header className="flex items-center gap-2.5">
            <p className="mr-auto font-heading text-xl font-semibold">{title}</p>
            <Commands />
            <div className="hidden lg:block">
              <ThemeSwitch />
            </div>
            <Link
              href="/settings"
              aria-current={current === "settings" ? "page" : undefined}
              className="grid size-11 place-items-center rounded-[14px] border border-line bg-card text-mute transition-colors hover:text-ink aria-[current=page]:text-ink lg:hidden"
            >
              <Icon name="settings" />
              <span className="sr-only">Settings</span>
            </Link>
          </header>
          <main className="flex flex-col gap-[18px]">{children}</main>
        </div>
      </div>
      <TabBar current={current} />
      <Suspense fallback={null}>
        <AppearanceSyncLoader />
      </Suspense>
    </>
  );
}
