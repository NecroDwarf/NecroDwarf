import { RelatedEffects } from "../ui/RelatedEffects";
import { systemArticles, wikiDescription } from "../data/paradox/articles";
import { paradoxChangedIds } from "../data/paradox/current";
import { WikiText } from "../ui/WikiText";
import { formatGameText } from "../data/current-descriptions";
import { WikiBreadcrumb } from "../ui/WikiBreadcrumb";
import { Link } from "react-router";
import { getEntity, getRevision } from "../data/registry";
import {
  itemCatalog,
  mechanicCatalog,
  itemCategoryLabels,
  mechanicCategoryLabels,
} from "../data/systems-catalog";
import { SystemIcon } from "../ui/SystemIcon";
import { EntityStats } from "../ui/EntityCards";
import { RelatedLinks } from "../ui/RelatedLinks";
import { BackLink } from "../../../../shared/ui/ContentLink";
import type { EntityId, Evidence } from "../data/types";
import { WikiLayout } from "./WikiLayout";
import s from "./Wiki.module.css";
import r from "./Reference.module.css";
import a from "./Systems.module.css";
interface Article {
  id: string;
  description: string;
  sections: readonly { title: string; paragraphs: readonly string[] }[];
  notes: readonly string[];
  evidence: readonly Evidence[];
}
interface Picture {
  src: string;
  width: number;
  height: number;
  caption: string;
}
function imageAlt(caption: string) {
  return caption
    .replace(/^Оригинальная /, "")
    .replace(
      /\s(?:из (?:игрового )?руководства|во внутриигровом руководстве|в руководстве(?: игры)?)\.?$/,
      ".",
    )
    .replace(/^\p{Ll}/u, (letter) => letter.toLocaleUpperCase("ru"));
}
export function SystemsArticlePage({
  id,
  article: previousArticle,
  pictures = [],
}: {
  id: EntityId<"item" | "mechanic">;
  article: Article;
  pictures?: readonly Picture[];
}) {
  const article = systemArticles[id] ?? previousArticle;
  const entity = getEntity(id)!,
    revision = getRevision(id)!,
    isItem = entity.kind === "item";
  const entry = (isItem ? itemCatalog : mechanicCatalog).find(
    (e) => e.id === id,
  )!;
  const section = isItem ? "items" : "mechanics",
    label = isItem ? "Предметы" : "Механики",
    labels = isItem ? itemCategoryLabels : mechanicCategoryLabels;
  const versions = Object.keys(entity.revisions)
    .filter(
      (key) =>
        key.startsWith("release:") &&
        (key !== "release:1.3" || paradoxChangedIds.has(id)),
    )
    .map((key) => key.slice(8));
  return (
    <WikiLayout>
      <div className={s.container}>
        <header className={r.articleHead}>
          <WikiBreadcrumb
            section={section}
            label={label}
            name={entity.name}
            ariaLabel="Путь к статье"
          />
          <div className={r.titleRow}>
            <div className={r.largeIcon}>
              <SystemIcon id={id} icon={revision.data.icon} />
            </div>
            <div>
              <p className={s.eyebrow}>
                MANIAC WIKI / {isItem ? "ПРЕДМЕТ" : "МЕХАНИКА"}
              </p>
              <h1>{entity.name}</h1>
              <ul className={s.tags}>
                <li>{labels[entry.category]}</li>
              </ul>
            </div>
          </div>
        </header>
        <div className={s.articleLayout}>
          <aside className={s.articleNav}>
            <p className={s.eyebrow}>В ЭТОЙ СТАТЬЕ</p>
            <nav aria-label="Содержание статьи">
              <a href="#overview">01 · Назначение</a>
              {article.sections.map((sec, i) => (
                <a href={`#section-${i}`} key={sec.title}>
                  {String(i + 2).padStart(2, "0")} · {sec.title}
                </a>
              ))}
              <a href="#related">Связанные материалы</a>
            </nav>
            <BackLink to={`/projects/maniac/wiki/${section}`}>{label}</BackLink>
          </aside>
          <div className={s.articleContent}>
            <section className={s.articleSection} id="overview">
              <p className={s.eyebrow}>
                {isItem ? "ИГРОВОЕ НАЗНАЧЕНИЕ" : "ПРАВИЛА И ВЗАИМОДЕЙСТВИЯ"}
              </p>
              <h2>{isItem ? "Что это" : "Основное правило"}</h2>
              <p className={r.fullDescription}>
                <WikiText text={wikiDescription(id, article.description)} />
              </p>
              {!!revision.data.stats?.length && (
                <EntityStats stats={revision.data.stats} />
              )}
            </section>
            {article.sections.map((sec, i) => (
              <section
                className={s.articleSection}
                id={`section-${i}`}
                key={sec.title}
              >
                <h2>{sec.title}</h2>
                {sec.paragraphs.map((paragraph, k) => (
                  <p className={r.fullDescription} key={k}>
                    <WikiText text={formatGameText(paragraph)} />
                  </p>
                ))}
              </section>
            ))}
            {!!pictures.length && (
              <section className={s.articleSection} aria-label="Иллюстрации">
                {pictures.map((picture) => (
                  <figure className={a.figure} key={picture.src}>
                    <img
                      src={picture.src}
                      width={picture.width}
                      height={picture.height}
                      alt={imageAlt(picture.caption)}
                      loading="lazy"
                      decoding="async"
                    />
                  </figure>
                ))}
              </section>
            )}
            <section className={s.articleSection} id="related">
              <p className={s.eyebrow}>СВЯЗИ В ЭНЦИКЛОПЕДИИ</p>
              <h2>Связанные материалы</h2>
              <RelatedLinks id={id} />
              <RelatedEffects entityId={id} />
              {id === "mechanic:status-effects" && (
                <Link className={s.textLink} to="/projects/maniac/wiki/effects">
                  Все кастомные эффекты мода →
                </Link>
              )}
              {versions.map((v) => (
                <Link
                  key={v}
                  className={s.chronicleLink}
                  to={`/projects/maniac/changelog/${v}`}
                >
                  <strong>Хроника {v}</strong>
                  <span>Историческое состояние →</span>
                </Link>
              ))}
            </section>
            <BackLink to={`/projects/maniac/wiki/${section}`}>
              Вернуться в каталог
            </BackLink>
          </div>
        </div>
      </div>
    </WikiLayout>
  );
}
