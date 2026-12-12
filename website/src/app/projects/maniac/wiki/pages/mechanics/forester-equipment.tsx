import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="mechanic:forester-equipment"
      article={articles["mechanic:forester-equipment"]}
    />
  );
}
