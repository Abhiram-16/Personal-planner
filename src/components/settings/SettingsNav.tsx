import Link from "next/link";

const PAGES = [
  { id: "areas", label: "Areas", more: " and habits", href: "/settings" },
  { id: "appearance", label: "Appearance", more: "", href: "/settings/appearance" },
  { id: "connections", label: "Connections", more: "", href: "/settings/connections" },
] as const;

export type SettingsPage = (typeof PAGES)[number]["id"];

/** The tabs at the top of Settings. */
export function SettingsNav({ current }: { current: SettingsPage }) {
  return (
    <nav
      aria-label="Settings"
      className="flex max-w-full gap-1 self-start overflow-x-auto rounded-[16px] border border-line bg-card p-1"
    >
      {PAGES.map((page) => (
        <Link
          key={page.id}
          href={page.href}
          aria-current={page.id === current ? "page" : undefined}
          className="flex h-11 flex-none items-center rounded-xl px-3 font-semibold sm:px-4 text-mute transition-colors hover:text-ink aria-[current=page]:bg-soft aria-[current=page]:text-soft-ink"
        >
          {/* One inline span: a flex item would drop the space before "and habits". */}
          <span>
            {page.label}
            {/* Shortened on phones so all the tabs fit. */}
            {page.more && <span className="hidden sm:inline">{page.more}</span>}
          </span>
        </Link>
      ))}
    </nav>
  );
}
