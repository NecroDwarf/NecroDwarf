import characterData from "./character-articles.json";
import referenceData from "./reference-articles.json";
import systemData from "./system-articles.json";
import { currentDescription } from "../current-descriptions";
import { currentOverride } from "./current";
import type { EntityId, Evidence } from "../types";
export interface CharacterArticle {
  gameId: string;
  features: readonly { name: string; description: string }[];
}
export interface ReferenceArticle {
  id: string;
  description: string;
  conditions: readonly string[];
  availability: { mana?: string; cooldown?: string };
  notes: readonly string[];
  evidence: readonly Evidence[];
}
export interface SystemArticle {
  id: string;
  description: string;
  sections: readonly { title: string; paragraphs: readonly string[] }[];
  notes: readonly string[];
  evidence: readonly Evidence[];
}
export const characterArticles = characterData as Record<
  string,
  CharacterArticle
>;
export const referenceArticles = referenceData as Record<
  string,
  ReferenceArticle
>;
export const systemArticles = systemData as Record<string, SystemArticle>;
export function wikiDescription(id: EntityId, fallback: string) {
  const value = currentOverride(id)?.description;
  return typeof value === "string" ? value : currentDescription(id, fallback);
}
