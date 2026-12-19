import { Icon } from "@/components/icons";
import { Rail } from "./Rail";
import type { Section } from "./sections";
import { TabBar } from "./TabBar";
import { ThemeSwitch } from "./ThemeSwitch";

/**
 * The signed-in app: one calm frame inset from the page, with the section
 * rail on laptop, a top bar, and a floating tab bar on phone.
 */
export function AppShell({
  current,
  title,
  children,
}: {
  current: Section["id"];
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
            <ThemeSwitch />
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-[14px] border border-line bg-card px-3 font-semibold text-mute transition-colors hover:text-ink"
              >
                <Icon name="signOut" />
                <span className="sr-only lg:not-sr-only">Sign out</span>
              </button>
            </form>
          </header>
          <main className="flex flex-col gap-[18px]">{children}</main>
        </div>
      </div>
      <TabBar current={current} />
    </>
  );
}
