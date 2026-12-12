import { Link } from "react-router";
import { BrandLogo } from "../../../../shared/ui/BrandLogo";
import { ContentLink } from "../../../../shared/ui/ContentLink";
import { releases } from "../registry";
import { AnatomyDecor } from "./AnatomyDecor";
import { ParadoxReleaseText } from "./ParadoxReleaseText";
import s from "./ParadoxReleasePage.module.css";
import paper from "./PaperTome.module.css";

export function ParadoxReleasePage({ preview = false }: { preview?: boolean }) {
  const release = releases.find((entry) => entry.version === "1.3")!;
  const previous = releases.find(
    (entry) => entry.releaseOrder === release.releaseOrder - 1,
  );
  return (
    <div className={`${s.page} ${s.tome} ${paper.paper}`} data-chronicle="1.3">
      <AnatomyDecor />
      {preview && (
        <header className={s.header}>
          <Link
            to="/maniac-lab.html"
            aria-label="NecroDwarf — лаборатория Maniac"
          >
            <BrandLogo />
          </Link>
          <span className={s.previewLabel}>ПРЕДПРОСМОТР / MANIAC 1.3</span>
          <Link className={s.motion} to={release.href!}>
            На страницу обновления ↗
          </Link>
        </header>
      )}
      <section data-tome-sheet="" aria-labelledby="paradox-title">
        <div className={s.hero} id="chronicle-top">
          <nav className={s.releaseBreadcrumb} aria-label="Путь к хронике">
            <Link to="/projects/maniac">Maniac</Link>
            <span>/</span>
            <Link to="/projects/maniac/changelog">Хроники</Link>
            <span>/ 1.3</span>
          </nav>
          <div className={s.eyebrow}>
            <span /> MANIAC / ОБНОВЛЕНИЕ <b>1.3</b>
          </div>
          <p className={s.overline}>ПРАВИЛА ОХОТЫ МЕНЯЮТСЯ</p>
          <h1 id="paradox-title">
            Парадокс <br />
            <em>хищника</em>
          </h1>
          <p className={s.subtitle}>
            {release.tags?.[0] ?? "Овцы вышли на охоту"}
          </p>
          <p className={s.intro}>
            Слушай шаги. Не отводи взгляд.
            <br />И проверяй, куда ступаешь.
          </p>
          <a className={s.readLink} href="#release-content">
            Внутри обновления <span aria-hidden="true">↓</span>
          </a>
          <div className={s.coordinates} aria-hidden="true">
            <span>ЗВУК / ВЗГЛЯД / ЛОВУШКА</span>
            <span>01 — 03</span>
          </div>
        </div>
        <div className={s.body} id="release-content">
          <div className={s.releaseNote}>
            <span className={s.statusDot} />2 новых маньяка · 4 новых выживших ·
            стамина и «Кувырок» · переработанный крюк · новая атмосфера
          </div>
          <ParadoxReleaseText />
          <footer className={s.footer}>
            {previous && (
              <Link to={previous.href!}>
                ← {previous.title} · {previous.version}
              </Link>
            )}
            <Link to="/projects/maniac/changelog">Все хроники</Link>
            <ContentLink href={release.source}>
              {release.sourceLabel ?? "Исходники обновления ↗"}
            </ContentLink>
            <a href="#chronicle-top">Вернуться к началу ↑</a>
            <p>
              Maniac / {release.version} · {release.title}
            </p>
          </footer>
        </div>
      </section>
    </div>
  );
}
