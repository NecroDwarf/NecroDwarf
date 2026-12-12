import articles from "../../data/paradox/reference-articles.json";
import { ReferenceArticlePage } from "../ReferenceArticlePage";
export default function Page() {
  return (
    <ReferenceArticlePage
      id="ability:scp173-tension"
      article={articles["ability:scp173-tension"]}
    />
  );
}
