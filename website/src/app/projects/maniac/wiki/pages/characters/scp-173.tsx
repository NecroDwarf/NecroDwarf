import article from "../../data/paradox/character-articles.json";
import fresco from "../../../assets/releases/paradox/wiki/characters/scp_173-large.webp";
import { CharacterPage } from "../CharacterPage";
export default function Page() {
  return (
    <CharacterPage
      id="character:scp-173"
      article={article["character:scp-173"]}
      fresco={{ src: fresco, width: 640, height: 960 }}
    />
  );
}
