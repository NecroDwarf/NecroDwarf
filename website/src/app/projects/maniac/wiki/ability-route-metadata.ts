import { paradoxAbilityMeta } from "./paradox-ability-metadata";
export const abilityRouteMeta = [
  ...paradoxAbilityMeta,
  {
    id: "ability:death-teleport",
    slug: "death-teleport",
    name: "Телепортация к жертве",
  },
  {
    id: "ability:beast-leap",
    slug: "beast-leap",
    name: "Прыжок зверя",
  },
  {
    id: "ability:plague-orb",
    slug: "plague-orb",
    name: "Чумной сгусток",
  },
  {
    id: "ability:ghost-possession",
    slug: "ghost-possession",
    name: "Одержимость",
  },
  {
    id: "ability:phantom-veil",
    slug: "phantom-veil",
    name: "Фантомная завеса",
  },
  {
    id: "ability:musical-wave",
    slug: "musical-wave",
    name: "Музыкальная волна",
  },
  {
    id: "ability:damage-transfer",
    slug: "damage-transfer",
    name: "Спасибо, доктор",
  },
  {
    id: "ability:quantum-swap",
    slug: "quantum-swap",
    name: "Квантовая телепортация",
  },
  {
    id: "ability:smoke-cloud",
    slug: "smoke-cloud",
    name: "Облако дыма",
  },
  {
    id: "ability:hook-throw",
    slug: "hook-throw",
    name: "И куда собрался?",
  },
  {
    id: "ability:concentrated-nightmare",
    slug: "concentrated-nightmare",
    name: "Концентрированный кошмар",
  },
  {
    id: "ability:abyss-gaze",
    slug: "abyss-gaze",
    name: "Взгляд бездны",
  },
] as const;
