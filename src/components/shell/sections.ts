import type { IconName } from "@/components/icons";

export type Section = {
  id: "today" | "health" | "money" | "journal";
  label: string;
  short: string;
  icon: IconName;
  /** Null until the section is built; it shows as "coming soon". */
  href: string | null;
};

/** The app's sections, in the order the rail and the tab bar show them. */
export const SECTIONS: Section[] = [
  { id: "today", label: "Today", short: "Today", icon: "today", href: "/" },
  { id: "health", label: "Health", short: "Health", icon: "health", href: null },
  { id: "money", label: "Money and home", short: "Money", icon: "money", href: null },
  { id: "journal", label: "Journal", short: "Journal", icon: "journal", href: "/journal" },
];
