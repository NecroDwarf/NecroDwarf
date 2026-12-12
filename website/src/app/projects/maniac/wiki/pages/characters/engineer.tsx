import article from "../../data/paradox/character-articles.json";
import fresco from "../../../assets/releases/paradox/wiki/characters/engineer-large.webp";
import { CharacterPage } from "../CharacterPage";
export default function Page() {
  return (
    <CharacterPage
      id="character:engineer"
      article={article["character:engineer"]}
      fresco={{ src: fresco, width: 733, height: 1100 }}
    />
  );
}
