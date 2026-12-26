import Link from "next/link";

const PAGES = [
  { id: "areas", label: "Areas and habits", href: "/settings" },
  { id: "appearance", label: "Appearance", href: "/settings/appearance" },
] as const;

/** The tabs at the top of Settings. */
export function SettingsNav({ current }: { current: (typeof PAGES)[number]["id"] }) {
  return (
    <nav
      aria-label="Settings"
      className="flex gap-1 self-start rounded-[16px] border border-line bg-card p-1"
    >
      {PAGES.map((page) => (
        <Link
          key={page.id}
          href={page.href}
          aria-current={page.id === current ? "page" : undefined}
          className="flex h-11 items-center rounded-xl px-4 font-semibold text-mute transition-colors hover:text-ink aria-[current=page]:bg-soft aria-[current=page]:text-soft-ink"
        >
          {page.label}
        </Link>
      ))}
    </nav>
  );
}
