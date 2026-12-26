import { z } from "zod";
import { isAreaColor } from "@/lib/area-colors";
import type { Database } from "@/server/db/types";
import type { Ctx } from "@/server/domain/context";
import type { DayType } from "@/server/domain/day";
import { idOrder, rowId } from "@/server/domain/inputs";

export type HabitSetting = {
  id: string;
  areaId: string;
  title: string;
  /** HH:MM, or null when the habit has no set time. */
  time: string | null;
  /** Null: every day. Otherwise only on these day types. */
  dayTypeIds: string[] | null;
  archived: boolean;
};

export type AreaSetting = {
  id: string;
  name: string;
  color: string;
  archived: boolean;
  habits: HabitSetting[];
};

export type AreaSettings = { areas: AreaSetting[]; dayTypes: DayType[] };

/** Every area and habit the user has, archived ones included, for Settings. */
export async function getAreaSettings(ctx: Ctx): Promise<AreaSettings> {
  const { db, userId } = ctx;
  const [areas, habits, dayTypes] = await Promise.all([
    db
      .from("areas")
      .select("id, name, color, archived_at")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("position")
      .order("created_at"),
    db
      .from("habits")
      .select("id, area_id, title, time_of_day, day_type_ids, archived_at")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("position")
      .order("created_at"),
    db
      .from("day_types")
      .select("id, name, color")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("position")
      .order("created_at"),
  ]);
  const failed = [areas, habits, dayTypes].find((r) => r.error);
  if (failed?.error) throw new Error(`getAreaSettings failed: ${failed.error.message}`);

  const list: AreaSetting[] = (areas.data ?? []).map((a) => ({
    id: a.id,
    name: a.name,
    color: a.color,
    archived: a.archived_at !== null,
    habits: [],
  }));
  const byId = new Map(list.map((a) => [a.id, a]));
  for (const h of habits.data ?? []) {
    byId.get(h.area_id)?.habits.push({
      id: h.id,
      areaId: h.area_id,
      title: h.title,
      time: h.time_of_day ? h.time_of_day.slice(0, 5) : null,
      dayTypeIds: h.day_type_ids,
      archived: h.archived_at !== null,
    });
  }
  return { areas: list, dayTypes: dayTypes.data ?? [] };
}

export type AreaOption = { id: string; name: string; color: string };

/** The areas new items can go in: not archived, in the user's order. */
export async function listAreas(ctx: Ctx): Promise<AreaOption[]> {
  const { data, error } = await ctx.db
    .from("areas")
    .select("id, name, color")
    .eq("user_id", ctx.userId)
    .is("archived_at", null)
    .is("deleted_at", null)
    .order("position")
    .order("created_at");
  if (error) throw new Error(`listAreas failed: ${error.message}`);
  return data ?? [];
}

const areaName = z.string().trim().min(1, "Give the area a name").max(60);
const areaColor = z.string().refine(isAreaColor, "Pick one of the area colours");

export const addAreaInput = z.object({ name: areaName, color: areaColor });

/** Adds an area at the end of the list. */
export async function addArea(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { name, color } = addAreaInput.parse(input);
  const last = await ctx.db
    .from("areas")
    .select("position")
    .eq("user_id", ctx.userId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last.error) throw new Error(`addArea failed: ${last.error.message}`);

  const { data, error } = await ctx.db
    .from("areas")
    .insert({ user_id: ctx.userId, name, color, position: (last.data?.position ?? -1) + 1 })
    .select("id")
    .single();
  if (error) throw new Error(`addArea failed: ${error.message}`);
  return { id: data.id };
}

export const updateAreaInput = z
  .object({ areaId: rowId, name: areaName.optional(), color: areaColor.optional() })
  .refine((v) => v.name !== undefined || v.color !== undefined, "Nothing to change");

/** Renames or recolours an area. */
export async function updateArea(ctx: Ctx, input: unknown): Promise<void> {
  const { areaId, name, color } = updateAreaInput.parse(input);
  await updateAreaRow(ctx, areaId, { name, color }, "updateArea");
}

export const archiveAreaInput = z.object({ areaId: rowId, archived: z.boolean() });

/**
 * Archives an area or brings it back. An archived area and its habits leave
 * Today; its tasks stay, under "Other".
 */
export async function setAreaArchived(ctx: Ctx, input: unknown): Promise<void> {
  const { areaId, archived } = archiveAreaInput.parse(input);
  const archived_at = archived ? new Date().toISOString() : null;
  await updateAreaRow(ctx, areaId, { archived_at }, "setAreaArchived");
}

export const reorderInput = z.object({ ids: idOrder });

/** Puts the user's areas in the given order. */
export async function reorderAreas(ctx: Ctx, input: unknown): Promise<void> {
  const { ids } = reorderInput.parse(input);
  await reorderRows(ctx, "areas", ids, "reorderAreas");
}

type Orderable = "areas" | "habits";

type AreaChange = Database["public"]["Tables"]["areas"]["Update"];

/** Sets columns on one of the user's areas; undefined values are left out. */
async function updateAreaRow(ctx: Ctx, areaId: string, change: AreaChange, name: string) {
  const { error } = await ctx.db
    .from("areas")
    .update(change)
    .eq("user_id", ctx.userId)
    .eq("id", areaId);
  if (error) throw new Error(`${name} failed: ${error.message}`);
}

/** Gives each row its index in `ids` as its position. */
export async function reorderRows(
  ctx: Ctx,
  table: Orderable,
  ids: string[],
  name: string,
): Promise<void> {
  const results = await Promise.all(
    ids.map((id, position) =>
      ctx.db.from(table).update({ position }).eq("user_id", ctx.userId).eq("id", id),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(`${name} failed: ${failed.error.message}`);
}
