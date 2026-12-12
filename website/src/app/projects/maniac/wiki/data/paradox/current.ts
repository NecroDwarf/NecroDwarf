import additionsJson from "./entities.json";
import patchesJson from "./patches.json";
import changesJson from "./changes.json";
import type { EntityId, EntityKind, Evidence, Stat } from "../types";

interface Addition {
  id: EntityId;
  kind: EntityKind;
  slug: string;
  name: string;
  data: Record<string, unknown>;
  evidence: Evidence[];
}
const additions = additionsJson as Addition[];
const patches = patchesJson as Record<
  string,
  { data: Record<string, unknown>; evidence: Evidence[] }
>;
export const paradoxChanges = changesJson;
export const paradoxChangedIds = new Set(changesJson.map((c) => c.id));

/** Metadata and full articles consume the same release patches as the entity registry. */
export function currentCatalog<
  T extends {
    id: EntityId;
    slug: string;
    name: string;
    stats: readonly Stat[];
    evidence: readonly Evidence[];
  },
>(kind: EntityKind, baseline: readonly T[]): T[] {
  const extra = additions
    .filter((e) => e.kind === kind)
    .map((e) => ({
      ...e.data,
      id: e.id,
      slug: e.slug,
      name: e.name,
      evidence: e.evidence,
      stats: e.data.stats ?? [],
      relatedIds: e.data.relatedIds ?? [],
      characterIds: e.data.characterIds ?? [],
      itemIds: e.data.itemIds ?? [],
      registryIds: e.data.registryIds ?? [],
    })) as unknown as T[];
  return [...baseline, ...extra]
    .filter((e) => e.id !== "perk:gto-medal")
    .map((entry) => ({
      ...entry,
      ...patches[entry.id]?.data,
      evidence: patches[entry.id]?.evidence ?? entry.evidence,
    })) as T[];
}

export function currentOverride(id: string) {
  return patches[id]?.data;
}
export const newEntityMeta = additions.map(({ id, kind, slug, name }) => ({
  id,
  kind,
  slug,
  name,
}));
