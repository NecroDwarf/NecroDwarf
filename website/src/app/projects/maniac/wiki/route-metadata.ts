import { paradoxCharacterMeta } from "./paradox-character-metadata";
// Original identities plus the six characters introduced in 1.3.
export const characterRouteMeta = [
  ...paradoxCharacterMeta,
  {
    id: "character:alchemist",
    slug: "alchemist",
    name: "Алхимик",
  },
  {
    id: "character:shaman",
    slug: "shaman",
    name: "Шаман",
  },
  {
    id: "character:mefedronshchik",
    slug: "mefedronshchik",
    name: "Мефедронщик",
  },
  {
    id: "character:scientist",
    slug: "scientist",
    name: "Учёный",
  },
  {
    id: "character:dodepovich",
    slug: "dodepovich",
    name: "Никита Додепович",
  },
  {
    id: "character:agent",
    slug: "agent",
    name: "Агент 47",
  },
  {
    id: "character:pudge",
    slug: "pudge",
    name: "Мясник",
  },
  {
    id: "character:death",
    slug: "death",
    name: "Смерть",
  },
  {
    id: "character:ursa",
    slug: "ursa",
    name: "Урса",
  },
  {
    id: "character:plague-doctor",
    slug: "plague-doctor",
    name: "Чумной доктор",
  },
  {
    id: "character:ghost",
    slug: "ghost",
    name: "Призрак",
  },
  {
    id: "character:necromancer",
    slug: "necromancer",
    name: "Некромант",
  },
  {
    id: "character:doctor",
    slug: "doctor",
    name: "Доктор",
  },
  {
    id: "character:freddy-bear",
    slug: "freddy-bear",
    name: "Мишка Фредди",
  },
  {
    id: "character:keeper-of-nightmares",
    slug: "keeper-of-nightmares",
    name: "Хранитель кошмаров",
  },
] as const;
