import characters from "./paradox/character-catalog.json";
import type { EntityId } from "./types";
export function characterSummaries(ids: readonly EntityId<"character">[]) {
  return ids.map((id) => {
    const entity = characters.find((character) => character.id === id);
    if (!entity) throw new Error(`Missing verified character: ${id}`);
    return {
      name: entity.name,
      role: entity.data.role === "maniac" ? "Маньяк" : "Выживший",
      style: entity.data.style,
      description: entity.data.description,
    };
  });
}
