import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="item:techies-remote"
      article={articles["item:techies-remote"]}
    />
  );
}
