import articles from "../../data/paradox/reference-articles.json";
import { ReferenceArticlePage } from "../ReferenceArticlePage";
export default function Page() {
  return (
    <ReferenceArticlePage
      id="ability:engineer-workshop"
      article={articles["ability:engineer-workshop"]}
    />
  );
}
