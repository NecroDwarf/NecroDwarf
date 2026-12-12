import additionsJson from "./entities.json";
import patchesJson from "./patches.json";
import publishedJson from "./release-snapshot.json";
import { legacySource, verifiedSource } from "../snapshots";
import type {
  Entity,
  EntityData,
  EntityId,
  EntityKind,
  Evidence,
  Revision,
} from "../types";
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
/** Preserve every old revision; compose the reviewed release without changing past prose or values. */
export function withParadoxRevisions<K extends EntityKind>(
  kind: K,
  baseline: readonly Entity<K>[],
): readonly Entity<K>[] {
  const entries = [
    ...baseline,
    ...additions
      .filter((e) => e.kind === kind)
      .map((e) => ({
        id: e.id,
        kind: e.kind,
        slug: e.slug,
        name: e.name,
        revisions: { [legacySource]: { data: e.data, evidence: e.evidence } },
      })),
  ] as Entity<K>[];
  return entries.map((entity) => {
    const base = entity.revisions[legacySource]!;
    const patch = patches[entity.id];
    const current = {
      data: { ...base.data, ...patch?.data },
      evidence: patch?.evidence ?? base.evidence,
    };
    const isNew = additions.some((e) => e.id === entity.id);
    const published = (
      publishedJson as unknown as Record<string, Revision<EntityData[K]>>
    )[entity.id];
    return {
      ...entity,
      revisions: {
        ...(isNew ? {} : entity.revisions),
        [verifiedSource]: current,
        ...(published ? { "release:1.3": published } : {}),
      },
    } as Entity<K>;
  });
}
