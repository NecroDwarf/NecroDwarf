import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="item:helsing-silver-bolt"
      article={articles["item:helsing-silver-bolt"]}
    />
  );
}
