import Link from "next/link";
import { Icon } from "@/components/icons";
import { SECTIONS, type Section } from "./sections";

/** The laptop's section rail: the Summit mark, then one icon per section. */
export function Rail({ current }: { current: Section["id"] | "settings" }) {
  return (
    <nav
      aria-label="Sections"
      className="sticky top-8 z-10 my-3.5 ml-3.5 hidden h-[calc(100dvh/var(--zoom)-64px)] flex-col items-center gap-1.5 self-start rounded-[24px] bg-rail py-3.5 text-rail-ink lg:flex"
    >
      <RailMark />
      {SECTIONS.map((section) => {
        const active = section.id === current;
        const look =
          "group relative grid size-12 place-items-center rounded-[15px] transition-colors";
        return section.href ? (
          <Link
            key={section.id}
            href={section.href}
            aria-current={active ? "page" : undefined}
            className={`${look} ${active ? "bg-bg text-ink" : "text-rail-ink/75 hover:bg-rail-ink/10 hover:text-rail-ink"}`}
          >
            <Icon name={section.icon} />
            <Tip>{section.label}</Tip>
            <span className="sr-only">{section.label}</span>
          </Link>
        ) : (
          <span key={section.id} className={`${look} text-rail-ink/55`}>
            <Icon name={section.icon} />
            <Tip>{section.label} · coming soon</Tip>
            <span className="sr-only">{section.label}, coming soon</span>
          </span>
        );
      })}
      <Link
        href="/settings"
        aria-current={current === "settings" ? "page" : undefined}
        className={`group relative mt-auto grid size-12 place-items-center rounded-[15px] transition-colors ${current === "settings" ? "bg-bg text-ink" : "text-rail-ink/75 hover:bg-rail-ink/10 hover:text-rail-ink"}`}
      >
        <Icon name="settings" />
        <Tip>Settings</Tip>
        <span className="sr-only">Settings</span>
      </Link>
    </nav>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-[58px] -translate-x-1 rounded-lg bg-ink px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap text-bg opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

/** The Summit mark drawn in the rail's own colours. */
function RailMark() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="mb-3.5 size-10">
      <path d="M3 34 L17 10 L24 22 L28 16 L37 34Z" fill="currentColor" opacity={0.9} />
      <path
        d="M17 10 L13 17 L16 16 L18 18 L21 15Z"
        style={{ fill: "var(--rail)" }}
        opacity={0.55}
      />
      <circle cx="31" cy="9" r="4" style={{ fill: "var(--acc)" }} />
    </svg>
  );
}
