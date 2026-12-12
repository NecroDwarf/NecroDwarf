import articles from "../../data/paradox/system-articles.json";
import { SystemsArticlePage } from "../SystemsArticlePage";
export default function Page() {
  return (
    <SystemsArticlePage
      id="mechanic:scp173-gaze"
      article={articles["mechanic:scp173-gaze"]}
    />
  );
}
