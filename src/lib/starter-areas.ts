/**
 * The starter life areas, shown on the Today shell until Day 4 reads areas
 * from the database. The real per-user seed is seed_starter_planner() in
 * supabase/migrations; keep the two in step.
 */
export const STARTER_AREAS = [
  { name: "Body", color: "#ff6a3d" },
  { name: "Mind", color: "#7a5af5" },
  { name: "Work and study", color: "#2f7fd8" },
  { name: "Skin and hair", color: "#e0457b" },
  { name: "Money", color: "#e0a100" },
  { name: "Home", color: "#1f9e8f" },
  { name: "People", color: "#4c9a2a" },
] as const;
