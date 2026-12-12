import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="item:engineer-remote"
      article={articles["item:engineer-remote"]}
    />
  );
}
