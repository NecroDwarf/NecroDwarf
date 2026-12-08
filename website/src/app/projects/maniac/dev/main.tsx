import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { BrowserRouter } from "react-router";
import "../../../shared/styles/global.css";
const releasePreview =
  new URLSearchParams(window.location.search).get("release") === "1.3";
if (releasePreview)
  document.title = "Парадокс хищника — Maniac 1.3 · Предпросмотр";
const Preview = releasePreview
  ? lazy(() =>
      import("./ParadoxReleasePreview").then((m) => ({
        default: m.ParadoxReleasePreview,
      })),
    )
  : lazy(() => import("./ManiacLab").then((m) => ({ default: m.ManiacLab })));
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Suspense fallback={<p role="status">Загрузка предпросмотра…</p>}>
      <Preview />
    </Suspense>
  </BrowserRouter>,
);
