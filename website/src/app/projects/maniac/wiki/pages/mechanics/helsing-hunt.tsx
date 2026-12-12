import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="mechanic:helsing-hunt"
      article={articles["mechanic:helsing-hunt"]}
    />
  );
}
