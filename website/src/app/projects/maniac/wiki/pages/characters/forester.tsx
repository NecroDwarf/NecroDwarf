import article from "../../data/paradox/character-articles.json";
import fresco from "../../../assets/releases/paradox/wiki/characters/forester-large.webp";
import { CharacterPage } from "../CharacterPage";
export default function Page() {
  return (
    <CharacterPage
      id="character:forester"
      article={article["character:forester"]}
      fresco={{ src: fresco, width: 733, height: 1100 }}
    />
  );
}
