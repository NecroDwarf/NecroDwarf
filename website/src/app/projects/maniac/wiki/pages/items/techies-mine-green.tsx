import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="item:techies-mine-green"
      article={articles["item:techies-mine-green"]}
    />
  );
}
