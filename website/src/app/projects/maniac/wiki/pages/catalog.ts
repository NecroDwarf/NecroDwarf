import characters from "../data/paradox/character-catalog.json";
import type { EntityData, EntityId } from "../data/types";
import { currentFresco } from "../data/paradox/assets";
const images = import.meta.glob<string>("../../assets/characters/*-card.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const characterEntries = characters.map((entity) => {
  const data = entity.data as EntityData["character"];
  return {
    ...entity,
    id: entity.id as EntityId<"character">,
    data,
    href: `/projects/maniac/wiki/characters/${entity.slug}`,
    fresco:
      currentFresco(entity.id, "card")?.src ??
      images[`../../assets/characters/${data.gameId}-card.webp`],
  };
});
export const roleLabel = (role: string) =>
  role === "maniac" ? "Маньяк" : "Выживший";
