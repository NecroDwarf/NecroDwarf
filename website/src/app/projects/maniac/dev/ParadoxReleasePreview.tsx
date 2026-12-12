import { useState } from "react";
import { BrandLogo } from "../../../shared/ui/BrandLogo";
import { ParadoxDecor } from "../changelogs/paradox/ParadoxDecor";
import { ParadoxReleasePage } from "../changelogs/paradox/ParadoxReleasePage";
import { ParadoxReleaseText } from "../changelogs/paradox/ParadoxReleaseText";
import s from "../changelogs/paradox/ParadoxReleasePage.module.css";

/** Local release preview, deliberately outside the published release registry. */
export function ParadoxReleasePreview() {
  const [paused, setPaused] = useState(false);
  const tome =
    new URLSearchParams(window.location.search).get("theme") !== "lab";
  if (tome)
    return (
      <main id="main">
        <ParadoxReleasePage preview />
      </main>
    );
  return (
    <div className={s.page} data-chronicle="1.3">
      <a className={s.skip} href="#chronicle-content">
        К содержанию
      </a>
      <ParadoxDecor paused={paused} />
      <header className={s.header}>
        <a href="/maniac-lab.html" aria-label="NecroDwarf — лаборатория Maniac">
          <BrandLogo />
        </a>
        <span className={s.previewLabel}>ПРЕДПРОСМОТР / MANIAC 1.3</span>
        <button
          className={s.motion}
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused(!paused)}
        >
          <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
          {paused ? "Продолжить анимации" : "Пауза анимаций"}
        </button>
      </header>
      <main id="main">
        <section className={s.hero} aria-labelledby="paradox-title">
          <div className={s.eyebrow}>
            <span /> MANIAC / ОБНОВЛЕНИЕ <b>1.3</b>
          </div>
          <p className={s.overline}>ПРАВИЛА ОХОТЫ МЕНЯЮТСЯ</p>
          <h1 id="paradox-title">
            Парадокс
            <br />
            <em>хищника</em>
          </h1>
          <p className={s.subtitle}>Овцы вышли на охоту</p>
          <p className={s.intro}>
            Слушай шаги. Не отводи взгляд.
            <br />И проверяй, куда ступаешь.
          </p>
          <a className={s.readLink} href="#chronicle-content">
            Внутри обновления <span aria-hidden="true">↓</span>
          </a>
          <div className={s.coordinates} aria-hidden="true">
            <span>ЗВУК / ВЗГЛЯД / ЛОВУШКА</span>
            <span>01 — 03</span>
          </div>
        </section>
        <div className={s.body} id="chronicle-content">
          <div className={s.releaseNote}>
            <span className={s.statusDot} /> 2 новых маньяка · 4 новых выживших
            · стамина и «Кувырок» · переработанный крюк · новая атмосфера
          </div>
          <ParadoxReleaseText />
          <footer className={s.footer}>
            <span>MANIAC / 1.3</span>
            <a href="#paradox-title">Вернуться к началу ↑</a>
            <p>Парадокс хищника. Овцы вышли на охоту.</p>
          </footer>
        </div>
      </main>
    </div>
  );
}
