import articles from "../../data/paradox/reference-articles.json";
import { ReferenceArticlePage } from "../ReferenceArticlePage";
export default function Page() {
  return (
    <ReferenceArticlePage
      id="ability:engineer-protection"
      article={articles["ability:engineer-protection"]}
    />
  );
}
