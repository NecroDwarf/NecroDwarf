import article from "../../data/paradox/character-articles.json";
import fresco from "../../../assets/releases/paradox/wiki/characters/warden-large.webp";
import { CharacterPage } from "../CharacterPage";
export default function Page() {
  return (
    <CharacterPage
      id="character:warden"
      article={article["character:warden"]}
      fresco={{ src: fresco, width: 640, height: 960 }}
    />
  );
}
