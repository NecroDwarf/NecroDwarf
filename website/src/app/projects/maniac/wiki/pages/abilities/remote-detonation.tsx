import articles from "../../data/paradox/reference-articles.json";
import { ReferenceArticlePage } from "../ReferenceArticlePage";
export default function Page() {
  return (
    <ReferenceArticlePage
      id="ability:remote-detonation"
      article={articles["ability:remote-detonation"]}
    />
  );
}
