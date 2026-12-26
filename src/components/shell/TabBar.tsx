import Link from "next/link";
import { Icon } from "@/components/icons";
import { SECTIONS, type Section } from "./sections";

/** The phone's floating tab bar. Sections that aren't built yet are dimmed. */
export function TabBar({ current }: { current: Section["id"] | "settings" }) {
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-3 bottom-3 z-20 flex justify-around rounded-[22px] bg-rail p-1.5 text-rail-ink shadow-[0_12px_30px_-12px_rgb(0_0_0/0.5)] lg:hidden"
    >
      {SECTIONS.map((section) => {
        const look =
          "flex min-h-[50px] min-w-16 flex-col items-center justify-center gap-0.5 rounded-2xl text-[13px] font-semibold";
        const active = section.id === current;
        return section.href ? (
          <Link
            key={section.id}
            href={section.href}
            aria-current={active ? "page" : undefined}
            className={`${look} ${active ? "bg-bg text-ink" : "text-rail-ink/80"}`}
          >
            <Icon name={section.icon} />
            {section.short}
          </Link>
        ) : (
          <span key={section.id} className={`${look} text-rail-ink/60`}>
            <Icon name={section.icon} />
            <span aria-hidden="true">{section.short}</span>
            <span className="sr-only">{section.label}, coming soon</span>
          </span>
        );
      })}
    </nav>
  );
}
