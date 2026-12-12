import metadata from "./assets.json";
import frescos from "./character-frescos.json";
import type { EntityAsset, EntityId } from "../types";
const urls = import.meta.glob<string>(
  "../../../assets/releases/paradox/wiki/*.webp",
  { eager: true, query: "?url", import: "default" },
);
const images = import.meta.glob<string>(
  "../../../assets/releases/paradox/wiki/characters/*.webp",
  { eager: true, query: "?url", import: "default" },
);
export const paradoxAssets: Readonly<Record<string, EntityAsset>> =
  Object.fromEntries(
    metadata.map((asset) => [
      asset.key,
      {
        src: urls[`../../../assets/releases/paradox/wiki/${asset.key}.webp`],
        width: asset.width,
        height: asset.height,
        entityId: asset.id as EntityId,
        kind: asset.pixel ? "pixel-texture" : "item-render",
      },
    ]),
  );
export function currentFresco(id: string, variant: "large" | "card" = "large") {
  const meta = frescos.find((f) => f.id === id);
  return meta
    ? {
        src: images[
          `../../../assets/releases/paradox/wiki/characters/${meta.gameId}-${variant}.webp`
        ],
        width: meta.width,
        height: meta.height,
      }
    : undefined;
}
