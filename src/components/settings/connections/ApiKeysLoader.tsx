import { lastUsedLabel, shortDate } from "@/lib/key-dates";
import { getCurrentProfile, requireContext } from "@/server/auth";
import { listApiKeys, MAX_API_KEYS } from "@/server/domain/api-keys";
import { ApiKeys, type ShownKey } from "./ApiKeys";

/** Reads the user's keys and words their dates in the user's time zone. */
export async function ApiKeysLoader() {
  const [keys, profile] = await Promise.all([
    listApiKeys(await requireContext()),
    getCurrentProfile(),
  ]);
  // Request-time data (the session above), so reading the clock here is safe.
  const now = new Date();
  const shown: ShownKey[] = keys.map((k) => ({
    id: k.id,
    name: k.name,
    prefix: k.prefix,
    created: `Made ${shortDate(k.createdAt, profile.timezone)}`,
    used: lastUsedLabel(k.lastUsedAt, now, profile.timezone),
  }));
  return <ApiKeys keys={shown} max={MAX_API_KEYS} />;
}
