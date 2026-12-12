import { paradoxRelease, type ParadoxBlock } from "../content/1.3";
import type { ReactNode } from "react";
import { EntityCard } from "../../wiki/ui/EntityCards";
import { paradoxEntityIds } from "./entity-map";
import { ReleaseMediaGallery } from "../ReleaseMediaGallery";
import { paradoxBlockMedia } from "./release-media";
import s from "./ParadoxReleaseText.module.css";

function ReleaseBlock({
  block,
  children,
}: {
  block: ParadoxBlock;
  children: ReactNode;
}) {
  const id = paradoxEntityIds[block.title];
  if (id)
    return (
      <EntityCard
        id={id}
        snapshot="release:1.3"
        variant="compact"
        showStats={false}
        title={block.title}
        editorial={children}
      />
    );
  return (
    <article
      className={block.badge ? s.feature : s.change}
      data-major-change={block.badge ? "" : undefined}
    >
      <h3>{block.title}</h3>
      {children}
    </article>
  );
}

export function ParadoxReleaseText() {
  return (
    <div className={s.copy} data-release-copy="1.3">
      <p className={s.intro}>{paradoxRelease.intro}</p>
      <section id="highlights" aria-labelledby="release-highlights">
        <p className={s.kicker}>ГЛАВНОЕ В 1.3</p>
        <h2 id="release-highlights">Правила охоты меняются</h2>
        <div className={s.highlights}>
          {paradoxRelease.highlights.map((highlight) => (
            <a key={highlight.href} href={highlight.href} data-major-summary="">
              <span className={s.value}>{highlight.value}</span>
              <h3>{highlight.title}</h3>
              <p>{highlight.text}</p>
              <span className={s.more}>
                Подробнее <span aria-hidden="true">↓</span>
              </span>
            </a>
          ))}
        </div>
      </section>
      <nav className={s.contents} aria-label="Содержание обновления 1.3">
        <p className={s.kicker}>СОДЕРЖАНИЕ</p>
        <ol>
          {paradoxRelease.sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{section.title}</a>
            </li>
          ))}
        </ol>
      </nav>
      {paradoxRelease.sections.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          data-source-section={section.id}
          className={s.section}
          aria-labelledby={`${section.id}-heading`}
        >
          <p className={s.kicker}>
            {String(index + 1).padStart(2, "0")} / MANIAC 1.3
          </p>
          <h2 id={`${section.id}-heading`}>{section.title}</h2>
          {section.lead && <p className={s.sectionLead}>{section.lead}</p>}
          {section.blocks.map((block) => (
            <ReleaseBlock key={block.title} block={block}>
              {block.badge && <p className={s.badge}>{block.badge}</p>}
              {block.lead && <p className={s.lead}>{block.lead}</p>}
              {paradoxBlockMedia[block.title] && (
                <ReleaseMediaGallery media={paradoxBlockMedia[block.title]} />
              )}
              {block.changes && (
                <dl
                  className={s.rebalance}
                  aria-label={`Изменения: ${block.title}`}
                >
                  {block.changes.map((change) => (
                    <div key={change.parameter} data-role="rb-row">
                      <dt data-role="rb-param">{change.parameter}</dt>
                      <dd>
                        <span data-role="rb-old">{change.before}</span>
                        <span data-role="rb-arrow">→</span>
                        <span data-role={`rb-new-${change.effect}`}>
                          {change.after}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {block.points.length > 0 && (
                <ul>
                  {block.points.map((point) => (
                    <li key={point.label}>
                      <strong>{point.label}.</strong> {point.text}
                    </li>
                  ))}
                </ul>
              )}
              {block.table && (
                <div
                  className={s.tableScroll}
                  role="region"
                  aria-label={block.table.caption}
                  tabIndex={0}
                >
                  <table>
                    <caption>{block.table.caption}</caption>
                    <thead>
                      <tr>
                        {block.table.columns.map((column) => (
                          <th key={column} scope="col">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {block.table.rows.map((row) => (
                        <tr key={row[0]}>
                          {row.map((cell, i) =>
                            i === 0 ? (
                              <th key={i} scope="row">
                                {cell}
                              </th>
                            ) : (
                              <td key={i}>{cell}</td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {block.notice && (
                <p className={s.notice}>
                  <strong>Важно.</strong> {block.notice}
                </p>
              )}
            </ReleaseBlock>
          ))}
        </section>
      ))}
      <p className={s.parameters}>
        Числа указаны для базовых настроек мода. Если на сервере изменён баланс,
        значения могут отличаться.
      </p>
    </div>
  );
}
