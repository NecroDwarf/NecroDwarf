import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="item:helsing-enchanted-bolt"
      article={articles["item:helsing-enchanted-bolt"]}
    />
  );
}
