import type { EntityId } from "./types";
export interface CharacterChronicle {
  version: "1.0" | "1.1" | "1.2" | "1.3";
  anchor: string;
  label: string;
}
const appearance: readonly CharacterChronicle[] = [
  {
    version: "1.1",
    anchor: "section-01",
    label: "Появление в «Кошмарном додепе»",
  },
];
const equipment: readonly CharacterChronicle[] = [
  {
    version: "1.0",
    anchor: "section-07",
    label: "Изменения снаряжения в Reforge",
  },
];
export const characterChronicles: Partial<
  Record<EntityId<"character">, readonly CharacterChronicle[]>
> = {
  ...Object.fromEntries(
    ["warden", "scp-173", "techies", "helsing", "forester", "engineer"].map(
      (slug) => [
        `character:${slug}`,
        [
          {
            version: "1.3" as const,
            anchor:
              slug === "warden" || slug === "scp-173"
                ? "new-maniacs"
                : "new-survivors",
            label: "Появление в «Парадоксе хищника»",
          },
        ],
      ],
    ),
  ),
  "character:keeper-of-nightmares": [
    {
      version: "1.3",
      anchor: "balance",
      label: "Новая форма и скорость в «Парадоксе хищника»",
    },
    ...appearance,
  ],
  "character:ghost": appearance,
  "character:dodepovich": appearance,
  "character:death": [
    {
      version: "1.3",
      anchor: "balance",
      label: "Подсветка раненых и перезарядка телепортации",
    },
    {
      version: "1.2",
      anchor: "death",
      label: "Смерть · Объятия перед встречей",
    },
  ],
  "character:pudge": [
    { version: "1.3", anchor: "hook", label: "Переработанный крюк" },
    ...equipment,
  ],
  "character:ursa": equipment,
  "character:shaman": equipment,
  "character:freddy-bear": equipment,
  "character:scientist": [
    {
      version: "1.3",
      anchor: "balance",
      label: "Фиксированная скорость взлома",
    },
    ...equipment,
  ],
  "character:doctor": [
    { version: "1.3", anchor: "balance", label: "Изменения медицинской маски" },
  ],
  "character:necromancer": equipment,
  "character:mefedronshchik": [
    {
      version: "1.0",
      anchor: "section-02",
      label: "Система зависимости в Reforge",
    },
    ...equipment,
  ],
  "character:plague-doctor": [
    { version: "1.0", anchor: "section-02", label: "Переработка системы чумы" },
  ],
};
